import { format } from "date-fns";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeftIcon, CalendarIcon, FolderIcon, MessageCircleIcon, SearchXIcon, SendIcon } from "lucide-react";
import { useAuth, useUser } from "@clerk/clerk-react";
import api from "../configs/api";
import Button from "../components/ui/Button";
import { Card, CardHeader } from "../components/ui/Card";
import Avatar from "../components/ui/Avatar";
import EmptyState from "../components/ui/EmptyState";
import ProgressBar from "../components/ui/ProgressBar";
import { Badge, PriorityBadge, ProjectStatusBadge, TaskStatusBadge } from "../components/ui/Badge";
import { inputClass, taskType } from "../components/ui/labels";

const TaskDetails = () => {
    const [searchParams] = useSearchParams();
    const projectId = searchParams.get("projectId");
    const taskId = searchParams.get("taskId");
    const { user } = useUser();
    const { getToken } = useAuth();
    const [task, setTask] = useState(null);
    const [project, setProject] = useState(null);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState("");
    const [isPosting, setIsPosting] = useState(false);
    const [loading, setLoading] = useState(true);
    const { currentWorkspace } = useSelector((state) => state.workspace);

    useEffect(() => {
        setLoading(true);
        const selectedProject = currentWorkspace?.projects?.find((item) => item.id === projectId);
        const selectedTask = selectedProject?.tasks?.find((item) => item.id === taskId);
        setProject(selectedProject || null);
        setTask(selectedTask || null);
        setLoading(false);
    }, [currentWorkspace, projectId, taskId]);

    useEffect(() => {
        if (!taskId || !task) return;

        let isActive = true;
        const refreshComments = async () => {
            try {
                const token = await getToken();
                const { data } = await api.get(`/api/comments/${taskId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (isActive) setComments(data.comments || []);
            } catch (error) {
                if (isActive) toast.error(error?.response?.data?.message || error.message);
            }
        };
        const refreshCommentsSafely = () => {
            refreshComments().catch((error) => console.error(error));
        };

        refreshCommentsSafely();
        const interval = setInterval(refreshCommentsSafely, 10000);
        return () => {
            isActive = false;
            clearInterval(interval);
        };
    }, [getToken, task, taskId]);

    const handleAddComment = async () => {
        if (!newComment.trim() || isPosting) return;

        setIsPosting(true);
        try {
            toast.loading("Adding comment...");
            const token = await getToken();
            const { data } = await api.post("/api/comments", {
                taskId: task.id,
                content: newComment,
            }, {
                headers: { Authorization: `Bearer ${token}` },
            });

            setComments((previous) => [...previous, data.comment]);
            setNewComment("");
            toast.dismissAll();
            toast.success("Comment added.");
        } catch (error) {
            toast.dismissAll();
            toast.error(error?.response?.data?.message || error.message);
            console.error(error);
        } finally {
            setIsPosting(false);
        }
    };

    if (loading) {
        return (
            <div role="status" className="flex items-center gap-2 px-1 py-6 text-sm text-zinc-500 dark:text-zinc-400">
                <span className="size-4 animate-spin rounded-full border-2 border-zinc-300 border-t-blue-600" aria-hidden="true" /> Loading task...
            </div>
        );
    }

    if (!task) {
        return (
            <Card className="mx-auto max-w-lg">
                <EmptyState icon={SearchXIcon} title="Task not found"
                    text="It may have been deleted, or it belongs to a project in another workspace."
                    action={<Link to={projectId ? `/projectsDetail?id=${projectId}&tab=tasks` : "/projects"} className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400">Back to {projectId ? "the project" : "projects"}</Link>} />
            </Card>
        );
    }

    const due = task.due_date ? new Date(task.due_date) : null;
    const isOverdue = due && task.status !== "DONE" && due < new Date(new Date().setHours(0, 0, 0, 0));

    const onCommentKey = (event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            handleAddComment();
        }
    };

    return (
        <div className="mx-auto max-w-6xl space-y-6 text-zinc-900 dark:text-zinc-100">
            {project && (
                <Link to={`/projectsDetail?id=${project.id}&tab=tasks`} className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                    <ArrowLeftIcon className="size-4" aria-hidden="true" /> {project.name}
                </Link>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card className="p-5 sm:p-6">
                        <div className="flex flex-wrap gap-2">
                            <TaskStatusBadge value={task.status} />
                            <PriorityBadge value={task.priority} />
                            <Badge tone="blue">{taskType[task.type] || task.type}</Badge>
                        </div>
                        <h1 className="mt-3 text-2xl font-semibold tracking-tight">{task.title}</h1>
                        {task.description ? (
                            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{task.description}</p>
                        ) : (
                            <p className="mt-3 text-sm italic text-zinc-400 dark:text-zinc-500">No description.</p>
                        )}

                        <dl className="mt-6 grid gap-4 border-t border-zinc-200 pt-5 text-sm sm:grid-cols-2 dark:border-zinc-800">
                            <div>
                                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Assignee</dt>
                                <dd className="mt-1.5 flex items-center gap-2">
                                    <Avatar src={task.assignee?.image} name={task.assignee?.name} size="size-6" />
                                    {task.assignee?.name || "Unassigned"}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Due date</dt>
                                <dd className={`mt-1.5 flex items-center gap-2 ${isOverdue ? "font-medium text-red-600 dark:text-red-400" : ""}`}>
                                    <CalendarIcon className="size-4 text-zinc-400" aria-hidden="true" />
                                    {due ? format(due, "d MMM yyyy") : "No date"}
                                    {isOverdue && <span>· Overdue</span>}
                                </dd>
                            </div>
                        </dl>
                    </Card>

                    <Card className="flex flex-col">
                        <CardHeader title={`Discussion (${comments.length})`} icon={MessageCircleIcon} />
                        <div className="max-h-[28rem] flex-1 overflow-y-auto px-5 py-4">
                            {comments.length > 0 ? (
                                <ul className="space-y-4">
                                    {comments.map((comment) => {
                                        const mine = comment.user?.id === user?.id;
                                        return (
                                            <li key={comment.id} className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}>
                                                <Avatar src={comment.user?.image} name={comment.user?.name} size="size-8" />
                                                <div className={`max-w-[80%] rounded-lg px-3.5 py-2.5 ${mine ? "bg-blue-50 dark:bg-blue-500/10" : "bg-zinc-100 dark:bg-zinc-800"}`}>
                                                    <div className={`flex flex-wrap items-baseline gap-x-2 text-xs ${mine ? "justify-end" : ""}`}>
                                                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{mine ? "You" : comment.user?.name || "Someone"}</span>
                                                        <time dateTime={comment.createdAt} className="text-zinc-500 dark:text-zinc-400">{format(new Date(comment.createdAt), "d MMM, HH:mm")}</time>
                                                    </div>
                                                    <p className="mt-1 whitespace-pre-line text-sm text-zinc-800 dark:text-zinc-200">{comment.content}</p>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <p className="py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">No comments yet. Start the discussion below.</p>
                            )}
                        </div>
                        <form onSubmit={(event) => { event.preventDefault(); handleAddComment(); }} className="border-t border-zinc-200 p-4 dark:border-zinc-800">
                            <label htmlFor="new-comment" className="sr-only">Write a comment</label>
                            <textarea id="new-comment" value={newComment} onChange={(event) => setNewComment(event.target.value)} onKeyDown={onCommentKey}
                                placeholder="Write a comment..." rows={3} className={`${inputClass} resize-none`} />
                            <div className="mt-3 flex items-center justify-between gap-3">
                                <p className="hidden text-xs text-zinc-400 sm:block">Ctrl + Enter to post</p>
                                <Button type="submit" size="sm" disabled={isPosting || !newComment.trim()} className="ml-auto">
                                    <SendIcon className="size-3.5" aria-hidden="true" /> {isPosting ? "Posting..." : "Post comment"}
                                </Button>
                            </div>
                        </form>
                    </Card>
                </div>

                {project && (
                    <Card className="self-start">
                        <CardHeader title="Project" icon={FolderIcon} />
                        <div className="space-y-4 p-5 text-sm">
                            <div>
                                <Link to={`/projectsDetail?id=${project.id}&tab=tasks`} className="font-medium hover:text-blue-600 dark:hover:text-blue-400">{project.name}</Link>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <ProjectStatusBadge value={project.status} />
                                    <PriorityBadge value={project.priority} />
                                </div>
                            </div>
                            <div>
                                <div className="mb-1.5 flex justify-between text-xs text-zinc-500 dark:text-zinc-400">
                                    <span>Progress</span><span className="tabular-nums">{project.progress}%</span>
                                </div>
                                <ProgressBar value={project.progress} label={`${project.name} progress`} />
                            </div>
                            {project.start_date && (
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">Started {format(new Date(project.start_date), "d MMM yyyy")}</p>
                            )}
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default TaskDetails;
