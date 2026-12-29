# Phase 4: employment and onboarding

Built 2026-12-28. A player reads the offer a selection ended with, may ask for more once, accepts or declines, works through a first day of ten steps and can resign. It ends
where the work begins: tickets and sprints are Phase 5, pay is Phase 6, and the pages say so. (Since 2026-12-29 tickets, sprints and probation work: [PHASE_5_WORK.md](PHASE_5_WORK.md), and so does pay: [PHASE_6_SALARY.md](PHASE_6_SALARY.md).)

It rests on Phase 3, so **it cannot be released before decision D4** (a code sandbox for production) either.

## The offer

It is written when the player first opens it, at the lower end of the vacancy's band, and is open for seven days from then. It shows pay and ticket bonus, working hours, format, duties, benefits,
probation, mentor, team, first day and the conditions.

- **Asking for more** is possible once. Three things speak for the player, and the server reads them from its records: 85 of 100 in the selection, every skill of the vacancy verified,
  a project approved by a mentor. Each carries a third of the band. Who asks for no more than that gets it; who asks for more gets half of what it carries. The offer never gets worse.
- **Accepting** needs an explicit yes and no other job. **Declining, or letting the time pass, costs nothing:** no waiting time, and one can apply to the same company again at once.
- A pending offer can no longer be "withdrawn" as an application: declining does the same without the 24 hours.

All numbers stand in `backend/src/config/employment.ts`. They are assumptions of the game, not of any real company.

## The first day

Come in, meet human resources, the team lead, the mentor and the team; then the company's rules, tools, documentation, the way work goes, and the first ticket. Texts are written for each of
the three companies in three languages (`backend/src/modules/employment/content/`).

- The first five steps can be done **in the city** (coming in counts by itself; the card in the building says whom to meet on which floor) or **by video call on the page**, so nobody needs 3D.
- Four steps end with questions. A wrong answer names what to read again and costs nothing. Which option is right never leaves the API.
- The first ticket is shown, with what "done" means. It cannot be worked on yet.
- **The mentor** answers questions on the page and in the rooms, shows how many of the position's skills are verified and what to learn next. The mentor explains and asks back, and refuses to
  write the solution. These are written talks, no language model.

## Backend

- **Migration** `20261228100000_employment`, additive: `job_offers`, `employment_contracts`, `onboarding_progress`, three enums, six audit actions.
- **One job at a time** is kept by the database itself (a partial unique index), not only by the code. The integration test accepts two offers at the same moment, five rounds: one succeeds each time,
  the other gets `409 ALREADY_EMPLOYED`.
- **API**, with a session and only for one's own rows (others answer 404): `GET /api/applications/:id/offer`, `POST …/negotiate`, `…/accept`, `…/decline`; `GET /api/employment`,
  `POST /api/employment/first-day`, `POST /api/employment/resign`. Changes are limited by `EMPLOYMENT_RATE_LIMIT` a minute (30).
- **Missions** 9 and 10 are open and close from the records. The tenth pays 250 coins once, also over a second contract.
- **Not built:** a contract the company ends, probation passed or failed, promotion, transfer. Nothing can cause them before Phases 5 and 8. The only end is a resignation.

## Client (`src/features/employment/`)

The offer is part of the application page; the job has its own page `/career/job`. The home computer has a new program for it, and its profile shows the experience. The vacancy page says when one
works there already. One station was added in the Innovation Hub (`talk-developer`), because the mentor of Ishnavis could not be talked to; the 3D model did not change.

## Checks (2026-12-28 and 29, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,604 passed, 8 skipped |
| Backend unit tests | 1,115 passed, in five of six runs with nothing beside them. One test failed in the sixth, which followed right after the frontend tests; its name was not kept. With the frontend tests running at the same time 18 and 19 failed, all in the files that run code in the sandbox (JavaScript and React practice, the tasks of the applications), by its time limit. This phase did not change the sandbox |
| Backend integration tests | Full run of 2026-12-29: 266 passed, 1 failed: the mentors' queue test in `projects.test.ts`, known since Phase 2 |
| Development database | Backed up first; users, coins, submissions, vacancies and audit rows the same before and after |
| Browser, test database | In Uzbek: an offer negotiated from 9,000 to 9,250 and accepted, then all ten steps, the first four in the Innovation Hub, the rest on the page at phone width; 250 coins once; messages. In Russian: contract, resignation, home computer |

The offer in the browser check was put into the test database by hand; the way from a real selection to `OFFER_PENDING` is covered by the integration tests and was walked in Phase 3.

**Seen only by tests, not by eye:** the first day at Karvonsoy and Tangachi, the internship offer, the English pages, the home computer while employed.
**Not checked:** a real phone, a screen reader, other browsers than Chromium, the Russian texts by a native speaker.

## Performance

Old is commit `6a014dd`, the state before this phase. Five rounds each, by turns, frame rate not capped, without the API. The computer was much slower in the first two rounds (2026-12-28)
than in the last three (2026-12-29), for both builds.

| | Before | Phase 4 |
|---|---|---|
| Main chunk, gzip | 266.56 kB | 272.56 kB (mostly the new texts in three languages) |
| World3D chunk, gzip | 279.79 kB | 280.78 kB |
| Frames a second while running | 64, 57, 116, 122, 85 | 62, 54, 129, 141, 127 |
| Frames a second in the open world | 74, 93, 178, 169, 88 | 71, 71, 171, 125, 120 |
| Frames a second while entering a building | 59, 75, 90, 113, 86 | 78, 64, 115, 125, 89 |
| Frames a second while driving | 55, 63, 95, 123, 53 | 76, 58, 124, 128, 91 |

The rounds of one build differ more than the two builds do. No code that runs in every frame was added.

**Seen once in the new build:** in its first round the script could not use the doors. The 3D scene had been built a second time in that round, as it was in one round of the old build too (there the
doors worked). The scene is rebuilt on purpose when automatic quality turns the shadows off (`WorldExperience.tsx`); that this was the reason is likely, not proven. It did not come back
in seven further rounds of the new build.
