# Traffic, people and characters

## Cost

With 44 cars on the road, 336 lights and 41 people beside the southern roundabout the traffic simulation takes 0.24 ms a
frame (smoothed, High, read from the performance panel). It was not a cause of freezes, so its rules, its number of cars
and its fixed steps were left alone. All script of a frame together is 4 to 9 ms, depending on how busy the computer is.

## What was slow around it

| Cause | Change |
|---|---|
| Path search for all destinations of the pedestrians on the page, about 10 ms each | In a worker before the first one sets off (`people/routes.worker.ts`) |
| Lanes of the open world for pedestrians, 75 ms at the first step out of the city | In slices of 6 ms (`strollers.ts`) |
| Pose tables, 357 ms | Kept for each set of animations and seat, and only the needed part of the skeleton is updated |
| The lane graph worked out in one piece | In slices as well, or at once if somebody needs it earlier |
| Shaders of cars, lights and people at their first appearance | Compiled beside the page (see [PERFORMANCE_AUDIT.md](PERFORMANCE_AUDIT.md)) |
| Sound: two outputs, made with the first key | One, made early |

## Checked

- The pose tables are identical before and after (hash).
- The unit tests for junctions, signals, right of way, red-light stop, collisions, driving and character pass unchanged.
- Junction step: worst frame 139 ms before, 87 to 91 ms after, no task over 50 ms. That frame is the script's own jump there.
- Driving step: worst frame 557 ms before, 32 to 35 ms after.
