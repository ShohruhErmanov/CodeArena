# Economy design

Proposal of 2026-12-26. Income from work and the daily limit are built since 2026-12-29; where they differ from this page, [PHASE_6_SALARY.md](PHASE_6_SALARY.md) is right.
Amounts are design assumptions and stand in `backend/src/config/economy.ts`. CA Coins have no value in money.
[ECONOMY.md](../phase-3/ECONOMY.md) describes what exists.

## Three separate values

| | From | For | Never |
|---|---|---|---|
| CA Coins | Work, learning, salary | Things: homes, furniture, cars | Buys a level, a job or a passed test |
| XP | Learning, completed tickets | Rank requirement; may buy some cars | Derived from coins |
| REP | Accepted work, reviews | Rank requirement, better vacancies | Sold or lost by absence |

## The problem to solve first

Calculated from today's configuration with the middle of every range. Minutes are estimates: running 5 to 5.5 m/s, driving 12 m/s, pauses included.

| Side job | Mean pay | Most in a day | Minutes each |
|---|---|---|---|
| Courier | 379 | 7,585 | 1.6 |
| Express courier | 1,070 | 16,050 | 3.1 |
| Taxi | 711 | 14,220 | 1.5 |
| Shop assistant | 280 | 3,360 | 2.3 |
| Office clerk | 420 | 5,040 | 2.3 |
| **All** | | **46,255** | **163 in total, about 17,000 coins an hour** |

A player could buy the dearest car (95,000) after about two days of deliveries. No software salary can matter beside that.

**Proposal E1:** one daily limit for all side jobs together, **8,000 coins**. Pay per shift stays. A beginner still earns the first car in a day or two; a career becomes the
better way to live. The alternative is salaries three to four times higher, which would devalue cars and education rewards. *This changes an existing rule and needs approval;
it is due in Phase 6, not before.* **Approved and built 2026-12-29.**

## Start

- 5,000 coins, as today, through the existing `WalletService.open`. Existing accounts get no second balance.
- Starter home and starter equipment are free, cannot be sold, and are given once.
- Tutorial rewards: 4 × 250 = 1,000 coins, each with its own key.

## Income from work

A **sprint** is three tickets, planned by the player, with no real-time deadline. Estimated play: about 2.5 hours.

| Level | Pay for a sprint | Bonus per accepted ticket | Full sprint |
|---|---|---|---|
| Intern | 5,000 | 400 | 6,200 |
| Junior | 10,000 | 700 | 12,100 |
| Junior+ | 14,000 | 1,000 | 17,000 |
| Middle | 22,000 | 1,500 | 26,500 |
| Senior, Lead, Manager, Director | closed, no pay set | | |

- Companies move a band by up to 15%, shown in the vacancy. Negotiation chooses inside the band, once, from evidence.
- Pay for a sprint is `base × accepted tickets / planned tickets`. No accepted work, no pay.
- Performance bonus: 10% of the base when all tickets were accepted with at most one round of changes each.
- At most one sprint is paid per contract in 20 hours; a sprint closed earlier is paid when the time is over. Absence costs nothing.
- Each ticket pays **once per player for life**. Income is therefore bounded by the content, as in Practice.
- A raise follows a review once per two sprints' worth of accepted tickets: 5%, or 10% when 90% of them were good at once ([Phase 8](PHASE_8_PROGRESSION.md); the proposal said five sprints).

## Spending

| Item | Price | Notes |
|---|---|---|
| Furniture | 500 to 8,000 | Cosmetic |
| Better computer | 12,000 | Cosmetic; sandbox and scores are the same for everybody |
| Ergonomic chair, second monitor | 3,000, 5,000 | Cosmetic at first. A small comfort effect only if measured to be harmless |
| Improved apartment | 60,000 | Upkeep 600 per paid sprint |
| Premium apartment | 180,000 | Upkeep 1,500 |
| Luxury home | 450,000 | Upkeep 4,000 |
| Cars | 7,500 to 95,000 | Existing prices |

Upkeep is taken from a payslip only (at most half of it, for the dearest home owned), never from the balance, and never leads to losing a home. Built in
[Phase 7](PHASE_7_HOMES.md). No loans, no interest, no loot boxes, no transfers between players.

## Does it work? A simple model

Assumptions: one hour a day, looking for a job until day 5, two sprints as an intern, ten as a junior, twelve as Junior+, every ticket accepted, half the side-job limit used in 15 minutes.

| Goal | No side jobs | Limit 8,000 |
|---|---|---|
| Furniture for 6,000 | day 5 | day 5 |
| First car, 7,500 | day 7 | day 6 |
| Improved apartment | day 22, sprint 7 | day 15, sprint 3 |
| Premium apartment | day 54, sprint 20 | day 40, sprint 10 |

The model ignores education rewards (about 67,000 coins over the whole curriculum), other purchases and failed tickets. It shows an order of magnitude, not a promise. Phase 6
repeats it as a test with the real configuration.

**Content is the limit:** 20 sprints need 60 tickets for one role. Phase 5 delivers 24, so the premium apartment also needs learning and side jobs at first.

## Ledger

`coin_transactions` stays the only ledger. New `source` values: `TUTORIAL`, `SALARY`, `TICKET`, `PERFORMANCE`, `HOME`, `FURNITURE`, `UPKEEP`. The fields the brief asks for:

| Asked for | Where |
|---|---|
| Transaction, player, amount, type, time, key | Already in `coin_transactions` |
| Company, ticket, status | `payroll_records`, which points to its transaction |
| Currency | One wallet per currency; only CA Coins exist |

| Payment | Idempotency key |
|---|---|
| Tutorial | `tutorial:<user>:<mission>` |
| Sprint pay | `payroll:<contract>:<sprint>` |
| Ticket bonus | `ticket:<user>:<ticket>` |
| Home, furniture | `home:<user>:<code>`, `furniture:<user>:<code>`: each is bought once |

Lock order: profile, wallet, then contract and sprint. Every payment writes the audit log in the same transaction.

## Tests this design must pass

Two registrations at once give one balance; two clicks pay one sprint; an unaccepted ticket pays nothing; the ledger's sum equals the balance; upkeep never exceeds the payslip;
no endpoint accepts an amount; the model above stays inside its bounds when a number changes.
