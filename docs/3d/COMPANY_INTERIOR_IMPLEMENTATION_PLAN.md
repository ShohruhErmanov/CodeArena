# Company interiors · implementation plan

Written 2026-12-22, before the code. See [the architecture](COMPANY_INTERIOR_ARCHITECTURE.md).

1. **Plan data.** `company-hq.layout.json`: three floors (reception, lounge and server room; developer workspace and meeting
   room; executive office and boardroom), stairs, lift, doors, furniture, staff, interactions.
2. **Assets.** Furniture kit, opened shell, interior with a baked lightmap. Headless Blender 4.5, no downloads.
3. **Collision.** `minY` and sloped surfaces, additive; the city's tests must stay unchanged and green.
4. **Entry and exit.** Approach, hand on the handle, leaf turns on its hinge, walk through, camera follows. Same in reverse.
5. **Floors.** Stairs as ramps under drawn steps; a lift cab that really moves.
6. **Objects and staff.** Each object does something true: practice, projects, profile, API health, coffee.
7. **Interface.** Prompts, loading and retry, floor selection, room name; English, Uzbek, Russian; touch.
8. **Tests, browser check, measurements, documents.**

Blocker recorded: there is no company backend, so vacancies, applications and company management cannot be built without
inventing data. Safe solution: panels say that these open with the career system. An API contract change needs approval.
