# Vehicle physics

A bicycle model at a fixed 60 Hz step (same result at 30, 60 and 144 fps), drawn between the last two steps.

- **Drive:** pull that fades toward top speed, progressive brake, reverse after 0.25 s at a standstill, rolling resistance, drag.
- **Steering:** the lock shrinks with speed so that the tyres' grip is never exceeded; it returns when released; heavy cars
  answer later (yaw response) and push wide (understeer).
- **Handbrake:** slows the car and lets the rear step out a little. It also holds the car while someone gets in or out.
- **Body:** pitch, roll and height on springs per car; kerbs and slopes give a jolt that settles, limited by bump stops;
  a faint road roughness grows with speed.
- **Engine:** revs, load and automatic gears with hysteresis. They drive the sound and the HUD, not the pull.
- **Collision:** four circles along the car against the city's colliders and the other cars. Hitting something stops the car
  in that direction. R returns it to the last place where it touched nothing for a second.

| Car | Top speed setting, m/s | Pull, m/s² | Brake, m/s² | Grip, m/s² | Cylinders, gears |
|---|---|---|---|---|---|
| Gentra | 30 | 4.2 | 9 | 7 | 4, 5 |
| Malibu | 34 | 4.8 | 9.5 | 6.8 | 4, 6 |
| Cobalt | 29 | 3.9 | 9 | 7 | 4, 6 |
| Onix | 32 | 4.9 | 9 | 7.2 | 3, 6 |
| Damas | 23 | 2.9 | 7.5 | 5.6 | 3, 5 |
| Equinox | 32 | 4.5 | 9 | 6.6 | 4, 6 |
| Captiva | 31 | 4.2 | 9 | 6.6 | 4, 6 |
| Tracker | 32 | 4.7 | 9 | 6.9 | 4, 6 |
| Monza | 32 | 4.5 | 9 | 7.1 | 4, 6 |
| Traverse | 33 | 4.7 | 8.8 | 6.6 | 4, 8 |
| Tahoe | 34 | 5.1 | 8 | 5.9 | 8, 6 |

Drag keeps the real top speed below the setting. The values are chosen for the feel of each car, not measured.

Limits: no damage, no separate suspension per wheel, no tyre temperature or wet-road grip; pedestrians are not hit by cars
(they are decoration); cars may drive on lawns and pavements.
