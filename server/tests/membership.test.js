// Membership sync with Clerk, hand-over when an account is deleted, and the AI plan limit.
import { test } from "node:test";
import assert from "node:assert/strict";
import { handOverUserData, membershipFromClerk, pickSuccessor, removeWorkspaceMember } from "../lib/membership.js";
import { GENERATIONS_PER_HOUR, allowGeneration } from "../lib/rateLimit.js";

test("pickSuccessor prefers the given person, then an admin, then anyone else", () => {
    const members = [{ userId: "a", role: "MEMBER" }, { userId: "b", role: "ADMIN" }, { userId: "gone", role: "ADMIN" }];
    assert.equal(pickSuccessor(members, "gone"), "b");
    assert.equal(pickSuccessor(members, "gone", "a"), "a");
    assert.equal(pickSuccessor(members, "gone", "gone"), "b");
    assert.equal(pickSuccessor([{ userId: "gone", role: "ADMIN" }], "gone"), null);
});

test("membershipFromClerk reads Clerk's membership payload", () => {
    const m = membershipFromClerk({ role: "org:admin", organization: { id: "org_1" }, public_user_data: { user_id: "user_1" } });
    assert.deepEqual(m, { userId: "user_1", workspaceId: "org_1", role: "ADMIN" });
    assert.throws(() => membershipFromClerk({ role: "org:member" }));
});

test("removing a member deletes their workspace and project memberships", async () => {
    const calls = [];
    const db = {
        $transaction: async (ops) => Promise.all(ops),
        projectMember: { deleteMany: async (q) => calls.push(["projectMember", q.where]) },
        workspaceMember: { deleteMany: async (q) => calls.push(["workspaceMember", q.where]) },
    };
    await removeWorkspaceMember(db, { userId: "u1", workspaceId: "w1" });
    assert.deepEqual(calls, [
        ["projectMember", { userId: "u1", project: { workspaceId: "w1" } }],
        ["workspaceMember", { userId: "u1", workspaceId: "w1" }],
    ]);
});

function fakeDb() {
    const state = {
        members: [
            { workspaceId: "w1", userId: "gone", role: "ADMIN" },
            { workspaceId: "w1", userId: "dev", role: "MEMBER" },
            { workspaceId: "w1", userId: "admin2", role: "ADMIN" },
            { workspaceId: "w2", userId: "gone", role: "ADMIN" },
        ],
        workspaces: [{ id: "w1", ownerId: "gone" }, { id: "w2", ownerId: "gone" }],
        projects: [{ id: "p1", workspaceId: "w1", team_lead: "gone" }, { id: "p2", workspaceId: "w2", team_lead: "gone" }],
        projectMembers: [],
        tasks: [{ id: "t1", projectId: "p1", assigneeId: "gone" }, { id: "t2", projectId: "p2", assigneeId: "gone" }],
    };
    const db = {
        state,
        workspaceMember: { findMany: async ({ where }) => state.members.filter((m) => m.workspaceId === where.workspaceId) },
        workspace: {
            findMany: async ({ where }) => state.workspaces.filter((w) => w.ownerId === where.ownerId),
            update: async ({ where, data }) => Object.assign(state.workspaces.find((w) => w.id === where.id), data),
        },
        project: {
            findMany: async ({ where }) => state.projects.filter((p) => p.team_lead === where.team_lead)
                .map((p) => ({ ...p, workspace: { ownerId: state.workspaces.find((w) => w.id === p.workspaceId).ownerId } })),
            update: async ({ where, data }) => Object.assign(state.projects.find((p) => p.id === where.id), data),
        },
        projectMember: { upsert: async ({ create }) => state.projectMembers.push(create) },
        task: {
            findMany: async ({ where }) => state.tasks.filter((t) => t.assigneeId === where.assigneeId)
                .map((t) => ({ projectId: t.projectId, project: { team_lead: state.projects.find((p) => p.id === t.projectId).team_lead } })),
            updateMany: async ({ where, data }) => state.tasks
                .filter((t) => t.projectId === where.projectId && t.assigneeId === where.assigneeId)
                .forEach((t) => Object.assign(t, data)),
        },
    };
    return db;
}

test("deleting an account hands the team's work to a teammate", async () => {
    const db = fakeDb();
    await handOverUserData(db, "gone");
    const { workspaces, projects, tasks, projectMembers } = db.state;
    assert.equal(workspaces.find((w) => w.id === "w1").ownerId, "admin2");
    assert.equal(projects.find((p) => p.id === "p1").team_lead, "admin2");
    assert.deepEqual(projectMembers, [{ userId: "admin2", projectId: "p1" }]);
    assert.equal(tasks.find((t) => t.id === "t1").assigneeId, "admin2");
    // w2 had nobody else in it, so it stays theirs and goes with them.
    assert.equal(workspaces.find((w) => w.id === "w2").ownerId, "gone");
    assert.equal(tasks.find((t) => t.id === "t2").assigneeId, "gone");
});

test("the AI plan limit is counted in the database", async () => {
    let rows = 0;
    const db = { planGeneration: {
        count: async () => rows,
        create: async () => { rows += 1; },
        deleteMany: async () => ({ count: 0 }),
    } };
    for (let i = 0; i < GENERATIONS_PER_HOUR; i++) assert.equal(await allowGeneration(db, "u1"), true);
    assert.equal(await allowGeneration(db, "u1"), false);
});

test("the AI plan limit still works before the new table exists", async () => {
    const missing = Object.assign(new Error("table does not exist"), { code: "P2021" });
    const db = { planGeneration: { count: async () => { throw missing; } } };
    for (let i = 0; i < GENERATIONS_PER_HOUR; i++) assert.equal(await allowGeneration(db, "u-mem", 1000), true);
    assert.equal(await allowGeneration(db, "u-mem", 1000), false);
});
