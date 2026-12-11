// Small, dependency-free input checks shared by the controllers.
// Every function is pure so it can be unit-tested without a database.

export const ENUMS = {
    taskStatus: ["TODO", "IN_PROGRESS", "DONE"],
    taskType: ["TASK", "BUG", "FEATURE", "IMPROVEMENT", "OTHER"],
    priority: ["LOW", "MEDIUM", "HIGH"],
    projectStatus: ["ACTIVE", "PLANNING", "COMPLETED", "ON_HOLD", "CANCELLED"],
    workspaceRole: ["ADMIN", "MEMBER"],
};

export class HttpError extends Error {
    constructor(status, message, extra = {}) {
        super(message);
        this.status = status;
        Object.assign(this, extra);
    }
}

export const badRequest = (message) => new HttpError(400, message);

const isBlank = (v) => v === undefined || v === null || v === "";

export function text(value, field, { required = false, max = 500 } = {}) {
    if (isBlank(value)) {
        if (required) throw badRequest(`${field} is required`);
        return undefined;
    }
    if (typeof value !== "string") throw badRequest(`${field} must be text`);
    const trimmed = value.trim();
    if (required && !trimmed) throw badRequest(`${field} is required`);
    if (trimmed.length > max) throw badRequest(`${field} must be at most ${max} characters`);
    return trimmed;
}

export function oneOf(value, field, allowed, { required = false } = {}) {
    if (isBlank(value)) {
        if (required) throw badRequest(`${field} is required`);
        return undefined;
    }
    if (!allowed.includes(value)) throw badRequest(`${field} must be one of ${allowed.join(", ")}`);
    return value;
}

// Returns a Date, null (explicitly cleared) or undefined (not sent).
export function date(value, field, { required = false } = {}) {
    if (value === undefined) {
        if (required) throw badRequest(`${field} is required`);
        return undefined;
    }
    if (value === null || value === "") {
        if (required) throw badRequest(`${field} is required`);
        return null;
    }
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) throw badRequest(`${field} must be a valid date`);
    return d;
}

export function intInRange(value, field, min, max) {
    if (isBlank(value)) return undefined;
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw badRequest(`${field} must be a whole number from ${min} to ${max}`);
    return n;
}

export function email(value, field = "email") {
    const v = text(value, field, { required: true, max: 254 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw badRequest(`${field} is not a valid email`);
    return v;
}

// Drops keys whose value is undefined so Prisma leaves those columns unchanged.
export const defined = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

export function dateOrder(start, end) {
    if (start && end && end < start) throw badRequest("End date cannot be before the start date");
}

// Escapes text before it is placed inside an HTML email.
export function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// Clerk sends roles such as "org:admin" / "admin"; our enum is ADMIN / MEMBER.
export function mapClerkRole(role) {
    return /admin/i.test(String(role ?? "")) ? "ADMIN" : "MEMBER";
}

/**
 * What a user may change on a task.
 * - the project lead (or a workspace admin) may edit every editable field;
 * - the assignee may only move the task's status;
 * - anyone else may change nothing.
 */
export function taskUpdateFor(body, { canManage, isAssignee }) {
    const status = oneOf(body.status, "status", ENUMS.taskStatus);
    if (!canManage) {
        if (!isAssignee) throw new HttpError(403, "Only the project lead or the assignee can update this task");
        const others = Object.keys(body).filter((k) => k !== "status" && body[k] !== undefined);
        if (others.length) throw new HttpError(403, "As the assignee you can only change the task status");
        if (!status) throw badRequest("Nothing to update");
        return { status };
    }
    const data = defined({
        title: text(body.title, "title", { max: 200 }),
        description: body.description === null ? null : text(body.description, "description", { max: 5000 }),
        status,
        type: oneOf(body.type, "type", ENUMS.taskType),
        priority: oneOf(body.priority, "priority", ENUMS.priority),
        due_date: date(body.due_date, "due_date") ?? undefined,
        assigneeId: text(body.assigneeId, "assigneeId", { max: 100 }),
    });
    if (body.title !== undefined && !data.title) throw badRequest("title cannot be empty");
    if (!Object.keys(data).length) throw badRequest("Nothing to update");
    return data;
}
