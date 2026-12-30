# Career simulator: final acceptance report (Phase 9)

Date: 2026-12-29, development computer (Windows 11, Chrome, Docker). Everything below was run on that day unless a line says otherwise. What was not checked is named at the end.

**Result:** the whole way of a new player works in a real browser against the real backend, and 17 of the 18 acceptance criteria are met here. Criterion 18 is met in part:
standing in the city became slower. (The skill assessments, English only at the audit, were translated later the same day; see Languages.)
**It is not ready for release:** the server can check code only in the local Docker sandbox, which production switches off (decision D4). Hiring, work, salary and promotion all depend on it.

## The 23 steps

`npm run e2e:journey` builds nothing itself: run `npm run build && npm run api:build` first. It registers a new account and goes on with mouse and keyboard through the built site and the built API, on `codearena_test`.

| # | Step | What was seen |
|---|---|---|
| 1–2 | Register, enter the city | The form led to the city; walked 7.6 m |
| 3 | Character, role, home, money | Junior Developer, looking for a job, starter flat, 5,000 coins |
| 4 | Introduction | Guide, map, home and three questions |
| 5–6 | Company, vacancies | Reception and company page; 15 vacancies; the page names the 2 skills without evidence |
| 7–8 | CV, application | Two assessments passed, CV complete, application sent, first talk over |
| 9–10 | Practical assessment, interview | 100 of 100 in the sandbox; answered |
| 11–12 | Offer, acceptance | 9,500 coins a sprint; accepted after a second question |
| 13 | Mentor | Recruiter, team lead and mentor met in their rooms |
| 14–15 | Daily task, workspace | Sprint 1 with three tickets; the project's file in the editor |
| 16–19 | Review, repair, QA, completion | "Changes requested", then "QA found something", then "Approved"; three tickets merged |
| 20–21 | Payment, ledger | 11,600 coins (9,500 and 3 × 700); 8 records add up to 18,600, the balance shown |
| 22–23 | Purchase, sign out and in | Second monitor for 5,000; monitor, balance and job kept; one starting balance |

All 23 passed in every complete run of the finished script. The browser reported no error and no 5xx answer.

**Two aids, so nobody reads more into it:** the player is put at a building instead of walking there for minutes, and the answers come from the seed and the tests' reference solutions.
The script therefore shows that the way works, not that it is easy or well paced for a person.

## What the journey found, and what changed

- E beside the first guide could take the scooter instead of the talk. Now the nearer of the two gets E.
- `/developer` offered clothes and skin colours that the current character does not wear. The choice is shown only when it does something.
- The registration form did not say what one begins with. It does now, in three languages.
- Every page had the title "CodeArena". Now it is the page's own heading, in its language (`src/app/usePageTitle.ts`).
- Headings skipped a level on `/career/pay` and `/career/home`; three "Add" buttons of the CV had the same name; the practice pages were 6 px too wide on a phone in Russian. All corrected.
- `projects.test.ts`, the test known to fail since Phase 2, looked only at the first 50 waiting submissions. It reads every page now. The queue itself was right.

## Acceptance criteria

| # | Criterion | State | Shown by |
|---|---|---|---|
| 1–4 | Junior role, persistent 3D character, starter home, balanced wallet | Met | Steps 1–3, 23; `career-identity`, `economy` |
| 5 | First tutorial guides through the city | Met | Steps 4–5 |
| 6 | Functional companies | Met, three hire | Step 5, tour of the buildings |
| 7–9 | Vacancies, recruitment stages, offer | Met here, needs D4 | Steps 6–12; `recruitment`, `employment` |
| 10 | Company and mentor | Met here, needs D4 | Step 13 |
| 11–13 | Daily tasks, submission, review and QA | Met here, needs D4 | Steps 14–19; `work` |
| 14 | Pay for approved work | Met here, needs D4 | Step 20; `payroll` |
| 15 | Spending on homes, equipment, vehicles, other things | Met | Step 22 for equipment; homes, furniture and cars in `housing`, `economy` |
| 16 | Ownership and wallet persist | Met | Step 23 |
| 17 | Progress by verified performance | Met here, needs D4 | `reviews`, over two companies through the API, not in the browser |
| 18 | Secure, fast, translated, part of the 3D world | In part | Sections below |

## Tests asked for by the brief

Integration tests in `backend/test/integration/`, over HTTP against the built server and a real database.

| Group | Covered in |
|---|---|
| New user: one identity, no duplicate, one home, one balance, tutorial kept, no second reward | `career-identity`, `economy` |
| Recruitment: eligible, reasons when not, transitions, duplicates, scores by the server, explicit acceptance | `recruitment`, `employment` |
| Employment: contract, company, mentor, first day kept, permissions | `employment`, `career-security` |
| Work: tasks, dependencies, foreign access, validation, decisions kept, QA, progress | `work`, `career-security` |
| Economy: pay only when due, never twice, ledger, no overdraft, no client balance, races, once-only claims | `payroll`, `economy`, `housing`, `career-security` |

## Security

New: `career-security.test.ts` reads the routes out of the controllers, so a new route is checked without anybody thinking of it.

