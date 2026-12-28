# Project Management Platform with AI Planning

A multi-workspace project management app (projects, tasks, comments, team roles, email reminders)
extended with an **AI Plan Generator**: describe a project in plain language and get a
Work Breakdown Structure, a dependency network, the critical path and a Gantt chart, which the
project lead reviews and edits before saving it as real tasks.

**Case study (simulation):** [Business analysis of this project](docs/case-study.md)

## What makes it different

| Feature | How it works |
|---|---|
| AI Plan Generator | An LLM (Gemini by default) drafts phases, tasks, durations and finish-to-start dependencies. The draft is **never trusted as is**: `server/planning/validate.js` checks it (ids, durations, unknown tasks, dependency loops) and sends the problems back to the LLM for up to 3 attempts. |
| Critical Path Method | `server/planning/cpm.js` computes ES/EF/LS/LF, slack and the critical path with a topological sort. Deterministic and unit-tested against a textbook example. |
| Human in the loop | The lead edits titles, phases, durations and dependencies; every edit is re-validated and re-scheduled on the server. Nothing is saved until they press **Add tasks**. |
| Views | Editable task table, WBS tree, network diagram (critical path in red) and Gantt chart with slack bars. |
| Role-based access | Workspace admin, project lead, project member and assignee rights are enforced on the server (`server/lib/access.js`). |

## Tech stack
React 19, Vite, Tailwind 4, Redux Toolkit, Clerk (auth + organisations) · Express 5, Prisma 7,
Neon Postgres, Inngest (Clerk sync + email reminders), Nodemailer/Brevo · Gemini / Claude / OpenAI (pluggable).

## Run locally
```bash
# server
cd server
cp .env.example .env          # fill in the keys
npm install
npm run db:push               # creates/updates the tables
npm run db:generate
npm run server                # http://localhost:5000

# client (new terminal)
cd client
cp .env.example .env
npm install
npm run dev                   # http://localhost:5173
```

## Tests
```bash
cd server && npm test         # CPM, plan validation, AI retry loop, input validation, authorization rules
cd client && npm run lint
```

## Access rules
| Action | Who |
|---|---|
| Create project, add workspace members | Workspace admin |
| Edit project, add project members, create/delete tasks, generate & save AI plans | Project lead or workspace admin |
| Change a task's status | Lead, admin, or the task's assignee |
| Comment | Project members, lead, admin, assignee |
| View projects, tasks, comments, schedule | Anyone in the workspace |

## Security
- **Membership follows Clerk.** Clerk sends webhooks (through Inngest) when someone joins, changes role or is removed
  from an organisation, and the server updates its own copy, so a removed member loses access straight away.
  In the Clerk dashboard the webhook must include `organizationMembership.created`, `.updated` and `.deleted`.
- **Deleting an account keeps the team's work.** Before a user is deleted, the workspaces they own, the projects they
  lead and the tasks assigned to them are handed to a teammate (an admin first).
- **AI plan limit.** Each user can generate 10 plans an hour. The count is stored in the database (`PlanGeneration`),
  so it holds across all serverless instances.
- **Headers.** The website forbids being shown inside another site's frame (clickjacking) and the API sends `nosniff`
  and `no-referrer`. CORS only allows `CLIENT_URL`.
- **Going to production.** The live demo uses Clerk development keys. For real users, create a Clerk production
  instance (it needs your own domain) and replace `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and
  `VITE_CLERK_PUBLISHABLE_KEY`.

## API (all routes need a Clerk session)
`GET /api/workspaces` · `POST /api/workspaces/add-member` · `POST /api/projects` · `PUT /api/projects` ·
`POST /api/projects/:projectId/addMember` · `POST /api/tasks` · `PUT /api/tasks/:id` · `POST /api/tasks/delete` ·
`GET /api/comments/:taskId` · `POST /api/comments` · `POST /api/plan/generate` · `POST /api/plan/schedule` ·
`POST /api/plan/apply` · `GET /api/plan/:projectId` · `GET /api/health`

## Credits
Base UI started from the open-source GreatStack project-management template (see `client/LICENSE.md`);
server rules, AI planning, scheduling and tests added in this project.

## Research basis

PlanWise's planning feature is built on established project management methods and recent research on large language models (LLMs) in project management.

| Source | How it shaped PlanWise |
|---|---|
| Kelley & Walker (1959), *Critical-path planning and scheduling*, ACM. https://doi.org/10.1145/1460299.1460318 | The Critical Path Method used to find critical tasks and slack |
| Kahn (1962), *Topological sorting of large networks*, CACM. https://doi.org/10.1145/368996.369025 | Ordering tasks and detecting dependency loops |
| Project Management Institute (2021), *PMBOK Guide*, 7th ed. | WBS, network diagram and Gantt views |
| Sarim et al. (2025), *Generating reliable software project task flows using LLMs*, Scientific Reports | Using an LLM to draft task flows, with validation |
| Amin et al. (2026), *LLMs in software project management: a systematic literature review*, Journal of Systems and Software | Where LLMs help in project planning and where they fall short |
| Ji et al. (2023), *Survey of hallucination in natural language generation*, ACM Computing Surveys. https://doi.org/10.1145/3571730 | Why the AI only drafts the plan and a person reviews it before saving |

PlanWise extends the open-source [GreatStack project-management](https://github.com/GreatStackDev/project-management) app with the AI Plan Generator, CPM scheduling, plan views, role-based access, validation and tests.
