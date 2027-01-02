# Virtual economy and ownership: Phase 0 audit

Audit of 2027-01-02, branch `feat/assessment-authoring`, commit `c85f3d4` (equal to `origin/main`). Only files were read: no code, database, asset or price was changed, and no test was run for this page.
The brief asks for five connected systems: Dream House, Vehicle Collection, Ultimate Setup, Prestige & Reputation, Company Headquarters.

## Result in short

- **Three of the five systems already have a working core.** Homes, cars and furniture are bought on the server with a wallet, a ledger and keys against double payment. They need to grow, not to be replaced.
- **Two are missing.** Prestige has its inputs (REP, rank, verified skills, approved projects) but no tiers, achievements or public profile. Companies owned by players do not exist at all.
- **Three parts of the brief cannot be built as written today:** real-money purchases, meeting other players live, and competition history or certificates. The reasons are under [What blocks the brief](#what-blocks-the-brief).
- **The economy is already full of goals.** Everything on sale costs about 1,240,000 coins, while the income that does not repeat is about 177,000. New things should be cheap, or new income has to come first.
- **Recommended:** CA Coins only, one new ownership table, and the order of the brief. Every database change waits for the owner's approval.

## The brief against the repository

| Asked for | State | What is there |
|---|---|---|
| Wallet, ledger, no double spending | **Exists** | `economy/wallet.service.ts`: row lock, one key per payment, append-only `coin_transactions`, database check of the balance |
| Purchase history | **Partly** | `GET /economy/transactions` covers coins; payments in XP stand only in `xp_spendings` |
| Starter home and setup | **Exists** | Given at registration, free; the player wakes up in it |
| Property catalogue and purchase | **Exists** | Four homes, bought once each, several can be owned; walk-through before buying |
| Property details (size, rooms, style, exterior view) | **Missing** | Only name, text, price, upkeep and equipment |
| Place, move, rotate furniture | **Missing** | 16 things in 10 fixed places, one thing per place |
| Wall, floor, curtain, light colours | **Missing** | Fixed for each home in its plan |
| Bathroom, gaming room, garden, several floors | **Missing** | Every home is one room on one floor |
| Dealership, purchase, driving, physics | **Exists** | Three showrooms, 13 models on sale, one dynamics model for all cars |
| Garage: list, 3D view, where each car stands | **Exists** | `features/garage/` with a turning 3D preview |
| Car specification page | **Missing** | The data exist in `vehicles/config/profiles.ts`, marked where estimated |
| Paint | **Exists** | Nine colours at the auto service, 750 coins |
| Rims, tint, plates, body kits, accessories | **Missing** | See [Cars](#cars) |
| Equipment catalogue (keyboards, microphones …) | **Missing** | Only workstation, second monitor and chair can be bought |
| Sit down and use a computer | **Exists** | E at the home or office computer; no sitting pose at home |
| Prestige tiers, achievements, cosmetics | **Missing** | |
| Public profile | **Partly** | `/portfolio/:name` shows name, headline, avatar, rank and public projects; it hides XP and REP on purpose |
| XP, REP, rank and coins kept apart | **Exists** | Four ledgers or tables; REP cannot be bought |
| Create a company, members, roles | **Missing** | `companies` holds three fictional employers from a seed. The role `COMPANY_OWNER` exists but opens nothing |
| Company headquarters | **Missing** | The building `company-hq` belongs to the employer Karvonsoy |
| Real-money payments, credits, discounts, refunds | **Missing** | No provider, no table, no code |
| Unified shop | **Missing** | Homes at `/career/home`, cars in the garage window, products in the venues |
| City places, map, navigation, mobile, fallback | **Exists** | Registry `locations.ts`, panels, GPS and map |

## Existing systems to reuse

| System | Where | Use it for |
|---|---|---|
| `WalletService` | `backend/src/modules/economy` | Every payment in coins. Lock the profile before the wallet |
| `ProductPurchase.requestId` | same | The pattern for things that can be bought more than once |
| `XpLedgerService`, `RepLedgerService` | `backend/src/modules/xp` | The only ways to XP and REP. Nothing in this project may call the second one for a purchase |
| `HousingService`, `config/homes.ts` | `backend/src/modules/housing` | Homes, current home, upkeep as a line of the payslip |
| `VehiclesService`, trigger `guard_vehicle_ownership()` | `backend/src/modules/vehicles` | Ownership, place, paint. Owner, model, plate and price cannot be changed later |
| `CareerMetricsService` | `backend/src/modules/career` | Verified skills, approved projects, quality, active weeks: the inputs of prestige |
| `PortfolioService` | `backend/src/modules/projects` | Base of the public profile, with its rule that unknown and private names get the same 404 |
| Room engine of the homes | `src/features/interiors` | Rooms as data, collision, instanced furniture |
| Layout engine of the offices | `src/features/company-interiors` | Several floors, stairs, lift, doors, baked light. The right base for a villa with floors and for headquarters |
| `office-kit`, `venue-kit`, `home-furniture` | `public/assets/3d/interiors` | More than 70 models of our own |
| `paintModel` | `src/features/vehicles/paint.ts` | Copies a material for one car and gives it back: the same way for tint and rims |
| `ProgramGate`, `inSteps`, `workerClient` | `src/three`, `src/lib` | New rooms and cars without freezes |
| `audit_logs`, `Notification`, `rateLimit`, `ApiExceptionFilter` | backend | History, news, limits and errors in three languages |
| `e2e:journey`, `e2e:buildings`, `career-security.test.ts` | `scripts`, `backend/test` | The full-journey test and the list of public routes |

## Existing, but incomplete

1. **The Developer Marketplace promises what is not there.** Its panel lists a project marketplace, a developer shop and CA Gems (`locations.ts`, status "preview"). The building has a walkable hall with counters and stalls: it is the natural place for the shop.
2. **Furniture is one of a kind.** `furniture_ownerships` allows one of each thing for a player, so two equal monitors or four equal chairs are impossible.
3. **Room geometry is only in the browser.** The server knows the code of a place, not where the walls are. It cannot check a position today.
4. **Furniture follows the player** into the home they live in. With free placement, each home needs a layout of its own.
5. **Prices stand in two places:** cars in the database, homes and furniture in `config/`. Both reach the page through the API, so the page never decides a price. This can stay.

## What blocks the brief

### Real money

Recommended: **not in this project now.** The reasons are facts of the repository, not taste:

- There is no payment provider. An account, a contract and keys can only come from the owner.
- **Age is not recorded.** The brief asks for parental consent and purchase controls; without an age there is nothing to apply them to. Collecting it is a legal decision.
- **Some of what the city shows may only be used without commerce:** the 2019 Malibu, Captiva, Tracker and Monza (CC BY-NC-SA; the Tracker is for sale) and the free tier of Open-Meteo. All would have to be replaced or paid for first.
- The names BMW, Mercedes-Benz and Chevrolet, and the first two logos, are trademarks whose owners have not agreed.
- Refunds, receipts and taxes need rules that are written for a real business.

So no tables for payments, credits or webhooks are proposed. Empty ones would look like a finished feature. The purchase code takes the currency as a value, so a provider can be added later. The brief's tests for webhooks and settlement wait with it.

### Other players

CodeArena has no multiplayer: nobody sees another player in the city. "Invite", "meet team members" and "visit" can therefore mean only this: **opening a home or an office as its owner has saved it**, without them being there, if the owner allowed it. Live presence would be a project of its own.

### Competition history and certificates

Neither exists, and neither can be shown honestly. The Coding Arena is a building without tournaments. The same holds for "marketplace contributions" and "peer-reviewed contributions" apart from mentors' reviews. The profile should leave these parts out until they are real.

### Companies of players

A rule in `CLAUDE.md` says that company records come only from the seed or an administrator. Companies founded by players break it, so the owner must allow them. They would live in tables of their own, never among the employers, and their names need the same content rules as display names.
Until there are more players, such a company has one member; recruiting and projects connect to real accounts only.

## Money in the game

| | CA Coins |
|---|---|
| Homes | 690,000 |
| Cars | 496,500 |
| Furniture | 53,200 |
| **Everything on sale that is kept, without shoes and paint** | **1,239,700** |
| Start, whole curriculum, 24 tickets as a junior (bounded, from `ECONOMY_DESIGN.md` and `PHASE_7_HOMES.md`) | about 177,000 |
| Side jobs | at most 8,000 a day |

The difference is about 1,060,000 coins, or 133 days at the daily limit. A villa for 900,000 would only be a picture with a price.
**Recommended:** no home dearer than today's 450,000; equipment for 300 to 6,000; colours, tint and rims for 300 to 3,000; cosmetics for 500 to 5,000. Exact lists come with each phase for approval.

## Database

Nothing existing is changed or removed. All changes are additive, as in the last 23 migrations.

| Phase | Table | Holds |
|---|---|---|
| 1 | `item_ownerships` | Everything new that can be owned: owner, item code, kind, price, currency, request key, status, time. Foreign key to the user, unique request key, unique item where only one is allowed, row kept for good |
| 2 | `room_layouts` | One saved room: owner, room, name, active or not, version, positions and colours as checked JSON. One active layout per room by a partial unique index |
| 3 | `owned_vehicles`: new column for rims, tint and accessories | Chosen parts; the parts themselves are `item_ownerships` |
| 5 | `achievement_awards`, `public_profiles` | An achievement once per player with its evidence; what the player shows and which cosmetics they wear |
| 6 | `player_companies`, `player_company_members`, `player_company_invites`, `headquarters` | Company, members with a role, invitations, and the building as a separate record (owned or leased) |

New values for the audit log and for the source of a payment are added with `ALTER TYPE … ADD VALUE` or in the code's own list.

**Not taken over from the brief:**

| Entity | Why not |
|---|---|
| `AssetCatalog`, `AssetCategory` | Catalogues exist. A second one would have to agree with them for ever. One reading endpoint joins them |
| `UserProperty`, `UserVehicle` | They are `home_ownerships` and `owned_vehicles` |
| `OwnershipLedger`, `Purchase`, `PurchaseItem` | `coin_transactions`, `xp_spendings` and `audit_logs` already tell who got what, when and for how much |
| `PrestigeProfile` with a score | A stored score can be wrong. The tier is computed from the records each time |
| `PaymentTransaction` | No real money |

**Going back:** the development database is saved with `pg_dump` before every migration. New tables can be dropped without touching old ones. An added enum value cannot be removed, but an unused one does no harm.

## Backend

- **Phase 1:** module `ownership`: `GET /ownership` (everything the player owns, joined from the existing tables), `GET /ownership/purchases` (coins and XP in one list, in pages), one service for everything new (built as `ItemOwnershipService`). Homes, cars and furniture keep their routes.
- **Placement rules in one file.** A plain JSON file per room (walls, doors, windows, sizes of things) is read by the browser and the server; a test compares it with the plans. Without it "checked on the server" would be empty words.
- **Collision today is made of boxes along the walls** and circles. So boxes turn in steps of 90°, round things in any angle, positions snap to 10 cm. The way from the door to the bed and the desk must stay free.
- Every new route: session, unknown fields refused, ownership by `where`, 404 for others' rows, a rate limit, messages in three languages, a place in `career-security.test.ts`.
- **Companies:** role checks in the service for every action (CEO, Co-Founder, Manager, Team Lead, Developer, Employee, Guest), and the last CEO cannot leave.

## Frontend

- Pages for the shop, the public profile and the company; an editor inside the room. The existing visual system, three languages, lazy chunks.
- **Shop** `/shop` with the five sections. It calls the existing stores and never pays on its own. The counter of the Developer Marketplace opens it.
- **Editor:** camera from above, one thing at a time; mouse, arrow keys with R and Delete, and touch. Nothing is saved until the player says so. Positions while dragging live outside React.
- Car specifications come from `profiles.ts` with the mark "estimated" where the source says so.
- Purchases keep the two clicks and the exact price of today. No countdowns, no random content.

## City and 3D

| Brief | Proposed place | New building? |
|---|---|---|
| Real Estate Center | A counter in the Developer Marketplace, and the doors of the homes as today | No |
| Vehicle Dealership | The three showrooms | No |
| Workspace Store | The stalls of the Developer Marketplace | No |
| Prestige Hall | The award shelf and career desk of the Developer Tower | No |
| Company District | One office house in the business quarter. Behind its door opens the player's own office, as with the homes | Interior only |

All player companies can use the same house, because each player sees their own. That avoids a building per company.

### Assets to make

Our own Blender scripts, as for the homes. Nothing has to be downloaded. Blender MCP passed its probe on 2026-12-15; the scripts stay the source either way.

| Phase | Models |
|---|---|
| 2 | Bathroom, garden and games corner; about 15 pieces. One new home with two floors on the office engine |
| 3 | Five rim designs, a few accessories |
| 4 | About 30 pieces of equipment: keyboards, mice, headphones, microphones, lamps, laptops, monitors, desks |
| 5 | A frame and a stand for the profile wall; frames and backgrounds of the page are drawn in CSS |
| 6 | Three offices: startup, agency, headquarters. Rooms from the existing kit, light baked |

Each gets a `.blend` source, a compressed GLB with a budget in `assetRegistry.ts`, sizes checked against the collision, and a preview picture.

### Cars

- **Tint** is possible for all 13 cars on sale: their glass has a material of its own.
- **Rims:** wheels are separate nodes in every car, but the rim shares its material or its colour picture with other parts. A new rim must therefore replace the wheel's look and keep its radius, so that physics stays true.
- **Plates:** the number is unique, cannot be changed in the database, and is not drawn on the cars. Recommended: draw it, and sell only its style. Free text would need moderation.
- **Body kits:** left out. Each would have to be modelled for each of 13 bodies by other authors, and wrong shapes break collision and sight lines.
- **Tracker:** its licence asks that changed versions stay under the same terms. Colours and tint chosen while playing do not change the file.
- **No part changes performance.** There are no shared races, but the rule keeps them possible.
- The eleven street cars and the traffic stay as they are. A bought car stays where it was left; "garage" means the window, not a place that moves cars.

## Prestige: proposal

Computed on the server from records that somebody or something checked. Coins, cars, homes and XP do not count.

| Tier | Needs all of |
|---|---|
| Bronze | 1 verified skill |
| Silver | 3 verified skills, 1 project approved by a mentor |
| Gold | 5 verified skills, 2 approved projects, 6 active weeks |
| Platinum | 8 verified skills, 4 approved projects, average quality 70, 12 active weeks |
| Diamond | 10 verified skills with 4 at Advanced, 8 approved projects, quality 75, 24 active weeks |
| Elite | 12 verified skills with 6 at Advanced, 12 approved projects, quality 80, 40 active weeks |

- **Against farming:** each input is limited in number or checked by a mentor. Repeating easy lessons changes nothing.
- The page says that a tier is a way to show work, not a certificate.
- The numbers are design assumptions. Before Phase 5 they are compared with the skills that can be verified today.
- **Cosmetics** change frame, background, title style and layout of the profile. Titles come from a fixed list without professions or degrees.

## Security

| Risk | Answer |
|---|---|
| Two clicks or two tabs buy twice | One key per wish, wallet lock, unique index, test with parallel requests |
| Price, owner or discount from the browser | No such field exists; unknown fields are refused |
| Things placed that are not owned, outside the room, or a thousand times | Ownership, number, bounds, overlap and size of the request are checked |
| Somebody else's home, layout or company | Queries by owner, 404, tests with two accounts for every route |
| Public profile shows private facts | Off until switched on; each part chosen by the player; never e-mail, money, contract or exact place of a car |
| Offensive names of companies, rooms and layouts | Fixed character set and length, texts shown as text, an administrator can rename or hide |
| A rich player looks qualified | Prestige, rank and REP ignore purchases; a test buys everything and compares |
| Children | No real money, no pressure, and learning never depends on a purchase |

## Performance

- The first visit loads 27.6 MB (measured 2026-12-25). New models must load only at a door, in the shop or in the editor.
- Free placement can mean 60 things in a room instead of about 25. They stay instanced; a limit per room is part of the rules.
- A change of colour must not build a new shader: colours are values, and every new kind of material goes through `prepareToShow`.
- Collision is rebuilt when a layout is saved, not while dragging.
- Lists of purchases come in pages. Catalogues are cached; ownership is asked again after a purchase.
- Before and after each phase: `npm run perf:play` by turns with the build before. No number is claimed without a run.

## Sequence

Each phase ends with working code, tests, its document and a clean checkpoint. Commits and pushes only when asked.

| Phase | Result | Needs approval |
|---|---|---|
| **1 Foundation** | `item_ownerships`, purchase service, everything owned and bought in one view, documents `ARCHITECTURE`, `DATABASE_DESIGN`, `PURCHASE_FLOW` | Migration, two read routes |
| **2 Dream House** | Details of homes, free placement, colours, saved layouts, bathroom and garden pieces, one home with two floors | Migration, prices |
| **3 Vehicles** | Specification page, tint, rims, drawn plates, accessories | Migration, prices |
| **4 Setup** | Equipment catalogue in the same editor, several layouts for a room, sitting at the desk | Prices |
| **5 Prestige** | Achievements, tiers, public profile, cosmetics | Migration, tiers, prices |
| **6 Headquarters** | Companies of players, roles, invitations, offices to lease or buy | The rule on companies, migration, prices |
| **7 Shop and city** | `/shop`, counters, signs and map, visits to homes that were opened | New texts of places |
| **8 Check** | Full journey in a browser, attacks with two accounts, parallel purchases, performance, `TEST_REPORT` | |

The editor of Phase 2 is used again in 4 and 6, so its rules must not know anything about homes.

## Decisions for the owner

| | Question | Recommendation |
|---|---|---|
| D1 | Real money and credits | No. CA Coins only |
| D2 | Table `item_ownerships` for everything new | Yes, needed for Phase 1 |
| D3 | Free placement instead of the ten places | Yes, in Phase 2. What stands today keeps its place as the first layout |
| D4 | Companies founded by players | Yes, in Phase 6, apart from the fictional employers |
| D5 | Visits without live presence | Yes, switched on by the owner of the home |
| D6 | Body kits and free text on plates | No |
| D7 | Price ranges above | Yes as a frame; each list comes again before it is built |

D1 and D2 were accepted as proposed on 2027-01-02, and Phase 1 is done (`ARCHITECTURE.md`). The others are asked before their phase.

## Not checked

- No tests, build or measurement were run for this page. The last full run belongs to commit `c85f3d4`.
- Docker was not running during the audit, so the development database was not opened. Table names and rules were read from the schema and the migrations.
- Licences were read from the repository's own records, not again from their sources.
- `sketchfab-mcp/.env.example` is an untracked file that was there before. It was left alone and not read.
