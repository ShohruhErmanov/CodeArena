# Phase 7: homes

Built 2026-12-29. Three more homes stand in the Garden Quarter. A player looks around each before buying it, moves between the ones they own, and furnishes the one they live in. A home costs
upkeep, taken from the payslip and from nowhere else. Existing cars were not touched.

Homes and furniture can be bought with any coins, but upkeep needs payslips, and those need the code sandbox: decision D4 still stands before a release of Phases 3 to 6. CA Coins have no value in money.

## Homes

| Home | Price | Upkeep per payslip | Room | Comes with, besides the starter equipment |
|---|---|---|---|---|
| Starter studio | free | none | as in Phase 1 | |
| Improved apartment | 60,000 | 600 | bed behind a wall | kitchen, table for four, sofa |
| Premium apartment | 180,000 | 1,500 | windows on two sides | the same, kitchen island, television |
| Luxury home | 450,000 | 4,000 | high living room | the same, fireplace, piano |

- **Bought once and kept.** Whoever buys a home moves in at once; moving between own homes is free. Nothing can be sold back, and the page says so before the second click.
- **Upkeep** counts for the dearest home owned, wherever the player lives. It takes at most half of a payslip; the rest is forgiven. No work, no upkeep, and nobody loses a home.
- **The luxury home is a far goal.** Today's 24 tickets pay about 105,000 coins to a junior at the middle of the pay band, each once. The rest has to come from lessons and side jobs, whose limit is 8,000 a day.

## Furniture

Sixteen things for ten places: computer, desk top, desk chair, seat, rug, plant, lamp, wall, kitchen, ornament. They cost 500 to 12,000. One thing stands in a place at a time; the last chosen
takes it, and each can be put away. It stands in the home the player lives in and moves with them. **It changes the look only:** no pay, no score, no speed of the code sandbox.

## Where the player sees it

- **In the city:** the doors of the four homes, with their price and "Look around". Computers work only in one's own home.
- **Homes** `/career/home`: homes, furniture, how upkeep is counted. Also as the program "Home" on the home computer.
- **Payslip:** the line "Home upkeep", and a rule below the payslips.
- The tutorial's "go home" counts any own home.

## Backend (`backend/src/modules/housing`)

- **Migration** `20261229200000_housing`, additive: table `furniture_ownerships`, audit actions `HOME_PURCHASED`, `HOME_CHANGED`, `FURNITURE_PURCHASED`. `home_ownerships` is unchanged.
- **API**, all for the signed-in player, each answering with the whole state:

| Endpoint | Purpose |
|---|---|
| `GET /api/housing` | Homes, furniture, upkeep |
| `POST /api/housing/homes` `{code}` | Buys a home and moves in |
| `PUT /api/housing/current` `{code}` | Moves into an own home |
| `POST /api/housing/furniture` `{code}` | Buys a thing and puts it in its place |
| `PUT /api/housing/furniture/:code` `{inUse}` | Places it or puts it away |

- No request carries a price, a place or an owner. Each purchase has one key (`home:<user>:<code>`, `furniture:<user>:<code>`), so clicking five times pays once. Locks go career identity, profile, wallet.
- One current home and one thing per place are also guarded by unique indexes in the database.
- **Upkeep** is a line of the payslip (`UPKEEP`), written with it in one transaction. There is no payment of its own, so the wallet is never charged.
- **Numbers and codes** stand in `backend/src/config/homes.ts`; `tests/career-config.test.ts` compares them with the client's rooms and words.

## 3D

- Rooms are data in `src/features/interiors/plans/homes.ts`, from the parts in `plans/home.ts`; `plans/furnished.ts` puts bought things into their places. See [INTERIORS.md](../3d/INTERIORS.md).
- **28 new models**, all from this repository's script: `npm run asset:home-furniture` (`scripts/blender/home_furniture.py`, source `assets-src/blender/home-furniture.blend`), one file of 826 kB and
  28,693 triangles, loaded at a home's door. Nothing was downloaded.

**Different from the proposal:** one table for furniture instead of two, because a thing has one place and moves along; keys name the thing instead of a request, because everything is bought once;
one address `/career/home` instead of `/home`.

## Checks (2026-12-29, development computer)

| Check | Result |
|---|---|
| Typecheck of both parts, ESLint, build | Clean |
| Frontend tests | 1,747 passed, 8 skipped |
| Backend unit tests | 1,202 passed |
| Backend integration tests | 283 passed, 1 failed: the mentors' queue test in `projects.test.ts`, known since Phase 2 |
| Development database | Backed up first; users, coins, homes, XP and audit rows the same before and after; no difference to the schema |
| Browser, test database, Uzbek | Improved and premium apartment bought, one through the page and one through the page's own client code; ten and six pieces of furniture seen in the rooms; the luxury home looked at without owning it; the home computer; `/career/home` on desktop, at phone width and in Russian; a payslip whose upkeep of 4,000 stopped at 1,933 of 3,867 |

The coins in the browser check were put into the test database by hand. The interior tests stand every piece of furniture in every home and check sizes, overlaps, doors, seats and the camera.
"Upkeep never exceeds the payslip" is tested by itself (`housing.test.ts`, unit) and through the API (`housing.test.ts`, integration).

**Speed**, three rounds by turns with the build before (`npm run perf:play -- --steps=home`, uncapped, starter home): longest frame while entering 0.79 to 1.02 s before and 1.05 to 1.08 s now, behind the
dark screen. The new build was a little slower in every round; both load the same number of shader programs. The larger homes were not measured. The main chunk grew from 280.76 to 285.77 kB gzip, mostly
texts in three languages; the page is 1.6 kB before compression, loaded when opened.

**Not checked:** a real phone, a screen reader, other browsers than Chromium, 60 Hz with every piece of furniture on a weak computer, the Russian texts by a native speaker. After fast travel
the scooter may stand at the door (seen at the luxury home); then **E** gets on it first, as its prompt says. That is the scooter's own rule and was left as it is.
