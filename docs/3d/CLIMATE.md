# Weather, seasons and New Year

The city shows Tashkent's measured weather, the season of the calendar there and, from 15 December to 5 January, New Year
decorations. Code: `src/features/world/climate/`. Weather and calendar do not know each other: cold does not make snow, and snow
in April does not make winter.

## Data

- **Weather:** [Open-Meteo](https://open-meteo.com), current conditions at 41.2995, 69.2401. No key; nothing about the reader is
  sent. The data is CC BY 4.0, so the link beside the values must stay. **The free service is for non-commercial use** (under
  10,000 calls a day): a commercial CodeArena needs their paid plan or another provider behind `WeatherProvider`
  (`weather/weather.ts`); only `weather/openMeteo.ts` knows the provider.
- **Updates** (`weather/weatherStore.ts`): every 12 minutes while the tab is visible, at once on return or when the network is
  back (not twice in a minute), never in a hidden tab. The answer is cached in `localStorage` (`codearena.weather`) for 3 hours.
- **Failure:** the last real weather stays; tries again after 30 s, 1, 2, 5 and then every 10 minutes. After 45 minutes the
  indicator says what time the weather is of. Without any answer the sky is calm and the indicator says so.
- **Calendar** (`season.ts`): seasons change on the first of December, March, June and September in Asia/Tashkent; plants follow
  within 14 days, tree by tree. A timer wakes at midnight there.

## How it is drawn

| Part | Where |
|---|---|
| What the report asks for, and the smooth way there (snow gathers and melts over minutes) | `climateState.ts`, `ClimateSystem.tsx` |
| Light under clouds, fog and snow: tints the one light rig of day and night | `src/three/lighting/skyWeather.ts`, used by `currentLighting()` |
| Wet ground, puddles, lying snow, leaf colours, swaying | `src/three/materials/climateMaterial.ts` (one set of uniforms) |
| Rain, snow and leaves in the air: one draw call each, moved on the GPU | `sky/` |
| Trees, flowers, snowmen, decorated trees, garlands: one batch | `seasonal/`, asset `asset:seasons` |
| Clothes by season | `src/features/world/people/look.ts` |
| Indicator | `WeatherBadge.tsx`, which also runs both updates |

Rules: apply `applyClimate` to outdoor materials only, rooms have their own. Plants and decorations stand on lawns away from doors,
roads and arrival points (`SEASONAL` in `config/worldLayout.ts`, checked by `seasonal/layout.test.ts`); garlands hang above 3 m.
Fog never hides what is within about 100 m. Falling things are drawn only in explore mode and not with `prefers-reduced-motion`.

## What the weather does

Since 2026-12-26 the same state is felt, not only drawn. `roadSurface.ts` reads it with the shader's own noise (`groundNoise.ts`): tyres, marks,
sound, dashboard and AI traffic get their road from there ([surfaces](../vehicles/ROAD_SURFACE_SYSTEM.md),
[seasons](../vehicles/SEASONAL_DRIVING_PHYSICS.md)). Ice, slush and standing water were added for it. A change of the noise must be made in both
places; `roadSurface.test.ts` covers the TypeScript side.

**Trials:** the badge can try nine kinds of weather and every season (`weather/scenarios.ts`, `calendarStore.ts`). They are invented, marked
"trial", never stored, and apply to this player only.

## Known limits

- No scarf and no long coat for pedestrians: none was found under a compatible licence. The player's own clothes do not change.
- Lying snow is a height field (`snowOnGround`, `SNOW_ON_PLANTS`): four grains of noise with their slopes give the cover, the thin
  ragged rim, bluish hollows and the relief that light falls on. The finest grain and the glints fade out with distance. Pitched
  roofs and grass keep more than paving, roads less. How much lies follows the reported depth; it has no real thickness.
- Reflections on wet ground come from the sky, not from buildings. Snow does not lie on cars.
- No thunder or lightning: a thunderstorm shows as heavy rain.
