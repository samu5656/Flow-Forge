import prisma from "../../lib/prisma.js";
import logger from "../../config/logger.js";

const VALID_PRIORITIES = new Set(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export const executeTool = async (name, args = {}, { projectId }) => {
    logger.info(`AI triggered tool: ${name} with args: ${JSON.stringify(args)}`);

    switch (name) {
        case "createIssue": {
            const title = typeof args.title === "string" ? args.title.trim() : "";
            if (!title) {
                return {
                    success: false,
                    error: "Issue title is required.",
                };
            }
            const rawPriority = typeof args.priority === "string" ? args.priority.toUpperCase() : "MEDIUM";
            const priority = VALID_PRIORITIES.has(rawPriority) ? rawPriority : "MEDIUM";
            const description = typeof args.description === "string" && args.description.trim()
                ? args.description.trim()
                : null;

            const newIssue = await prisma.issue.create({
                data: {
                    title,
                    description,
                    priority,
                    projectId,
                },
            });
            return {
                success: true,
                message: `Issue '${newIssue.title}' created successfully.`,
                issueId: newIssue.id,
                status: newIssue.status,
                priority: newIssue.priority,
            };
        }
        case "createTask": {
            const issueId = typeof args.issueId === "string" ? args.issueId.trim() : "";
            const title = typeof args.title === "string" ? args.title.trim() : "";

            if (!issueId || !title) {
                return {
                    success: false,
                    error: "Both issueId and task title are required.",
                };
            }

            const issue = await prisma.issue.findFirst({
                where: { id: issueId, projectId },
            });

            if (!issue) {
                return {
                    success: false,
                    error: `Issue with ID ${issueId} not found in this project.`,
                };
            }

            const newTask = await prisma.task.create({
                data: {
                    title,
                    issueId,
                    completed: false,
                },
            });

            return {
                success: true,
                message: `Task '${newTask.title}' added to issue '${issue.title}'.`,
                taskId: newTask.id,
            };
        }
        default:
            return {
                success: false,
                error: `Unknown tool: ${name}`,
            };
    }
};
