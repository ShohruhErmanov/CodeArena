# City visual QA

Pictures in `docs/3d/city/`: `academy-reception.jpg`, `arena-stands.jpg`, `arena-lift-lobby.jpg`, `data-center-cold-aisle.jpg`,
`tower-lift-floors.jpg`, `tower-sky-floor-lift.jpg`, `tower-lift-before-fix.jpg` (rider in the lobby at y 0 after the failed ride),
`marketplace-375px.jpg`. Earlier pictures of the headquarters: `docs/3d/company-interior/`.

## Light in every room

The player stood in the middle of each of the 92 rooms and looked four ways; mean brightness of the picture (0–255):

| Building | Lowest room mean | Remark |
|---|---|---|
| Learning Academy | 82 | all rooms 82–135 |
| Company Headquarters | 56 | server room facing its racks; others 79–125 |
| Innovation Hub | 80 | |
| Cloud Data Center | 19–25 in the server hall | the middle of the hall looks at the black backs of a rack row; the cold aisle between rows is lit and detailed (picture). Not changed |
| Open Source Lab | 81 | |
| Coding Arena | 30–44 in the lift lobby, 57–89 elsewhere | dim by design (stage light); the lift lobby itself is readable (picture) |
| Developer Marketplace | 98 | |
| Developer Tower | 21 one way in the lobby's lift corner, 60–141 elsewhere | |
| Node.js Building | 73 | |

Where the middle of a room is a stair well, a lift shaft or a void, the test put the player there and they dropped to the storey below:
a test artefact. Walking checks: closed lift doors stop the player on the developer and sky floors of the tower.

## Not reviewed

Blender preview renders were not made in this pass (bakes ran with `none`); the review was done in the browser. Not every camera angle
of every room was looked at; the automated pass reads brightness, not composition.
