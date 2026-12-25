# Districts, buildings and the open world

What is loaded when did not change: districts stream by distance in Low and Medium and are all there in High, squares of
the open world come and go around the player, and rooms are prepared when the player comes near a building. What changed
is how much of that work one frame has to carry.

| Moment | Before | Now |
|---|---|---|
| Open-world squares | All wanted squares mounted in one frame | One new square a frame, the nearest first; those out of reach go at once (`stepSectors`) |
| Layout of the open world | 0.7 s on the page at the first use | In a worker while the loading screen is up. Same result, bit for bit |
| Rooms near the player | Furniture cut and simplified, light map decoded, shaders compiled in the frame they appeared | Cut in slices of at most 6 ms, simplified in a worker, picture decoded off the page, shaders and large pictures prepared while the rooms are hidden (`prepareToShow`) |
| Shaders of a building left behind | Deleted, compiled again at the next one | Kept |
| Pieces of the kits | Prepared again for every district | Prepared once for each kit and material library |

Collisions do not depend on any of this: walls and roads are solid from the plan, not from the drawn models. Nothing is
replaced by a placeholder, and a room is shown only when it is complete.

## Measured (High, before and after)

| Part | Worst frame, ms | Longest task, ms | Blocked, ms |
|---|---|---|---|
| Fast travel through all districts | 197 to 75 | 133 to 0 | 473 to 0 |
| In and out of Company HQ and the Coding Arena | 731 to 127 | 726 to 0 | 2,458 to 0 |

"0" means no task over 50 ms. The remaining long frame of the second row falls on the moment the script itself puts the
player from one building to the other, 130 m away, which cannot happen in the game. In one of about five runs a single
task of 515 ms appeared there. It did not come back and its cause is not known.

## When a room cannot be loaded

A failed download or preparation reaches the error boundary, which offers to try again. A missing worker only means that
the simpler far versions are not used.
