import prisma from "../config/prisma.js";
import { currentUserId, findUserByEmail, workspaceRole } from "../lib/access.js";
import { ENUMS, HttpError, email as emailField, oneOf, text } from "../lib/validation.js";

// Only the fields the client shows; never the whole user row.
const publicUser = { select: { id: true, name: true, email: true, image: true } };

// GET /api/workspaces  - every workspace the user belongs to, with projects and tasks
export const getUserWorkspaces = async (req, res) => {
    const userId = await currentUserId(req);
    const workspaces = await prisma.workspace.findMany({
        where: { members: { some: { userId } } },
        orderBy: { createdAt: "asc" },
        include: {
            members: { include: { user: publicUser } },
            owner: publicUser,
            projects: {
                orderBy: { createdAt: "desc" },
                include: {
                    members: { include: { user: publicUser } },
                    tasks: {
                        orderBy: [{ due_date: "asc" }],
                        include: { assignee: publicUser, comments: { include: { user: publicUser } } },
                    },
                },
            },
        },
    });
    res.json({ workspaces });
};

// POST /api/workspaces/add-member  { email, role, workspaceId, message }  - workspace admins only
export const addMember = async (req, res) => {
    const userId = await currentUserId(req);
    const workspaceId = text(req.body.workspaceId, "workspaceId", { required: true, max: 100 });
    const role = oneOf(req.body.role, "role", ENUMS.workspaceRole, { required: true });
    const email = emailField(req.body.email);
    const message = text(req.body.message, "message", { max: 500 }) ?? "";

    if ((await workspaceRole(workspaceId, userId)) !== "ADMIN") {
        throw new HttpError(403, "Only workspace admins can add members");
    }

    const user = await findUserByEmail(email);
    if (!user) throw new HttpError(404, "No registered user has that email. Ask them to sign up first.");

    const existing = await workspaceRole(workspaceId, user.id);
    if (existing) throw new HttpError(409, "User is already a member");

    const member = await prisma.workspaceMember.create({ data: { userId: user.id, workspaceId, role, message } });
    res.status(201).json({ member, message: "Member added successfully" });
};
