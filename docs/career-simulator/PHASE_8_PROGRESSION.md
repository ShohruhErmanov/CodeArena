# Phase 8: progression and people

Built 2026-12-29. A player gets ahead at work through a review that reads the records of their work: from an internship to a job, from Junior to Junior+ and Middle, or to more pay. They can move to
another company in one step, talk about a sprint after it, and meet colleagues who get up from their desks. Accepted tickets now bring XP and reputation (REP).

Reviews need accepted tickets, and those need the code sandbox: decision D4 still stands before a release of Phases 3 to 6 and of this one.

## Levels

| Step | Accepted tickets | Of them at the present level | Accepted after at most one round of changes | Skills | Besides |
|---|---|---|---|---|---|
| Internship → Junior | the probation's | | 60% | | probation over |
| Junior → Junior+ | 6 | | 60% | 2 at Beginner | probation over |
| Junior+ → Middle | 12 | 3 | 60% | 2 at Intermediate | probation over, Junior technical test |

- **Tickets of every company count.** Coins, XP and time never do. Senior and above are shown, but closed: no tickets exist for them.
- **A skill counts** when it is verified, or when its test of that level is passed. The platform itself verifies levels above Beginner only through a mentor; for a promotion the passed test is enough.
- **A review** can be asked for once per closed sprint. It says what is good and what is missing, and can take nothing away. Nobody is dismissed.
- **Raise:** once per two sprints' worth of accepted tickets, 5%, or 10% when 90% of them passed with at most one round of changes; up to the top of the level's pay band.
- **Moving:** an offer of another company can be accepted while employed. The open sprint is closed, finished tickets are paid, level, REP and experience stay.

| | Sprint pay | Per ticket |
|---|---|---|
| Junior+ | about 14,000 | 1,000 |
| Middle | about 22,000 | 1,500 |

**XP:** 20, 30 or 50 per accepted ticket by difficulty. **REP:** 2 per ticket, 3 when at most one round of changes was needed, 15 for a project a mentor approved. REP is never sold, spent or taken away.

## Content

- 18 tickets: three for Junior+ and three for Middle at each of the three companies, each with a reference solution and careless variants (`backend/test/unit/work-solutions-higher.ts`).
- Six vacancies, two per company, with harder interview questions. A vacancy above the player's level says so and takes no application.
- **One company is not enough for Middle.** A position has about six Junior and three Junior+ tickets, so twelve accepted tickets need a second company. The board and the page say this when the
  tickets are used up. Some positions exist at a higher level in one company only; then the way leads through another role.

## Where the player sees it

- **Getting ahead** `/career/growth`: the review, what the next step asks for beside the records, pay, history, levels, reputation. Linked from the job page, the board and the messages.
- **Board** `/work`: level and XP of every ticket; after a closed sprint a talk of two questions, which is optional and changes nothing.
- **Job page:** what the team says today. In the building the same people say it when talked to.
- **Offer:** "Move to this company", with a question before it.

## Backend

- **Migration** `20261229230000_progression`, additive: tables `employment_events` and `rep_ledger`, both append-only in the database, and new values of existing enums.
- **API**, for the signed-in player: `GET` and `POST /api/employment/review`, `GET` and `POST /api/employment/retro` (two codes of fixed lists), `POST /api/applications/:id/offer/transfer`.
- No request carries a level, a pay or a result. Three clicks at once give one promotion (`reviews.test.ts`, integration).
- What a contract says today is the offer plus its latest event (`employment/domain/standing.ts`). Rules are pure functions (`domain/review.ts`, `domain/feedback.ts`), numbers stand in
  `backend/src/config/progression.ts`, and each review records the version of its rules.
- XP goes through `XpLedgerService.grantOnce`, REP through `RepLedgerService`: one grant per ticket or project.
- Slice 3.2 of [PHASE_3_ROADMAP.md](../phase-3/PHASE_3_ROADMAP.md) is part of this phase: approved projects and mentors' ratings now count for the CodeArena rank.

## The day of the staff

`src/features/company-interiors/systems/wanderers.ts` decides from the layout who may leave their place: everybody nobody has to find there. `officeDay.ts` lets them get up, walk to the coffee, a shelf
or a colleague, and gather around their lead every few minutes for 45 seconds; the place card names the meeting, by the day of the week. It is decoration: it needs no attendance and gives nothing.

- Only floors in sight are simulated. One frame of a whole building takes 0.001 to 0.025 ms (measured in Node on this computer).
- Finding out where people can walk takes up to about 100 ms for a large floor, so it is spread over frames; until then everybody sits. Whoever wants less motion sees people who stay.
- Two people have no way out of their place (a gaming chair in the coding arena, the marketplace's stall) and stay.

## Checks (2026-12-29, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, builds | Clean |
| Frontend tests | 1,774 passed, 8 skipped |
| Backend unit tests | 1,261 passed |
| Backend integration tests | 287 in all. The full run failed five: four counted the old content or expected no XP and were corrected, and pass when run again; one is the mentors' queue test in `projects.test.ts`, known since Phase 2 |
| Development database | Backed up first; users, coins, homes, messages, XP and audit rows the same before and after, vacancies 9 → 15; no difference to the schema |
| Browser, test database | Review without and with a promotion, talk after a sprint, board, job page, vacancies, move by offer, messages; English, Uzbek and Russian, desktop and phone width; at Karvonsoy's office people walking, meeting and sitting down again |

In the browser check the hiring, the first days and the passed skill tests were written into the test database by a script; the two sprints ran through the real API with the reference solutions.
The way up to Middle over two companies is tested through the API, not in the browser.

**Not checked:** a real phone, a screen reader, other browsers than Chromium, the frame rate inside the offices against the build before, the offices of the other eight buildings by eye (their days are tested
in `officeDay.test.ts`), the Russian texts by a native speaker. The main chunk grew from 285.77 to 292.34 kB gzip, mostly texts in three languages.

**Left for later:** new companies, and Senior and above.
