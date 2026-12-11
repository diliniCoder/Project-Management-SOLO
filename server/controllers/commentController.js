import prisma from "../config/prisma.js";
import { currentUserId, projectAccess } from "../lib/access.js";
import { HttpError, text } from "../lib/validation.js";

const publicUser = { select: { id: true, name: true, email: true, image: true } };

async function taskWithAccess(taskId, userId) {
    if (!taskId || typeof taskId !== "string") throw new HttpError(400, "taskId is required");
    const task = await prisma.task.findUnique({ where: { id: taskId }, select: { id: true, projectId: true, assigneeId: true } });
    if (!task) throw new HttpError(404, "Task not found");
    return { task, access: await projectAccess(task.projectId, userId) };
}

// POST /api/comments  { taskId, content }  - project members, the lead, admins and the assignee
export const addComment = async (req, res) => {
    const userId = await currentUserId(req);
    const { task, access } = await taskWithAccess(req.body?.taskId, userId);
    if (!access.isProjectMember && task.assigneeId !== userId) {
        throw new HttpError(403, "Only project members can comment on this task");
    }
    const comment = await prisma.comment.create({
        data: { taskId: task.id, userId, content: text(req.body.content, "content", { required: true, max: 2000 }) },
        include: { user: publicUser },
    });
    res.status(201).json({ comment, message: "Comment added successfully" });
};

// GET /api/comments/:taskId  - anyone in the task's workspace (projectAccess checks that)
export const getTaskComments = async (req, res) => {
    const userId = await currentUserId(req);
    const { task } = await taskWithAccess(req.params.taskId, userId);
    const comments = await prisma.comment.findMany({
        where: { taskId: task.id },
        orderBy: { createdAt: "asc" },
        include: { user: publicUser },
    });
    res.json({ comments });
};
