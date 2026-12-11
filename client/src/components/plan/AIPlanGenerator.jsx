// "AI Plan" tab: describe the project -> AI drafts a WBS -> our CPM code schedules it ->
// the lead edits the plan, sees WBS / network / Gantt, then adds it to the project as tasks.

import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useAuth, useUser } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import { SparklesIcon, Loader2Icon, ListIcon, NetworkIcon, GanttChartIcon, FolderTreeIcon, CheckIcon, AlertTriangleIcon } from "lucide-react";
import api from "../../configs/api";
import { fetchWorkspaces } from "../../features/workspaceSlice";
import { PlanTable, WbsTree, NetworkDiagram, GanttChart } from "./PlanViews";
import { mergeSchedule } from "./planUtils";

const VIEWS = [
    { key: "list", label: "Tasks", icon: ListIcon },
    { key: "wbs", label: "WBS", icon: FolderTreeIcon },
    { key: "network", label: "Network", icon: NetworkIcon },
    { key: "gantt", label: "Gantt", icon: GanttChartIcon },
];

const today = () => new Date().toISOString().slice(0, 10);
const errorText = (err) => err?.response?.data?.message || err.message || "Something went wrong";

export default function AIPlanGenerator({ project }) {
    const { getToken } = useAuth();
    const { user } = useUser();
    const dispatch = useDispatch();
    const currentWorkspace = useSelector((state) => state.workspace.currentWorkspace);
    // Same rule as the server: the project lead or an admin of the project's workspace may plan.
    const isAdmin = currentWorkspace?.id === project.workspaceId
        && currentWorkspace.members?.some((m) => m.userId === user?.id && m.role === "ADMIN");
    const canPlan = user?.id === project.team_lead || !!isAdmin;
    const hasTasks = (project.tasks?.length || 0) > 0;

    const [definition, setDefinition] = useState(project.description || "");
    const [startDate, setStartDate] = useState(project.start_date ? String(project.start_date).slice(0, 10) : today());
    const [plan, setPlan] = useState(null);
    const [schedule, setSchedule] = useState(null);
    const [problems, setProblems] = useState([]);
    const [view, setView] = useState("list");
    const [busy, setBusy] = useState(""); // "", "generate", "schedule", "apply", "load"
    const [saved, setSaved] = useState(false); // showing the plan already stored in the project
    const [handMade, setHandMade] = useState(0); // project tasks that were not added from an AI plan
    const auth = async () => ({ headers: { Authorization: `Bearer ${await getToken()}` } });

    // Loads the schedule of the tasks added from AI plans. Hand-made tasks are not part of it;
    // a project with only hand-made tasks has no saved plan, so the generator is shown instead.
    const loadSaved = async (isStopped = () => false) => {
        setBusy("load");
        try {
            const { data } = await api.get(`/api/plan/${project.id}`, await auth());
            if (isStopped()) return;
            setHandMade(data.handMadeTasks || 0);
            if (data.schedule) {
                setPlan(data.plan);
                setSchedule(data.schedule);
                if (data.startDate) setStartDate(data.startDate);
                setProblems([]);
                setSaved(true);
                setView("gantt");
            }
        } catch (err) {
            if (!isStopped()) toast.error(errorText(err));
        } finally {
            if (!isStopped()) setBusy("");
        }
    };

    useEffect(() => {
        if (!hasTasks) return;
        let stop = false;
        loadSaved(() => stop);
        return () => { stop = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [project.id, hasTasks]);

    // Leave the saved schedule and draft another plan; it is added after the existing phases.
    const startAnotherPlan = () => {
        setPlan(null);
        setSchedule(null);
        setProblems([]);
        setSaved(false);
        setView("list");
    };

    const generate = async () => {
        setBusy("generate");
        setProblems([]);
        try {
            const { data } = await api.post("/api/plan/generate", { projectId: project.id, definition, startDate }, await auth());
            setPlan(data.plan);
            setSchedule(data.schedule);
            setSaved(false);
            setView("list");
            toast.success(`Drafted ${data.plan.tasks.length} tasks${data.attempts > 1 ? ` (fixed after ${data.attempts} tries)` : ""}`);
        } catch (err) {
            toast.error(errorText(err));
        } finally {
            setBusy("");
        }
    };

    // Re-schedule after every edit (debounced); the server validates and runs CPM.
    const pending = useRef(null);
    const editPlan = (next) => {
        setPlan(next);
        clearTimeout(pending.current);
        pending.current = setTimeout(() => reschedule(next, startDate), 500);
    };
    const reschedule = async (next, start) => {
        setBusy("schedule");
        try {
            const { data } = await api.post("/api/plan/schedule", { plan: next, startDate: start }, await auth());
            setSchedule(data.schedule);
            setProblems([]);
        } catch (err) {
            setProblems(err?.response?.data?.errors || [errorText(err)]);
        } finally {
            setBusy("");
        }
    };
    useEffect(() => () => clearTimeout(pending.current), []);

    const apply = async () => {
        setBusy("apply");
        try {
            const { data } = await api.post("/api/plan/apply", { projectId: project.id, plan, startDate }, await auth());
            toast.success(data.message);
            dispatch(fetchWorkspaces({ getToken }));
            await loadSaved(); // show every planned task of the project, not only this draft
        } catch (err) {
            if (err?.response?.data?.errors) setProblems(err.response.data.errors);
            toast.error(errorText(err));
        } finally {
            setBusy("");
        }
    };

    const rows = useMemo(() => mergeSchedule(plan, schedule), [plan, schedule]);
    const editable = !saved && canPlan;
    const tooShort = definition.trim().length < 30;

    return (
        <div className="space-y-5">
            {/* Definition */}
            {!saved && (
                <div className="rounded border border-zinc-200 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
                    <div className="mb-3 flex items-center gap-2">
                        <SparklesIcon className="size-4 text-blue-500" />
                        <h2 className="font-medium">Plan this project with AI</h2>
                    </div>
                    {hasTasks && (
                        <p className="mb-3 rounded bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
                            This project already has tasks. A new plan is added next to them, numbered after any existing plan phases.
                            Tasks added by hand stay as they are and are not part of the AI schedule.
                        </p>
                    )}
                    <label htmlFor="plan-definition" className="text-sm text-zinc-600 dark:text-zinc-400">
                        Project definition: goal, scope, main features, constraints
                    </label>
                    <textarea id="plan-definition" rows={5} maxLength={4000} value={definition} onChange={(e) => setDefinition(e.target.value)}
                        placeholder="e.g. A mobile app for a pharmacy chain so customers can upload prescriptions, get a price quote and choose delivery. Team of 4, must launch before April."
                        className="mt-1 w-full rounded border border-zinc-300 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900" />
                    <div className="mt-3 flex flex-wrap items-end gap-3">
                        <label className="text-sm text-zinc-600 dark:text-zinc-400">
                            Start date
                            <input type="date" value={startDate} onChange={(e) => { setStartDate(e.target.value); if (plan) reschedule(plan, e.target.value); }}
                                className="mt-1 block rounded border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900" />
                        </label>
                        <button type="button" onClick={generate} disabled={!canPlan || tooShort || !!busy}
                            className="flex items-center gap-2 rounded bg-gradient-to-br from-blue-500 to-blue-600 px-4 py-2 text-sm text-white disabled:opacity-50">
                            {busy === "generate" ? <Loader2Icon className="size-4 animate-spin" /> : <SparklesIcon className="size-4" />}
                            {busy === "generate" ? "Drafting plan…" : plan ? "Generate again" : "Generate plan"}
                        </button>
                        <span className="text-xs text-zinc-500">
                            {!canPlan ? "Only the project lead or a workspace admin can plan this project." : tooShort ? "Write at least a couple of sentences." : "The AI drafts; durations and order are yours to check."}
                        </span>
                    </div>
                </div>
            )}

            {problems.length > 0 && (
                <div role="alert" className="flex gap-2 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                    <ul className="list-disc pl-4">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
                </div>
            )}

            {busy === "load" && <p className="text-sm text-zinc-500">Loading the project schedule…</p>}

            {plan && schedule && (
                <div className="space-y-4">
                    {/* Summary */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-6 text-sm">
                            <div><div className="text-zinc-500">Tasks</div><div className="text-xl font-semibold">{plan.tasks.length}</div></div>
                            <div><div className="text-zinc-500">Duration</div><div className="text-xl font-semibold">{schedule.durationDays} days</div></div>
                            <div><div className="text-zinc-500">Finishes</div><div className="text-xl font-semibold">{schedule.finishDate || "—"}</div></div>
                            <div className="min-w-0">
                                <div className="text-zinc-500">Critical path</div>
                                <div className="font-mono text-sm text-red-600 dark:text-red-400">{schedule.criticalPath.map((id) => (saved ? (plan.tasks.find((t) => t.id === id)?.title || id) : id)).join(" → ")}</div>
                            </div>
                        </div>
                        {!saved && canPlan && (
                            <button type="button" onClick={apply} disabled={!!busy || problems.length > 0}
                                className="flex items-center gap-2 rounded bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700 disabled:opacity-50">
                                {busy === "apply" ? <Loader2Icon className="size-4 animate-spin" /> : <CheckIcon className="size-4" />}
                                Add {plan.tasks.length} tasks to project
                            </button>
                        )}
                        {saved && (
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-emerald-100 px-2 py-1 text-xs text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                                    Schedule of the tasks added from AI plans
                                </span>
                                {canPlan && (
                                    <button type="button" onClick={startAnotherPlan} disabled={!!busy}
                                        className="flex items-center gap-2 rounded border border-blue-500 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/40">
                                        <SparklesIcon className="size-4" /> Add another plan
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* View switcher */}
                    <div className="inline-flex overflow-hidden rounded border border-zinc-200 dark:border-zinc-800" role="tablist">
                        {VIEWS.map((v) => (
                            <button key={v.key} type="button" role="tab" aria-selected={view === v.key} onClick={() => setView(v.key)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-sm ${view === v.key ? "bg-zinc-100 dark:bg-zinc-800" : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"}`}>
                                <v.icon className="size-3.5" />{v.label}
                            </button>
                        ))}
                        {busy === "schedule" && <span className="flex items-center px-2 text-xs text-zinc-500"><Loader2Icon className="size-3 animate-spin" /></span>}
                    </div>

                    {view === "list" && <PlanTable rows={rows} plan={plan} editable={editable} onChange={editPlan} />}
                    {view === "wbs" && <WbsTree rows={rows} projectName={project.name} totalDays={schedule.durationDays} />}
                    {view === "network" && <NetworkDiagram rows={rows} dependencies={plan.dependencies} />}
                    {view === "gantt" && <GanttChart rows={rows} totalDays={schedule.durationDays} startDate={schedule.finishDate ? startDate : null} />}

                    <p className="text-xs text-zinc-500">
                        Red = critical path (any delay there delays the whole project). Slack = days a task can slip without moving the finish date.
                        Days are calendar days counted from the start date.
                        {saved && handMade > 0 && ` ${handMade} task${handMade === 1 ? " was" : "s were"} added by hand and ${handMade === 1 ? "is" : "are"} not part of this schedule (see the Tasks tab).`}
                    </p>
                </div>
            )}
        </div>
    );
}
