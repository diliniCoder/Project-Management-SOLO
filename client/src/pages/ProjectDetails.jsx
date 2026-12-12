import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeftIcon, PlusIcon, SettingsIcon, BarChart3Icon, CalendarIcon, FileStackIcon, SparklesIcon, ListChecksIcon, CircleCheckIcon, LoaderIcon, UsersIcon, SearchXIcon } from "lucide-react";
import Button from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { ProjectStatusBadge } from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import ProgressBar from "../components/ui/ProgressBar";
import AIPlanGenerator from "../components/plan/AIPlanGenerator";
import ProjectAnalytics from "../components/ProjectAnalytics";
import ProjectSettings from "../components/ProjectSettings";
import CreateTaskDialog from "../components/CreateTaskDialog";
import ProjectCalendar from "../components/ProjectCalendar";
import ProjectTasks from "../components/ProjectTasks";

export default function ProjectDetail() {

    const [searchParams, setSearchParams] = useSearchParams();
    const tab = searchParams.get('tab');
    const id = searchParams.get('id');

    const navigate = useNavigate();
    const projects = useSelector((state) => state?.workspace?.currentWorkspace?.projects || []);

    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [showCreateTask, setShowCreateTask] = useState(false);
    const [activeTab, setActiveTab] = useState(tab || "tasks");

    useEffect(() => {
        if (tab) setActiveTab(tab);
    }, [tab]);

    useEffect(() => {
        if (projects && projects.length > 0) {
            const proj = projects.find((p) => p.id === id);
            setProject(proj);
            setTasks(proj?.tasks || []);
        }
    }, [id, projects]);

    if (!project) {
        return (
            <Card className="mx-auto mt-10 max-w-lg">
                <EmptyState icon={SearchXIcon} title="Project not found"
                    text="It may have been deleted, or it belongs to another workspace."
                    action={<Button variant="secondary" onClick={() => navigate('/projects')}><ArrowLeftIcon className="size-4" aria-hidden="true" /> Back to projects</Button>} />
            </Card>
        );
    }

    const stats = [
        { label: "Total tasks", value: tasks.length, icon: ListChecksIcon },
        { label: "Completed", value: tasks.filter((t) => t.status === "DONE").length, icon: CircleCheckIcon },
        { label: "In progress", value: tasks.filter((t) => t.status === "IN_PROGRESS").length, icon: LoaderIcon },
        { label: "Team members", value: project.members?.length || 0, icon: UsersIcon },
    ];

    const tabs = [
        { key: "tasks", label: "Tasks", icon: FileStackIcon },
        { key: "calendar", label: "Calendar", icon: CalendarIcon },
        { key: "analytics", label: "Analytics", icon: BarChart3Icon },
        { key: "plan", label: "AI Plan", icon: SparklesIcon },
        { key: "settings", label: "Settings", icon: SettingsIcon },
    ];

    return (
        <div className="mx-auto max-w-6xl space-y-6 text-zinc-900 dark:text-white">
            {/* Header */}
            <div>
                <Link to="/projects" className="inline-flex items-center gap-1.5 rounded text-sm text-zinc-500 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-400 dark:hover:text-white">
                    <ArrowLeftIcon className="size-4" aria-hidden="true" /> Projects
                </Link>
                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
                            <ProjectStatusBadge value={project.status} />
                        </div>
                        {project.description && <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">{project.description}</p>}
                        <div className="mt-3 flex max-w-xs items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                            <ProgressBar value={project.progress} label="Project progress" />
                            <span className="whitespace-nowrap font-medium text-zinc-700 dark:text-zinc-300">{project.progress || 0}% done</span>
                        </div>
                    </div>
                    <Button onClick={() => setShowCreateTask(true)}>
                        <PlusIcon className="size-4" aria-hidden="true" /> New task
                    </Button>
                </div>
            </div>

            {/* Info cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {stats.map(({ label, value, icon: Icon }) => (
                    <Card key={label} className="flex items-center justify-between px-4 py-3.5">
                        <div>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
                            <p className="text-2xl font-semibold tracking-tight">{value}</p>
                        </div>
                        <Icon className="size-5 text-zinc-400" aria-hidden="true" />
                    </Card>
                ))}
            </div>

            {/* Tabs */}
            <div>
                <div className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                    <div role="tablist" aria-label="Project sections" className="flex min-w-max gap-1 border-b border-zinc-200 dark:border-zinc-800">
                        {tabs.map((tabItem) => {
                            const selected = activeTab === tabItem.key;
                            return (
                                <button key={tabItem.key} type="button" role="tab" aria-selected={selected}
                                    onClick={() => { setActiveTab(tabItem.key); setSearchParams({ id: id, tab: tabItem.key }) }}
                                    className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${selected
                                        ? "border-blue-600 text-blue-700 dark:border-blue-400 dark:text-blue-300"
                                        : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-white"}`} >
                                    <tabItem.icon className="size-4" aria-hidden="true" />
                                    {tabItem.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="mt-6" role="tabpanel">
                    {activeTab === "tasks" && <ProjectTasks tasks={tasks} onCreateTask={() => setShowCreateTask(true)} />}
                    {activeTab === "analytics" && <ProjectAnalytics tasks={tasks} project={project} />}
                    {activeTab === "calendar" && <ProjectCalendar tasks={tasks} />}
                    {activeTab === "plan" && (
                        <div className="max-w-6xl">
                            <AIPlanGenerator project={project} />
                        </div>
                    )}
                    {activeTab === "settings" && <ProjectSettings project={project} />}
                </div>
            </div>

            {/* Create Task Modal */}
            {showCreateTask && <CreateTaskDialog showCreateTask={showCreateTask} setShowCreateTask={setShowCreateTask} projectId={id} />}
        </div>
    );
}
