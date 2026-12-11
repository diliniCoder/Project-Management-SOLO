// Joins each plan task with its computed timing (ES/EF/LS/LF, slack, critical, dates).
export function mergeSchedule(plan, schedule) {
    if (!plan || !schedule) return [];
    const timing = new Map(schedule.tasks.map((t) => [t.id, t]));
    return plan.tasks.map((t) => ({ ...t, ...timing.get(t.id) }));
}
