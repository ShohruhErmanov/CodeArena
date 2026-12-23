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
- **Streaming:** `DistrictStreaming` checks four times a second. A district loads within `streamRadius` (150 m) of the focus, which is the avatar in explore mode and the orbit target in tour mode. It unloads past radius + 30 m, and that hysteresis stops edge flicker. Each district streams its setting (`DistrictSettings.tsx`) and its buildings (`Landmarks.tsx`). Unmounting releases the GLB through `useManagedGLTF`. While walking, Low caps the radius at 110 m and Medium at 115 m (`streamReach` in `quality.ts`), so Tech and Learning, 119 m from the start, load only on approach: 1.0 MB less at the start. On High and in the tour all six load at once. A test checks that every door and arrival point lies inside the reach of its district.
- **Fast travel:** the info panel's Travel list calls `requestTravel(id)`. The simulation consumes the request on its next frame and teleports to the entry point, facing `entryYaw`, with the camera behind. The city map calls `requestTravel(districtId, locationId)`, which arrives at that location's door (`arrivalOf`).
- **Labels:** a billboarded name over each non-plaza district. Placeholder labels read "In development: Phase N".
- **Placeholder honesty:** each unbuilt district shows its finished building at its true footprint, but the panel behind the door says when it opens. The surrounding placeholder blocks are unchanged from Phase 1.

## District settings (Phase 5)

`world/config/district-settings.layout.json` is the single source for what surrounds the buildings. Blender and the app both read it.

- `districts.<id>`: paving rectangles, paths, discs, `items` (type, position, `face` in degrees: 0 south, 90 east) and `props` from the street kit.
- `pieces`: the solid shape of each item type (`box`, `post` or `arc`). Colliders, fallback boxes and tests come from here.
- `scripts/blender/district_items.py` models the items; `district_settings.py` builds one GLB per district with the nodes `Ground` and `Setting`.
- City blocks that would overlap a district court are left out (`cityBlocksFor`), and no tree stands where the arrival camera is.
- Beyond 90 m a setting casts no shadow. On Low its furniture is hidden beyond 95 m while the paving stays.

To change a district: edit the JSON, run `npm run asset:district-settings -- <id>`, optimise the result (see the header of `scripts/assets/build-district-settings.mjs`), then `npm test`.

## Buildings (Phase 6)

`scripts/blender/landmark_buildings.py` models the eight buildings with a door, using the parts in `landmark_parts.py`. The same code draws each one twice: in detail (one GLB per building) and as a light silhouette (all eight in `landmarks-far.glb`).

- `Landmarks.tsx` shows the detailed model up to 45 m (Low), 70 m (Medium) or 110 m (High) from the walls, and 5 m longer once it is shown (`config/landmarks.ts`).
- All simple versions are one mesh and one draw call. `Skyline` leaves single buildings out by reordering the index, only when one changes.
- On High a detailed building casts its own shadow; on Medium its simple version casts for it.
- If a building's file fails, its simple version stays and the info panel says so.

To change a building: edit the script, run `npm run asset:landmarks -- <building-id> far`, optimise both results (see the header of `scripts/assets/build-landmarks.mjs`), then `npm test`.

## Expansion plan (buildings, per district)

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
