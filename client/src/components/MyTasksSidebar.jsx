import { useMemo, useState } from 'react';
import { CheckSquareIcon, ChevronRightIcon } from 'lucide-react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { taskStatus } from './ui/labels';

const statusDot = { TODO: 'bg-zinc-400', IN_PROGRESS: 'bg-amber-500', DONE: 'bg-emerald-500' };

function MyTasksSidebar() {

    const {user} = useUser()


    const { currentWorkspace } = useSelector((state) => state.workspace);
    const [showMyTasks, setShowMyTasks] = useState(false);

    const toggleMyTasks = () => setShowMyTasks(prev => !prev);

    const userId = user?.id || '';
    const myTasks = useMemo(() => {
        if (!userId || !currentWorkspace) return [];
        return (currentWorkspace.projects || []).flatMap((project) =>
            (project.tasks || []).filter((task) => task?.assignee?.id === userId)
        );
    }, [currentWorkspace, userId]);

    return (
        <div className="mt-6 px-3">
            <button
                type="button"
                onClick={toggleMyTasks}
                aria-expanded={showMyTasks}
                aria-controls="my-tasks-list"
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-zinc-700 transition-colors hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
                <span className="flex items-center gap-3">
                    <CheckSquareIcon className="size-4" aria-hidden="true" />
                    <span className="text-sm">My tasks</span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        {myTasks.length}
                    </span>
                </span>
                <ChevronRightIcon className={`size-4 text-zinc-400 transition-transform ${showMyTasks ? "rotate-90" : ""}`} aria-hidden="true" />
            </button>

            {showMyTasks && (
                <ul id="my-tasks-list" className="mt-1 space-y-0.5 pl-4">
                    {myTasks.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                            Nothing is assigned to you yet
                        </li>
                    ) : (
                        myTasks.map((task) => (
                            <li key={task.id}>
                                <Link to={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`} className="flex min-w-0 items-center gap-2.5 rounded-md px-3 py-1.5 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white">
                                    <span className={`size-2 shrink-0 rounded-full ${statusDot[task.status] || "bg-zinc-400"}`} aria-hidden="true" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-xs font-medium">{task.title}</span>
                                        <span className="block text-xs text-zinc-500 dark:text-zinc-400">{taskStatus[task.status]?.label || task.status}</span>
                                    </span>
                                </Link>
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}

export default MyTasksSidebar;
