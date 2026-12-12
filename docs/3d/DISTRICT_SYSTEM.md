# District System

## Districts

| Id | Name | Status | Bounds (x, z in m) | Entry point | Buildings |
|---|---|---|---|---|---|
| `central-plaza` | Central Plaza | active | circle r = 30 at 0, 0 | (0, 23) | Developer Tower |
| `tech` | Tech District | active | x 30…130, z −130…−30 | (40, −40) | Innovation Hub, Cloud Data Center, Open Source Lab |
| `learning` | Learning District | placeholder (Phase 3) | x −130…−30, z −130…−30 | (−40, −40) | Learning Academy |
| `competition` | Competition District | placeholder (Phase 4) | x −130…−30, z 30…130 | (−40, 40) | Coding Arena |
| `company` | Company District | placeholder (Phase 5) | x 30…130, z 30…130 | (40, 40) | Company Headquarters |
| `marketplace` | Marketplace District | placeholder (Phase 6) | x −16…16, z 30…130 | (0, 36) | Developer Marketplace |

Axes: x is east, −z is north (away from the default camera). The avenues between districts belong to no district; the panel calls them "City avenues".

Each `District` record has: `id`, `name`, `description`, `status`, `plannedPhase`, `position` (label/streaming centre), `bounds`, `navigation` (`entryPoint`, `entryYaw`, `streamRadius`), `buildingIds` and `accent`.

## Behaviour

- **Current district:** `districtAt(x, z)` runs every frame in explore mode. The store updates only when the value changes. The plaza circle is checked first.
- **Streaming:** `DistrictStreaming` checks four times a second. A district loads within `streamRadius` (150 m) of the focus, which is the avatar in explore mode and the orbit target in tour mode. It unloads past radius + 30 m, and that hysteresis stops edge flicker. Only the Tech District has streamed content so far; unmounting it releases its GLB through `useManagedGLTF`.
- **Fast travel:** the info panel's Travel list calls `requestTravel(id)`. The simulation consumes the request on its next frame and teleports to the entry point, facing `entryYaw`, with the camera behind.
- **Labels:** a billboarded name over each non-plaza district. Placeholder labels read "In development: Phase N".
- **Placeholder honesty:** each unbuilt district shows one landmark with a recognisable silhouette and its true footprint, and its panel says when it opens. The surrounding placeholder blocks are unchanged from Phase 1.

## Expansion plan (per district)

1. Write `src/features/world/config/<district>.layout.json` (ids, footprints, heights, styles, signs).
2. Write `scripts/blender/<district>.py` reading that JSON (copy `tech_district.py`), and add `npm run asset:<district>`.
3. Register the GLB in `assetRegistry.ts` with budgets.
4. Map the JSON into `BUILDINGS` (as done for Tech), set the district `status: "active"`, and remove its procedural landmark.
5. Add a `<District>` component (floor, props, GLB) and mount it behind `useDistrictStore((s) => s.loaded.has(id))`.
6. Add locations to the registry, with `panel: "district-info"` or a new panel kind.
7. Extend `tests/assets/phase2-assets.test.ts` with a footprint check, as done for Tech.

| District | Phase | Content plan |
|---|---|---|
| Learning | 3 | Academy campus, lab buildings, mentor offices, learning paths |
| Competition | 4 | Coding Arena interior, team halls, boss-battle stage, leaderboards |
| Company | 5 | Company HQ towers, job board, customisable offices |
| Marketplace | 6 | Stalls along the boulevard, developer shop, wallet kiosk |
