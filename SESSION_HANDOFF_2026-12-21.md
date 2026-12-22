# Session handoff: birds and pedestrians in the 3D city (2026-12-20 → 21)

Paste this into a new chat. Reply to the user in Uzbek; code, comments and docs in English.

## State of the repository

- Branch `main`, working tree clean. The user committed everything themselves:
  `f9bc31e i added bird`, `22ac950 i added emps person`. Nothing is pushed by Claude.
- **`docs/` is gone from git**: commit `f9bc31e` also deleted all 41 tracked files under `docs/` (they had been missing
  on disk since the earlier merge). `CLAUDE.md` still points to many of them. Ask the user whether that was intended;
  they can be restored from `25f48d9` (`git checkout 25f48d9 -- docs`) only if the user says so.
- Earlier handoffs: `SESSION_HANDOFF.md`, `SESSION_HANDOFF_2026-12-20.md` (React practice, admin, practice areas).

## Standing rules (from the user)

- Commit, push, merge or deploy only when asked. No force-push, `git reset --hard`, `git clean`, `git add -A`.
- Never touch production; back up the dev DB before migrations; never reset databases.
- Never read or print `.env`, keys, tokens or passwords.
- 3D code belongs to the partner. The user allowed 3D changes **for the birds and pedestrians tasks only**; record any
  change to the partner's files separately and clearly.
- Don't break grading, XP, progress or Practice. Ask before new dependencies, CI, infra or auth changes.
- Report only checks that were really run.
- Shell: use `export PATH=/usr/local/bin:$PATH` (Node 22); otherwise nvm's Node 12 is found first.
- Run the full Vitest suite alone (`npx vitest run --maxWorkers=50%`), with no 3D page open: under load,
  heavy tests hit the 5 s timeout.

## 1. Birds (done)

- Model: "Flying Stork" by Google Data Arts Team, https://poly.pizza/m/iO3aMS7KK8, **CC BY 3.0** (credit required,
  shown in the info panel). Uploader identity not confirmed.
- Files: `src/features/world/birds/` (`flight.ts`, `safeHeight.ts`, `birdBatch.ts`, `Birds.tsx`, `bird.ts`, tests),
  `public/assets/3d/environment/city-bird.glb` (27 KB, 542 tris), `scripts/assets/build-bird.mjs` (`npm run asset:bird`),
  `tests/assets/city-bird.test.ts`, source in `assets-src/third-party/flying-stork.glb`.
- One InstancedMesh with per-instance morph weights = 1 draw call. Flap/glide phases, safe-height map over roofs,
  avoids the tower and each other (≥ 6 m in a 30-seed sweep). Counts: low 8, medium 14, high 20.
- Shown only in explore mode, not in tour/2D or with `prefers-reduced-motion`. The default camera looks down, so the
  player must raise the camera to see them.

## 2. Pedestrians (done)

- Models: 10 characters by **Quaternius** from Poly Pizza (9 × CC0, "Suit" `sOUciDsoVV` × CC BY 3.0); table with
  sources and SHA-256 in `assets-src/third-party/README.md`, originals in `assets-src/third-party/people/` (15 MB).
- Build: `npm run asset:people`, then
  `npm run asset:optimize -- .cache/assets/city-people.glb public/assets/3d/characters/city-people.glb --float-positions`
  (new flag added to `scripts/assets/optimize-glb.mjs`). Output 404 KB: per character 2,600 tris near and 420 far,
  two rigs (Man/Woman), clips Walk, Idle, Wave, Talk; fingers merged into wrists; no normals (flat shading); vertex
  colours carry recolour slots (skin, hair, top, bottom) in alpha.
- Code `src/features/world/people/`:
  - `walkMap.ts`: 0.5 m grid of pavements, crossings, door ways and a grass verge beside lamps; Dijkstra routes per
    place (cached), straight-line look-ahead, collider buckets.
  - `places.ts` / `place.ts`: doors of the 8 buildings, 8 avenue-end gates, ~28 viewing spots.
  - `crowd.ts`: activities walk / stop / talk / enter / leave / fade / away; groups of 2–3; strangers stop to talk;
    keep-right lanes; predictive avoidance (`avoidance.ts`); never on the road except crossings; people are kept
    around the player (appear 16–74 m away out of view, forgotten beyond 108 m); fast travel re-peoples the new place.
  - `look.ts` (models, palettes, stride, gesture lengths), `poses.ts` (clips baked into a half-float texture),
    `personMaterial.ts` (GPU skinning in a patched MeshStandardMaterial + depth material, dithered fade),
    `peopleBatch.ts` (one BatchedMesh, near/far LOD, contact-shadow InstancedMesh), `People.tsx`.
  - Counts / detail reach: low 22 / 12 m, medium 32 / 22 m, high 44 / 32 m (`quality.ts`).
- Tests: `walkMap.test.ts`, `crowd.test.ts` (4-minute simulations), `tests/assets/city-people.test.ts`.

## Partner's 3D files changed (both tasks)

`src/features/world/scenes/DeveloperCityScene.tsx` (mounts `<Birds>` and `<People>` in explore mode),
`src/features/world/config/quality.ts` (`birdCount`, `peopleCount`, `peopleDetailReach`),
`src/three/loaders/assetRegistry.ts` (`cityBird`, `cityPeople`), `scripts/assets/optimize-glb.mjs` (`--float-positions`).
Also: `WorldInfoPanel.tsx` (`ModelCredit` for birds and people), `src/i18n/messages/world.ts` (`birdsCredit`,
`peopleCredit`), `package.json` (`asset:bird`, `asset:people`), `CLAUDE.md` (two approved third-party exceptions).

## Last verified results (2026-12-20)

- typecheck 0, lint 0, `vite build` 0 (only the known large-chunk warning); Vitest 51 files, 464 passed, 7 skipped.
  Backend tests were not run (backend untouched).
- Browser, 1280×800, 60 Hz pane, all 60 fps (p95 ≈ 17.5 ms):
  High 83→86 draw calls, 258k→329k tris; Medium 71→74, 202k→253k; Low 35→37, 61k→73k.
  30 s live check: nearest pair 0.54 m, nobody on the road; GPU memory stable over tour↔explore switches; no console errors.
- Simulation sweeps (6 seeds × 10 min, 44 people): nearest pair ≥ 0.52 m, never in solids, ~0.25 ms per step.

## Open items / limits

- `docs/` deletion (see above) needs the user's decision.
- Rarely someone gets stuck on a narrow pavement (0–9 times per 10 min for 44 people); they fade out and reappear.
- Talking was verified by tests, not captured in a browser screenshot.
- Not tested on a real phone, above 60 Hz, or with reduced motion in the browser.
- Mounting the people (tour → explore) takes ~0.4 s once; route computation is ~6–12 ms per new place.
