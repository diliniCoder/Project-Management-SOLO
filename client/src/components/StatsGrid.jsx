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
            title: "Total Projects",
            value: stats.totalProjects,
            subtitle: currentWorkspace?.name ? `in ${currentWorkspace.name}` : "in this workspace",
            tone: "blue",
        },
        {
            icon: CheckCircle,
            title: "Completed Projects",
            value: stats.completedProjects,
            subtitle: `of ${stats.totalProjects} total`,
            tone: "blue",
        },
        {
            icon: Users,
            title: "My Tasks",
            value: stats.myTasks,
            subtitle: "assigned to me",
            tone: "blue",
        },
        {
            icon: AlertTriangle,
            title: "Overdue",
            value: stats.overdueIssues,
            subtitle: stats.overdueIssues > 0 ? "past their due date" : "nothing is late",
            tone: stats.overdueIssues > 0 ? "red" : "blue",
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
                <Card key={title} className="p-5">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{title}</p>
                        <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md ${iconTones[tone]}`}>
                            <Icon className="size-4" aria-hidden="true" />
                        </span>
                    </div>
                    <p className={`mt-2 text-3xl font-semibold tracking-tight ${tone === "red" ? "text-red-600 dark:text-red-400" : "text-zinc-900 dark:text-white"}`}>
                        {value}
                    </p>
                    <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
                </Card>
            ))}
        </div>
    );
}

// One accent colour for every card; red only when something is actually overdue.
const iconTones = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300",
    red: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300",
};
