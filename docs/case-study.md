# PlanWise: Business Analysis Case Study (Simulation)

> **This is a simulated case study.** There was no client. The problem was found through
> literature and desk research, not through a user survey, and no user testing has been done.
> The stakeholders are personas. I wrote this to practise business analysis on a product I built.

**Live app:** https://project-management-solo-one.vercel.app · **Code:** this repository · **Written:** December 2026

PlanWise extends the open-source GreatStack project-management template (MIT licence) with an
AI Plan Generator, Critical Path Method scheduling, plan views, role-based access, validation and
tests.

---

## 1. Problem statement

At the start of a project, a project manager turns a short project description into a Work
Breakdown Structure (WBS), a dependency network and a Gantt chart. This is usually done by hand,
it takes hours, and mistakes in dependencies (missing links, loops) make the schedule wrong. Large
language models (LLMs) can draft a task list quickly, but an LLM's draft plan can contain
mistakes, such as unknown tasks, bad durations or dependency loops, so PlanWise checks every draft
before the lead sees it, and their output can contain invented or inconsistent details.

**Problem statement (one line):** *Project leads spend hours turning a project idea into a
schedule by hand, and AI tools that draft plans cannot be trusted to schedule correctly on their
own.*

## 2. Problem discovery (literature based)

No survey or interviews were carried out. The problem and the design come from:

| Source | Finding used |
|---|---|
| Kelley & Walker (1959), *Critical-path planning and scheduling* [1] | The Critical Path Method (CPM) gives a correct, explainable schedule once tasks, durations and dependencies are known. |
| Kahn (1962), *Topological sorting of large networks* [2] | Tasks can be ordered and dependency loops detected reliably. |
| PMI (2021), *PMBOK Guide*, 7th ed. [3] | WBS, network diagram and Gantt chart are the standard planning views. |
| Sarim et al. (2025), Scientific Reports [4] | LLMs can draft software project task flows, but the output needs validation. |
| Ji et al. (2023), ACM Computing Surveys [5] | LLMs hallucinate, so a person must review generated content. |

**Research gap I acted on:** an LLM is good at *drafting* tasks from plain language, and CPM is
good at *scheduling* them. Neither alone solves the problem, so PlanWise combines them, with a
person reviewing the plan before anything is saved.

## 3. Stakeholders

| Stakeholder | Interest | Influence | What they need |
|---|---|---|---|
| Project lead | High | High | A first plan in minutes that they can edit and trust |
| Project member | Medium | Low | Clear tasks, dates and who does what |
| Task assignee | Medium | Low | To update the status of their own tasks |
| Workspace admin | Medium | High | Control over who joins and what each person can do |
| Sponsor or client of a project | Medium | High | A realistic finish date and the critical tasks |
| AI provider (Gemini by default) | Low | Medium | Usage within limits; a replaceable dependency |
| Product owner (me) | High | High | Correct schedules, safe AI use and low running cost |

```mermaid
quadrantChart
    title Stakeholder map (power and interest)
    x-axis Low interest --> High interest
    y-axis Low power --> High power
    quadrant-1 Manage closely
    quadrant-2 Keep satisfied
    quadrant-3 Monitor
    quadrant-4 Keep informed
    Project lead: [0.9, 0.8]
    Workspace admin: [0.55, 0.85]
    Sponsor: [0.45, 0.7]
    AI provider: [0.2, 0.5]
    Project member: [0.6, 0.25]
    Assignee: [0.65, 0.15]
    Product owner: [0.85, 0.92]
```

## 4. As-is process (planning by hand)

```mermaid
flowchart LR
    subgraph Lead["Project lead"]
        A([Receives a project idea]) --> B[Lists phases and tasks<br/>in a document]
        B --> C[Guesses durations]
        C --> D[Draws dependencies<br/>by hand]
        D --> E[Works out dates and<br/>critical path manually]
        E --> F[Draws a Gantt chart<br/>in a spreadsheet]
        F --> G[Types tasks into the<br/>project tool one by one]
    end
    subgraph Team
        G --> H[Starts work]
        D -. "Missing link or loop" .-> I[Wrong dates found later]
    end
```

**Pain points:** hours of manual work; errors in dependencies are found late; the critical path
is rarely calculated; the same tasks are typed twice (plan and tool).

## 5. To-be process (with PlanWise)

