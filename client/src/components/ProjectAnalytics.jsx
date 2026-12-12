import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, CartesianGrid, Tooltip, Cell } from "recharts";
import { CheckCircle, Clock, AlertTriangle, Users, BarChart3Icon } from "lucide-react";
import { Card, CardHeader } from "./ui/Card";
import EmptyState from "./ui/EmptyState";
import { priority, taskStatus, taskType } from "./ui/labels";

// Status bars: grey for not started, amber for in progress, green for done (the same meaning as the badges).
const STATUS_FILL = { TODO: "#a1a1aa", IN_PROGRESS: "#f59e0b", DONE: "#10b981" };
// High priority is red everywhere in the app (it was green here before).
const PRIORITY_BAR = { LOW: "bg-zinc-400", MEDIUM: "bg-amber-500", HIGH: "bg-red-500" };

// Horizontal bar list: easier to read and compare than a pie chart, and readable without colour.
function BarList({ rows }) {
    return (
        <ul className="space-y-4">
            {rows.map((r) => (
                <li key={r.key}>
                    <div className="flex items-baseline justify-between text-sm">
                        <span className="text-zinc-800 dark:text-zinc-200">{r.label}</span>
                        <span className="tabular-nums text-zinc-500 dark:text-zinc-400">{r.value} · {r.percentage}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div className={`h-full rounded-full ${r.bar}`} style={{ width: `${r.percentage}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

const ProjectAnalytics = ({ project, tasks }) => {
    const { stats, statusData, typeData, priorityData } = useMemo(() => {
        const now = new Date();
        const total = tasks.length;

        const stats = {
            total,
            completed: 0,
            inProgress: 0,
            todo: 0,
            overdue: 0,
        };

        const statusMap = { TODO: 0, IN_PROGRESS: 0, DONE: 0 };
        const typeMap = { TASK: 0, BUG: 0, FEATURE: 0, IMPROVEMENT: 0, OTHER: 0 };
        const priorityMap = { LOW: 0, MEDIUM: 0, HIGH: 0 };

        tasks.forEach((t) => {
            if (t.status === "DONE") stats.completed++;
            if (t.status === "IN_PROGRESS") stats.inProgress++;
            if (t.status === "TODO") stats.todo++;
            if (t.due_date && new Date(t.due_date) < now && t.status !== "DONE") stats.overdue++;

            if (statusMap[t.status] !== undefined) statusMap[t.status]++;
            if (typeMap[t.type] !== undefined) typeMap[t.type]++;
            if (priorityMap[t.priority] !== undefined) priorityMap[t.priority]++;
        });

        return {
            stats,
            statusData: Object.entries(statusMap).map(([k, v]) => ({ key: k, name: taskStatus[k].label, value: v })),
            typeData: Object.entries(typeMap).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({
                key: k, label: taskType[k], value: v, bar: "bg-blue-600 dark:bg-blue-500",
                percentage: total > 0 ? Math.round((v / total) * 100) : 0,
            })),
            priorityData: ["HIGH", "MEDIUM", "LOW"].map((k) => ({
                key: k,
                label: priority[k].label,
                value: priorityMap[k],
                bar: PRIORITY_BAR[k],
                percentage: total > 0 ? Math.round((priorityMap[k] / total) * 100) : 0,
            })),
        };
    }, [tasks]);

    const completionRate = stats.total ? Math.round((stats.completed / stats.total) * 100) : 0;

    const metrics = [
        { label: "Completion rate", value: `${completionRate}%`, icon: CheckCircle },
        { label: "In progress", value: stats.inProgress, icon: Clock },
        { label: "Overdue", value: stats.overdue, icon: AlertTriangle, alert: stats.overdue > 0 },
        { label: "Team size", value: project?.members?.length || 0, icon: Users },
    ];

    if (stats.total === 0) {
        return (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700">
                <EmptyState icon={BarChart3Icon} title="No data to chart yet" text="Charts appear here once the project has tasks." />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {metrics.map(({ label, value, icon: Icon, alert }) => (
                    <Card key={label} className="p-5">
                        <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</p>
                            <Icon className={`size-4 ${alert ? "text-red-600 dark:text-red-400" : "text-zinc-400"}`} aria-hidden="true" />
                        </div>
                        <p className={`mt-2 text-2xl font-semibold tracking-tight ${alert ? "text-red-600 dark:text-red-400" : "text-zinc-900 dark:text-white"}`}>{value}</p>
                    </Card>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader title="Tasks by status" />
                    <div className="p-5" role="img" aria-label={statusData.map((d) => `${d.name}: ${d.value}`).join(", ")}>
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={statusData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                                <CartesianGrid vertical={false} stroke="#a1a1aa" strokeOpacity={0.25} />
                                <XAxis dataKey="name" tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} />
                                <YAxis allowDecimals={false} tick={{ fill: "#71717a", fontSize: 12 }} axisLine={false} tickLine={false} />
                                <Tooltip cursor={{ fill: "#a1a1aa", fillOpacity: 0.1 }} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                                <Bar dataKey="value" name="Tasks" radius={[4, 4, 0, 0]} maxBarSize={56}>
                                    {statusData.map((d) => <Cell key={d.key} fill={STATUS_FILL[d.key]} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>

                <Card>
                    <CardHeader title="Tasks by type" />
                    <div className="p-5">
                        <BarList rows={typeData} />
                    </div>
                </Card>
            </div>

            <Card>
                <CardHeader title="Tasks by priority" />
                <div className="p-5">
                    <BarList rows={priorityData} />
                </div>
            </Card>
        </div>
    );
};

export default ProjectAnalytics;
