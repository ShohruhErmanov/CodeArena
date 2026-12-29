# Phase 6: salary

Built 2026-12-29. A closed sprint is paid: every completed ticket brings its share of the agreed pay and a bonus, and a payslip shows each line. All side jobs of the city together now have one
daily limit, so that a career is the better way to live.

Work can only be completed where the code sandbox runs, so like Phases 3 to 5 **this cannot be released before decision D4** (a code sandbox for production). CA Coins have no value in money, and
the payslip page says so.

## What is paid

| Line | Amount | When |
|---|---|---|
| Base | the contract's pay × completed tickets / 3 | Always |
| Ticket bonus | the contract's bonus for each completed ticket | Always |
| Clean sprint | 10% of the base | Every planned ticket is completed, each after no more than one round of changes |

- **Nothing completed, no payslip.** Nothing is ever taken from the wallet. Since Phase 7 a payslip can carry the upkeep of a bought home, at most half of it.
- **20 hours** lie between two paydays of one player. A sprint closed sooner gets its payslip at once, with the day it will be paid, and is paid by itself then.
- **Resigning** closes the open sprint, and its completed tickets are paid too.
- A ticket is completed once in a player's life, so it is paid once.
- **Side jobs** (courier, express courier, taxi, café, office) pay at most **8,000 coins a day (UTC)** together. The last shift is paid up to the limit; after that none starts. Pay for a shift and the
  limits of each job stay as they were.

A full clean sprint of a junior at the middle of the band is 13,100 coins, of an intern 6,700.

## Where the player sees it

- **Payslips** `/career/pay`: what is paid, what is still to come, every payslip with its lines, and the rules. It opens from the job page, the board, the home computer's job program and the message.
- **Board:** each closed sprint shows its pay and the day.
- **Message** "You have been paid", and the wallet's history with company and sprint.
- **Work places** in the city: the daily limit, what was earned today, and a warning when the next shift would be cut.
- The contract's conditions name the share, the 10% and the 20 hours, from the same numbers. An offer keeps the words it was made with, so one made before
  this phase still says that pay is not counted; it is paid all the same. The development database had none.

## Backend (`backend/src/modules/payroll`)

- **Migration** `20261229180000_payroll`, additive: table `payroll_records`, one audit action (`PAYROLL_PAID`). A payslip cannot be changed or deleted; only its payment can be added, once (database
  trigger).
- **API:** `GET /api/payroll` only, for the signed-in player. No request names an amount or asks for money. `GET /api/work` gives each closed sprint its `payslip`, `GET /api/jobs` gives `today`.
- **One payslip for each sprint** (unique in the database), written in the transaction that closes the sprint; **one payment**, with the key `payroll:<contract>:<sprint>` in `coin_transactions`, the
  audit row and the message in the same transaction. Locks always go career identity, profile, wallet.
- **Payday:** the API looks every minute for payslips that are due, and also pays them when the player opens the page. Several API processes may do it at once: the lock lets one pay.
- **Numbers** stand in `backend/src/config/economy.ts` (`PAYROLL`, `SPRINT_PAY`, `SIDE_JOBS_PER_DAY`).

**Different from the proposal in [ECONOMY_DESIGN.md](ECONOMY_DESIGN.md):**

- The base is divided by the three tickets of a full sprint, not by the tickets planned. Otherwise a last sprint of one ticket would pay as much as a full one.
- The 20 hours count for the player, not for the contract. Otherwise resigning and starting again would skip them.
- One transaction for each payslip instead of one for each line; the lines stand in the payslip.
- The raise after five sprints is not built: today's tickets are enough for three sprints at a company. Since [Phase 8](PHASE_8_PROGRESSION.md) a review can bring one.
- Upkeep came with homes the same day, and so did its test ("upkeep never exceeds the payslip"): [PHASE_7_HOMES.md](PHASE_7_HOMES.md).
- Completed tickets give XP and REP since [Phase 8](PHASE_8_PROGRESSION.md).

## Checks (2026-12-29, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,632 passed, 8 skipped |
| Backend unit tests | 1,196 passed |
| Backend integration tests | 277 passed, 1 failed: the mentors' queue test in `projects.test.ts`, known since Phase 2 |
| Development database | Backed up first; users, coins, XP, vacancies, contracts and audit rows the same before and after |
| Browser, test database, Karvonsoy | Clean sprint paid at the merge of its last ticket (9,500 + 3 × 700 + 950 = 12,550); a sprint closed early with one ticket waits and is paid by the server without a visit; resigning in the middle of a sprint; messages; payslips in Uzbek and at phone width in Russian; the daily limit in the café |

The tests of the design, and where they are: two registrations at once (`economy.test.ts`), three clicks on the last merge pay one sprint, an unaccepted ticket pays nothing, the ledger's sum equals
the balance, no endpoint accepts an amount (`payroll.test.ts`, integration), the model with the real numbers (`payroll.test.ts`, unit). Upkeep: Phase 7.

The contract in the browser check was put into the test database by hand, and waiting 20 hours was simulated by moving the payday.

**Not checked:** a real 20 hours of waiting, a real phone, a screen reader, other browsers than Chromium, the Russian texts by a native speaker. **Frames a second were not measured:** nothing that
runs in every frame changed. The main chunk grew from 278.50 to 280.77 kB gzip, mostly texts in three languages; the payslip page is 0.84 kB, loaded when opened.
