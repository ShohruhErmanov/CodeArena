# City interior implementation

All nine buildings run on the code that was written for Company Headquarters (`src/features/company-interiors/`, described in
`COMPANY_INTERIOR_IMPLEMENTATION.md`). A building is added with a layout file, its two models, its light map and one line in
`data/companies.ts`; no code is specific to a building.

- Streaming: the rooms of the nearest building load within 34 m of its walls and are released beyond 50 m; one building at a time.
- Entrance: E at the door; the body walks up, pushes the leaf on its hinge and walks in (`passage.ts`). E at the exit point, 1 m inside the
  door, walks out. Fast travel leaves at once.
- Inside: storey and room come from the player's height and position; doors swing on hinges and block while shut; stairs are walkable
  surfaces; the lift travels and only the doors at the cab open.
- Light: one baked map per building (2048², 1024² on Low), multiplied by `scale` from the bake.
- Far furniture: every piece also gets a simpler far version when the building loads (`three/geometry/farVersion.ts`, meshoptimizer's
  simplifier, 3 cm error with surface direction weighted, small parts dropped). Beyond `furnitureDetailReach` from the camera a piece
  switches to it inside the same batch, so draw calls do not change: 4 m on Low, 12 m on Medium, never on High.
- Sun shadows indoors: on Low and Medium (`liveIndoorShadows: false`) the sun's shadow map is drawn once when the player is inside and
  then held until they leave (`three/lighting/shadowHold.ts`, `ShadowFollow`). The rooms carry baked light, so only shadows seen
  through the windows stand still. High keeps them live.

## Changed in this work (2026-12-23)

- **Lower cost inside on Low and Medium.** Far furniture and held indoor shadows (above). `meshoptimizer` moved from the development
  to the runtime dependencies (same version, 1.3.0): its simplifier (a separate 54 KB file, 19 KB gzipped, loaded only with the first interior) makes the far
  versions in the browser, so the furniture files did not grow. Tests: `farVersion.test.ts`, `shadowHold.test.ts`, and an asset
  test that builds every building's furniture on each tier. Numbers in [optimisation](CITY_ASSET_OPTIMIZATION.md).

- **Lift rider fell through a fast cab.** The physics never stood the rider on the cab; only the drawn avatar followed it. At the
  tower's 6.5 m/s, or at any slow frame, the cab moved further in one frame than the controller looks for ground, and the rider dropped
  into the pit below the lobby (y 0.0 under a 0.64 m floor, seen in the browser). `carryRider()` in `interiorState.ts` now puts the rider
  on the cab floor before the controller steps, in `CharacterSystem.tsx` and in the tests. New test: the tower lift at ten frames a second;
  it fails without the change (rider at 0.195 m) and passes with it. In the browser the rider reaches floor 11 at 46.8 m.
- Rooms, light maps and facades of the eight new buildings published; light scales from their bakes instead of the placeholder 3.7;
  byte budgets of three rooms raised (see [optimisation](CITY_ASSET_OPTIMIZATION.md)).
