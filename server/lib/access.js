// Who may do what. One place for the rules so every controller checks them the same way.
import prisma from "../config/prisma.js";
import { HttpError } from "./validation.js";

export async function currentUserId(req) {
    const { userId } = await req.auth();
    if (!userId) throw new HttpError(401, "Unauthorized");
    return userId;
}

/** The user's role in a workspace: "ADMIN", "MEMBER" or null when not a member. */
export async function workspaceRole(workspaceId, userId) {
    if (!workspaceId) return null;
    const member = await prisma.workspaceMember.findUnique({
        where: { userId_workspaceId: { userId, workspaceId } },
        select: { role: true },
    });
    return member?.role ?? null;
}

/**
 * Loads a project and works out the user's rights on it.
 *   isLead   - the project's team lead
 *   isAdmin  - an admin of the project's workspace
 *   canManage - lead or workspace admin (edit project, manage tasks)
 *   canView  - anyone in the project's workspace
 *   isProjectMember - lead, admin, or listed as a project member (may comment)
 */
export async function projectAccess(projectId, userId, include = {}) {
    if (!projectId || typeof projectId !== "string") throw new HttpError(400, "projectId is required");
    const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: { members: { select: { userId: true } }, ...include },
    });
    if (!project) throw new HttpError(404, "Project not found");

    const role = await workspaceRole(project.workspaceId, userId);
    const isLead = project.team_lead === userId;
    const isAdmin = role === "ADMIN";
    const access = {
        project,
        role,
        isLead,
        isAdmin,
        canManage: isLead || isAdmin,
        canView: role !== null,
        isProjectMember: isLead || isAdmin || project.members.some((m) => m.userId === userId),
    };
    if (!access.canView) throw new HttpError(404, "Project not found"); // do not reveal other workspaces' projects
    return access;
}

/** Ids of users who can be given work in a project: its members and its lead. */
export function assignableUserIds(project) {
    return new Set([project.team_lead, ...project.members.map((m) => m.userId)]);
}

/** Finds a registered user by email, ignoring letter case. */
export function findUserByEmail(email) {
    return prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
}
