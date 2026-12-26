# Car dealerships

Since 2026-12-24 two car dealerships stand in the open world: Mercedes-Benz in the business quarter and BMW in the gallery quarter.
Since 2026-12-25 a Chevrolet (UzAuto Motors) showroom stands beside the western ring road.

| | Mercedes-Benz | BMW | Chevrolet |
|---|---|---|---|
| Location id | `mercedes-dealership` (area `business`) | `bmw-dealership` (area `shopping`) | `chevrolet-dealership` (listed under `shopping`, on the other side of the ring road) |
| Middle of the plot (x, z) | 378, -325 | 42, 383 | -161, 238 |
| Plot | 36 m along the road, 48 m deep | 40 m along the road, 60 m deep | 40 m along the road, 60 m deep |
| Way in | East, from the street at x = 410 | South, from the ring road at z = 430 | East, from the ring road at x = -123 |
| Building | Black flat roof, silver walls, framed glass, star on a dark panel | White, tall blue portal, wide glass, roundel | The same store mirrored, in graphite: golden portal, canopy on columns, glazed roof lantern, plain lettering |
| Cars on show | AMG GT, G-Class, 300 SL Gullwing | M2, X5 (G05), M3 (E36) | Onix, Cobalt, Equinox inside; Damas, Traverse outside. Tracker and Tahoe only in the window |
| Stock in the parking places | 6 cars: AMG GT, G-Class, 300 SL | 11 cars: X5, M2, M3 (E36) | 9 cars: Onix, Cobalt, Equinox, Damas, Traverse |

No building of the city was moved or removed for them. The ground of each plot is levelled (`LOT_PADS` in `PADS`), so within about
24 m around a plot the ground, and what stands on it, lies a little higher or lower than before. Trees, lamps and small scenes
that stood on a plot or its way in are taken out after everything has been laid out: the rest keeps its place.

## Code (`src/features/world/openworld/dealerships/`)

| File | Holds |
|---|---|
| `lots.ts` | Position, size, direction and way in of both plots; what must keep clear |
| `site.ts` | Everything on them: building, cars, logos, parking places, beds, lamps, colliders |
| `showBatch.ts` | One instanced mesh per piece and finish; cars near the eye in full, the others of few triangles; paint per car; night light; snow and rain on the buildings only |
| `interior.ts` | The two halls: walls, glass, doors, cars, furniture and staff, in metres of the building |
| `dealerSpots.ts` | Where E does something inside: at somebody of the staff, or at a car |
| `Showroom.tsx` | Furniture (office kit of the headquarters), sliding doors, staff; only near the building |
| `hall.ts` | The ceiling light: the one point light that follows the player moves there |
| `Dealerships.tsx` | Paving and lines; loads a site when the camera comes near, hides its cars from afar |
| `sizes.json` | Written by the build: sizes for the layout and the colliders |

Places: `AREA_LOCATIONS` in `features/locations/registry/locations.ts`. They belong to an area, not to a district, so they are
kept out of `LOCATIONS`. Map marker, list, fast travel to the door, the E prompt and the panel (`dealership`) come from there.

## Inside, and buying a car

The doors slide open within 3.4 m and one walks in; there is no change of scene. Glass, walls, furniture, cars and staff are solid,
and the camera stays in the hall with the player. E at a receptionist, adviser, specialist or manager opens a short talk, E at a car
the purchase window. Both lead to the same window, `src/features/garage/`.

Everything that counts is decided by the server (`backend/src/modules/vehicles/`):

| Endpoint | Does |
|---|---|
| `GET /vehicles/catalog` | Models and prices, public |
| `GET /vehicles/mine` | The own vehicles and the XP that can be spent |
| `POST /vehicles/purchases` `{ modelCode }` | Checks, charges and creates the vehicle in one transaction |
| `POST /vehicles/:id/spawn` `{ x, y, z, yaw }` | Puts it into the city; the others stay where they are |
| `PUT /vehicles/:id/place`, `POST …/park`, `POST …/driver` | Saves where it stands, returns it, confirms who drives |

- **Price and balance.** `developer_profiles.xp` is all XP ever earned and never falls: ranks count it. `xp_spent` grows with a purchase, and
  what is left (`xpBalance`) can be spent. `xp_spendings` keeps every payment. The client sends a model code, never a price.
- **One of each model per account**, by a unique index: a second click or a repeated request is answered with `VEHICLE_ALREADY_OWNED` and costs nothing.
- **Prices** (XP / coins) of the Chevrolets: Damas 250 / 7,500, Cobalt 350 / 10,500, Onix 450 / 13,500, Tracker 600 / 18,000, Equinox 800 / 25,000, Traverse 1,100 / 38,000, Tahoe 1,600 / 62,000.
- **Prices** (XP): M3 E36 400, X5 900, M2 1200, G-Class 1500, AMG GT 1900, 300 SL 2400. Source: `backend/prisma/seed-data/vehicles.ts`; `npm --prefix backend run db:seed:vehicles`.
- **Coins or XP.** Since 2026-12-25 a car can also be bought with CA Coins (`payWith: "COINS"`): M3 E36 12,000, X5 32,000, M2 45,000, G-Class 60,000,
  AMG GT 78,000, 300 SL 95,000. Such a purchase goes through `WalletService` and leaves XP alone; see `docs/phase-3/ECONOMY.md`.
