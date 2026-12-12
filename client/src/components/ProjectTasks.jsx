import { format } from "date-fns";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { deleteTask, updateTask } from "../features/workspaceSlice";
import { Bug, CalendarIcon, Columns3Icon, GitCommit, ListIcon, ListChecksIcon, MessageSquare, PlusIcon, SearchIcon, Square, Trash2Icon, XIcon, Zap } from "lucide-react";
import Button from "./ui/Button";
import Dialog from "./ui/Dialog";
import EmptyState from "./ui/EmptyState";
import Avatar from "./ui/Avatar";
import { PriorityBadge } from "./ui/Badge";
import { inputClass, taskType } from "./ui/labels";
import { useAuth } from "@clerk/clerk-react";
import api from "../configs/api";

const typeIcons = {
    BUG: { icon: Bug, color: "text-red-600 dark:text-red-400" },
    FEATURE: { icon: Zap, color: "text-blue-600 dark:text-blue-400" },
    TASK: { icon: Square, color: "text-green-600 dark:text-green-400" },
    IMPROVEMENT: { icon: GitCommit, color: "text-purple-600 dark:text-purple-400" },
    OTHER: { icon: MessageSquare, color: "text-amber-600 dark:text-amber-400" },
};

const boardColumns = [
    { status: "TODO", label: "To do", dot: "bg-zinc-400" },
    { status: "IN_PROGRESS", label: "In progress", dot: "bg-amber-500" },
    { status: "DONE", label: "Done", dot: "bg-emerald-500" },
];

