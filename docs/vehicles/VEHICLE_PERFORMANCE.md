# Performance (2026-12-24)

Before the physics rebuild. What that cost: [VEHICLE_PERFORMANCE_REPORT.md](VEHICLE_PERFORMANCE_REPORT.md).

Marketplace street, night, winter, two cars (Tahoe, Damas) close by, reach still 32 m and 55 m. Numbers are `renderer.info` with the cars shown and hidden.

| Tier | Draw calls: with / without cars | Triangles: with / without cars |
|---|---|---|
| High | 256 / 175 (+81) | 1,075,332 / 609,708 (+465,624, shadow pass included) |
| Medium | 178 / 157 (+21) | 508,759 / 468,644 (+40,115) |
| Low | 130 / 109 (+21) | 221,702 / 179,799 (+41,903) |

**Frame rate is not proven.** The app's browser pane was hidden and limited itself to about 20–37 fps (sometimes one frame a
second); hiding the cars changed nothing (36.5 and 32.7 fps on High, 31.2 and 31.1 on Medium). A visible window, a 60 Hz check
and a real phone are still needed.

Drawing one frame directly on this computer (integrated AMD Radeon, High, Company street with four cars, reach still 55 m)
took about 29 ms of processor time and 21 ms of waiting for the graphics chip; without the cars about 24 and 19 ms. High is
therefore too heavy for this chip in that street with or without cars. The Auto setting lowers the tier by itself.

What keeps the cost down:

- High uses the full files, Medium and Low the lite copies; textures are tiny colour palettes except on the Tahoe.
- Cars load with their district. Beyond `carDetailReach` (12 m Low, 25 m Medium, 35 m High) a parked car is one simplified
  mesh per material.
- Lamps that are off cost nothing. The beam and the cabin glow are not light sources, which every material would pay for.
- No allocation or React render per frame; the HUD updates ten times a second.

High pays most for the cars' shadows, because the full models are drawn into the shadow map as well.
