# System audit: what exists and what the simulator can reuse

State of 2026-12-26, commit `994b63d` on `feat/assessment-authoring` (equal to `main`). Read from code, schema and the local database.

## Summary

CodeArena already has the difficult half: accounts, a safe economy, graded coding exercises, assessments, a walkable city and nine buildings with
rooms. It has **no** company, vacancy, application, interview, contract, task, payroll, home, furniture, notification or tutorial. The simulator is
new domains on proven foundations, not a rebuild.

## Backend

| Area | What it does | Use for the simulator |
|---|---|---|
| `auth` | Registration in one transaction: user, profile, first career event, audit, wallet | **Extend**: open the career identity and starter home in the same transaction |
| `developer-profile`, `/portfolio/:name` | Name, headline, avatar, public portfolio | **Reuse** as the source of the CV |
| `career` | Ranks INTERN to DISTINGUISHED, one level at a time, by evidence | **Reuse unchanged**; employment level is a separate thing |
| `economy` (`WalletService`) | Append-only ledger, idempotency key, lock order profile then wallet | **Reuse**; only new sources and the link to a contract |
| `jobs` | City side jobs with a plan kept on the server | **Pattern to copy**; stays a side income |
| `practice` | 224 challenges in HTML, CSS, JavaScript, React, Node.js, Express; static checks and Docker graders | **Reuse graders and harnesses** for assessments and tickets |
| `assessments`, `skills` | 49 published assessments for 12 skills, versioned, scored on the server | **Reuse** for skill evidence on the CV and for recruitment tests |
| `projects` | A developer's own portfolio projects with mentor review | **Reuse** for the CV. Company projects need another name |
| `xp` | `grantOnce` and `spend`, append-only | **Reuse**, new sources |
| `vehicles` | Prices, ownership, who drives | **Reuse unchanged** |
| `admin`, `audit` | Local administrator, append-only audit log | **Extend** with new actions |

Protection that new endpoints inherit: session cookie, CSRF header, rate limit, role guard, validation that refuses unknown fields, one response envelope,
localized errors. There is no queue, scheduler, Redis or websocket; the design must work without them.

### Findings that affect the design

1. **Rank conflict.** A new account gets the platform rank *Intern*. The brief wants *Junior Developer*. Entering the rank Junior asks for 1,000 XP, three
   skills, two approved projects, a review average and a test. Starting everybody at that rank would make those rules meaningless.
2. **REP is never granted** and the project, quality, activity and mentor inputs of promotion are fixed at zero (`career-metrics.service.ts`).
   Ranks above Intern cannot be reached today. Slice 3.2 of the old roadmap was to fix this.
3. **The code sandbox is off in production** (`env.ts` forces `disabled`). Every coding assessment and ticket answers 503 there. Development is fine.
4. **The sandbox runs two programs at once** with eight waiting and one per user. Enough for development, tight for many players.
5. **City side jobs pay a lot**: about 46,000 coins if every daily limit is used, about 17,000 an hour (see [ECONOMY_DESIGN.md](ECONOMY_DESIGN.md)). Without a
   change no salary can compete.
6. **CLAUDE.md forbids invented company records**, because there was no company backend. The simulator needs that rule replaced by "seeded, fictional and labelled".
7. **The server cannot see the 3D world.** A client's "I am at the door" is a claim. Nothing of value may depend on it alone.
8. Practice content for Git (three lessons) has no challenges, and there are no SQL or TypeScript coding exercises.

## Frontend and 3D

| System | Where | Use for the simulator |
|---|---|---|
| Player, camera, input, avatar | `features/character`, `features/avatar` | Reuse. There is no name label above the player; one is needed |
| Place registry and prompts | `features/locations` | Reuse; new panel kinds |
| Navigation, mini-map, map | `features/navigation`, `world/map` | Reuse; `navigateTo` gives tutorial markers a route at no cost. New places appear by themselves |
| Rooms of nine buildings | `features/company-interiors` | Reuse as offices: reception, meeting rooms, workspaces, computers exist |
| Two team offices, computers one sits down at | `features/interiors` | Reuse for the home and the work computer: the camera flies into the screen and a page opens |
| Staff in rooms | `systems/staff.ts`, `interiors/people` | Reuse; today they have a role, no name, and say they are virtual |
| Wallet window, coin messages | `features/economy` | Reuse |
| Editors (Monaco and plain), previews | `features/practice/editor`, `practice/react` | Reuse as the code workspace |
| Languages | `src/i18n` | Reuse; every text in en, uz and ru |
| Interface components | `src/components/ui` | Only a button and a badge: dialogs, tabs, tables and forms must be added once, in one place |

### Rooms already built

| Building | Rooms that matter |
|---|---|
| Company Headquarters | reception, lounge, workspace, meeting room, boardroom, chief's office, library, server room |
| Innovation Hub | reception, pitch stage, incubator, prototype lab, collaboration loft, meeting room, research studio |
| Cloud Data Center | operations centre, server hall, security, engineering office |
| Open Source Lab | review room, open workspace, maintainers' office, research lab |
| Developer Tower | reception, workspace, meeting room, training room, collaboration |
| Node.js Building | reception, API lab, data studio, meeting room |

Learning Academy, Coding Arena and Developer Marketplace have public purposes and stay as they are. **Homes:** the areas `residential` and `suburb`
have houses, but only as scenery; none can be entered and no home model with rooms exists.

### Performance to keep (High, 1080p, RTX 4060 laptop, from `docs/performance/PERFORMANCE_FINAL_REPORT.md`)

City visible 4.2 s, 103 to 112 frames a second standing, worst frame at a building's door 127 to 202 ms, first visit about 28 MB. Not measured anywhere: a
real phone, a 60 Hz screen, a weaker computer. The report is older than the last graphics changes, so a new baseline is needed before Phase 1.

## Missing capabilities

| Capability | Phase |
|---|---|
| Career identity, tutorial, notifications, starter home, name label | 1 |
| Companies, departments, people, vacancies | 2 |
| CV, applications, recruitment evidence, interviews | 3 |
| Offers, contracts, onboarding, mentor | 4 |
| Company projects, tickets, reviews, QA, simulated Git and CI | 5 |
| Payroll, bonuses | 6 |
| Homes to buy, furniture, inventory beyond shop products | 7 |
| Promotion between employment levels, REP, transfers | 8 |

## Tests today

Frontend 1,498 passed and 8 skipped (this commit). Backend unit 856 passed (before the last three commits, which changed no backend file). Backend
integration tests were **not** run on this commit. Browser end-to-end tests do not exist; Playwright is not installed.
