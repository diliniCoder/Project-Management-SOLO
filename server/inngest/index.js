import { Inngest } from "inngest";
import { prisma } from "../config/prisma.js";
import sendEmail from "../config/nodemailer.js";
import { escapeHtml, mapClerkRole } from "../lib/validation.js";
import { handOverUserData, membershipFromClerk, removeWorkspaceMember, upsertWorkspaceMember } from "../lib/membership.js";

export const inngest = new Inngest({ id: "project-management" });

// Inngest may deliver an event more than once, so every sync below is idempotent (upsert).

function userFields(data) {
  const email = data.email_addresses?.find((e) => e.id === data.primary_email_address_id)?.email_address
    ?? data.email_addresses?.[0]?.email_address
    ?? "";
  const name = [data.first_name, data.last_name].filter(Boolean).join(" ");
  return { email, name: name || data.username || email.split("@")[0] || "", image: data.image_url || "" };
}

const syncUserCreation = inngest.createFunction(
  { id: "sync-user-from-clerk", triggers: { event: "clerk/user.created" } },
  async ({ event }) => {
    const fields = userFields(event.data);
    await prisma.user.upsert({ where: { id: event.data.id }, create: { id: event.data.id, ...fields }, update: fields });
  }
);

const syncUserUpdation = inngest.createFunction(
  { id: "update-user-from-clerk", triggers: { event: "clerk/user.updated" } },
  async ({ event }) => {
    const fields = userFields(event.data);
    await prisma.user.upsert({ where: { id: event.data.id }, create: { id: event.data.id, ...fields }, update: fields });
  }
);

const syncUserDeletion = inngest.createFunction(
  { id: "delete-user-with-clerk", triggers: { event: "clerk/user.deleted" } },
  async ({ event, step }) => {
    // Hand their workspaces, projects and tasks to teammates first, so the team keeps its work.
    await step.run("hand-over-work", () => handOverUserData(prisma, event.data.id));
    await step.run("delete-user", () => prisma.user.deleteMany({ where: { id: event.data.id } }));
  }
);

const syncWorkspaceCreation = inngest.createFunction(
  { id: "sync-workspace-from-clerk", triggers: { event: "clerk/organization.created" } },
  async ({ event }) => {
    const { data } = event;
    const fields = { name: data.name, slug: data.slug, image_url: data.image_url || "" };
    // If the creator's user row is not synced yet this throws and Inngest retries later.
    await prisma.$transaction([
      prisma.workspace.upsert({
        where: { id: data.id },
        create: { id: data.id, ownerId: data.created_by, ...fields },
        update: fields,
      }),
      prisma.workspaceMember.upsert({
        where: { userId_workspaceId: { userId: data.created_by, workspaceId: data.id } },
        create: { userId: data.created_by, workspaceId: data.id, role: "ADMIN" },
        update: { role: "ADMIN" },
      }),
    ]);
  }
);

const syncWorkspaceUpdation = inngest.createFunction(
  { id: "update-workspace-from-clerk", triggers: { event: "clerk/organization.updated" } },
  async ({ event }) => {
    const { data } = event;
    await prisma.workspace.updateMany({
      where: { id: data.id },
      data: { name: data.name, slug: data.slug, image_url: data.image_url || "" },
    });
  }
);

const syncWorkspaceDeletion = inngest.createFunction(
  { id: "delete-workspace-from-clerk", triggers: { event: "clerk/organization.deleted" } },
  async ({ event }) => {
    await prisma.workspace.deleteMany({ where: { id: event.data.id } });
  }
);

const syncWorkspaceMemberCreation = inngest.createFunction(
  { id: "sync-workspace-member-from-clerk", triggers: { event: "clerk/organizationInvitation.accepted" } },
  async ({ event }) => {
    const { data } = event;
    const role = mapClerkRole(data.role_name ?? data.role);
    await prisma.workspaceMember.upsert({
      where: { userId_workspaceId: { userId: data.user_id, workspaceId: data.organization_id } },
      create: { userId: data.user_id, workspaceId: data.organization_id, role },
      update: { role },
    });
  }
);

