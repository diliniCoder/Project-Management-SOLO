import { randomUUID } from "crypto";
import prisma from "../config/prisma.js";
import { currentUserId, projectAccess } from "../lib/access.js";
import { HttpError } from "../lib/validation.js";
import { computeSchedule } from "../planning/cpm.js";
import { validatePlan } from "../planning/validate.js";
import { draftPlan } from "../planning/llm.js";
import { compareWbs, nextPhaseNumber } from "../planning/wbs.js";

// Each user may ask the AI for at most 10 plans an hour (protects the API key's quota).
const GENERATIONS_PER_HOUR = 10;
const recent = new Map();
function allowGeneration(userId) {
    const now = Date.now();
    const times = (recent.get(userId) || []).filter((t) => now - t < 60 * 60 * 1000);
    if (times.length >= GENERATIONS_PER_HOUR) return false;
    times.push(now);
    recent.set(userId, times);
    return true;
}

async function projectForLead(projectId, userId) {
    const access = await projectAccess(projectId, userId, { members: true });
    if (!access.canManage) throw new HttpError(403, "Only the project lead or a workspace admin can plan this project");
    return access.project;
}

const validDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// POST /api/plan/generate  { projectId, definition, startDate }
export const generatePlan = async (req, res) => {
    const userId = await currentUserId(req);
    const { projectId, definition, startDate } = req.body;
    const project = await projectForLead(projectId, userId);

    const text = typeof definition === "string" ? definition.trim() : "";
    if (text.length < 30) return res.status(400).json({ message: "Describe the project in at least a couple of sentences (30+ characters)." });
    if (text.length > 4000) return res.status(400).json({ message: "Keep the project definition under 4,000 characters." });
    if (startDate && !validDate(startDate)) return res.status(400).json({ message: "startDate must be YYYY-MM-DD" });
    if (!allowGeneration(userId)) return res.status(429).json({ message: `You can generate ${GENERATIONS_PER_HOUR} plans an hour. Try again later.` });

    const result = await draftPlan({
        definition: text,
        projectName: project.name,
        teamSize: Math.max(1, project.members.length),
        startDate,
    });
    const schedule = computeSchedule(result.plan.tasks, result.plan.dependencies, startDate);
    res.json({ plan: result.plan, schedule, provider: result.provider, attempts: result.attempts });
};

// POST /api/plan/schedule  { plan, startDate }  -- re-check and re-schedule an edited plan (no AI call)
export const schedulePlan = async (req, res) => {
    const { plan, startDate } = req.body;
    if (startDate && !validDate(startDate)) return res.status(400).json({ message: "startDate must be YYYY-MM-DD" });
    const checked = validatePlan(plan);
    if (!checked.ok) return res.status(400).json({ message: "The plan has problems", errors: checked.errors });
    res.json({ plan: checked.plan, schedule: computeSchedule(checked.plan.tasks, checked.plan.dependencies, startDate) });
};

// POST /api/plan/apply  { projectId, plan, startDate }  -- saves the reviewed plan as real tasks
export const applyPlan = async (req, res) => {
    const userId = await currentUserId(req);
    const { projectId, plan, startDate } = req.body;
    const project = await projectForLead(projectId, userId);
    if (!validDate(startDate)) return res.status(400).json({ message: "Choose a start date (YYYY-MM-DD) before adding the plan" });

    const checked = validatePlan(plan);
    if (!checked.ok) return res.status(400).json({ message: "The plan has problems", errors: checked.errors });
    const schedule = computeSchedule(checked.plan.tasks, checked.plan.dependencies, startDate);
    const timing = new Map(schedule.tasks.map((t) => [t.id, t]));

    // Phases become WBS level 1 (1, 2, 3 ...), tasks level 2 (1.1, 1.2 ...).
    // A project can get more than one plan: numbering continues after the phases it already has.
    const existing = await prisma.task.findMany({ where: { projectId, wbs_code: { not: null } }, select: { wbs_code: true } });
    const firstPhase = nextPhaseNumber(existing.map((t) => t.wbs_code));
    const phaseNo = new Map();
    const countInPhase = new Map();
    const dbId = new Map();
    const taskRows = checked.plan.tasks.map((t) => {
        if (!phaseNo.has(t.phase)) phaseNo.set(t.phase, firstPhase + phaseNo.size);
        const n = (countInPhase.get(t.phase) || 0) + 1;
        countInPhase.set(t.phase, n);
        const id = randomUUID();
        dbId.set(t.id, id);
        const time = timing.get(t.id);
        return {
            id,
            projectId,
            title: t.title,
            description: t.description || null,
            phase: t.phase,
            wbs_code: `${phaseNo.get(t.phase)}.${n}`,
            duration_days: t.durationDays,
            start_date: new Date(time.startDate),
            due_date: new Date(time.finishDate),
            priority: time.critical ? "HIGH" : "MEDIUM",
            assigneeId: project.team_lead, // the lead can reassign each task later
        };
    });
    const dependencyRows = checked.plan.dependencies.map((d) => ({
        predecessorId: dbId.get(d.before),
        successorId: dbId.get(d.after),
    }));

    await prisma.$transaction([
        prisma.task.createMany({ data: taskRows }),
        prisma.taskDependency.createMany({ data: dependencyRows }),
    ]);

    res.status(201).json({
        message: `Added ${taskRows.length} tasks and ${dependencyRows.length} dependencies`,
        created: taskRows.length,
        finishDate: schedule.finishDate,
    });
};

// GET /api/plan/:projectId  -- the saved tasks as a network + schedule (for the diagrams)
export const getProjectPlan = async (req, res) => {
    const userId = await currentUserId(req);
    const { project } = await projectAccess(req.params.projectId, userId, {
        tasks: { include: { predecessors: true }, orderBy: { createdAt: "asc" } },
    });

    // Only tasks added from an AI plan (they have a WBS code) belong in the schedule.
    // Hand-made tasks have no duration or dependencies, so scheduling them would show made-up numbers.
    const planned = project.tasks.filter((t) => t.wbs_code).sort((a, b) => compareWbs(a.wbs_code, b.wbs_code));
    const handMadeTasks = project.tasks.length - planned.length;

    const tasks = planned.map((t) => {
        const fallback = t.start_date ? Math.round((t.due_date - t.start_date) / 86400000) + 1 : 1;
        return { id: t.id, title: t.title, phase: t.phase || "General", wbs: t.wbs_code, status: t.status, durationDays: Math.max(1, t.duration_days || fallback) };
    });
    const inProject = new Set(tasks.map((t) => t.id));
    const dependencies = planned.flatMap((t) =>
        t.predecessors.filter((p) => inProject.has(p.predecessorId)).map((p) => ({ before: p.predecessorId, after: t.id })),
    );
    const start = planned.map((t) => t.start_date).filter(Boolean).sort((a, b) => a - b)[0];
    const startDate = (start || project.start_date)?.toISOString().slice(0, 10);
    const schedule = tasks.length ? computeSchedule(tasks, dependencies, startDate) : null;
    res.json({ plan: { tasks, dependencies }, schedule, startDate, handMadeTasks });
};
