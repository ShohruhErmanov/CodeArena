# City architectural design

One brief per building with rooms. The facade is the finished model of Phases 6 and the arcade pass (`landmark_buildings.py`,
`arcade_heroes.py`); the rooms are cut out of it along the storeys of the layout, so windows, floors and ceilings line up by construction
(`open_shell.py`). Materials come only from the shared library (`src/three/materials/library.json`); a building's `theme` in its layout
swaps library materials for its rooms and furniture. Room lists, sizes and counts: [audit](MASTER_CITY_ASSET_AUDIT.md).

| Building | Concept | Storeys and their use | Finish and palette (`theme`) | Light (archetype) |
|---|---|---|---|---|
| Developer Tower | Corporate tower: a public lobby, working floors and a lounge at the top reached by a fast lift (6.5 m/s) | Grand lobby (reception, exhibition, cafe, lounge, innovation display), developer floor, collaboration floor, sky floor 11 | Terrazzo lobby, walnut and ink trim, sand carpet, leather seating | enterprise: warm |
| Innovation Hub | Startup forum with a pitch stage under a void; prototype loft; research studio | Forum, prototype, research | Concrete and oak, graphite carpet, warm canvas | academic |
| Cloud Data Center | Technical building: operations at street level, plant above | Operations (NOC, server hall with hot and cold aisles, security), infrastructure (power, cooling, network, engineering office) | Concrete, metal, ink; banner fabrics | technical: cool |
| Open Source Lab | Community lab around a tall winter garden | Garden (workshop, community room), contributors (review room, library, open workspace), maintainers (office, research lab, quiet gallery) | Warm walls, bark timber, moss carpet and fabrics | academic |
| Learning Academy | Campus floor with a lecture hall and library; classrooms above | Campus, classrooms (classroom, workshop, instructors, study lounge) | Terrazzo, indigo carpet, oak | academic |
| Coding Arena | Round competition hall: stage, two team rooms, stands; gallery ring above | Arena, gallery (commentary, sky lounge, hall of fame) | Night walls, ink and paint, plum fabrics, violet accents | stage: dim, violet |
| Company Headquarters | Company offices (Phase of 2026-12-22) | Lobby, workspace, executive | Terrazzo, carpet, oak | enterprise |
| Developer Marketplace | One market hall on a single storey | Market square, project gallery, presentation corner, cafe | Warm walls, sand carpet, warm canvas | enterprise |
| Node.js Building | Backend tower: runtime lobby, API lab, data floor | Runtime lobby, API floor, data floor | Concrete, oak, moss, emerald accents | technical |

Nothing here invents a company, job or person record: staff are figures with a role, and every panel reads existing location data
(see CLAUDE.md and `COMPANY_INTERIOR_ARCHITECTURE.md`).
