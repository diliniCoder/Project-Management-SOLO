# AI Plan Generator

Project page -> **AI Plan** tab: write the project definition -> **Generate plan** ->
edit tasks / durations / "starts after" -> look at WBS, Network and Gantt -> **Add N tasks to project**.

The AI (Gemini by default) only drafts the task list. Our own code checks it (validate.js),
asks the AI to fix problems such as dependency loops (up to 3 tries), and calculates the
schedule with the Critical Path Method (cpm.js): ES/EF/LS/LF, slack and the critical path.

## Setup (once)

1. Get a free Gemini API key: https://aistudio.google.com/apikey
2. Add to `server/.env` (never commit this file):
   ```
   LLM_PROVIDER=gemini
   GEMINI_API_KEY=your-key-here
   ```
3. Update the database (adds start_date, duration_days, phase, wbs_code and the TaskDependency table):
   ```
   cd server
   npx prisma validate
   npx prisma db push
   npx prisma generate
   ```
4. Restart the server (`npm run server`) and the client (`npm run dev`).

## Tests
`npm test` in `server/` (CPM, validation and the AI retry logic; no API key needed).

## API
- `POST /api/plan/generate` { projectId, definition, startDate } (project lead only, 10 per hour)
- `POST /api/plan/schedule` { plan, startDate } (re-check + re-schedule an edited plan, no AI)
- `POST /api/plan/apply` { projectId, plan, startDate } (saves tasks + dependencies)
- `GET  /api/plan/:projectId` (saved tasks as network + schedule)
