import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ChevronRightIcon, SettingsIcon, KanbanIcon, ChartColumnIcon, CalendarIcon, SparklesIcon } from 'lucide-react';
import { useSelector } from 'react-redux';

const ProjectSidebar = () => {

    const location = useLocation();

    const [expandedProjects, setExpandedProjects] = useState(new Set());
    const [searchParams] = useSearchParams();

    const projects = useSelector(
        (state) => state?.workspace?.currentWorkspace?.projects || []
    );

    const getProjectSubItems = (projectId) => [
        { title: 'Tasks', icon: KanbanIcon, url: `/projectsDetail?id=${projectId}&tab=tasks` },
        { title: 'Analytics', icon: ChartColumnIcon, url: `/projectsDetail?id=${projectId}&tab=analytics` },
        { title: 'Calendar', icon: CalendarIcon, url: `/projectsDetail?id=${projectId}&tab=calendar` },
        { title: 'AI Plan', tab: 'plan', icon: SparklesIcon, url: `/projectsDetail?id=${projectId}&tab=plan` },
        { title: 'Settings', icon: SettingsIcon, url: `/projectsDetail?id=${projectId}&tab=settings` }
    ];

    const toggleProject = (id) => {
        const newSet = new Set(expandedProjects);
        newSet.has(id) ? newSet.delete(id) : newSet.add(id);
        setExpandedProjects(newSet);
    };

    return (
        <div className="mt-6 px-3">
            <div className="flex items-center justify-between px-3 py-1.5">
                <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Projects
                </h3>
                <Link to="/projects" className="rounded text-xs font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-blue-400">
                    View all
                </Link>
            </div>

            {projects.length === 0 && (
                <p className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">No projects yet</p>
            )}

            <ul className="space-y-0.5">
                {projects.map((project) => {
                    const isOpen = expandedProjects.has(project.id);
                    return (
                        <li key={project.id}>
                            <button type="button" onClick={() => toggleProject(project.id)} aria-expanded={isOpen}
                                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white">
                                <ChevronRightIcon className={`size-3.5 shrink-0 text-zinc-400 transition-transform ${isOpen ? 'rotate-90' : ''}`} aria-hidden="true" />
                                <span className="size-2 shrink-0 rounded-sm bg-brand dark:bg-blue-400" aria-hidden="true" />
                                <span className="truncate text-sm">{project.name}</span>
                            </button>

                            {isOpen && (
                                <div className="ml-6 mt-0.5 space-y-0.5 border-l border-zinc-200 pl-2 dark:border-zinc-800">
                                    {getProjectSubItems(project.id).map((subItem) => {
                                        const tab = subItem.tab || subItem.title.toLowerCase();
                                        const isActive =
                                            location.pathname === `/projectsDetail` &&
                                            searchParams.get('id') === project.id &&
                                            searchParams.get('tab') === tab;

                                        return (
                                            <Link key={subItem.title} to={subItem.url} aria-current={isActive ? 'page' : undefined}
                                                className={`flex items-center gap-2.5 rounded-md px-3 py-1.5 text-xs transition-colors ${isActive ? 'bg-blue-50 font-medium text-brand dark:bg-blue-500/10 dark:text-blue-300' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white'}`} >
                                                <subItem.icon className="size-3.5" aria-hidden="true" />
                                                {subItem.title}
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default ProjectSidebar;
