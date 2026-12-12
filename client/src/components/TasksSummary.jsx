import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, AlertTriangle, User } from "lucide-react";
import { Card } from "./ui/Card";
import { priority, taskType } from "./ui/labels";
import { useSelector } from "react-redux";
import { useUser } from "@clerk/clerk-react";

export default function TasksSummary() {

    const { currentWorkspace } = useSelector((state) => state.workspace);
    const { user } = useUser()
    const [tasks, setTasks] = useState([]);

    // Get all tasks for all projects in current workspace
    useEffect(() => {
        if (currentWorkspace) {
            setTasks(currentWorkspace.projects.flatMap((project) => project.tasks));
        }
    }, [currentWorkspace]);

    const myTasks = tasks.filter(i => i.assigneeId === user?.id);
    const overdueTasks = tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'DONE');
    const inProgressIssues = tasks.filter(i => i.status === 'IN_PROGRESS');

    const summaryCards = [
        {
            title: "My tasks",
            count: myTasks.length,
            icon: User,
            empty: "Nothing is assigned to you",
            items: myTasks.slice(0, 4)
        },
        {
            title: "Overdue",
            count: overdueTasks.length,
            icon: AlertTriangle,
            empty: "Nothing is overdue",
            alert: true,
            items: overdueTasks.slice(0, 4)
        },
        {
            title: "In progress",
            count: inProgressIssues.length,
            icon: Clock,
            empty: "Nothing is in progress",
            items: inProgressIssues.slice(0, 4)
        }
    ];

    return (
        <div className="space-y-6">
            {summaryCards.map((card) => (
                <Card key={card.title} className="overflow-hidden">
                    <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
                        <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            <card.icon className={`size-4 ${card.alert && card.count > 0 ? "text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`} aria-hidden="true" />
                            {card.title}
                        </h2>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${card.alert && card.count > 0 ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300" : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"}`}>
                            {card.count}
                        </span>
                    </div>
                    {card.items.length === 0 ? (
                        <p className="px-5 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">{card.empty}</p>
                    ) : (
                        <ul className="p-2">
                            {card.items.map((task) => (
                                <li key={task.id}>
                                    <Link to={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`} className="block rounded-md px-3 py-2 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none dark:hover:bg-zinc-800/60 dark:focus-visible:bg-zinc-800/60">
                                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                                        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                                            {taskType[task.type] || task.type} · {priority[task.priority]?.label || task.priority} priority
                                        </p>
                                    </Link>
                                </li>
                            ))}
                            {card.count > card.items.length && (
                                <li className="px-3 pb-1 pt-2 text-xs text-zinc-500 dark:text-zinc-400">
                                    and {card.count - card.items.length} more
                                </li>
                            )}
                        </ul>
                    )}
                </Card>
            ))}
        </div>
    );
}
