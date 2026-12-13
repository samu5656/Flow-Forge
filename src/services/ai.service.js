import { getProjectContext } from "../ai/retrieval/context.retrieval.js";
import { buildSystemPrompt } from "../ai/prompts/system.prompt.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { projectAITools } from "../ai/tools/definitions.js";
import { executeTool } from "../ai/tools/executors.js";
import { findRelevantDocuments } from "../ai/retrieval/semantic.retrieval.js";
import logger from "../config/logger.js";

const CANDIDATE_MODELS = Array.from(
    new Set(
        [
            process.env.GEMINI_MODEL,
            "gemini-3.8-flash",
            "gemini-flash-latest",
            "gemini-3.5-flash",
            "gemini-3.5-flash-lite",
        ].filter(Boolean)
    )
);

const sanitizeHistory = (history = []) => {
    const mapped = history
        .filter((item) => item && typeof item.content === "string" && item.content.trim().length > 0)
        .map((item) => ({
            role: item.role === "assistant" || item.role === "model" ? "model" : "user",
            parts: [{ text: item.content }],
        }));

    // Ensure strict user -> model alternation starting with user
    const clean = [];
    for (const entry of mapped) {
        if (clean.length === 0 && entry.role !== "user") continue;
        if (clean.length > 0 && clean[clean.length - 1].role === entry.role) {
            clean[clean.length - 1] = entry;
        } else {
            clean.push(entry);
        }
    }

    // History passed to startChat before sendMessage must end with a model turn (or be empty)
    if (clean.length > 0 && clean[clean.length - 1].role === "user") {
        clean.pop();
    }

    return clean;
};

export const chatWithProjectAIService = async ({ message, history = [], projectId, organizationId }) => {
    if (!process.env.GEMINI_API_KEY) {
        const err = new Error("AI assistant is not configured (missing GEMINI_API_KEY).");
        err.statusCode = 503;
        throw err;
    }

    // 1. Fetch live database context
    const projectContext = await getProjectContext(projectId, organizationId);
    const relevantDocs = await findRelevantDocuments(message, projectId, 3);

    let docContext = "";
    if (relevantDocs.length > 0) {
        docContext = "\n=== RELEVANT KNOWLEDGE BASE DOCS ===\n";
        relevantDocs.forEach((doc, idx) => {
            docContext += `[Doc ${idx + 1}: ${doc.title} (${doc.category})]\n${doc.content}\n\n`;
        });
    }
    const systemPrompt = buildSystemPrompt(projectContext + docContext);

    // 2. Initialize Gemini
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    // 3. Format & sanitize previous conversation history
    const formattedHistory = sanitizeHistory(history);

    let lastError = null;
    let response = null;

    // Try candidate models in order until one succeeds
    for (const modelName of CANDIDATE_MODELS) {
        try {
            const modelWithTools = genAI.getGenerativeModel({
                model: modelName,
                systemInstruction: systemPrompt,
                tools: projectAITools,
                generationConfig: {
                    temperature: 0.2,
                    maxOutputTokens: 1000,
                },
            });

            const chat = modelWithTools.startChat({
                history: formattedHistory,
            });

            let result = await chat.sendMessage(message);
            response = await result.response;

            // Handle multi-step or batched tool calls safely
            let iterations = 0;
            while (iterations < 4) {
                const functionCalls = typeof response.functionCalls === "function" ? response.functionCalls() : null;
                if (!functionCalls || functionCalls.length === 0) break;

                const functionResponses = [];
                for (const call of functionCalls) {
                    const toolResult = await executeTool(call.name, call.args || {}, {
                        projectId,
                        organizationId,
                    });
                    functionResponses.push({
                        functionResponse: {
                            name: call.name,
                            response: toolResult,
                        },
                    });
                }

                result = await chat.sendMessage(functionResponses);
                response = await result.response;
                iterations += 1;
            }

            lastError = null;
            break;
        } catch (err) {
            logger.warn(`[AI Service] Model '${modelName}' failed (${err.message}). Trying next fallback...`);
            lastError = err;
        }
    }

    if (lastError || !response) {
        throw lastError || new Error("Failed to receive response from AI models.");
    }

    let replyText = "";
    try {
        replyText = response.text();
    } catch {
        replyText = "";
    }

    if (!replyText || !replyText.trim()) {
        replyText = "I completed your request, though no additional summary text was generated.";
    }

    return {
        reply: replyText,
        history: [
            ...history,
            { role: "user", content: message },
            { role: "assistant", content: replyText },
        ],
    };
};
