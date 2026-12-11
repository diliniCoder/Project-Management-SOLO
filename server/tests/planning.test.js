import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeSchedule, topologicalOrder } from '../planning/cpm.js'
import { validatePlan, findCycle } from '../planning/validate.js'

// A(3) -> B(2) -> D(1), A -> C(4) -> D, B -> E(2)
const tasks = [
    { id: 'A', durationDays: 3 }, { id: 'B', durationDays: 2 }, { id: 'C', durationDays: 4 },
    { id: 'D', durationDays: 1 }, { id: 'E', durationDays: 2 },
]
const deps = [
    { before: 'A', after: 'B' }, { before: 'A', after: 'C' }, { before: 'B', after: 'D' },
    { before: 'C', after: 'D' }, { before: 'B', after: 'E' },
]

test('CPM forward and backward pass', () => {
    const s = computeSchedule(tasks, deps, '2026-12-07')
    const by = Object.fromEntries(s.tasks.map((t) => [t.id, t]))
    assert.equal(s.durationDays, 8)
    assert.deepEqual([by.A.earlyStart, by.B.earlyStart, by.C.earlyStart, by.D.earlyStart, by.E.earlyStart], [0, 3, 3, 7, 5])
    assert.deepEqual([by.A.slack, by.B.slack, by.C.slack, by.D.slack, by.E.slack], [0, 1, 0, 0, 1])
    assert.deepEqual(s.criticalPath, ['A', 'C', 'D'])
    assert.equal(by.A.startDate, '2026-12-07')
    assert.equal(by.A.finishDate, '2026-12-09')
    assert.equal(by.D.startDate, '2026-12-14')
    assert.equal(s.finishDate, '2026-12-14')
    assert.deepEqual([by.A.level, by.B.level, by.C.level, by.D.level, by.E.level], [0, 1, 1, 2, 2])
})

test('independent tasks run in parallel and all are critical only if longest', () => {
    const s = computeSchedule([{ id: 'X', durationDays: 5 }, { id: 'Y', durationDays: 2 }], [])
    assert.equal(s.durationDays, 5)
    assert.equal(s.tasks.find((t) => t.id === 'Y').slack, 3)
    assert.deepEqual(s.criticalPath, ['X'])
})

test('cycles are rejected', () => {
    assert.throws(() => topologicalOrder(tasks, [...deps, { before: 'D', after: 'A' }]), /cycle/)
    assert.deepEqual(findCycle(['A', 'B', 'C'], [{ before: 'A', after: 'B' }, { before: 'B', after: 'C' }, { before: 'C', after: 'A' }]), ['A', 'B', 'C', 'A'])
})

test('validation cleans input and explains problems', () => {
    const good = validatePlan({
        tasks: [{ id: 'T1', title: '  Gather   requirements ', durationDays: 3, phase: 'Analysis' }, { id: 'T2', title: 'Design', durationDays: 2 }],
        dependencies: [{ before: 'T1', after: 'T2' }, { before: 'T1', after: 'T2' }],
    })
    assert.equal(good.ok, true)
    assert.equal(good.plan.tasks[0].title, 'Gather requirements')
    assert.equal(good.plan.tasks[1].phase, 'General')
    assert.equal(good.plan.dependencies.length, 1)

    const bad = validatePlan({
        tasks: [{ id: 'T1', title: '', durationDays: 0 }, { id: 'T1', title: 'Dup', durationDays: 2.5 }, { id: 'T3', title: 'X', durationDays: 1 }],
        dependencies: [{ before: 'T1', after: 'T9' }, { before: 'T3', after: 'T3' }],
    })
    assert.equal(bad.ok, false)
    const text = bad.errors.join(' | ')
    assert.match(text, /used more than once/)
    assert.match(text, /has no title/)
    assert.match(text, /whole-number duration/)
    assert.match(text, /does not exist/)
    assert.match(text, /cannot depend on itself/)

    const loop = validatePlan({ tasks: [{ id: 'A', title: 'a', durationDays: 1 }, { id: 'B', title: 'b', durationDays: 1 }], dependencies: [{ before: 'A', after: 'B' }, { before: 'B', after: 'A' }] })
    assert.match(loop.errors.join(), /loop: A -> B -> A/)
    assert.equal(validatePlan(null).ok, false)
    assert.equal(validatePlan({ tasks: [] }).ok, false)
})
