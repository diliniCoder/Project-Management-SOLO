import { test } from "node:test";
import assert from "node:assert/strict";
import { compareWbs, nextPhaseNumber } from "../planning/wbs.js";

test("a new plan starts after the highest existing phase", () => {
    assert.equal(nextPhaseNumber([]), 1);
    assert.equal(nextPhaseNumber(["1.1", "1.2", "4.3", "2.1"]), 5);
    assert.equal(nextPhaseNumber(["10.1", "9.4"]), 11);
});

test("missing or odd WBS codes are ignored", () => {
    assert.equal(nextPhaseNumber([null, undefined, "", "abc", "3.1"]), 4);
});

test("WBS codes sort by number, not as text", () => {
    const codes = ["10.1", "2.1", "1.10", "1.2", "9.3"];
    assert.deepEqual([...codes].sort(compareWbs), ["1.2", "1.10", "2.1", "9.3", "10.1"]);
});
