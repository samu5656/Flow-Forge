import prisma from "../../lib/prisma.js";

// Fetches real project data from PostgreSQL and formats it for the AI prompt
export const getProjectContext = async (projectId, organizationId) => {
    const project = await prisma.project.findFirst({
        where: {
            id: projectId,
            organizationId,
        },
        include: {
            Issue: {
                take: 20,
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    title: true,
                    description: true,
                    status: true,
                    priority: true,
                    Task: {
                        select: { title: true, completed: true },
                    },
                },
            },
            Milestone: {
                take: 10,
                orderBy: { dueDate: "asc" },
                select: {
                    title: true,
                    description: true,
                    dueDate: true,
                },
            },
            Label: {
                take: 20,
                select: { name: true },
            },
        },
    });

    if (!project) return "No project data available.";

    const issues = project.Issue || [];
    const milestones = project.Milestone || [];
    const labels = project.Label || [];

    let context = `Project Name: ${project.name}\n`;
    context += `Project Description: ${project.description || "None"}\n`;
    context += `Total Issues Tracked: ${issues.length}\n`;
    if (labels.length > 0) {
        context += `Labels: ${labels.map((l) => l.name).join(", ")}\n`;
    }
    context += "\n";

    if (milestones.length > 0) {
        context += "=== Milestones ===\n";
        milestones.forEach((m, index) => {
            const due = m.dueDate ? new Date(m.dueDate).toISOString().split("T")[0] : "No due date";
            context += `${index + 1}. "${m.title}" (Due: ${due})${m.description ? ` - ${m.description}` : ""}\n`;
        });
        context += "\n";
    }

    if (issues.length === 0) {
        context += "There are currently no issues or tasks logged in this project.\n";
    } else {
        context += "=== Recent Issues & Tasks ===\n";
        issues.forEach((issue, index) => {
            const taskSummary = issue.Task && issue.Task.length > 0
                ? issue.Task.map((t) => `${t.title} (${t.completed ? "Done" : "Pending"})`).join(", ")
                : "No subtasks";

            context += `${index + 1}. (ID: ${issue.id}) [${issue.status}] [Priority: ${issue.priority || "MEDIUM"}] "${issue.title}"\n`;
            if (issue.description) {
                context += `   Description: ${issue.description}\n`;
            }
            context += `   Subtasks: ${taskSummary}\n`;
        });
    }

    return context;
};
