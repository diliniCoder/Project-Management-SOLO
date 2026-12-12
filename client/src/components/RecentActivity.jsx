import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useSelector } from "react-redux";
import { Card, CardHeader } from "./ui/Card";
import { TaskStatusBadge } from "./ui/Badge";
import EmptyState from "./ui/EmptyState";
import Avatar from "./ui/Avatar";
import { taskType } from "./ui/labels";

// The most recently changed tasks across the workspace (it used to list every task, unsorted).
const RecentActivity = () => {
    const { currentWorkspace } = useSelector((state) => state.workspace);

    const tasks = useMemo(() => {
        if (!currentWorkspace) return [];
        return (currentWorkspace.projects || [])
            .flatMap((project) => (project.tasks || []).map((task) => ({ ...task, projectName: project.name })))
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
            .slice(0, 6);
    }, [currentWorkspace]);

    return (
        <Card className="overflow-hidden">
            <CardHeader title="Recently updated tasks" />

            {tasks.length === 0 ? (
                <EmptyState icon={Clock} title="No activity yet" text="Tasks you and your team create or update will show here." compact />
            ) : (
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {tasks.map((task) => (
                        <li key={task.id}>
                            <Link to={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none dark:hover:bg-zinc-800/50 dark:focus-visible:bg-zinc-800/50">
                                <Avatar src={task.assignee?.image} name={task.assignee?.name} size="size-8" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                                    <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                                        {taskType[task.type] || task.type} in {task.projectName}
                                        {task.updatedAt && <> · {formatDistanceToNow(new Date(task.updatedAt), { addSuffix: true })}</>}
                                    </p>
                                </div>
                                <TaskStatusBadge value={task.status} />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
};

export default RecentActivity;
