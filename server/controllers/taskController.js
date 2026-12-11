import prisma from "../config/prisma.js";
import { inngest } from "../inngest/index.js";
import { assignableUserIds, currentUserId, projectAccess } from "../lib/access.js";
import { ENUMS, HttpError, date, oneOf, taskUpdateFor, text } from "../lib/validation.js";

const publicUser = { select: { id: true, name: true, email: true, image: true } };
const taskInclude = { assignee: publicUser, comments: { include: { user: publicUser } } };

// Email reminders are a side effect: a failure there must not fail the request.
async function notifyAssignee(taskId) {
    try {
        await inngest.send({ name: "app/task.assigned", data: { taskId } });
    } catch (error) {
        console.error("Could not queue the task email:", error.message);
    }
}

// POST /api/tasks  - project lead or workspace admin
export const createTask = async (req, res) => {
    const userId = await currentUserId(req);
    const b = req.body;
    const { project, canManage } = await projectAccess(b.projectId, userId);
    if (!canManage) throw new HttpError(403, "Only the project lead or a workspace admin can add tasks");

    const assigneeId = text(b.assigneeId, "assigneeId", { max: 100 }) || project.team_lead;
    if (!assignableUserIds(project).has(assigneeId)) {
        throw new HttpError(400, "The assignee must be a member of this project");
    }

    const task = await prisma.task.create({
        data: {
            projectId: project.id,
            title: text(b.title, "title", { required: true, max: 200 }),
            description: text(b.description, "description", { max: 5000 }),
            type: oneOf(b.type, "type", ENUMS.taskType),
            status: oneOf(b.status, "status", ENUMS.taskStatus),
            priority: oneOf(b.priority, "priority", ENUMS.priority),
            due_date: date(b.due_date, "due_date", { required: true }),
            assigneeId,
        },
        include: taskInclude,
    });
    await notifyAssignee(task.id);
    res.status(201).json({ task, message: "Task created successfully" });
};

// PUT /api/tasks/:id  - lead/admin edit anything; the assignee may change the status
export const updateTask = async (req, res) => {
    const userId = await currentUserId(req);
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) throw new HttpError(404, "Task not found");

    const { project, canManage } = await projectAccess(task.projectId, userId);
    const data = taskUpdateFor(req.body ?? {}, { canManage, isAssignee: task.assigneeId === userId });

    if (data.assigneeId && !assignableUserIds(project).has(data.assigneeId)) {
        throw new HttpError(400, "The assignee must be a member of this project");
    }

    const updated = await prisma.task.update({ where: { id: task.id }, data, include: taskInclude });
    if (data.assigneeId && data.assigneeId !== task.assigneeId) await notifyAssignee(task.id);
    res.json({ task: updated, message: "Task updated successfully" });
};

// POST /api/tasks/delete  { taskIds }  - every task must be in a project the user manages
export const deleteTask = async (req, res) => {
    const userId = await currentUserId(req);
    const { taskIds } = req.body ?? {};
    if (!Array.isArray(taskIds) || taskIds.length === 0 || taskIds.length > 200 || !taskIds.every((id) => typeof id === "string")) {
        throw new HttpError(400, "Send 1 to 200 task ids");
    }

    const tasks = await prisma.task.findMany({ where: { id: { in: taskIds } }, select: { id: true, projectId: true } });
    if (tasks.length !== new Set(taskIds).size) throw new HttpError(404, "Some of these tasks were not found");

    for (const projectId of new Set(tasks.map((t) => t.projectId))) {
        const { canManage } = await projectAccess(projectId, userId);
        if (!canManage) throw new HttpError(403, "Only the project lead or a workspace admin can delete tasks");
    }

    const { count } = await prisma.task.deleteMany({ where: { id: { in: tasks.map((t) => t.id) } } });
    res.json({ deleted: count, message: count === 1 ? "Task deleted" : `${count} tasks deleted` });
};
