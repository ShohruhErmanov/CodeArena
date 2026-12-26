# Tyre marks and spray

`src/features/vehicles/effects/` and `components/TyreEffects.tsx`. Marks follow from what each tyre does, never from a key being pressed.

## When there is a mark

`markOf` reads the slip, the sliding speed, the load and the ground of each wheel after every fixed step.

| Trace | Appears when | Fades after |
|---|---|---|
| Rubber | The tyre slides on dry asphalt, past 115 % of its best slip; a quarter as strong on wet asphalt | 180 s |
| Wet track | Rolling through a film of water | 3.5 s |
| Snow, slush | Rolling | 120 s, 30 s |
| Ice | Sliding (faint scratches) | 60 s |
| Gravel | Rolling a little, sliding much | 120 s |
| Earth | Sliding on grass, or on mud | 180 s |

Normal starting, braking and turning on a dry road leave nothing. ABS leaves faint marks or none, a locked wheel dark ones, a drift a curved
pair: as the sources on skid marks describe. Width is that of the tyre; strength follows load and sliding. The times are chosen for the
eye: real rubber stays for weeks.

Smoke comes only from a tyre sliding fast on dry asphalt, spray from wet roads above about 20 km/h, powder from snow, dust from gravel.

## How it is drawn

- One ring of marks and one of puffs in fixed arrays; the newest replaces the oldest, so memory never grows and driving allocates nothing.
- One draw call each. The shader fades marks by age and moves the puffs; the processor writes each once.
- A new mark every 0.3 m, sooner in a curve, 12 mm above the ground with a polygon offset.
- Limits by graphics profile: 500 marks and 60 puffs on Low, 1,200 and 160 on Medium, 2,048 and 320 on High.
- Both meshes are drawn once behind the loading screen, so the first skid does not stall on shader compilation.

## Limits

Only the player's car leaves traces; AI cars do not. New snow does not cover old tracks, they fade by time. Marks are not saved. They lie on the
snow as a darker band and do not press it down.
