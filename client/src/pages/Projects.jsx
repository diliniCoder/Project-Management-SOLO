import { useState, useMemo } from "react";
import { useSelector } from "react-redux";
import { Plus, Search, FolderOpen, XIcon } from "lucide-react";
import ProjectCard from "../components/ProjectCard";
import CreateProjectDialog from "../components/CreateProjectDialog";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { inputClass } from "../components/ui/labels";

export default function Projects() {
    
    const projects = useSelector(
        (state) => state?.workspace?.currentWorkspace?.projects
    );

    const [searchTerm, setSearchTerm] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [filters, setFilters] = useState({
        status: "ALL",
        priority: "ALL",
    });

    const filteredProjects = useMemo(() => {
        let filtered = projects || [];

        if (searchTerm) {
            filtered = filtered.filter(
                (project) =>
                    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    project.description?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (filters.status !== "ALL") {
            filtered = filtered.filter((project) => project.status === filters.status);
        }

        if (filters.priority !== "ALL") {
            filtered = filtered.filter(
                (project) => project.priority === filters.priority
            );
        }

        return filtered;
    }, [projects, searchTerm, filters]);

    const hasProjects = (projects || []).length > 0;
    const isFiltered = searchTerm || filters.status !== "ALL" || filters.priority !== "ALL";
    const clearFilters = () => { setSearchTerm(""); setFilters({ status: "ALL", priority: "ALL" }); };
    const selectClass = `${inputClass} sm:w-44`;

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <PageHeader
                title="Projects"
                subtitle="Plan, track and review every project in this workspace."
                actions={<Button onClick={() => setIsDialogOpen(true)}><Plus className="size-4" aria-hidden="true" /> New project</Button>}
            />
            <CreateProjectDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />

            {hasProjects && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative w-full sm:max-w-sm">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                        <input type="search" aria-label="Search projects" onChange={(e) => setSearchTerm(e.target.value)} value={searchTerm} className={`${inputClass} pl-9`} placeholder="Search projects" />
                    </div>
                    <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} className={selectClass}>
                        <option value="ALL">All statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="PLANNING">Planning</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="ON_HOLD">On hold</option>
                        <option value="CANCELLED">Cancelled</option>
                    </select>
                    <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })} className={selectClass}>
                        <option value="ALL">All priorities</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                    </select>
                    {isFiltered && (
                        <Button variant="ghost" size="sm" onClick={clearFilters}><XIcon className="size-3.5" aria-hidden="true" /> Clear</Button>
                    )}
                </div>
            )}

            {filteredProjects.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700">
                    {hasProjects ? (
                        <EmptyState icon={Search} title="No projects match" text="Try another search word or clear the filters." action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
                    ) : (
                        <EmptyState icon={FolderOpen} title="No projects yet" text="Create a project, then describe it on the AI Plan tab to get a draft schedule." action={<Button onClick={() => setIsDialogOpen(true)}><Plus className="size-4" aria-hidden="true" /> Create your first project</Button>} />
                    )}
                </div>
            ) : (
                <>
                    {isFiltered && <p className="text-sm text-zinc-500 dark:text-zinc-400">{filteredProjects.length} of {projects.length} projects</p>}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                        {filteredProjects.map((project) => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
