// Keeps PlanWise's copy of "who belongs where" in step with Clerk, and makes sure
// that when someone leaves, their team keeps its work.
import { mapClerkRole } from "./validation.js";

/**
 * Picks who takes over from someone who is leaving.
 * candidates: [{ userId, role }] in the order to prefer them (e.g. oldest member first).
 * Admins are preferred; returns null when nobody else is left.
 */
export function pickSuccessor(candidates, leavingUserId, preferredUserId) {
    const others = candidates.filter((c) => c.userId !== leavingUserId);
    if (preferredUserId && others.some((c) => c.userId === preferredUserId)) return preferredUserId;
    return (others.find((c) => c.role === "ADMIN") ?? others[0])?.userId ?? null;
}

/** Reads the ids Clerk sends with organizationMembership.* events. */
export function membershipFromClerk(data) {
    const userId = data?.public_user_data?.user_id ?? data?.user_id;
    const workspaceId = data?.organization?.id ?? data?.organization_id;
    if (!userId || !workspaceId) throw new Error("Clerk membership event is missing the user or organization id");
    return { userId, workspaceId, role: mapClerkRole(data.role ?? data.role_name) };
}

/** Someone joined a workspace in Clerk (invitation or added directly), or their role changed. */
export async function upsertWorkspaceMember(db, { userId, workspaceId, role }) {
    await db.workspaceMember.upsert({
        where: { userId_workspaceId: { userId, workspaceId } },
        create: { userId, workspaceId, role },
        update: { role },
    });
}

/**
 * Someone was removed from a workspace in Clerk: take away their membership and their place
 * on that workspace's projects, so the API stops letting them in.
 */
export async function removeWorkspaceMember(db, { userId, workspaceId }) {
    await db.$transaction([
        db.projectMember.deleteMany({ where: { userId, project: { workspaceId } } }),
        db.workspaceMember.deleteMany({ where: { userId, workspaceId } }),
    ]);
}

/**
 * Before a user's account is deleted, hand what they own to someone else in the same workspace,
 * so the database's cascade delete only removes the user, not the team's work:
 *   - workspaces they own  -> another admin (or any other member)
 *   - projects they lead   -> the workspace owner, else another admin, else another member
 *   - tasks assigned to them -> the project's (new) lead
 * Anything with nobody else left in it is theirs alone and is deleted with them.
 */
export async function handOverUserData(db, userId) {
    const membersOf = (workspaceId) =>
        db.workspaceMember.findMany({ where: { workspaceId }, orderBy: { id: "asc" }, select: { userId: true, role: true } });

    const ownerOf = new Map();
    for (const ws of await db.workspace.findMany({ where: { ownerId: userId }, select: { id: true } })) {
        const next = pickSuccessor(await membersOf(ws.id), userId);
        if (next) {
            await db.workspace.update({ where: { id: ws.id }, data: { ownerId: next } });
            ownerOf.set(ws.id, next);
        }
    }

    for (const project of await db.project.findMany({
        where: { team_lead: userId },
        select: { id: true, workspaceId: true, workspace: { select: { ownerId: true } } },
    })) {
        const owner = ownerOf.get(project.workspaceId) ?? project.workspace?.ownerId;
        const next = pickSuccessor(await membersOf(project.workspaceId), userId, owner);
        if (!next) continue;
        await db.project.update({ where: { id: project.id }, data: { team_lead: next } });
        await db.projectMember.upsert({
            where: { userId_projectId: { userId: next, projectId: project.id } },
            create: { userId: next, projectId: project.id },
            update: {},
        });
    }

    const assigned = await db.task.findMany({
        where: { assigneeId: userId },
        select: { projectId: true, project: { select: { team_lead: true } } },
        distinct: ["projectId"],
    });
    for (const { projectId, project } of assigned) {
        if (project.team_lead !== userId) {
            await db.task.updateMany({ where: { projectId, assigneeId: userId }, data: { assigneeId: project.team_lead } });
        }
    }
}
