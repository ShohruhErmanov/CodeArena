# Phase 2: companies and vacancies

Built 2026-12-27, approved with decision D2 (the database may hold fictional companies, labelled as such). First delivery: three companies. The other seven of the
brief are a second delivery. Applying for a job is Phase 3; until then the API answers `applicationsOpen: false` and every vacancy says so.

## The companies

| Company | Business | Building | Internship |
|---|---|---|---|
| Karvonsoy | Online shop for small workshops | `company-hq` | Frontend |
| Ishnavis | Contracts, invoices and tasks of small firms | `innovation-hub` | Backend |
| Tangachi | Payments for small shops | `cloud-data-center` | None |

Each has five departments, seven people with first names only and three vacancies. They ask only for skills this platform can verify. A web search on 2026-12-27 found
no company with these names; that is **not** a trademark check. Before a public release somebody should make one.

Pay is per sprint, in CA Coins. A band lies within 15 % of `SPRINT_PAY` in `backend/src/config/economy.ts`, checked by a test.

## Backend

Migration `20261227100000_companies`, additive: `companies`, `company_departments`, `company_people`, `vacancies`, `vacancy_skills`. The database itself refuses a band
with min above max, a second company in one building and one figure standing for two people.

- **Content:** `backend/prisma/seed-data/companies/`, every text in English, Uzbek and Russian.
- **Seed:** `npm --prefix backend run db:seed:companies`. It can be repeated and never reopens a vacancy an administrator has closed.
- **API** (`backend/src/modules/companies`, public, read-only): `GET /api/companies`, `/companies/:code`, `/vacancies`, `/vacancies/:code`. Each answer carries `fictional: true` and
  is in the language of the request.

## Client (`src/features/companies/`)

- **Pages:** `/career/companies`, `/career/companies/:code`, `/career/vacancies`, `/career/vacancies/:code`. They work without 3D. "Show the way" starts the existing navigation.
- **Rooms:** reception, recruiter and team lead speak as people of the company (name, title, own words); the recruiter lists the open vacancies. The recruiter is a new figure in
  all three layouts. `staffId` of a person must be a figure in the layout (`tests/companies.test.ts`).
- **City:** the map card and the building's panel say which company has its rooms there. The home computer has an app "Vacancies".
- **Company district:** its state is now `active`.
- **Header:** with a sixth link the page links have a row of their own below 1280 px. On a phone they were squeezed to nothing before.

The company's name does not stand on the building's walls: their letters are part of the GLB files.

## Checks (2026-12-27, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,554 passed, 8 skipped |
| Backend unit tests | 872 passed |
| Backend integration tests | 235 passed, **1 failed**, twice the same; see below |
| Development database | Backed up first; users, coins, submissions and XP the same before and after |
| Browser | The four pages, filter, unknown company, phone size, map, home computer; reception, recruiter and team lead in all three buildings |

**The failure is not caused by this phase:** a test of the mentors' queue reads one page of 50, and 76 submissions of earlier runs wait in the test database. Eighteen more tests
failed at first because jsdom loaded too slowly in the code sandbox on Windows; that was corrected the same day ([PRACTICE_REACT.md](../phase-3/PRACTICE_REACT.md), section 3).

**Not checked:** a real phone, a screen reader, other browsers than Chromium, the texts by a native speaker of Russian.

## Performance

Old is the build before Phase 1. Six rounds each, by turns. In rounds 2 to 4 a development server of ours used up to two processor cores, so only the others compare fairly.

| | Before Phase 1 | Phase 2 |
|---|---|---|
| Main chunk, gzip | 236,348 B | 251,502 B (Phase 1: 247,776 B) |
| World3D chunk, gzip | 273,575 B | 277,446 B (Phase 1: 276,775 B) |
| First visit | 31.18 MB, 113 requests | 31.21 MB, 122 requests |
| City playable, rounds 1, 5, 6 | 5.3, 6.0, 4.9 s | 5.4, 5.1, 5.8 s |
| City playable, disturbed rounds 2, 3, 4 | 5.6, 5.5, 6.2 s | 9.5, 7.9, 6.4 s |
| Frames a second while running, rounds 1, 5, 6 | 138, 102, 93 | 139, 120, 120 |
| Frames a second while entering, rounds 1, 5, 6 | 133, 103, 98 | 131, 105, 101 |

In the undisturbed rounds nothing became measurably slower.