```mermaid
flowchart LR
    subgraph Lead["Project lead"]
        A([Writes the project<br/>definition and start date]) --> B[Clicks Generate plan]
        E[Reviews and edits titles,<br/>phases, durations, dependencies] --> F{Happy with<br/>the plan?}
        F -- Yes --> G[Clicks Add tasks]
        F -- No --> E
    end
    subgraph PlanWise
        B --> C[LLM drafts phases, tasks,<br/>durations, dependencies]
        C --> V{Validator: ids, durations,<br/>unknown tasks, loops OK?}
        V -- No, up to 3 tries --> C
        V -- Yes --> S[CPM: ES, EF, LS, LF,<br/>slack, critical path]
        S --> W[Task table, WBS tree,<br/>network diagram, Gantt chart]
        W --> E
        E --> S
        G --> T[Saves tasks and<br/>dependencies]
    end
    subgraph Team
        T --> H[Members see tasks;<br/>assignees update status]
    end
```

## 6. Requirements

### Functional requirements

| ID | Requirement | Status |
|---|---|---|
| FR1 | A project lead writes a project definition and start date and asks for a plan. | Built |
| FR2 | An LLM drafts phases, tasks, durations and finish-to-start dependencies. | Built |
| FR3 | The server validates the draft (ids, durations, unknown tasks, loops) and asks the LLM to fix problems, up to 3 tries. | Built |
| FR4 | The server calculates ES, EF, LS, LF, slack and the critical path with CPM. | Built |
| FR5 | The lead sees the plan as an editable table, a WBS tree, a network diagram (critical path in red) and a Gantt chart. | Built |
| FR6 | Every edit is re-validated and re-scheduled on the server. | Built |
| FR7 | Nothing is saved until the lead presses Add tasks. | Built |
| FR8 | Workspaces, projects, tasks and comments with role-based access (admin, lead, member, assignee). | Built |
| FR9 | Each user can generate up to 10 plans an hour. | Built |
| FR10 | Email reminders for tasks. | Built |

### Non-functional requirements

| ID | Category | Requirement |
|---|---|---|
| NFR1 | Correctness | The schedule comes from deterministic CPM code, unit-tested against a textbook example, never from the LLM. |
| NFR2 | Safety of AI use | The AI only drafts; a person reviews before saving. |
| NFR3 | Security | Access rules are enforced on the server; a removed member loses access straight away; security headers and a CORS allow-list. |
| NFR4 | Cost control | Plan generation is rate-limited per user, with the count stored in the database. |
| NFR5 | Replaceability | The LLM provider is pluggable (Gemini by default). |
| NFR6 | Data retention | Deleting an account hands the person's workspaces, projects and tasks to a teammate. |

## 7. User stories (MoSCoW)

| # | Priority | User story | Acceptance criteria |
|---|---|---|---|
| US1 | Must | As a project lead, I want to describe my project in plain language and get a draft plan, so that I don't start from a blank page. | Given a definition and start date, when I click Generate plan, then I see phases, tasks, durations and dependencies. |
| US2 | Must | As a project lead, I want the schedule calculated correctly, so that I can trust the dates. | Given a valid plan, then ES, EF, LS, LF and slack match CPM, and critical tasks are marked. |
| US3 | Must | As a project lead, I want loops and broken links caught, so that the plan is never impossible. | Given a draft with a loop or unknown task, then it is sent back to the LLM to fix (up to 3 tries) or the error is shown. |
| US4 | Must | As a project lead, I want to edit the plan before saving, so that the final plan is my decision. | When I change a duration or dependency, then the schedule updates, and nothing is saved until I click Add tasks. |
| US5 | Must | As a workspace admin, I want only the right people to change projects, so that work is not changed by mistake. | Given a member without lead rights, when they try to create or delete tasks, then the server refuses. |
| US6 | Should | As a project lead, I want WBS, network and Gantt views, so that I can explain the plan to my team. | Given a plan, then I can switch between the four views and the critical path is shown in red. |
| US7 | Should | As an assignee, I want to change the status of my own tasks, so that progress stays current. | Given a task assigned to me, then I can change its status. |
| US8 | Should | As a workspace admin, I want removed members to lose access at once, so that old staff can't see projects. | When a member is removed in the identity provider, then their access ends straight away. |
| US9 | Could | As a project member, I want email reminders, so that I don't miss due dates. | Given a task with a due date, then I get a reminder email. |
| US10 | Won't (this release) | As a project lead, I want resource levelling, so that no one is overbooked. | Future work. |

