import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, UsersIcon, FolderOpen, Plus } from "lucide-react";
import { format } from "date-fns";
import { useSelector } from "react-redux";
import CreateProjectDialog from "./CreateProjectDialog";
import { Card, CardHeader } from "./ui/Card";
import { PriorityBadge, ProjectStatusBadge } from "./ui/Badge";
import EmptyState from "./ui/EmptyState";
import Button from "./ui/Button";
import ProgressBar from "./ui/ProgressBar";

const ProjectOverview = () => {
    const currentWorkspace = useSelector((state) => state?.workspace?.currentWorkspace || null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const projects = currentWorkspace?.projects || [];

    if (!currentWorkspace) return null;

    return (
        <Card className="overflow-hidden">
            <CardHeader
                title="Projects"
                action={projects.length > 0 && (
                    <Link to="/projects" className="inline-flex items-center gap-1 rounded text-sm font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400">
                        View all <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                )}
            />

            {projects.length === 0 ? (
                <>
                    <EmptyState
                        icon={FolderOpen}
                        title="No projects yet"
                        text="Create a project, then describe it on the AI Plan tab to get a draft schedule."
                        action={<Button onClick={() => setIsDialogOpen(true)}><Plus className="size-4" aria-hidden="true" /> Create your first project</Button>}
                    />
                    <CreateProjectDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />
                </>
            ) : (
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
                    {projects.slice(0, 5).map((project) => (
                        <li key={project.id}>
                            <Link to={`/projectsDetail?id=${project.id}&tab=tasks`} className="block px-5 py-4 transition-colors hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none dark:hover:bg-zinc-800/50 dark:focus-visible:bg-zinc-800/50">
                                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                                    <div className="min-w-0 flex-1">
                                        <h3 className="truncate font-medium text-zinc-900 dark:text-zinc-100">{project.name}</h3>
                                        <p className="mt-0.5 line-clamp-1 text-sm text-zinc-500 dark:text-zinc-400">
                                            {project.description || "No description"}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <PriorityBadge value={project.priority} />
                                        <ProjectStatusBadge value={project.status} />
                                    </div>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                                    <span className="flex items-center gap-1.5">
                                        <UsersIcon className="size-3.5" aria-hidden="true" />
                                        {project.members?.length || 0} member{project.members?.length === 1 ? "" : "s"}
                                    </span>
                                    {project.end_date && (
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="size-3.5" aria-hidden="true" />
                                            Due {format(new Date(project.end_date), "MMM d, yyyy")}
                                        </span>
                                    )}
                                    <span className="ml-auto flex w-full items-center gap-2 sm:w-48">
                                        <ProgressBar value={project.progress} label={`${project.name} progress`} />
                                        <span className="w-9 text-right font-medium text-zinc-700 dark:text-zinc-300">{project.progress || 0}%</span>
                                    </span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

export default ProjectOverview;
