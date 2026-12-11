// Views of a scheduled plan: editable task list, WBS tree, network diagram and Gantt chart.
// `rows` = plan tasks merged with their schedule: { id, title, phase, durationDays,
//   earlyStart, earlyFinish, lateStart, lateFinish, slack, critical, level, startDate, finishDate }

import { Trash2Icon, XIcon } from "lucide-react";

// Dates are plain YYYY-MM-DD; treat them as UTC so the user's time zone cannot shift the day.
const fmt = (iso) => (iso ? new Date(iso + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" }) : "");

// Saved tasks have UUID ids; only show short AI ids (T1, T2 ...) as labels.
const tag = (id) => (id.length > 6 ? "" : id);


// ---------- Editable list ----------
export function PlanTable({ rows, plan, editable, onChange }) {
    const preds = (id) => plan.dependencies.filter((d) => d.after === id).map((d) => d.before);
    const titleOf = Object.fromEntries(plan.tasks.map((t) => [t.id, t.title]));

    const updateTask = (id, patch) =>
        onChange({ ...plan, tasks: plan.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
    const removeTask = (id) =>
        onChange({
            tasks: plan.tasks.filter((t) => t.id !== id),
            dependencies: plan.dependencies.filter((d) => d.before !== id && d.after !== id),
        });
    const removeDep = (before, after) =>
        onChange({ ...plan, dependencies: plan.dependencies.filter((d) => !(d.before === before && d.after === after)) });
    const addDep = (before, after) =>
        before && onChange({ ...plan, dependencies: [...plan.dependencies, { before, after }] });

    const input = "w-full rounded border border-transparent bg-transparent px-1.5 py-1 hover:border-zinc-300 focus:border-blue-500 focus:outline-none dark:hover:border-zinc-700";

    return (
        // Wide enough for every column; on small screens the table scrolls sideways instead of squeezing the task names.
        <div className="overflow-x-auto rounded border border-zinc-200 dark:border-zinc-800">
            <table className="w-full min-w-[1000px] text-sm">
                <thead className="bg-zinc-50 text-left text-xs text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                    <tr>
                        <th className="px-3 py-2 w-14">ID</th>
                        <th className="px-3 py-2 min-w-[280px]">Task</th>
                        <th className="px-3 py-2 w-36">Phase</th>
                        <th className="px-3 py-2 w-24">Days</th>
                        <th className="px-3 py-2 w-40">Dates</th>
                        <th className="px-3 py-2">Starts after</th>
                        {editable && <th className="w-10" />}
                    </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {rows.map((r) => (
                        <tr key={r.id} className={r.critical ? "bg-red-50/60 dark:bg-red-950/20" : ""}>
                            <td className="px-3 py-1.5 font-mono text-xs text-zinc-500">{tag(r.id) || "•"}</td>
                            <td className="px-2 py-1.5 min-w-[280px] break-words">
                                {editable ? (
                                    // A textarea so long names wrap; titles stay on one logical line (Enter is ignored).
                                    <textarea aria-label={`Title of ${r.id}`} rows={Math.max(1, Math.ceil(r.title.length / 38))}
                                        className={`${input} block resize-none [field-sizing:content]`} value={r.title}
                                        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                                        onChange={(e) => updateTask(r.id, { title: e.target.value.replace(/\s*\n\s*/g, " ") })} />
                                ) : r.title}
                            </td>
                            <td className="px-2 py-1.5">
                                {editable ? (
                                    <input aria-label={`Phase of ${r.id}`} className={input} value={r.phase} onChange={(e) => updateTask(r.id, { phase: e.target.value })} />
                                ) : r.phase}
                            </td>
                            <td className="px-2 py-1.5">
                                {editable ? (
                                    <input aria-label={`Days for ${r.id}`} type="number" min="1" max="90" className={input} value={r.durationDays}
                                        onChange={(e) => updateTask(r.id, { durationDays: Math.max(1, Math.min(90, parseInt(e.target.value || "1", 10))) })} />
                                ) : r.durationDays}
                            </td>
                            <td className="px-3 py-1.5 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                                {r.startDate ? `${fmt(r.startDate)} – ${fmt(r.finishDate)}` : `Day ${r.earlyStart + 1}–${r.earlyFinish}`}
                                {r.critical ? <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-900/50 dark:text-red-300">critical</span>
                                    : r.slack > 0 && <span className="ml-2 text-[11px] text-zinc-400">+{r.slack}d slack</span>}
                            </td>
                            <td className="px-3 py-1.5">
                                <div className="flex flex-wrap items-center gap-1">
                                    {preds(r.id).map((p) => (
                                        <span key={p} title={titleOf[p]} className="inline-flex items-center gap-1 rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
                                            {tag(p) || titleOf[p]?.slice(0, 24)}
                                            {editable && (
                                                <button type="button" aria-label={`Remove: ${r.id} starts after ${p}`} onClick={() => removeDep(p, r.id)} className="text-zinc-400 hover:text-red-500">
                                                    <XIcon className="size-3" />
                                                </button>
                                            )}
                                        </span>
                                    ))}
                                    {editable && (
                                        <select aria-label={`Add a task that ${r.id} starts after`} value="" onChange={(e) => addDep(e.target.value, r.id)}
                                            className="rounded border border-dashed border-zinc-300 bg-transparent px-1 py-0.5 text-xs text-zinc-500 dark:border-zinc-700">
                                            <option value="">+ add</option>
                                            {plan.tasks.filter((t) => t.id !== r.id && !preds(r.id).includes(t.id)).map((t) => (
                                                <option key={t.id} value={t.id}>{t.id} · {t.title.slice(0, 40)}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            </td>
                            {editable && (
                                <td className="px-2">
                                    <button type="button" aria-label={`Delete ${r.id}`} onClick={() => removeTask(r.id)} className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40">
                                        <Trash2Icon className="size-4" />
                                    </button>
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

// ---------- WBS ----------
export function WbsTree({ rows, projectName, totalDays }) {
    // Saved tasks carry their WBS code ("5.2"), so two plans with a phase of the same name stay apart.
    // A new draft has no codes yet and is grouped by phase name.
    const phases = [];
    for (const r of rows) {
        const key = r.wbs ? `wbs-${r.wbs.split(".")[0]}` : r.phase;
        let p = phases.find((x) => x.key === key);
        if (!p) phases.push((p = { key, no: r.wbs ? r.wbs.split(".")[0] : null, name: r.phase, tasks: [] }));
        p.tasks.push(r);
    }
    return (
        <div className="space-y-4">
            <div className="mx-auto w-fit rounded-lg border-2 border-blue-500 bg-blue-50 px-5 py-2 text-center dark:bg-blue-950/40">
                <div className="text-xs text-blue-700 dark:text-blue-300">Project</div>
                <div className="font-semibold">{projectName}</div>
                <div className="text-xs text-zinc-500">{rows.length} tasks · {totalDays} days</div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {phases.map((p, i) => (
                    <div key={p.key} className="rounded-lg border border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-baseline justify-between border-b border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
                            <span className="font-medium">{p.no ?? i + 1}. {p.name}</span>
                            <span className="text-xs text-zinc-500">{p.tasks.reduce((a, t) => a + t.durationDays, 0)} task-days</span>
                        </div>
                        <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
                            {p.tasks.map((t, j) => (
                                <li key={t.id} className="flex items-start gap-2 px-3 py-1.5">
                                    <span className="font-mono text-xs text-zinc-400 pt-0.5">{t.wbs ?? `${i + 1}.${j + 1}`}</span>
                                    <span className="flex-1">{t.title}</span>
                                    <span className={`text-xs ${t.critical ? "text-red-600 dark:text-red-400" : "text-zinc-500"}`}>{t.durationDays}d</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ---------- Network diagram ----------
export function NetworkDiagram({ rows, dependencies }) {
    const W = 196, H = 64, GX = 56, GY = 18, PAD = 16;
    const columns = [];
    for (const r of [...rows].sort((a, b) => a.earlyStart - b.earlyStart)) (columns[r.level] ||= []).push(r);
    const pos = new Map();
    columns.forEach((col, c) => col.forEach((r, i) => pos.set(r.id, { x: PAD + c * (W + GX), y: PAD + i * (H + GY) })));
    const width = PAD * 2 + columns.length * (W + GX) - GX;
    const height = PAD * 2 + Math.max(...columns.map((c) => c.length)) * (H + GY) - GY;
    const byId = new Map(rows.map((r) => [r.id, r]));
    const isCriticalLink = (d) => byId.get(d.before)?.critical && byId.get(d.after)?.critical && byId.get(d.before).earlyFinish === byId.get(d.after).earlyStart;

    return (
        <div className="overflow-auto rounded border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <svg width={width} height={height} role="img" aria-label="Task network diagram; the critical path is shown in red">
                <defs>
                    <marker id="net-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M0 0L10 5L0 10z" className="fill-zinc-400" />
                    </marker>
                    <marker id="net-arrow-crit" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M0 0L10 5L0 10z" className="fill-red-500" />
                    </marker>
                </defs>
                {dependencies.map((d) => {
                    const a = pos.get(d.before), b = pos.get(d.after);
                    if (!a || !b) return null;
                    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, mx = (x1 + x2) / 2;
                    const crit = isCriticalLink(d);
                    return (
                        <path key={`${d.before}-${d.after}`} d={`M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2 - 2} ${y2}`} fill="none"
                            className={crit ? "stroke-red-500" : "stroke-zinc-300 dark:stroke-zinc-600"} strokeWidth={crit ? 2 : 1.25}
                            markerEnd={`url(#${crit ? "net-arrow-crit" : "net-arrow"})`} />
                    );
                })}
                {rows.map((r) => {
                    const p = pos.get(r.id);
                    const title = r.title.length > 26 ? r.title.slice(0, 25) + "…" : r.title;
                    return (
                        <g key={r.id} transform={`translate(${p.x} ${p.y})`}>
                            <title>{`${r.id} ${r.title}\n${r.durationDays} days, slack ${r.slack}`}</title>
                            <rect width={W} height={H} rx="8" className={r.critical ? "fill-red-50 stroke-red-500 dark:fill-red-950/40" : "fill-white stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700"} strokeWidth={r.critical ? 2 : 1} />
                            <text x="10" y="20" fontSize="12" fontWeight="600" className="fill-zinc-900 dark:fill-zinc-100">{tag(r.id) ? `${r.id} · ` : ""}{title}</text>
                            <text x="10" y="38" fontSize="11" className="fill-zinc-500 dark:fill-zinc-400">{r.durationDays}d · {r.startDate ? `${fmt(r.startDate)} – ${fmt(r.finishDate)}` : `day ${r.earlyStart + 1}–${r.earlyFinish}`}</text>
                            <text x="10" y="54" fontSize="11" className={r.critical ? "fill-red-600 dark:fill-red-400" : "fill-zinc-400"}>{r.critical ? "critical" : `slack ${r.slack}d`}</text>
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}

// ---------- Gantt ----------
export function GanttChart({ rows, totalDays, startDate }) {
    const LABEL = 230, DAY = Math.max(8, Math.min(28, Math.floor(760 / Math.max(totalDays, 1)))), ROW = 28, TOP = 34;
    const sorted = [...rows].sort((a, b) => a.earlyStart - b.earlyStart || a.id.localeCompare(b.id, undefined, { numeric: true }));
    const width = LABEL + totalDays * DAY + 20;
    const height = TOP + sorted.length * ROW + 8;
    const step = totalDays > 60 ? 14 : 7;
    const ticks = [];
    for (let d = 0; d <= totalDays; d += step) ticks.push(d);
    const dateAt = (d) => (startDate ? fmt(new Date(new Date(startDate + "T00:00:00Z").getTime() + d * 86400000).toISOString().slice(0, 10)) : `day ${d + 1}`);

    return (
        <div className="overflow-auto rounded border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <svg width={width} height={height} role="img" aria-label="Gantt chart; critical tasks in red, slack shown as a light bar">
                {ticks.map((d) => (
                    <g key={d}>
                        <line x1={LABEL + d * DAY} x2={LABEL + d * DAY} y1={TOP - 6} y2={height} className="stroke-zinc-100 dark:stroke-zinc-800" />
                        <text x={LABEL + d * DAY + 3} y={18} fontSize="11" className="fill-zinc-500">{dateAt(d)}</text>
                    </g>
                ))}
                {sorted.map((r, i) => {
                    const y = TOP + i * ROW;
                    const label = r.title.length > 30 ? r.title.slice(0, 29) + "…" : r.title;
                    return (
                        <g key={r.id}>
                            <title>{`${r.id} ${r.title}: ${r.durationDays} days${r.critical ? ", critical" : `, slack ${r.slack} days`}`}</title>
                            <text x="8" y={y + 18} fontSize="12" className="fill-zinc-700 dark:fill-zinc-300">
                                <tspan className="fill-zinc-400" fontFamily="monospace">{tag(r.id) && `${r.id} `}</tspan>{label}
                            </text>
                            {r.slack > 0 && (
                                <rect x={LABEL + r.earlyFinish * DAY} y={y + 11} width={r.slack * DAY} height="6" rx="3" className="fill-zinc-200 dark:fill-zinc-800" />
                            )}
                            <rect x={LABEL + r.earlyStart * DAY} y={y + 6} width={Math.max(4, r.durationDays * DAY - 2)} height="16" rx="4"
                                className={r.critical ? "fill-red-500" : "fill-blue-500"} />
                        </g>
                    );
                })}
            </svg>
        </div>
    );
}
