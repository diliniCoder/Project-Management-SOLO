// Authorization rules, tested against an in-memory fake of the Prisma client.
// Run with: node --experimental-test-module-mocks --test tests/
import { test, mock, beforeEach } from "node:test";
import assert from "node:assert/strict";

const db = {};
function reset() {
    db.workspaceMembers = [
        { userId: "admin", workspaceId: "w1", role: "ADMIN" },
        { userId: "lead", workspaceId: "w1", role: "MEMBER" },
        { userId: "dev", workspaceId: "w1", role: "MEMBER" },
        { userId: "outsider", workspaceId: "w2", role: "ADMIN" },
    ];
    db.projects = [
        { id: "p1", workspaceId: "w1", team_lead: "lead", members: [{ userId: "lead" }, { userId: "dev" }] },
        { id: "p2", workspaceId: "w2", team_lead: "outsider", members: [{ userId: "outsider" }] },
    ];
    db.tasks = [
        { id: "t1", projectId: "p1", assigneeId: "dev", title: "Mine" },
        { id: "t2", projectId: "p2", assigneeId: "outsider", title: "Someone else's" },
    ];
    db.deleted = [];
    db.updates = [];
}

const fakePrisma = {
    workspaceMember: {
        findUnique: async ({ where: { userId_workspaceId: k } }) =>
            db.workspaceMembers.find((m) => m.userId === k.userId && m.workspaceId === k.workspaceId) ?? null,
    },
    project: { findUnique: async ({ where }) => structuredClone(db.projects.find((p) => p.id === where.id) ?? null) },
    task: {
        findUnique: async ({ where }) => structuredClone(db.tasks.find((t) => t.id === where.id) ?? null),
        findMany: async ({ where }) => db.tasks.filter((t) => where.id.in.includes(t.id)),
        update: async ({ where, data }) => { db.updates.push({ id: where.id, data }); return { id: where.id, ...data }; },
        deleteMany: async ({ where }) => { db.deleted.push(...where.id.in); return { count: where.id.in.length }; },
    },
    comment: { findMany: async () => [{ id: "c1" }] },
};

mock.module("../config/prisma.js", { defaultExport: fakePrisma, namedExports: { prisma: fakePrisma } });
mock.module("../inngest/index.js", { namedExports: { inngest: { send: async () => {} } } });

const { deleteTask, updateTask } = await import("../controllers/taskController.js");
const { getTaskComments } = await import("../controllers/commentController.js");
const { updateProject } = await import("../controllers/projectController.js");

const req = (userId, { body = {}, params = {} } = {}) => ({ auth: async () => ({ userId }), body, params });
function res() {
    const r = { statusCode: 200 };
    r.status = (c) => { r.statusCode = c; return r; };
    r.json = (b) => { r.body = b; return r; };
    return r;
}

beforeEach(reset);

test("cannot delete another workspace's task by mixing it with your own", async () => {
    await assert.rejects(deleteTask(req("lead", { body: { taskIds: ["t1", "t2"] } }), res()), { status: 404 });
    assert.deepEqual(db.deleted, []);
});

test("project lead can delete their own tasks", async () => {
    const r = res();
    await deleteTask(req("lead", { body: { taskIds: ["t1"] } }), r);
    assert.deepEqual(db.deleted, ["t1"]);
});

test("a plain member cannot delete tasks", async () => {
    await assert.rejects(deleteTask(req("dev", { body: { taskIds: ["t1"] } }), res()), { status: 403 });
});

test("lead cannot move a task to another project through the update body", async () => {
    await updateTask(req("lead", { params: { id: "t1" }, body: { title: "Renamed", projectId: "p2" } }), res());
    assert.deepEqual(db.updates[0].data, { title: "Renamed" });
});

test("assignee can change status but nothing else", async () => {
    await updateTask(req("dev", { params: { id: "t1" }, body: { status: "DONE" } }), res());
    assert.deepEqual(db.updates[0].data, { status: "DONE" });
    await assert.rejects(updateTask(req("dev", { params: { id: "t1" }, body: { title: "x" } }), res()), { status: 403 });
});

test("users outside the workspace cannot read a task's comments", async () => {
    await assert.rejects(getTaskComments(req("outsider", { params: { taskId: "t1" } }), res()), { status: 404 });
    const r = res();
    await getTaskComments(req("dev", { params: { taskId: "t1" } }), r);
    assert.equal(r.body.comments.length, 1);
});

test("a workspace admin of another workspace cannot update this project", async () => {
    await assert.rejects(updateProject(req("outsider", { body: { id: "p1", workspaceId: "w2", name: "Hacked" } }), res()), { status: 404 });
});

test("a plain member cannot update the project", async () => {
    await assert.rejects(updateProject(req("dev", { body: { id: "p1", name: "x" } }), res()), { status: 403 });
});
