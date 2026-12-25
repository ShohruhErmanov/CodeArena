# City building coverage

State on 2026-12-23. "Done" means checked in the browser on the development computer (AMD Radeon, WebGL 2), unless the column says
"test". **9 of 9 eligible buildings are complete.** The 98 to 158 buildings without rooms are listed in the
[audit](MASTER_CITY_ASSET_AUDIT.md#buildings-without-rooms).

| Building | Exterior | Interior | Blender source | GLB | Entrance | Exit | All rooms | All floors | Collision | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| Developer Tower | done | done | done | done | done | done | 14 of 14 | 4 of 4, lift ridden to floor 11 | test + browser | COMPLETE |
| Innovation Hub | done | done | done | done | done | done | 12 of 12 | 3 of 3 | test | COMPLETE |
| Cloud Data Center | done | done | done | done | done | done | 9 of 9 | 2 of 2 | test + browser (aisles) | COMPLETE |
| Open Source Lab | done | done | done | done | done | done | 12 of 12 | 3 of 3 | test | COMPLETE |
| Learning Academy | done | done | done | done | done | done | 10 of 10 | 2 of 2 | test | COMPLETE |
| Coding Arena | done | done | done | done | done | done | 11 of 11 | 2 of 2 | test | COMPLETE |
| Company Headquarters | done | done | done | done | done | done | 10 of 10 | 3 of 3 | test (lift ride) | COMPLETE |
| Developer Marketplace | done | done | done | done | done | done | 4 of 4 | 1 of 1 | test | COMPLETE |
| Node.js Building | done | done | done | done | done | done | 10 of 10 | 3 of 3 | test | COMPLETE |

"All rooms" in the browser: the player was put in every room, looked four ways and stayed on the right storey; light and draw calls were
read there. "All floors" and "Collision" by test: `layouts.test.ts` walks a grid from the entrance and proves that every room, object and
door can be reached on foot and every storey by its stairs or lift, with walls and furniture solid. The lift ride was checked in the browser
only in the tower; the headquarters' ride is an automated test, and the others use the same code.
