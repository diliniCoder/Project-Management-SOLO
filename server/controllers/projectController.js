import prisma from "../config/prisma.js";
import { currentUserId, findUserByEmail, projectAccess, workspaceRole } from "../lib/access.js";
import { ENUMS, HttpError, date, dateOrder, defined, email as emailField, intInRange, oneOf, text } from "../lib/validation.js";

const publicUser = { select: { id: true, name: true, email: true, image: true } };
const projectInclude = {
    members: { include: { user: publicUser } },
    tasks: { include: { assignee: publicUser, comments: { include: { user: publicUser } } } },
    owner: publicUser,
};

// POST /api/projects  - workspace admins create projects
export const createProject = async (req, res) => {
    const userId = await currentUserId(req);
    const b = req.body;
    const workspaceId = text(b.workspaceId, "workspaceId", { required: true, max: 100 });

    if ((await workspaceRole(workspaceId, userId)) !== "ADMIN") {
        throw new HttpError(403, "Only workspace admins can create projects");
    }

    const start = date(b.start_date, "start_date");
    const end = date(b.end_date, "end_date");
    dateOrder(start, end);
    const data = defined({
        name: text(b.name, "name", { required: true, max: 120 }),
        description: text(b.description, "description", { max: 4000 }),
        status: oneOf(b.status, "status", ENUMS.projectStatus),
        priority: oneOf(b.priority, "priority", ENUMS.priority),
        progress: intInRange(b.progress, "progress", 0, 100),
        start_date: start ?? undefined,
        end_date: end ?? undefined,
    });

    // The lead and the members must already belong to this workspace.
    const workspaceMembers = await prisma.workspaceMember.findMany({
        where: { workspaceId },
        include: { user: { select: { id: true, email: true } } },
    });
    const byEmail = new Map(workspaceMembers.map((m) => [m.user.email.toLowerCase(), m.user.id]));
    const leadId = byEmail.get(emailField(b.team_lead, "team_lead"));
    if (!leadId) throw new HttpError(400, "The team lead must be a member of this workspace");

    const memberIds = new Set([leadId]);
    for (const e of Array.isArray(b.team_members) ? b.team_members : []) {
        const id = typeof e === "string" ? byEmail.get(e.trim().toLowerCase()) : undefined;
        if (id) memberIds.add(id);
    }

    const project = await prisma.project.create({
        data: {
            ...data,
            workspaceId,
            team_lead: leadId,
            members: { create: [...memberIds].map((id) => ({ userId: id })) },
        },
        include: projectInclude,
    });
    res.status(201).json({ project, message: "Project created successfully" });
};

// PUT /api/projects  { id, ...fields }  - project lead or workspace admin
export const updateProject = async (req, res) => {
    const userId = await currentUserId(req);
    const b = req.body;
    const { project, canManage } = await projectAccess(text(b.id, "id", { required: true, max: 100 }), userId);
    if (!canManage) throw new HttpError(403, "Only the project lead or a workspace admin can update this project");

    const start = date(b.start_date, "start_date");
    const end = date(b.end_date, "end_date");
    dateOrder(start === undefined ? project.start_date : start, end === undefined ? project.end_date : end);

    // workspaceId and team_lead are deliberately not editable here.
    const updated = await prisma.project.update({
        where: { id: project.id },
        data: defined({
            name: b.name === undefined ? undefined : text(b.name, "name", { required: true, max: 120 }),
            description: b.description === null ? null : text(b.description, "description", { max: 4000 }),
            status: oneOf(b.status, "status", ENUMS.projectStatus),
            priority: oneOf(b.priority, "priority", ENUMS.priority),
            progress: intInRange(b.progress, "progress", 0, 100),
            start_date: start,
            end_date: end,
        }),
    });
    res.json({ project: updated, message: "Project updated successfully" });
};

// POST /api/projects/:projectId/addMember  { email }  - project lead or workspace admin
export const addMemberToProject = async (req, res) => {
    const userId = await currentUserId(req);
    const { project, canManage } = await projectAccess(req.params.projectId, userId);
    if (!canManage) throw new HttpError(403, "Only the project lead or a workspace admin can add members");

    const user = await findUserByEmail(emailField(req.body.email));
    if (!user || !(await workspaceRole(project.workspaceId, user.id))) {
        throw new HttpError(400, "Invite this person to the workspace first, then add them to the project");
    }
    if (project.members.some((m) => m.userId === user.id)) throw new HttpError(409, "User is already a member");

    const member = await prisma.projectMember.create({
        data: { userId: user.id, projectId: project.id },
        include: { user: publicUser },
    });
    res.status(201).json({ member, message: "Member added successfully" });
};