const ProjectTasks = ({ tasks, onCreateTask }) => {
    const {getToken} = useAuth()
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [selectedTasks, setSelectedTasks] = useState([]);
    const [isDeleting, setIsDeleting] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [savingIds, setSavingIds] = useState([]); // tasks whose status is being saved
    // List or board view; remembered on this device.
    const [view, setView] = useState(() => (typeof localStorage !== "undefined" && localStorage.getItem("planwise:taskView")) || "list");
    useEffect(() => { localStorage.setItem("planwise:taskView", view); }, [view]);
    const [dragOver, setDragOver] = useState(null);

    const [filters, setFilters] = useState({
        status: "",
        type: "",
        priority: "",
        assignee: "",
    });

    const assigneeList = useMemo(
        () => Array.from(new Set(tasks.map((t) => t.assignee?.name).filter(Boolean))),
        [tasks]
    );

    const filteredTasks = useMemo(() => {
        return tasks.filter((task) => {
            const { status, type, priority, assignee } = filters;
            return (
                (!status || task.status === status) &&
                (!type || task.type === type) &&
                (!priority || task.priority === priority) &&
                (!assignee || task.assignee?.name === assignee)
            );
        });
    }, [filters, tasks]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters((prev) => ({ ...prev, [name]: value }));
        setSelectedTasks([]); // never keep tasks selected that the new filter hides
    };

    // Header checkbox: clears the selection if anything is selected, else selects the visible tasks.
    const toggleSelectAll = () =>
        setSelectedTasks(selectedTasks.length > 0 ? [] : filteredTasks.map((t) => t.id));

    const handleStatusChange = async (taskId, newStatus) => {
        setSavingIds((prev) => [...prev, taskId]);
        try {
            toast.loading("Updating status...");
            const token = await getToken();
            const { data } = await api.put(`/api/tasks/${taskId}`, {status: newStatus}, {headers: {Authorization: `Bearer ${token}`}});
            dispatch(updateTask(data.task));

            toast.dismissAll();
            toast.success("Task status updated successfully");
        } catch (error) {
            toast.dismissAll();
            toast.error(error?.response?.data?.message || error.message);
        } finally {
            setSavingIds((prev) => prev.filter((id) => id !== taskId));
        }
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            const token = await getToken();
            toast.loading("Deleting tasks...");

            await api.post("/api/tasks/delete", {taskIds: selectedTasks},{headers: {Authorization: `Bearer ${token}`}});

            dispatch(deleteTask(selectedTasks));
            setSelectedTasks([]);
            setConfirmOpen(false);

            toast.dismissAll();
            toast.success("Tasks deleted successfully");
        } catch (error) {
            toast.dismissAll();
            toast.error(error?.response?.data?.message || error.message);
        } finally {
            setIsDeleting(false);
        }
    };

    const isFiltered = Boolean(filters.status || filters.type || filters.priority || filters.assignee);
    const resetFilters = () => { setFilters({ status: "", type: "", priority: "", assignee: "" }); setSelectedTasks([]); };
    const toggleOne = (taskId) =>
        setSelectedTasks((prev) => prev.includes(taskId) ? prev.filter((i) => i !== taskId) : [...prev, taskId]);
    const openTask = (task) => navigate(`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`);
    const dueText = (task) => (task.due_date ? format(new Date(task.due_date), "d MMM") : "No date");
    const isOverdue = (task) => task.due_date && task.status !== "DONE" && new Date(task.due_date) < new Date();
    const count = selectedTasks.length;

    const filterOptions = {
        status: [
            { label: "All statuses", value: "" },
            { label: "To do", value: "TODO" },
            { label: "In progress", value: "IN_PROGRESS" },
            { label: "Done", value: "DONE" },
        ],
        type: [
            { label: "All types", value: "" },
            ...Object.entries(taskType).map(([value, label]) => ({ label, value })),
        ],
        priority: [
            { label: "All priorities", value: "" },
            { label: "Low", value: "LOW" },
            { label: "Medium", value: "MEDIUM" },
            { label: "High", value: "HIGH" },
        ],
        assignee: [
            { label: "All assignees", value: "" },
            ...assigneeList.map((n) => ({ label: n, value: n })),
        ],
    };

    const statusSelect = (task, extra = "") => (
        <select aria-label={`Status of ${task.title}`} name="status" onChange={(e) => handleStatusChange(task.id, e.target.value)} value={task.status} disabled={savingIds.includes(task.id)}
            className={`rounded-md border border-zinc-300 bg-white py-1 pl-2 pr-7 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:cursor-wait disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 ${extra}`} >
            <option value="TODO">To do</option>
            <option value="IN_PROGRESS">In progress</option>
            <option value="DONE">Done</option>
        </select>
    );

    // A project with no tasks at all gets a starting point, not "no tasks match your filters".
    if (tasks.length === 0) {
        return (
            <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700">
                <EmptyState icon={ListChecksIcon} title="No tasks in this project yet"
                    text="Add a task yourself, or describe the project on the AI Plan tab to get a full draft plan."
                    action={onCreateTask && <Button onClick={onCreateTask}><PlusIcon className="size-4" aria-hidden="true" /> New task</Button>} />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Filters and bulk actions */}
            <div className="flex flex-wrap items-center gap-3">
                <div role="group" aria-label="Task view" className="inline-flex rounded-md border border-zinc-300 bg-white p-0.5 dark:border-zinc-700 dark:bg-zinc-900">
                    {[{ id: "list", label: "List", icon: ListIcon }, { id: "board", label: "Board", icon: Columns3Icon }].map(({ id, label, icon: Icon }) => (
                        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-sm font-medium transition-colors ${view === id ? "bg-brand text-white shadow-sm" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"}`}>
                            <Icon className="size-3.5" aria-hidden="true" /> {label}
                        </button>
                    ))}
                </div>
                {Object.keys(filterOptions).map((name) => (
                    <select key={name} name={name} aria-label={`Filter by ${name}`} value={filters[name]} onChange={handleFilterChange} className={`${inputClass} w-auto py-1.5`} >
                        {filterOptions[name].map((opt) => (
                            <option key={opt.value || "all"} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                ))}

                {isFiltered && (
                    <Button variant="ghost" size="sm" onClick={resetFilters}><XIcon className="size-3.5" aria-hidden="true" /> Clear filters</Button>
                )}

                {count > 0 && (
                    <div className="ml-auto flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                        <span>{count} selected</span>
                        <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)} disabled={isDeleting}>
                            <Trash2Icon className="size-3.5" aria-hidden="true" /> Delete
                        </Button>
                    </div>
                )}
            </div>

            {filteredTasks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700">
                    <EmptyState icon={SearchIcon} title="No tasks match these filters" action={<Button variant="secondary" onClick={resetFilters}>Clear filters</Button>} compact />
                </div>
            ) : view === "board" ? (
                <div className="grid gap-4 md:grid-cols-3">
                    {boardColumns.map((col) => {
                        const colTasks = filteredTasks.filter((t) => t.status === col.status);
                        return (
                            <section key={col.status} aria-label={`${col.label}, ${colTasks.length} tasks`}
                                onDragOver={(e) => { e.preventDefault(); setDragOver(col.status); }}
                                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null); }}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setDragOver(null);
                                    const id = e.dataTransfer.getData("text/plain");
                                    const task = filteredTasks.find((t) => t.id === id);
                                    if (task && task.status !== col.status) handleStatusChange(id, col.status);
                                }}
                                className={`flex min-h-48 flex-col rounded-xl border bg-zinc-50 p-3 transition-colors dark:bg-zinc-900/60 ${dragOver === col.status ? "border-blue-400 bg-blue-50/60 dark:border-blue-500/60 dark:bg-blue-500/5" : "border-zinc-200 dark:border-zinc-800"}`}>
                                <header className="mb-3 flex items-center gap-2 px-1">
                                    <span className={`size-2 rounded-full ${col.dot}`} aria-hidden="true" />
                                    <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-100">{col.label}</h3>
                                    <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-medium text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700">{colTasks.length}</span>
                                </header>
                                <ul className="flex flex-1 flex-col gap-2.5">
                                    {colTasks.map((task) => {
                                        const { icon: Icon, color } = typeIcons[task.type] || {};
                                        return (
                                            <li key={task.id} draggable={!savingIds.includes(task.id)}
                                                onDragStart={(e) => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; }}
                                                className={`group cursor-grab rounded-lg border border-zinc-200 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-900 ${savingIds.includes(task.id) ? "opacity-50" : ""}`}>
                                                <div className="flex items-start gap-2">
                                                    {Icon && <Icon className={`mt-0.5 size-3.5 shrink-0 ${color}`} aria-hidden="true" />}
                                                    <button type="button" onClick={() => openTask(task)} className="min-w-0 text-left text-sm font-medium text-zinc-900 hover:text-blue-700 dark:text-zinc-100 dark:hover:text-blue-300">
                                                        {task.title}
                                                    </button>
                                                </div>
                                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                                    <PriorityBadge value={task.priority} />
                                                    <span className={`inline-flex items-center gap-1 text-xs ${isOverdue(task) ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
                                                        <CalendarIcon className="size-3" aria-hidden="true" /> {dueText(task)}
                                                    </span>
                                                    <span className="ml-auto" title={task.assignee?.name || "Unassigned"}>
                                                        <Avatar src={task.assignee?.image} name={task.assignee?.name} size="size-6" />
                                                    </span>
                                                </div>
                                                {/* Keyboard and touch users move a card with this instead of dragging */}
                                                <div className="mt-3 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                                                    {statusSelect(task, "w-full py-0.5 text-xs")}
                                                </div>
                                            </li>
                                        );
                                    })}
                                    {colTasks.length === 0 && (
                                        <li className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-400 dark:border-zinc-700">
                                            Drag a task here
                                        </li>
                                    )}
                                </ul>
                            </section>
                        );
                    })}
                </div>
            ) : (
                <>
                    {/* Table on large screens */}
                    <div className="hidden overflow-x-auto rounded-lg border border-zinc-200 lg:block dark:border-zinc-800">
                        <table className="min-w-full bg-white text-left text-sm text-zinc-900 dark:bg-zinc-900 dark:text-zinc-200">
                            <thead className="bg-zinc-50 text-xs font-medium text-zinc-500 dark:bg-zinc-800/50 dark:text-zinc-400">
                                <tr>
                                    <th scope="col" className="w-10 py-3 pl-4 pr-1">
                                        <input aria-label="Select all shown tasks" onChange={toggleSelectAll} checked={filteredTasks.length > 0 && selectedTasks.length === filteredTasks.length} type="checkbox" />
                                    </th>
                                    <th scope="col" className="px-3 py-3 font-medium">Task</th>
                                    <th scope="col" className="px-3 py-3 font-medium">Priority</th>
                                    <th scope="col" className="px-3 py-3 font-medium">Status</th>
                                    <th scope="col" className="px-3 py-3 font-medium">Assignee</th>
                                    <th scope="col" className="px-3 py-3 font-medium">Due</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                                {filteredTasks.map((task) => {
                                    const { icon: Icon, color } = typeIcons[task.type] || {};
                                    return (
                                        <tr key={task.id} onClick={() => openTask(task)} className={`cursor-pointer transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40 ${selectedTasks.includes(task.id) ? "bg-blue-50/60 dark:bg-blue-500/5" : ""}`} >
                                            <td onClick={e => e.stopPropagation()} className="py-3 pl-4 pr-1">
                                                <input type="checkbox" aria-label={`Select ${task.title}`} onChange={() => toggleOne(task.id)} checked={selectedTasks.includes(task.id)} />
                                            </td>
                                            <td className="max-w-md px-3 py-3">
                                                {/* A real link, so keyboard users can open the task too */}
                                                <a href={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`} onClick={(e) => { e.preventDefault(); e.stopPropagation(); openTask(task); }} className="block truncate font-medium hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-blue-300">
                                                    {task.title}
                                                </a>
                                                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                    {Icon && <Icon className={`size-3.5 ${color}`} aria-hidden="true" />}
                                                    {taskType[task.type] || task.type}
                                                </span>
                                            </td>
                                            <td className="px-3 py-3"><PriorityBadge value={task.priority} /></td>
                                            <td onClick={e => e.stopPropagation()} className="px-3 py-3">{statusSelect(task)}</td>
                                            <td className="px-3 py-3">
                                                <span className="flex items-center gap-2">
                                                    <Avatar src={task.assignee?.image} name={task.assignee?.name} />
                                                    <span className="truncate">{task.assignee?.name || "Unassigned"}</span>
                                                </span>
                                            </td>
                                            <td className={`whitespace-nowrap px-3 py-3 ${isOverdue(task) ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-600 dark:text-zinc-400"}`}>
                                                <span className="flex items-center gap-1.5">
                                                    <CalendarIcon className="size-3.5" aria-hidden="true" />
                                                    {dueText(task)}{isOverdue(task) && <span className="sr-only"> (overdue)</span>}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Cards on phones and tablets: tapping the card opens the task */}
                    <ul className="flex flex-col gap-3 lg:hidden">
                        {filteredTasks.map((task) => {
                            const { icon: Icon, color } = typeIcons[task.type] || {};
                            return (
                                <li key={task.id} className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                                    <div className="flex items-start gap-3">
                                        <input type="checkbox" className="mt-1" aria-label={`Select ${task.title}`} onChange={() => toggleOne(task.id)} checked={selectedTasks.includes(task.id)} />
                                        <button type="button" onClick={() => openTask(task)} className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-blue-600">
                                            <span className="block font-medium text-zinc-900 dark:text-zinc-100">{task.title}</span>
                                            <span className="mt-1 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                {Icon && <Icon className={`size-3.5 ${color}`} aria-hidden="true" />}
                                                {taskType[task.type] || task.type}
                                            </span>
                                        </button>
                                        <PriorityBadge value={task.priority} />
                                    </div>
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-sm dark:border-zinc-800">
                                        <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                                            <Avatar src={task.assignee?.image} name={task.assignee?.name} />
                                            {task.assignee?.name || "Unassigned"}
                                        </span>
                                        <span className={`flex items-center gap-1.5 text-xs ${isOverdue(task) ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
                                            <CalendarIcon className="size-3.5" aria-hidden="true" /> {dueText(task)}
                                        </span>
                                        {statusSelect(task)}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}

            {/* Confirm before deleting (replaces the browser's plain confirm box) */}
            <Dialog open={confirmOpen} onClose={() => !isDeleting && setConfirmOpen(false)} title={`Delete ${count} ${count === 1 ? "task" : "tasks"}?`} size="max-w-md"
                description="Their comments and links are deleted too. This can't be undone.">
                <div className="flex justify-end gap-3">
                    <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={isDeleting}>Cancel</Button>
                    <Button variant="danger" onClick={handleDelete} disabled={isDeleting}>
                        <Trash2Icon className="size-4" aria-hidden="true" /> {isDeleting ? "Deleting..." : "Delete"}
                    </Button>
                </div>
            </Dialog>
        </div>
    );
};

export default ProjectTasks;
