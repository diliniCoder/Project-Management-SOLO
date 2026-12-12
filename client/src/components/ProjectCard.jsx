import { Link } from "react-router-dom";
import { CalendarIcon, ListChecksIcon } from "lucide-react";
import { format } from "date-fns";
import { PriorityBadge, ProjectStatusBadge } from "./ui/Badge";
import Avatar from "./ui/Avatar";

// Colour strip along the top of the card, matching the status badge.
const statusStrip = {
    PLANNING: "bg-zinc-400",
    ACTIVE: "bg-emerald-500",
    ON_HOLD: "bg-amber-500",
    COMPLETED: "bg-blue-600",
    CANCELLED: "bg-red-500",
};

// Small circular progress meter. The number in the middle is the value, so colour is never the only cue.
function ProgressRing({ value = 0, label }) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    const r = 18;
    const c = 2 * Math.PI * r;
    return (
        <div className="relative size-12 shrink-0" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <svg viewBox="0 0 44 44" className="size-12 -rotate-90" aria-hidden="true">
                <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" className="stroke-zinc-100 dark:stroke-zinc-800" />
                <circle cx="22" cy="22" r={r} fill="none" strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c}
                    className={`transition-[stroke-dashoffset] duration-500 ${pct === 100 ? "stroke-emerald-500" : "stroke-blue-600 dark:stroke-blue-400"}`} />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">{pct}%</span>
        </div>
    );
}

const ProjectCard = ({ project }) => {
    const taskCount = project.tasks?.length || 0;
    const doneCount = project.tasks?.filter((t) => t.status === "DONE").length || 0;
    const members = project.members || [];
    const shown = members.slice(0, 4);
    const extra = members.length - shown.length;

    return (
        <Link to={`/projectsDetail?id=${project.id}&tab=tasks`}
            className="group relative flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white p-5 pt-6 shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
            <span className={`absolute inset-x-0 top-0 h-1 ${statusStrip[project.status] || "bg-zinc-300"}`} aria-hidden="true" />

            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-zinc-900 transition-colors group-hover:text-blue-700 dark:text-zinc-100 dark:group-hover:text-blue-300">
                        {project.name}
                    </h3>
                    <div className="mt-1.5"><ProjectStatusBadge value={project.status} /></div>
                </div>
                <ProgressRing value={project.progress} label={`${project.name} progress`} />
            </div>

            <p className="mt-3 line-clamp-2 min-h-10 text-sm text-zinc-500 dark:text-zinc-400">
                {project.description || "No description"}
            </p>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <div className="flex items-center -space-x-2" aria-label={`${members.length} member${members.length === 1 ? "" : "s"}`}>
                    {shown.map((m) => (
                        <span key={m.id || m.userId} title={m.user?.name} className="rounded-full ring-2 ring-white dark:ring-zinc-900">
                            <Avatar src={m.user?.image} name={m.user?.name} size="size-7" />
                        </span>
                    ))}
                    {extra > 0 && (
                        <span className="grid size-7 place-items-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-600 ring-2 ring-white dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-900">+{extra}</span>
                    )}
                    {members.length === 0 && <span className="text-xs text-zinc-400">No members</span>}
                </div>
                <PriorityBadge value={project.priority} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5"><ListChecksIcon className="size-3.5" aria-hidden="true" />{doneCount} of {taskCount} task{taskCount === 1 ? "" : "s"} done</span>
                {project.end_date && (
                    <span className="flex items-center gap-1.5"><CalendarIcon className="size-3.5" aria-hidden="true" />Due {format(new Date(project.end_date), "d MMM")}</span>
                )}
            </div>
        </Link>
    );
};

export default ProjectCard;
