# Virtual economy: CA Coins

One currency for the city, kept on the server. XP stays what it was: a measure of learning that ranks count. Coins and XP never change each other.

## Where things are

| Part | Place |
|---|---|
| Every number (rewards, prices, jobs, places) | `backend/src/config/economy.ts` |
| Starting balance | `STARTING_BALANCE` in the API's environment, 0 to 1,000,000; without it `DEFAULT_STARTING_BALANCE` (5,000) |
| Car prices in coins | `backend/prisma/seed-data/vehicles.ts`, then `npm --prefix backend run db:seed:vehicles` |
| The only code that changes a balance | `WalletService` in `backend/src/modules/economy/wallet.service.ts` |
| Jobs | `backend/src/modules/jobs/` (`domain/work.ts` makes the plans and checks the work) |
| Client | `src/features/economy/`, texts in `src/i18n/messages/economy.ts` |
| Migration | `20261225120000_economy` (additive; described in `DATABASE_SCHEMA.md`) |

## How a payment works

1. A service (practice, skills, career, jobs, shop, vehicles) opens a database transaction and decides itself what is due.
2. `WalletService` locks the player's wallet row, so two payments of one player run one after the other. A transaction that also needs
   the developer profile locks the profile first: always in that order.
3. It checks the balance, writes one row to `coin_transactions` with the balance after it, and updates the wallet.
4. The row carries a unique idempotency key made from what is paid for (a challenge, a shift, a request id). The same thing cannot be
   paid twice, whatever is repeated.

The database holds the rules too: a balance is never negative and always equals opening + earned − spent; the sign of an amount fits its
type; the ledger and the purchases are append-only; a kept product is bought once; a player has one active shift.

## Starting balance

The wallet is opened in the transaction that registers the account. An account older than the economy gets its wallet, with the same
starting balance, the first time it is needed. Signing in never pays. Changing the setting affects only wallets not yet opened.

## Rewards for learning

| For | Coins |
|---|---|
| A practice challenge completed for the first time | its XP × 10, and 20% more when solved with the first submission |
| All challenges of a lesson | 300 |
| A verified skill level | 500 / 1,000 / 2,000 / 4,000 |
| A promotion | 1,500 × the level of the new rank |

Work finished before the economy existed is not paid afterwards.

## Jobs

| Job | Where | Pay | Work |
|---|---|---|---|
| Courier | Courier Depot | by distance | three deliveries on foot |
| Express courier | Courier Depot | by distance, higher | four deliveries against the clock |
| Taxi driver | Taxi Office | by distance | fetch a passenger, drive them to the address |
| Shop assistant | City Café | 280, less 15% a mistake | five customers: work out the change |
| Office clerk | City Office | 420, less 15% a mistake | five invoices |

The server makes the plan of a shift and keeps the answers of desk work. Stops must be reached in order, inside the radius and no sooner
than the way allows. Each job has a pause between shifts, a daily limit (UTC) and a time limit.
All jobs together pay at most `SIDE_JOBS_PER_DAY` (8,000) a day since 2026-12-29: the last shift is paid up to it, after that none starts
(`JOB_INCOME_LIMIT`). To add a job of the same two kinds, add an
entry to `JOBS` and its name in `src/i18n/messages/economy.ts`.

These are side jobs of the city. A career at one of the fictional companies is something else: a closed sprint is paid as
[PHASE_6_SALARY.md](../career-simulator/PHASE_6_SALARY.md) describes, with the source `PAYROLL`.

## Spending

- Café: coffee, energy drink and lunch make the player quicker on foot for some minutes. Running shoes (Courier Depot) do so for good.
  The best timed product counts, plus the shoes.
- Dealerships: every car can be bought with coins, or with XP as before.
- Auto Service: a new colour for an own car that stands in front of it.
- Homes and furniture, with the sources `HOME` and `FURNITURE`: [PHASE_7_HOMES.md](../career-simulator/PHASE_7_HOMES.md). Upkeep is a line of the payslip, not a payment.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /economy/catalog` | Products and prices (public) |
| `GET /economy/wallet` | Balance, totals, latest transactions, active effects |
| `GET /economy/transactions?direction&page&pageSize` | History, income or spending |
| `POST /economy/purchases` `{productCode, requestId}` | Buys a product; the same `requestId` buys once |
| `GET /jobs` | Jobs, what is left today, what was earned today and the limit, the running shift |
| `POST /jobs/shifts` `{jobCode}` | Starts a shift |
| `POST /jobs/shifts/:id/stops` `{step, x, z}` | Reports a stop |
| `POST /jobs/shifts/:id/answers` `{step, answer}` | Answers a desk task |
| `POST /jobs/shifts/:id/quit` | Leaves the shift without pay |
| `POST /vehicles/:id/paint` `{color}` | Repaints an own car |
| `GET /payroll` | Payslips; pays the ones that are due |
| `/housing` (five endpoints) | Homes and furniture, see [PHASE_7_HOMES.md](../career-simulator/PHASE_7_HOMES.md) |

No request carries an amount, a price or a balance; unknown fields are refused.

## Limits

- The 3D world runs in the browser, so the server cannot prove where a player is. A changed client can send false positions; the plan,
  order, travel times, pauses and daily limits bound what that earns. The same is true of "by car" and "on foot".
- Housing and property do not exist in the city yet, so they cannot be bought.
- A taxi needs a car: an own one, or one of the two in the Company district.

## Tests

`backend/test/unit/economy.test.ts`, `backend/test/integration/economy.test.ts` (simultaneous and repeated requests included),
`src/features/economy/economy.test.tsx`, `tests/economy-places.test.ts` (places match the 3D city and can be reached).
