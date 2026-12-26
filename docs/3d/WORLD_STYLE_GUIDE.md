# Developer City visual direction

**Proposed look for the first Blender study.** No replacement renders have been approved. The reference scene is the walk from the plaza ring to the tower at blue hour.

## Read the city at three distances

At skyline distance, reserve the tallest slender silhouette and illuminated crown for Developer Tower. Stagger the surrounding rooflines with setbacks, planted terraces and rooftop services. Leave clear gaps along the four avenues. In the existing overview the repeated dark blocks and bright outlines flatten depth.

At street distance, a player should see an entrance or its direction immediately after fast travel. Use a projecting canopy, lighter ground-floor stone, a low sign and a continuous band of paving. Carry the band around corners where travel faces the rear. Mark crossings with inset stripes and kerb changes. Keep a continuous clear walking strip of at least 2 m where new furniture is placed.

At arm's length, let joints, handrails, bevels, mullions and surface roughness define scale. Use a 1.8 m character, approximately 2.3 m clear door height, 0.45 m seating and a 3.6 m façade bay as starting references. Adapt bays to the registered envelope. Keep paving at the collision height.

## District studies

| District | Silhouette and street identity | First review view |
|---|---|---|
| central-plaza | Stepped metal fins and pale stone at the tower podium. Use the deck arc for benches, shade trees and a small fountain clear of the spawn-to-door path. | Both spawn widths must show the entrance below the navigation bar even when the crown is outside frame. |
| tech | Terraced Innovation Hub, screened cooling bays at the data centre and a glazed courtyard façade for the lab. Repeat one brushed-metal lamp family. | Approach from the southwest. Separate each door from the surrounding glass by value and shape. |
| learning | A low colonnade, warm timber soffits, planted study court and visible stair silhouette. | Show the academy name on the approach corner and frame the south entrance. |
| competition | Layered oval ribs, recessed concourse, shaded portals and restrained violet markers. | The north approach needs a readable perimeter path around the bowl to the south prompt. |
| company | Vertical stone piers, a setback crown and shaded double-height lobby. | Carry an entry marker around the northwest corner. Leave room for the follow camera. |
| marketplace | Lightweight folded roofs, sheltered stalls, trees and a paved central boulevard. | Use alternating canopies to lead the eye from the travel point to the existing pavilion. |

These are architectural identities. Preview districts retain their product status. If rooms become supported, continue the exterior bay spacing, timber, lighting and materials indoors. Keep desks, chairs, monitors, shelving and doors as reusable pieces.

## Surface and lighting targets

Use the existing [palette](../../src/three/materials/palette.ts) as the anchor. Reserve navy #0a1020 for sky depth and charcoal #1b2130 for secondary recesses. Lift large walls toward cool grey stone. Use moonlight #cfd9ff on pale trim, blue #3d8bff for navigation and violet #8b5cf6 for secondary markers. Pair colour with a sign or distinctive silhouette. Use restrained warm light at doors and under shelters.

| Surface | Starting roughness | Metalness | Readability check |
|---|---:|---:|---|
| Paving and stone | 0.65–0.9 | 0 | Crosswalks and curb edges survive Low without shadows. |
| Brushed aluminium | 0.3–0.5 | 1 | Broad highlights separate structural fins. |
| Painted trim | 0.4–0.65 | 0 | Panel edges stay legible at grazing angles. |
| Architectural glazing | 0.15–0.35 | 0 | Use opaque tinted reflections on distant windows. Limit blended layers near doors. |
| Cloth and skin | 0.55–0.9 | 0 | Read folds and facial planes without crushing dark outfits. |

Use a broad cool sky fill and one directional key. Match the existing environment cards and check browser tone mapping independently of Blender. Separate midtones before increasing emission. Keep self-lit accents narrow and local. Preserve the unshadowed Low profile. Check signs and the player silhouette against both bright paving and dark recesses.

### Implemented foundation (2026-12-15)

| File | Holds |
|---|---|
| `src/three/materials/library.json` | every world material: colour, roughness, metalness, emission, surface map |
| `src/three/lighting/atmosphere.json` | sky gradient, key light, fog, exposure |
| `scripts/blender/lib/ca_lib.py` | Blender side: builds the same materials and review light, modelling kit, export |

Change a value in the JSON, never in a Blender file or a component. Both sides use AgX tone mapping; since 2026-12-26 the app grades it (`docs/3d/GRAPHICS_LOOK.md`). The sky is the only ambient light: do not add hemisphere or ambient lights. Fog colour is display-referred in three.js, so after editing the sky, set it again to the rendered horizon colour. Model UVs are in metres; the surface tile size lives in the library. The earlier night look is retired.

## Character and review views

Keep adult proportions and a relaxed stance. Model eyelids, eyes, nose, mouth, ears, hair volume, separated thumbs and readable finger groups. Place cloth seams along shoulder and hip motion. Use smooth elbow and knee loops, articulated shoes and backpack straps that stay attached through jumps. Retain the seven material slots, four outfits and five skin tones. A new hairstyle or accessory requires a real fitted mesh and a compatible selection contract.

Compare equal framing in Blender and the live world. Capture the façade bay beside the avatar, both plaza spawn widths, all six arrivals, tower doorway and overview. Review avatar front, side and back, heel strikes, full sprint, takeoff, apex and landing compression. Check each tier and reduced motion. Reject hidden doors, obstructed labels, sliding feet, intersecting gear, missing material slots and abrupt LOD changes.
