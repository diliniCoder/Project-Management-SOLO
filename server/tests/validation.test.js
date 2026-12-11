import { test } from "node:test";
import assert from "node:assert/strict";
import { taskUpdateFor, escapeHtml, mapClerkRole, text, date, intInRange, email, dateOrder } from "../lib/validation.js";
import { toResponse } from "../lib/errors.js";

test("lead can edit allowed task fields only", () => {
    const data = taskUpdateFor(
        { title: " Fix login ", status: "DONE", priority: "HIGH", projectId: "other-project", id: "x", createdAt: "2020-01-01" },
        { canManage: true, isAssignee: false },
    );
    assert.deepEqual(data, { title: "Fix login", status: "DONE", priority: "HIGH" });
});

test("assignee may change only the status", () => {
    assert.deepEqual(taskUpdateFor({ status: "IN_PROGRESS" }, { canManage: false, isAssignee: true }), { status: "IN_PROGRESS" });
    assert.throws(() => taskUpdateFor({ status: "DONE", title: "x" }, { canManage: false, isAssignee: true }), { status: 403 });
});

test("other users cannot change a task", () => {
    assert.throws(() => taskUpdateFor({ status: "DONE" }, { canManage: false, isAssignee: false }), { status: 403 });
});

test("bad enum values and empty updates are rejected", () => {
    assert.throws(() => taskUpdateFor({ status: "FINISHED" }, { canManage: true }), { status: 400 });
    assert.throws(() => taskUpdateFor({}, { canManage: true }), { status: 400 });
    assert.throws(() => taskUpdateFor({ title: "   " }, { canManage: true }), { status: 400 });
});

test("field helpers", () => {
    assert.equal(text(undefined, "x"), undefined);
    assert.throws(() => text("", "name", { required: true }), /name is required/);
    assert.throws(() => text("a".repeat(11), "name", { max: 10 }), /at most 10/);
    assert.equal(date(null, "d"), null);
    assert.throws(() => date("not a date", "d"), /valid date/);
    assert.equal(intInRange("40", "progress", 0, 100), 40);
    assert.throws(() => intInRange(140, "progress", 0, 100), /0 to 100/);
    assert.equal(email(" Dilini@Example.COM "), "dilini@example.com");
    assert.throws(() => email("not-an-email"), /valid email/);
    assert.throws(() => dateOrder(new Date("2026-02-01"), new Date("2026-01-01")), /before the start/);
});

test("HTML in task text cannot reach the email as markup", () => {
    assert.equal(escapeHtml(`<img src=x onerror="alert(1)">`), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
});

test("Clerk roles map to our enum", () => {
    assert.equal(mapClerkRole("org:admin"), "ADMIN");
    assert.equal(mapClerkRole("admin"), "ADMIN");
    assert.equal(mapClerkRole("org:member"), "MEMBER");
    assert.equal(mapClerkRole(undefined), "MEMBER");
});

test("internal errors are not leaked to the client", () => {
    const internal = toResponse(new Error("relation \"Task\" does not exist at postgres://user:pass@host"));
    assert.equal(internal.status, 500);
    assert.doesNotMatch(internal.body.message, /postgres|relation/);
    assert.deepEqual(toResponse(Object.assign(new Error("Project not found"), { status: 404 })), { status: 404, body: { message: "Project not found" } });
    assert.equal(toResponse({ code: "P2002" }).status, 409);
    assert.equal(toResponse(Object.assign(new Error("AI busy"), { status: 502 })).body.message, "AI busy");
});
