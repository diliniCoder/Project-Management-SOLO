import { Inngest } from "inngest";
import { prisma } from "../config/prisma.js";
import sendEmail from "../config/nodemailer.js";

export const inngest = new Inngest({ id: "project-management" });

const syncUserCreation = inngest.createFunction(
  { id: "sync-user-from-clerk", triggers: { event: "clerk/user.created" } },
  async ({ event }) => {
    const { data } = event;
    const email = data.email_addresses?.[0]?.email_address ?? "";
    const name = [data.first_name, data.last_name].filter(Boolean).join(" ");

    await prisma.user.create({
      data: {
        id: data.id,
        email,
        name: name || data.username || "",
        image: data.image_url || "",
      },
    });
  }
);

const syncUserDeletion = inngest.createFunction(
  { id: "delete-user-with-clerk", triggers: { event: "clerk/user.deleted" } },
  async ({ event }) => {
    const { data } = event;

    await prisma.user.delete({ where: { id: data.id } }).catch(() => {});
  }
);

const syncUserUpdation = inngest.createFunction(
  { id: "update-user-from-clerk", triggers: { event: "clerk/user.updated" } },
  async ({ event }) => {
    const { data } = event;
    const email = data.email_addresses?.[0]?.email_address ?? "";
    const name = [data.first_name, data.last_name].filter(Boolean).join(" ");

    await prisma.user.update({
      where: { id: data.id },
      data: {
        email,
        name: name || data.username || "",
        image: data.image_url || "",
      },
    });
  }
);

const syncWorkspaceCreation = inngest.createFunction(
  { id: "sync-workspace-from-clerk", triggers: { event: "clerk/organization.created" } },
  async ({ event }) => {
    const { data } = event;

    await prisma.workspace.create({
      data: {
        id: data.id,
        name: data.name,
        slug: data.slug,
        ownerId: data.created_by,
        image_url: data.image_url || "",
      },
    });

    await prisma.workspaceMember.create({
      data: {
        userId: data.created_by,
        workspaceId: data.id,
        role: "ADMIN",
      },
    });
  }
);

const syncWorkspaceUpdation = inngest.createFunction(
  { id: "update-workspace-from-clerk", triggers: { event: "clerk/organization.updated" } },
  async ({ event }) => {
    const { data } = event;

    await prisma.workspace.update({
      where: { id: data.id },
      data: {
        name: data.name,
        slug: data.slug,
        image_url: data.image_url || "",
      },
    });
  }
);

const syncWorkspaceDeletion = inngest.createFunction(
  { id: "delete-workspace-from-clerk", triggers: { event: "clerk/organization.deleted" } },
  async ({ event }) => {
    const { data } = event;

    await prisma.workspace.delete({ where: { id: data.id } }).catch(() => {});
  }
);

const syncWorkspaceMemberCreation = inngest.createFunction(
  { id: "sync-workspace-member-from-clerk", triggers: { event: "clerk/organizationInvitation.accepted" } },
  async ({ event }) => {
    const { data } = event;

    await prisma.workspaceMember.create({
      data: {
        userId: data.user_id,
        workspaceId: data.organization_id,
        role: String(data.role_name ?? "MEMBER").toUpperCase(),
      },
    });
  }
);

const sendTaskAssignmentEmail = inngest.createFunction(
  { id: "send-task-assignment-mail", triggers: { event: "app/task.assigned" } },
  async ({ event, step }) => {
    const { taskId, origin } = event.data;

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: { assignee: true, project: true },
    });

    if (!task) return;

    const subject = `New task assignment in ${task.project.name}`;
    const body = `
      <div style="max-width: 600px;">
        <h2>Hi ${task.assignee.name},</h2>
        <p style="font-size: 16px;">You've been assigned a new task:</p>
        <p style="font-size: 18px; font-weight: bold; color: #007bff; margin: 8px 0;">${task.title}</p>

        <div style="border: 1px solid #ddd; padding: 12px 16px; border-radius: 6px; margin-bottom: 30px;">
          <p style="margin: 6px 0;"><strong>Description:</strong> ${task.description ?? ""}</p>
          <p style="margin: 6px 0;"><strong>Due Date:</strong> ${new Date(task.due_date).toLocaleDateString()}</p>
        </div>

        <a href="${origin}" style="background-color: #007bff; padding: 12px 24px; border-radius: 5px; color: #fff; font-weight: 600; font-size: 16px; text-decoration: none;">
          View Task
        </a>

        <p style="margin-top: 20px; font-size: 14px; color: #6c757d;">Please make sure to review and complete it before the due date.</p>
      </div>
    `;

    await sendEmail(task.assignee.email, subject, body);

    const dueDate = new Date(task.due_date);
    const isToday = dueDate.toDateString() === new Date().toDateString();

    if (isToday) return;

    await step.sleepUntil("wait-for-the-due-date", dueDate);

    await step.run("check-if-task-is-completed", async () => {
      const updatedTask = await prisma.task.findUnique({
        where: { id: taskId },
        include: { assignee: true, project: true },
      });

      if (!updatedTask || updatedTask.status === "DONE") return;

      const reminderBody = `
        <div style="max-width: 600px;">
          <h2>Hi ${updatedTask.assignee.name},</h2>
          <p style="font-size: 16px;">You have a task due in ${updatedTask.project.name}:</p>
          <p style="font-size: 18px; font-weight: bold; color: #007bff; margin: 8px 0;">${updatedTask.title}</p>

          <div style="border: 1px solid #ddd; padding: 12px 16px; border-radius: 6px; margin-bottom: 30px;">
            <p style="margin: 6px 0;"><strong>Description:</strong> ${updatedTask.description ?? ""}</p>
            <p style="margin: 6px 0;"><strong>Due Date:</strong> ${new Date(updatedTask.due_date).toLocaleDateString()}</p>
          </div>

          <a href="${origin}" style="background-color: #007bff; padding: 12px 24px; border-radius: 5px; color: #fff; font-weight: 600; font-size: 16px; text-decoration: none;">
            View Task
          </a>
          <p style="margin-top: 20px; font-size: 14px; color: #6c757d;">Please make sure to review and complete it before the due date.</p>
        </div>
      `;

      await sendEmail(updatedTask.assignee.email, `Reminder for ${updatedTask.project.name}`, reminderBody);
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
  sendTaskAssignmentEmail,
];