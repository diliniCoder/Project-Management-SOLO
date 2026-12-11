# Project Management Platform with AI Planning

A multi-workspace project management app (projects, tasks, comments, team roles, email reminders)
extended with an **AI Plan Generator**: describe a project in plain language and get a
Work Breakdown Structure, a dependency network, the critical path and a Gantt chart, which the
project lead reviews and edits before saving it as real tasks.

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

## API (all routes need a Clerk session)
`GET /api/workspaces` · `POST /api/workspaces/add-member` · `POST /api/projects` · `PUT /api/projects` ·
`POST /api/projects/:projectId/addMember` · `POST /api/tasks` · `PUT /api/tasks/:id` · `POST /api/tasks/delete` ·
`GET /api/comments/:taskId` · `POST /api/comments` · `POST /api/plan/generate` · `POST /api/plan/schedule` ·
`POST /api/plan/apply` · `GET /api/plan/:projectId` · `GET /api/health`

## Credits
Base UI started from the open-source GreatStack project-management template (see `client/LICENSE.md`);
server rules, AI planning, scheduling and tests added in this project.
