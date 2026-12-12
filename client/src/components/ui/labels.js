// Readable labels and colours for the values the API sends (ACTIVE, IN_PROGRESS, HIGH ...).
// Keeping them in one file means a status looks the same on every screen.

export const projectStatus = {
    PLANNING: { label: "Planning", tone: "neutral" },
    ACTIVE: { label: "Active", tone: "green" },
    ON_HOLD: { label: "On hold", tone: "amber" },
    COMPLETED: { label: "Completed", tone: "blue" },
    CANCELLED: { label: "Cancelled", tone: "red" },
};

export const taskStatus = {
    TODO: { label: "To do", tone: "neutral" },
    IN_PROGRESS: { label: "In progress", tone: "amber" },
    DONE: { label: "Done", tone: "green" },
};

// High is red everywhere (it used to be green on the dashboard and red in the task list).
export const priority = {
    LOW: { label: "Low", tone: "neutral" },
    MEDIUM: { label: "Medium", tone: "amber" },
    HIGH: { label: "High", tone: "red" },
};

export const taskType = {
    TASK: "Task",
    BUG: "Bug",
    FEATURE: "Feature",
    IMPROVEMENT: "Improvement",
    OTHER: "Other",
};

export const role = {
    ADMIN: "Admin",
    MEMBER: "Member",
};

export const tones = {
    neutral: "bg-zinc-100 text-zinc-700 ring-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
    amber: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
    blue: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30",
    red: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30",
    purple: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/30",
};

// Turns any leftover value like "SOME_VALUE" into "Some value".
export const humanize = (value) =>
    value ? value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ") : "";

// Shared form field styles.
export const inputClass =
    "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 " +
    "focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 " +
    "dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500";

export const labelClass = "block text-sm font-medium text-zinc-700 dark:text-zinc-300";