- Every route outside a fixed list of public ones answers 401 without a session; every write answers 403 without the CSRF header; routes of mentors and administrators answer 403 to a player.
- Nonsense sent to every write never caused a 5xx.
- Somebody else's application, offer and messages answer 404, whichever id one knows.
- Purchases from four shops at the same moment, and the last ticket, closing, payday and resignation at the same moment: no coin spent twice, salary paid once, balance never negative.
- Read-only check of both databases: every balance equals the sum of its records and every running balance is right (3,768 wallets in the test database, 1 in the development one). 73 paid payslips, 73 salary payments, all sums right.
- Read through: session cookie `httpOnly`, `sameSite=lax`, `secure` in production; no raw HTML in the pages; no unsafe SQL; no secret file in Git.

`npm audit` names packages we do not call in the dangerous way as far as was read, and whose repair is a breaking change. They were left: `dompurify` inside the code editor (a template option);
`mysql2` and `effect` inside the Prisma command line (we use PostgreSQL). Look again at the next upgrade of Monaco and Prisma.

## Speed

Three builds by turns on the same evening: now, the start of the project (`994b63d`) and before Phase 8 (`abd67f1`). High profile, 1080p. The computer is noisy: compare columns, not days.

| | Now | Start of the project |
|---|---|---|
| City visible, median | 5.80 s | 5.81 s |
| Download, requests | 31.62 MB, 148 | 31.18 MB, 117 |
| Standing, frames a second | 101 (70–105) | 130 (110–144) |
| Looking around / running / travelling | 110 / 107 / 98 | 123 / 105 / 103 |
| Junction / going indoors / open world | 135 / 102 / 126 | 132 / 95 / 117 |
| Memory | 223.5 MB | 218.9 MB |
| Emulated phone, Low: standing / running / travelling / indoors | 21 / 28.5 / 17 / 30 | 24 / 31 / 25 / 31 |

- **Standing still is slower than at the start**, about a fifth by the medians, and so are standing and travelling on the emulated phone. The runs scatter, but they point the same way and the cause was not looked for.
- The phone figures are below 30 frames a second in both builds. They come from an emulation with a four times slower processor, not from a phone.
- Headquarters inside: 99 frames a second (96 before Phase 8), 99 of 100 frames within 20 ms.
- The first visit to a home stands still for about one second behind the dark transition, because its lights need new shader programs. It was so before Phase 8 and is left open.

## Accessibility

`--audit` visits 19 pages in three languages, at 1440 and 360 px: names of controls, alternative texts, double ids, landmarks, headings, contrast, visible focus by Tab, size of targets, overflow.

- After the corrections it finds: the career ladder scrolls sideways at 360 px (made so), a 20 px high link on the job page at 360 px, and close 20 px links in the list of credits.
- It is a script of our own, not a certified tool; it was tried on faults put there on purpose (dark text, a missing alternative text, a skipped heading) and found them. No screen reader was used, and the 3D city itself cannot be played without seeing it.

## Languages

The same visit compares the texts of each page with the English ones. On those 19 pages only names, technical words, licences and what
the player wrote stay English, and a few titles of skill assessments. Those titles led to a gap the visit itself does not show, because it opens no assessment:
the skill assessments existed in English only, and two of them are needed before the first application (step 7).

**Closed after the audit, on the same day:** all 49 assessments with their 154 questions are in Uzbek and Russian, without a change of the database (`docs/phase-3/SKILLS_ASSESSMENTS.md`, "Languages").
One assessment was taken in Chrome with a change of language in the middle: the questions changed, the answers stayed, the score was 100%. The explanations stay in English; only administrators see them.
Checks after it: 1,779 frontend tests, 1,274 backend unit tests, 297 of 297 integration tests, journey 23 of 23.

No native speaker has read the Russian texts, those of the assessments included.

## 3D interaction

`npm run e2e:buildings` goes into all nine buildings with E, stands at every colleague and object on every floor, presses E and leaves again. All 114 places answered: 105 opened a panel, nine brewed coffee. No browser error.
The pictures of all 23 floors were looked at once: rooms, people and signs are in place. In the prototype room of the Innovation Hub the camera can stand inside the orange machine beside the display.
The player is put at each place, so stairs, lifts and doors on the way are not part of this run. Vehicles, scooter and traffic were not driven again in this phase; their unit tests are in the frontend tests.

## Checks

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, builds | Clean |
| Frontend tests | 1,777 passed, 8 skipped |
| Backend unit tests | 1,261 passed |
| Backend integration tests | 295 of 295, in one run |
| Journey, with the page audit | 23 of 23 |

## Open

1. **D4, a code sandbox for production.** Blocks the release of Phases 3 to 6 and 8. Written for AWS Lambda after the audit, not yet tried there: `docs/phase-3/JUDGE_ON_AWS.md`.
2. Why standing in the city became slower; the second of standstill at the first visit to a home.
3. Not checked: attacks on a deployed server, a real phone, a weak or 60 Hz computer, a screen reader, browsers other than Chromium, the way up to Middle in a browser, many players at once.
4. Have the Russian texts read by a native speaker.
5. The header shows the rank "Intern Developer" beside the position "Junior Developer". They are two different things and easily read as a contradiction.
6. The licence of the 3D sign letters (`docs/3d/3D_ACCEPTANCE_REPORT.md`).
7. Left for later by decision: more companies, Senior and above.
