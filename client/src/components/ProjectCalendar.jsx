import { useState } from "react";
import { Link } from "react-router-dom";
import { format, getDay, isSameDay, isBefore, isToday, startOfDay, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, subMonths } from "date-fns";
import { AlertTriangleIcon, CalendarIcon, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { Card, CardHeader } from "./ui/Card";
import { PriorityBadge, TaskStatusBadge } from "./ui/Badge";
import Avatar from "./ui/Avatar";
import { taskType } from "./ui/labels";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const taskLink = (task) => `/taskDetails?projectId=${task.projectId}&taskId=${task.id}`;

// One compact row for a task in the side lists.
function TaskRow({ task, overdue }) {
    return (
        <li>
            <Link to={taskLink(task)} className="block rounded-md px-3 py-2 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none dark:hover:bg-zinc-800/60 dark:focus-visible:bg-zinc-800/60">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                <p className={`mt-0.5 text-xs ${overdue ? "font-medium text-red-600 dark:text-red-400" : "text-zinc-500 dark:text-zinc-400"}`}>
                    {overdue ? "Was due" : "Due"} {format(new Date(task.due_date), "EEE, MMM d")} · {taskType[task.type] || task.type}
                </p>
            </Link>
        </li>
    );
}

const ProjectCalendar = ({ tasks }) => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const today = startOfDay(new Date());
    const getTasksForDate = (date) => tasks.filter((task) => task.due_date && isSameDay(new Date(task.due_date), date));
    const isLate = (task) => task.due_date && task.status !== "DONE" && isBefore(new Date(task.due_date), today);

    const upcomingTasks = tasks
        .filter((task) => task.due_date && !isBefore(new Date(task.due_date), today) && task.status !== "DONE")
        .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))
        .slice(0, 5);

    const overdueTasks = tasks.filter(isLate);

    const daysInMonth = eachDayOfInterval({ start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) });
    // Empty cells before the 1st so each date sits under the right weekday.
    const leadingBlanks = getDay(startOfMonth(currentMonth));
    const selectedTasks = getTasksForDate(selectedDate);

    const navButton = "inline-flex size-8 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white";

    return (
        <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
                <Card>
                    <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
                        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{format(currentMonth, "MMMM yyyy")}</h2>
                        <div className="flex items-center gap-1">
                            <button type="button" className={navButton} onClick={() => setCurrentMonth((m) => subMonths(m, 1))} aria-label="Previous month">
                                <ChevronLeft className="size-4" aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => { setCurrentMonth(new Date()); setSelectedDate(new Date()); }} className="rounded-md px-2.5 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-300 dark:hover:bg-zinc-800">
                                Today
                            </button>
                            <button type="button" className={navButton} onClick={() => setCurrentMonth((m) => addMonths(m, 1))} aria-label="Next month">
                                <ChevronRight className="size-4" aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div className="p-3 sm:p-4">
                        <div className="mb-2 grid grid-cols-7 text-center text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                            {Array.from({ length: leadingBlanks }, (_, i) => <div key={`blank-${i}`} aria-hidden="true" />)}
                            {daysInMonth.map((day) => {
                                const dayTasks = getTasksForDate(day);
                                const isSelected = isSameDay(day, selectedDate);
                                const hasOverdue = dayTasks.some(isLate);
                                const label = `${format(day, "EEEE, MMMM d")}${dayTasks.length ? `, ${dayTasks.length} task${dayTasks.length === 1 ? "" : "s"} due` : ""}`;

                                return (
                                    <button key={day.toISOString()} type="button" onClick={() => setSelectedDate(day)} aria-label={label} aria-pressed={isSelected}
                                        className={`flex h-11 flex-col items-center justify-center rounded-md text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 sm:h-16
                                        ${isSelected ? "bg-blue-600 text-white" : "text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"}
                                        ${!isSelected && isToday(day) ? "font-semibold text-blue-700 ring-1 ring-inset ring-blue-600/40 dark:text-blue-300" : ""}`}>
                                        <span>{format(day, "d")}</span>
                                        {dayTasks.length > 0 && (
                                            <span className="mt-1 flex items-center gap-1">
                                                <span className={`size-1.5 rounded-full ${isSelected ? "bg-white" : hasOverdue ? "bg-red-500" : "bg-blue-600 dark:bg-blue-400"}`} aria-hidden="true" />
                                                <span className={`hidden text-[11px] sm:inline ${isSelected ? "text-blue-100" : "text-zinc-500 dark:text-zinc-400"}`}>{dayTasks.length}</span>
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </Card>

                <Card>
                    <CardHeader title={`Due ${isToday(selectedDate) ? "today" : format(selectedDate, "EEEE, MMM d")}`} icon={CalendarIcon} />
                    {selectedTasks.length === 0 ? (
                        <p className="px-5 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">Nothing is due on this day</p>
                    ) : (
                        <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {selectedTasks.map((task) => (
                                <li key={task.id}>
                                    <Link to={taskLink(task)} className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{task.title}</p>
                                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                                                <Avatar src={task.assignee?.image} name={task.assignee?.name} size="size-4" />
                                                {task.assignee?.name || "Unassigned"} · {taskType[task.type] || task.type}
                                            </p>
                                        </div>
                                        <PriorityBadge value={task.priority} />
                                        <TaskStatusBadge value={task.status} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <div className="space-y-6">
                <Card>
                    <CardHeader title="Coming up" icon={Clock} />
                    {upcomingTasks.length === 0 ? (
                        <p className="px-5 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">No upcoming due dates</p>
                    ) : (
                        <ul className="p-2">{upcomingTasks.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
                    )}
                </Card>

                {overdueTasks.length > 0 && (
                    <Card className="border-red-200 dark:border-red-500/40">
                        <div className="flex items-center justify-between border-b border-red-200 px-5 py-3.5 dark:border-red-500/40">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300">
                                <AlertTriangleIcon className="size-4" aria-hidden="true" /> Overdue
                            </h2>
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">{overdueTasks.length}</span>
                        </div>
                        <ul className="p-2">
                            {overdueTasks.slice(0, 5).map((task) => <TaskRow key={task.id} task={task} overdue />)}
                            {overdueTasks.length > 5 && (
                                <li className="px-3 pb-1 pt-2 text-xs text-zinc-500 dark:text-zinc-400">and {overdueTasks.length - 5} more</li>
                            )}
                        </ul>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default ProjectCalendar;