- **Only the owner** may bring, move, store or drive a vehicle (`403 NOT_VEHICLE_OWNER`). Getting in asks the server first; without an answer nobody gets in.
- **In the city** (`vehicles/spawnPoint.ts`): a free parking place of the dealership one is at, else beside the kerb of the nearest road.
  The place is saved while driving and after getting out, so the car is there again after a reload.
- **It stays where it was left.** Every bought car stands in the city at once, each at its saved place (`x`, `y`, `z`, `yaw`, `updated_at`). A new
  one is handed over at the dealership straight away. Places are saved on getting out, every few seconds while driving, when the page
  is hidden or closed (`keepalive`), and again with growing pauses when the server did not answer (`garage/ownedCar.ts`). Restoring never
  moves a car, unless a building now stands on its place. Bodies stay in the world inside offices; models load within 170 m.
- **On the map** only the owner sees the vehicles, all of them, live; one that is chosen shows its plate and when its place was saved.

**No cars in the window?** The catalogue comes from the database: with Docker stopped the API answers 500 and the window says that the
vehicles could not be loaded. Start Docker, then `npm run db:up`, and press "Try again". The cars that stand in the hall need no API.

**Whose car is it?** Three states, checked in this order when somebody presses E:

| State | Cars | Who gets in |
|---|---|---|
| `dealership` (`ShowItem.owner`) | All on the plots of the dealers: halls, stands, parking places | Nobody. They are scenery, not vehicles of the runtime: no prompt, no physics, nothing to steer |
| `player` (`VehicleRuntime.ownership`) | Bought cars | The owner, after `POST /vehicles/:id/driver` said yes. The vehicle loop itself refuses a request without that yes (`driver.approved`) |
| `city` | The eleven cars that stand in the streets | Everybody, as before |

Until 2026-12-26 twenty of the parking places held the plain cars of the open world's decoration (`car`, `car-suv` …): low models with opaque
windows and snow on them. A parked car's collider leaves out its mirrors, so that a neighbour's door can be reached.

There is no multiplayer in CodeArena: other players and their cars are not shown anywhere.

## Models

`npm run asset:dealerships`, then `npm run asset:optimize -- .cache/assets/dealerships.glb public/assets/3d/districts/dealerships.glb`
(delete the old file first). Originals, sources and SHA-256: `assets-src/third-party/dealerships/sources.json`; credits: `/credits`.
The Chevrolet showroom is a file of its own, `dealership-chevrolet.glb`, published the same way; its cars are light copies of the city's
CC BY 4.0 Chevrolets (`external-assets.json`). The Tracker is CC BY-NC-SA and so is only sold and driven as its own file, never merged.

**Windows and cabins.** Windows are the finish `window`: tinted glass, 30 % opaque. The M3 E36 has the cabin of its own file (its cushions
are lowered 11 cm). The files of X5, M2, AMG GT, 300 SL and G-Class have none, so `lib/dealership-cars.mjs` puts the cabin of the Chevrolet Tahoe
(CC BY 4.0) into them: right in size, but not the cabin of the real car. A plain floor, a wall behind the dashboard and a lining of the roof close them inside.

**The driver.** `build-owned-cars.mjs` keeps the steering wheel as a node of its own (`steering`) and writes where it, the seat, the floor and the roof are
to `ownedCarRigs.json`. `postureUnder` in `config/ownedCars.ts` leans the player back as far as the roof asks for; hands and feet then find
the wheel and the pedals like in every other car, and C also offers the view from the seat. The doors stay part of the body: the driver changes places
beside the closed door, unseen for a moment. `tests/assets/seated-driver.test.ts` checks head room and reach in every car.

Nothing is modelled except glass, floor, ceiling and rear wall inside the showrooms, and the canopy and roof lantern of the Chevrolet one.
`scripts/assets/prepare-dealership-cars.mjs` made the X5 and the AMG GT small enough for the repository. The three Mercedes were
taken from the Objaverse dataset with the owner's approval; each is CC BY 4.0 by its Sketchfab author.

**Trademarks.** The logo files are free of copyright but the names and logos are trademarks of BMW AG and Mercedes-Benz Group AG,
and the shapes of the cars may be protected as a design. Neither company has approved this use. Ask them, or remove
the logos, before a commercial launch. The panel and `/credits` say that CodeArena is not affiliated with them.

## Limits

- No BYD dealership yet: there is no BYD model in the repository. Candidates on Sketchfab need the owner's approval and terminal grant (`SKETCHFAB_PIPELINE.md`).
- The names Chevrolet and UzAuto Motors are written in plain letters; they are trademarks of their owners, who have not approved this use.
- No Mercedes-Benz or BMW saloon: no suitable model with an allowed licence was added. The categories are SUV, sports, coupé and classic.
- The buildings are ready-made general showrooms, not copies of real dealerships.
