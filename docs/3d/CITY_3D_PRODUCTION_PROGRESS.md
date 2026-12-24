# City 3D production: progress

State on 2026-12-23. Nothing of this work is committed. **9 of 9 eligible buildings are complete**
([coverage](CITY_BUILDING_COVERAGE.md)); 98–158 buildings without an identity have no rooms by design ([audit](MASTER_CITY_ASSET_AUDIT.md)).

## Done

- Layouts and themes: `scripts/interiors/plan.mjs`, `layouts.mjs` -> `src/features/company-interiors/data/<id>.layout.json`.
- Baked rooms and light maps of all eight new buildings, published to `public/assets/3d/interiors/` with both light map sizes; scales from
  the bakes in `data/companies.ts`; budgets in `assetRegistry.ts`.
- Facades rebuilt with the corrected `open_shell.py` and published (`arc-<id>-open.glb`); the Coding Arena's back-to-back faces are back
  and its test passes.
- Lift fix (`carryRider`), with a test.
- Lower cost inside on Low and Medium: far furniture and held indoor sun shadows, with tests ([implementation](CITY_INTERIOR_IMPLEMENTATION.md)); far cars on Low ([vehicles](VEHICLES.md)).
- Browser check of all nine buildings; all documents of the request.

## Open

- Low is within its triangle budget on average inside, but not in every direction where the city shows through the windows (Tech buildings: the Backend District and neighbouring facades); Medium is within budget in every room ([optimisation](CITY_ASSET_OPTIMIZATION.md)).
- Seven frontend tests fail under Node 26 and one backend test fails; neither is part of this work ([test report](CITY_FINAL_TEST_REPORT.md)).
- `assets-src/third-party/README.md` does not yet mention the Node.js Building model (CLAUDE.md now names all nine buildings).

## Next steps, if wanted

1. Cheaper Backend District and neighbouring facades on Low, then birds and pedestrians while inside.
2. Test on a real phone.
