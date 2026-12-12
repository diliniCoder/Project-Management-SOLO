import { FolderOpen, CheckCircle, Users, AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useUser } from "@clerk/clerk-react";
import { Card } from "./ui/Card";

export default function StatsGrid() {
    const { user } = useUser();
    const currentWorkspace = useSelector(
        (state) => state?.workspace?.currentWorkspace || null
    );

    const [stats, setStats] = useState({
        totalProjects: 0,
        activeProjects: 0,
        completedProjects: 0,
        myTasks: 0,
        overdueIssues: 0,
    });

    const statCards = [
        {
            icon: FolderOpen,
            title: "Total projects",
            value: stats.totalProjects,
            subtitle: currentWorkspace?.name ? `in ${currentWorkspace.name}` : "in this workspace",
            tone: "blue",
        },
        {
            icon: CheckCircle,
            title: "Completed",
            value: stats.completedProjects,
            subtitle: `of ${stats.totalProjects} total`,
            tone: "emerald",
        },
        {
            icon: Users,
            title: "My tasks",
            value: stats.myTasks,
            subtitle: "assigned to me",
            tone: "violet",
        },
        {
            icon: AlertTriangle,
            title: "Overdue",
            value: stats.overdueIssues,
            subtitle: stats.overdueIssues > 0 ? "past their due date" : "nothing is late",
            tone: stats.overdueIssues > 0 ? "red" : "slate",
        },
    ];

    useEffect(() => {
        if (currentWorkspace) {
            const now = new Date();
            setStats({
                totalProjects: currentWorkspace.projects.length,
                activeProjects: currentWorkspace.projects.filter(
                    (p) => p.status !== "CANCELLED" && p.status !== "COMPLETED"
                ).length,
                completedProjects: currentWorkspace.projects.filter(
                    (p) => p.status === "COMPLETED"
                ).length,
                // Tasks assigned to the signed-in user (not the workspace owner).
                myTasks: currentWorkspace.projects.reduce(
                    (acc, project) =>
                        acc + project.tasks.filter((t) => t.assigneeId === user?.id).length,
                    0
                ),
                // due_date arrives as text, so turn it into a date; finished tasks are never overdue.
                overdueIssues: currentWorkspace.projects.reduce(
                    (acc, project) =>
                        acc +
                        project.tasks.filter(
                            (t) => t.due_date && new Date(t.due_date) < now && t.status !== "DONE"
                        ).length,
                    0
                ),
            });
        }
    }, [currentWorkspace, user?.id]);

    return (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {statCards.map(({ icon: Icon, title, value, subtitle, tone }) => (
                <Card key={title} className="p-5 transition hover:-translate-y-0.5 hover:shadow-md">
                    <div className="flex items-center gap-3">
                        <span className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${iconTones[tone]}`}>
                            <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{title}</p>
                    </div>
                    <p className={`mt-4 text-3xl font-bold tracking-tight ${tone === "red" ? "text-red-600 dark:text-red-400" : "text-zinc-900 dark:text-white"}`}>
                        {value}
                    </p>
                    <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
                </Card>
            ))}
        </div>
    );
}

// Each figure has its own colour so the row reads at a glance; red only when something is actually overdue.
const iconTones = {
    blue: "bg-blue-600 text-white shadow-sm shadow-blue-600/30",
    emerald: "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30",
    violet: "bg-violet-600 text-white shadow-sm shadow-violet-600/30",
    red: "bg-red-600 text-white shadow-sm shadow-red-600/30",
    slate: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
};
