# Virtual economy: architecture

State after Phase 1 (2027-01-02). `PHASE_0_AUDIT.md` holds the plan and the decisions; this file says what exists.

## What it is built on

Nothing was rebuilt. The wallet, the cars, the homes and their furniture keep their modules, tables and routes. Phase 1 adds the one
place for everything new that can be owned, and one view over all of it.

| Thing | Table | Sold by |
|---|---|---|
| Homes | `home_ownerships` | `housing` |
| Furniture of the homes | `furniture_ownerships` | `housing` |
| Cars | `owned_vehicles` | `vehicles` (CA Coins or XP) |
| Running shoes and other kept products | `product_purchases` without `active_until` | `economy` |
| Room items, room styles, vehicle parts, profile cosmetics | `item_ownerships` | **nothing yet**: phases 2 to 5 bring the catalogues |

## Backend: `backend/src/modules/ownership`

| File | Work |
|---|---|
| `ownership.service.ts` | Reads. Joins the five tables to one list, and both ledgers to one list of payments |
| `item-ownership.service.ts` | `ItemOwnershipService.buy`: the only code that writes `item_ownerships` (see `PURCHASE_FLOW.md`) |
| `ownership.controller.ts` | The two routes below |

| Route | Gives |
|---|---|
| `GET /api/ownership` | Everything the player owns: id, kind, code, English name, price, currency, given or bought, when, in use or not, number plate |
| `GET /api/ownership/purchases?page=&pageSize=` | Every payment, newest first, 20 a page and 50 at most: CA Coins from `coin_transactions`, XP from `xp_spendings` |

Both need a session and read only the session's own user; no route takes a user id. There is deliberately no route that buys an item:
without an approved catalogue it would have nothing to sell.

The list is not paged. Homes, furniture and cars are bounded by their catalogues (4, 16 and 13 on sale), and a new catalogue must set a
`limit` for each item.

## Client: `src/features/ownership`

Page `/career/property` (`src/pages/PropertyPage.tsx`), linked from the profile, the homes page and the wallet's purchases. It groups
what is owned (`groups.ts`: every kind must have a group, or TypeScript refuses) and shows all payments. It reads; it buys, sells and
stores nothing. Texts: `src/i18n/messages/ownership.ts`; names of homes, furniture and products come from their own areas.

## How a later phase sells something

1. Ask the owner for the prices and, if needed, the table.
2. Put the catalogue on the server (`backend/src/config/`), each entry with code, kind, English name, price and limit.
3. Import `OwnershipModule`, add a route that takes **a code and a `requestId`** and nothing else, and call `ItemOwnershipService.buy`
   inside the route's transaction. Lock in this order: career identity, profile, wallet.
4. Give the item its name in three languages: `transactionText` (`features/economy/words.ts`, source `ITEM`) and `thingName`
   (`features/ownership/parts.tsx`) fall back to the server's English until then.
5. Give `OwnershipService.things` the English name too; until a catalogue exists it returns the code.

## Limits that stay

CA Coins only: no real money, no payment provider, no credits (decision D1). Nothing bought changes XP, REP, rank, pay or grading.
