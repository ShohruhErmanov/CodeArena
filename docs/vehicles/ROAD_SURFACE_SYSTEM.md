# Road surfaces

`src/features/world/climate/roadSurface.ts` answers one question: what does a tyre stand on at (x, z) now?

## One source

```
weather report or trial → climateState (wetness, water, snow, slush, ice) ─┬→ shader (climateMaterial.ts)
                                                                          └→ readGround() → tyres, marks, sound, dashboard
```

There is no second weather for the cars. The pattern of puddles, snow and ice comes from the same noise functions in the shader and in
TypeScript (`groundNoise.ts`), so a white patch on the screen is slippery and a cleared lane is not. The finest grain of the picture
is left out of the physics.

## Ground

| Ground | Where | Dry | Rain | Snow, ice |
|---|---|---|---|---|
| Asphalt | Roads, pavements, squares | dry | wet, with puddles | snow, slush, ice |
| Gravel | Park paths, squares and footbridges of the open world | gravel | gravel | snow |
| Grass | Everything else | grass | partly mud | snow |

Paving stones and concrete count as asphalt. The city has no dirt roads or sand, so there are none here. Park paths are drawn as sandy paving
and drive like rolled gravel: the one place where the picture is firmer than the physics, footbridges included.

- **Roads** keep 62 % of the snow that lies beside them, because traffic clears it; the shader draws the same.
- **Puddles** hold up to six times the water of the film around them.
- **Slush** replaces snow between −1 and +1 °C. **Ice** needs frost and water: freezing rain, freezing fog, old snow, or a wet road that freezes.
- Changes take time: wetness builds up in about half a minute and dries in five; snow gathers in four and melts in seven. These times are
  chosen for play; real ones are much longer.

Each wheel asks for itself: two wheels on ice and two on asphalt pull the car round, and ESC works against it.

## On the dashboard

`wordOf` names what most of the tyres stand on. A quarter of ice is enough for "ice", 1.5 mm of water for "standing water".

## For everybody else

- `streetGrip(climate, season)`: mean grip of the streets, which AI drivers reckon with.
- `sightIn(climate)`: how far one sees. Fog from the reported visibility; rain and snowfall are an estimate.

The old city's streets, the open world's roads and the paths come from `streets.ts` and `terrain.ts`, as for collision and the map: a new road needs
no entry here.
