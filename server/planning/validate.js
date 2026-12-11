// Checks a plan (from the LLM or edited by a person) before anything is scheduled
// or saved. Returns cleaned data plus a list of plain-language errors that can be
// sent back to the LLM as feedback, or shown to the user.

export const LIMITS = { maxTasks: 60, maxDuration: 90, maxTitle: 120, maxDescription: 500, maxPhase: 60 }

const clean = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '')

export function validatePlan(input) {
    const errors = []
    if (!input || typeof input !== 'object') return { ok: false, errors: ['The plan must be a JSON object.'] }
    const rawTasks = Array.isArray(input.tasks) ? input.tasks : null
    const rawDeps = Array.isArray(input.dependencies) ? input.dependencies : []
    if (!rawTasks || rawTasks.length === 0) return { ok: false, errors: ['The plan has no tasks.'] }
    if (rawTasks.length > LIMITS.maxTasks) errors.push(`The plan has ${rawTasks.length} tasks; the limit is ${LIMITS.maxTasks}.`)

    const tasks = []
    const seen = new Set()
    rawTasks.slice(0, LIMITS.maxTasks).forEach((t, i) => {
        const id = clean(t?.id, 20) || `T${i + 1}`
        const title = clean(t?.title, LIMITS.maxTitle)
        const durationDays = Number(t?.durationDays)
        if (seen.has(id)) errors.push(`Task id ${id} is used more than once.`)
        seen.add(id)
        if (!title) errors.push(`Task ${id} has no title.`)
        if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > LIMITS.maxDuration) {
            errors.push(`Task ${id} needs a whole-number duration from 1 to ${LIMITS.maxDuration} days.`)
        }
        tasks.push({
            id,
            title,
            description: clean(t?.description, LIMITS.maxDescription),
            phase: clean(t?.phase, LIMITS.maxPhase) || 'General',
            durationDays: Number.isInteger(durationDays) ? Math.min(Math.max(durationDays, 1), LIMITS.maxDuration) : 1,
        })
    })

    const dependencies = []
    const pairs = new Set()
    for (const d of rawDeps) {
        const before = clean(d?.before, 20)
        const after = clean(d?.after, 20)
        if (!seen.has(before) || !seen.has(after)) {
            errors.push(`Dependency ${before || '?'} -> ${after || '?'} refers to a task that does not exist.`)
            continue
        }
        if (before === after) {
            errors.push(`Task ${before} cannot depend on itself.`)
            continue
        }
        const key = `${before}>${after}`
        if (pairs.has(key)) continue // silently drop exact duplicates
        pairs.add(key)
        dependencies.push({ before, after })
    }

    const cycle = findCycle(tasks.map((t) => t.id), dependencies)
    if (cycle) errors.push(`The dependencies form a loop: ${cycle.join(' -> ')}. Remove one of these links.`)

    return { ok: errors.length === 0, errors, plan: { tasks, dependencies } }
}

export function findCycle(ids, dependencies) {
    const next = new Map(ids.map((id) => [id, []]))
    for (const { before, after } of dependencies) next.get(before)?.push(after)
    const state = new Map() // 1 = on the current path, 2 = done
    const path = []
    const visit = (id) => {
        state.set(id, 1)
        path.push(id)
        for (const n of next.get(id)) {
            if (state.get(n) === 1) return [...path.slice(path.indexOf(n)), n]
            if (!state.has(n)) {
                const found = visit(n)
                if (found) return found
            }
        }
        path.pop()
        state.set(id, 2)
        return null
    }
    for (const id of ids) {
        if (!state.has(id)) {
            const found = visit(id)
            if (found) return found
        }
    }
    return null
}
