// Critical Path Method (CPM) for finish-to-start dependencies.
// Pure functions: no database, no network, so the schedule is always reproducible.
//
// tasks:        [{ id, durationDays }]
// dependencies: [{ before, after }]   "before" must finish before "after" starts
//
// Days are counted from 0 (project start). A task with ES = 3 and duration 2
// runs on days 3 and 4 and finishes at EF = 5.

const DAY_MS = 24 * 60 * 60 * 1000

export function topologicalOrder(tasks, dependencies) {
    const ids = tasks.map((t) => t.id)
    const indegree = new Map(ids.map((id) => [id, 0]))
    const next = new Map(ids.map((id) => [id, []]))
    for (const { before, after } of dependencies) {
        next.get(before).push(after)
        indegree.set(after, indegree.get(after) + 1)
    }
    // Keep the original task order among tasks that are ready at the same time.
    const queue = ids.filter((id) => indegree.get(id) === 0)
    const order = []
    while (queue.length) {
        const id = queue.shift()
        order.push(id)
        for (const n of next.get(id)) {
            indegree.set(n, indegree.get(n) - 1)
            if (indegree.get(n) === 0) queue.push(n)
        }
    }
    if (order.length !== ids.length) throw new Error('The dependencies contain a cycle')
    return order
}

/**
 * @returns {{ durationDays: number, criticalPath: string[], tasks: Array<{
 *   id, durationDays, earlyStart, earlyFinish, lateStart, lateFinish, slack, critical, level,
 *   startDate?, finishDate? }> }}
 */
export function computeSchedule(tasks, dependencies, startDate) {
    const order = topologicalOrder(tasks, dependencies)
    const byId = new Map(tasks.map((t) => [t.id, t]))
    const preds = new Map(tasks.map((t) => [t.id, []]))
    const succs = new Map(tasks.map((t) => [t.id, []]))
    for (const { before, after } of dependencies) {
        preds.get(after).push(before)
        succs.get(before).push(after)
    }

    const es = new Map()
    const ef = new Map()
    const level = new Map()
    for (const id of order) {
        const start = Math.max(0, ...preds.get(id).map((p) => ef.get(p)))
        es.set(id, start)
        ef.set(id, start + byId.get(id).durationDays)
        level.set(id, Math.max(-1, ...preds.get(id).map((p) => level.get(p))) + 1)
    }
    const projectDays = Math.max(0, ...ef.values())

    const lf = new Map()
    const ls = new Map()
    for (const id of [...order].reverse()) {
        const finish = Math.min(projectDays, ...succs.get(id).map((s) => ls.get(s)))
        lf.set(id, finish)
        ls.set(id, finish - byId.get(id).durationDays)
    }

    const base = startDate ? new Date(startDate) : null
    const dateAt = (day) => (base ? new Date(base.getTime() + day * DAY_MS).toISOString().slice(0, 10) : undefined)

    const scheduled = tasks.map((t) => {
        const slack = ls.get(t.id) - es.get(t.id)
        const row = {
            id: t.id,
            durationDays: t.durationDays,
            earlyStart: es.get(t.id),
            earlyFinish: ef.get(t.id),
            lateStart: ls.get(t.id),
            lateFinish: lf.get(t.id),
            slack,
            critical: slack === 0,
            level: level.get(t.id),
        }
        if (base) {
            row.startDate = dateAt(row.earlyStart)
            // Last working day of the task, not the day after it.
            row.finishDate = dateAt(Math.max(row.earlyStart, row.earlyFinish - 1))
        }
        return row
    })

    // One critical chain from start to finish, following zero-slack links.
    const critical = new Set(scheduled.filter((t) => t.critical).map((t) => t.id))
    const criticalPath = []
    let current = order.find((id) => critical.has(id) && es.get(id) === 0)
    while (current) {
        criticalPath.push(current)
        current = succs
            .get(current)
            .find((s) => critical.has(s) && es.get(s) === ef.get(current))
    }

    return {
        durationDays: projectDays,
        finishDate: base ? dateAt(Math.max(0, projectDays - 1)) : undefined,
        criticalPath,
        tasks: scheduled,
    }
}
