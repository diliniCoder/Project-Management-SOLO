import { Link } from "react-router-dom";
import { CalendarIcon, ListChecksIcon, UsersIcon } from "lucide-react";
import { format } from "date-fns";
import { PriorityBadge, ProjectStatusBadge } from "./ui/Badge";
import ProgressBar from "./ui/ProgressBar";

const ProjectCard = ({ project }) => {
    const taskCount = project.tasks?.length || 0;
    const memberCount = project.members?.length || 0;

    return (
        <Link to={`/projectsDetail?id=${project.id}&tab=tasks`}
            className="group flex flex-col rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700">
            <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 truncate font-semibold text-zinc-900 transition-colors group-hover:text-blue-700 dark:text-zinc-100 dark:group-hover:text-blue-300">
                    {project.name}
                </h3>
                <ProjectStatusBadge value={project.status} />
            </div>
            <p className="mt-1.5 line-clamp-2 min-h-10 text-sm text-zinc-500 dark:text-zinc-400">
                {project.description || "No description"}
            </p>

            <div className="mt-4 flex items-center gap-2">
                <ProgressBar value={project.progress} label={`${project.name} progress`} />
                <span className="w-9 text-right text-xs font-medium text-zinc-700 dark:text-zinc-300">{project.progress || 0}%</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-4 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                <PriorityBadge value={project.priority} />
                <span className="flex items-center gap-1.5"><ListChecksIcon className="size-3.5" aria-hidden="true" />{taskCount} task{taskCount === 1 ? "" : "s"}</span>
                <span className="flex items-center gap-1.5"><UsersIcon className="size-3.5" aria-hidden="true" />{memberCount}</span>
                {project.end_date && (
                    <span className="flex items-center gap-1.5"><CalendarIcon className="size-3.5" aria-hidden="true" />{format(new Date(project.end_date), "MMM d")}</span>
                )}
            </div>
        </Link>
    );
};

export default ProjectCard;