## 8. Scope

**In scope:** AI plan drafting with validation; CPM scheduling; WBS, network and Gantt views;
human review before saving; workspaces, projects, tasks, comments, roles and reminders.

**Out of scope:** resource levelling and cost planning; dependency types other than
finish-to-start; importing plans from other tools; production sign-in keys (the live demo uses
development keys).

## 9. Decision log

| # | Decision | Why | Trade-off |
|---|---|---|---|
| D1 | The LLM drafts tasks; deterministic CPM code schedules them | LLMs make scheduling mistakes when constraints combine | Two components to maintain |
| D2 | A person reviews and edits before anything is saved | Generated content can be wrong (hallucination research) | One more step for the lead |
| D3 | Validate the draft and send problems back to the LLM, up to 3 tries | Fixes most bad drafts automatically without endless retries | Some drafts still fail and need manual edits |
| D4 | Limit plan generation to 10 an hour per user, counted in the database | Controls AI cost and abuse across serverless instances | Heavy users must wait |
| D5 | Extend an open-source template instead of building from scratch | Focus effort on planning, the part that is new | Must credit the template and keep its licence |

## 10. Gap analysis: planning features (public sources, as of December 2026)

| Capability | Jira (Cloud) | Trello | ClickUp | PlanWise |
|---|---|---|---|---|
| AI splits work into smaller items | AI Work Breakdown suggests child items to edit and create; Premium and Enterprise only [6] | Not found in sources checked | ClickUp Brain offers AI project plan and timeline generators [7] | LLM drafts phases, tasks and durations |
| Timeline or Gantt view | Timeline view [8] | Timeline view on Premium and Enterprise only; not on free Workspaces [9] | AI Gantt chart generator [7] | Gantt chart with slack bars |
| Dependencies | Shown on the timeline as Blocks links; overlaps turn red [8] | Not mentioned in the Timeline help page [9] | AI analyses task links [7] | Finish-to-start dependencies, validated for loops |
| Critical path | Not mentioned in the timeline help page [8] | Not found in sources checked | AI critical path generator; the page does not say how the path is calculated [7] | Calculated with CPM, explainable and unit-tested |
| Human review before saving AI output | Suggestions are edited, then created [6] | n/a | Not stated | Required: nothing saved until Add tasks |

**Gap PlanWise targets:** a plain-language project idea turned into a *checked* dependency
network and a *calculated* critical path in one flow, free to try. The big tools offer far more
in every other area; this comparison covers only planning at kickoff.

## 11. Limits and future work

* No user study yet. Next step: time five student project leads planning the same project by
  hand and with PlanWise, and compare time taken and schedule errors.
* The live demo uses development sign-in keys.
* Future: resource levelling, other dependency types, export to CSV or Microsoft Project.

## References

1. J. E. Kelley and M. R. Walker (1959). *Critical-path planning and scheduling*. https://doi.org/10.1145/1460299.1460318
2. A. B. Kahn (1962). *Topological sorting of large networks*. CACM. https://doi.org/10.1145/368996.369025
3. Project Management Institute (2021). *A Guide to the Project Management Body of Knowledge (PMBOK Guide)*, 7th ed.
4. Sarim, M., et al. (2025). Generating reliable software project task flows using large language models through prompt engineering and robust evaluation. Scientific Reports. https://doi.org/10.1038/s41598-025-19170-9
5. Z. Ji et al. (2023). *Survey of hallucination in natural language generation*. ACM Computing Surveys. https://doi.org/10.1145/3571730
6. Atlassian Community, *AI Work Breakdown is generally available* (checked December 2026). https://community.atlassian.com/forums/Atlassian-AI-Rovo-articles/AI-Work-Breakdown-Is-Generally-Available/ba-p/2909859
7. ClickUp, *Generate critical paths with ClickUp Brain* (checked December 2026). https://clickup.com/features/ai/critical-path-generator
8. Atlassian Support, *What are dependencies on the timeline?* (Jira Cloud). https://support.atlassian.com/jira-software-cloud/docs/manage-dependencies-between-epics-on-the-timeline/
9. Atlassian Support, *Timeline view* (Trello, checked December 2026). https://support.atlassian.com/trello/docs/timeline-view/
