# The look of the city (2026-12-26)

How the picture gets its colours, light and depth, and where to change them. No package was added: everything uses
three.js 0.187 and its own `three/addons`.

| Part | File | What it does |
|---|---|---|
| Colour look | `src/three/lighting/cityLook.ts` | AgX with a grade inside the curve: vibrance (pale colours gain most), contrast; also a clearer middle distance in the fog. All profiles use it |
| Light of the hours | `atmosphere.json`, `atmosphere.ts` | Sky stops, sun or moon, fog and exposure of day, golden hour and night; `skyAsLight` makes the sky less blue as a light source than it looks |
| Weather on the light | `skyWeather.ts` | Overcast, fog, rain, snow and seasons, on top of the hour |
| Post stage | `src/three/postprocessing/` | High and Ultra only: ambient occlusion from depth, glow of lights, adaptive sharpening, dither |
| Street lamps | `lampField.ts`, `world/config/lamps.ts` | All lamps in one 1024 x 1024 map seen from above; outdoor materials, cars and people read it at night |
| Leaves, water | `climateMaterial.ts` (`LEAVES`), `openworld/materials.ts` | Relief and colour of leaves on smooth crowns; deeper colours and small ripples on water |
| Car lacquer | `src/three/materials/lacquer.ts` | A clear coat that reflects the sky, one environment look-up |
| Base colours | `library.json` | Asphalt, paving, grass and leaves lost their blue cast |

## Rules

- **The post stage works on display colours.** The scene is drawn into a target that three.js treats like the screen
  (`isXRRenderTarget`), so materials keep the same shader programs with and without it, a change of profile compiles
  nothing, and all profiles have the same colours. `ProgramGate` calls it (`showThrough`); nothing else may take over the
  render loop.
- Glow depends on the hour (`nightShare`), and is off inside rooms: a white wall in the sun must not shine.
- Fog is a display colour: after editing the sky, compare the horizon with the fog again.
- A new kind of street lamp needs its bulb in `BULBS` (`lamps.ts`), measured in the model file. The map covers
  ±560 m; a larger world needs a larger `FIELD_HALF`.
- `installCityLook` throws if three.js changes the shader it edits; `cityLook.test.ts` finds that out first.
- Blender review renders use plain AgX: they look paler than the app.
- `applyClimate` is for outdoor things that stand still. What moves (cars, people) takes `addLamplight`.
- Water writes no depth, so that ambient occlusion shades the bed and not the edge of the surface.

## Left out on purpose

- Depth of field and motion blur: they blur what a player looks at, and nothing here needs them.
- Vignette, film grain, colour fringes.
- Screen-space reflections: expensive, and they break at the edge of the picture. Water and cars reflect the sky.

## Known limits

- Reflections show the sky, not the buildings.
- Lamps cast no shadows, and their light reaches through walls near them.
- Many trees and hills are low-poly models; the shader gives them leaves, not a new outline.
- Low has no shadows; Low and Medium have no ambient occlusion and no screen glow (lamps keep their drawn halo).