// Members added straight from Clerk (not only by invitation) and role changes.
const syncWorkspaceMembershipUpsert = inngest.createFunction(
  {
    id: "sync-workspace-membership-from-clerk",
    triggers: [{ event: "clerk/organizationMembership.created" }, { event: "clerk/organizationMembership.updated" }],
  },
  async ({ event }) => {
    await upsertWorkspaceMember(prisma, membershipFromClerk(event.data));
  }
);

// Removed from a workspace in Clerk: they lose access in PlanWise too.
const syncWorkspaceMembershipDeletion = inngest.createFunction(
  { id: "remove-workspace-member-with-clerk", triggers: { event: "clerk/organizationMembership.deleted" } },
  async ({ event }) => {
    await removeWorkspaceMember(prisma, membershipFromClerk(event.data));
  }
);

function taskEmail(task, intro) {
  // Link only to our own site (never to a URL taken from the request).
  const base = (process.env.CLIENT_URL || "").replace(/\/$/, "");
  const link = base ? `${base}/taskDetails?projectId=${encodeURIComponent(task.projectId)}&taskId=${encodeURIComponent(task.id)}` : "";
  return `
    <div style="max-width: 600px; font-family: sans-serif;">
      <h2>Hi ${escapeHtml(task.assignee.name)},</h2>
      <p style="font-size: 16px;">${escapeHtml(intro)}</p>
      <p style="font-size: 18px; font-weight: bold; color: #007bff; margin: 8px 0;">${escapeHtml(task.title)}</p>
      <div style="border: 1px solid #ddd; padding: 12px 16px; border-radius: 6px; margin-bottom: 30px;">
        <p style="margin: 6px 0;"><strong>Project:</strong> ${escapeHtml(task.project.name)}</p>
        <p style="margin: 6px 0;"><strong>Description:</strong> ${escapeHtml(task.description ?? "")}</p>
        <p style="margin: 6px 0;"><strong>Due date:</strong> ${escapeHtml(new Date(task.due_date).toDateString())}</p>
      </div>
      ${link ? `<a href="${escapeHtml(link)}" style="background-color: #007bff; padding: 12px 24px; border-radius: 5px; color: #fff; font-weight: 600; text-decoration: none;">View task</a>` : ""}
      <p style="margin-top: 20px; font-size: 14px; color: #6c757d;">Please review it and finish it before the due date.</p>
    </div>`;
}

const loadTask = (taskId) =>
  prisma.task.findUnique({ where: { id: taskId }, include: { assignee: true, project: true } });

const sendTaskAssignmentEmail = inngest.createFunction(
  { id: "send-task-assignment-mail", triggers: { event: "app/task.assigned" } },
  async ({ event, step }) => {
    const { taskId } = event.data;

    const due = await step.run("send-assignment-email", async () => {
      const task = await loadTask(taskId);
      if (!task?.assignee?.email) return null;
      await sendEmail(task.assignee.email, `New task in ${task.project.name}`, taskEmail(task, "You've been given a new task:"));
      return task.due_date;
    });
    if (!due) return;

    const dueDate = new Date(due);
    if (dueDate <= new Date() || dueDate.toDateString() === new Date().toDateString()) return;

    await step.sleepUntil("wait-for-the-due-date", dueDate);

    await step.run("send-reminder-if-not-done", async () => {
      const task = await loadTask(taskId);
      if (!task?.assignee?.email || task.status === "DONE") return;
      await sendEmail(task.assignee.email, `Reminder: task due in ${task.project.name}`, taskEmail(task, "This task is due today:"));
    });
  }
);

export const functions = [
  syncUserCreation,
  syncUserDeletion,
  syncUserUpdation,
  syncWorkspaceCreation,
  syncWorkspaceUpdation,
  syncWorkspaceDeletion,
  syncWorkspaceMemberCreation,
  syncWorkspaceMembershipUpsert,
  syncWorkspaceMembershipDeletion,
  sendTaskAssignmentEmail,
];
