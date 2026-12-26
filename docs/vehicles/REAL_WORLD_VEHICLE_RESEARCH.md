# Real-world research for the vehicle physics

Collected on 2026-12-26 with web search. **Read this first:**

- Only the MathWorks page was opened and read in full. Everything else was read as search-result extracts; the pages themselves were
  not opened. Confidence is lowered accordingly.
- **No video was watched.** A search for braking and winter-driving videos returned no video that could be opened, so nothing here
  rests on one.
- "Interpretation" and "In CodeArena" are this project's own conclusions, not statements of the source.

## Tyres and surfaces

| # | Source | Type | Observed | Interpretation, in CodeArena | Confidence |
|---|---|---|---|---|---|
| 1 | [MathWorks, Tire-Road Interaction (Magic Formula)](https://www.mathworks.com/help/sdl/ref/tireroadinteractionmagicformula.html) | Engineering documentation, read in full | Typical coefficients B, C, D, E: dry 10, 1.9, 1, 0.97; wet 12, 2.3, 0.82, 1; snow 5, 2, 0.3, 1; ice 4, 2, 0.1, 1 | The curve of each surface. Peak slips follow from it: 18 % dry, 9 % wet, 31 % snow, 39 % ice. The page covers longitudinal force only | High for the values, medium for a given tyre |
| 2 | [hpwizard, tire friction](https://hpwizard.com/tire-friction-coefficient.html) | Reference table, extract only | Peak: dry asphalt 0.80–0.90, wet 0.50–0.70, gravel 0.60, packed snow 0.20, ice 0.10 | Gravel 0.60; order of the surfaces confirmed | Medium |
| 3 | [Winter tyre comparison quoting Auto Bild 2024 and 2025](https://www.tyrereviews.com/Tyre-Tests/2026-tire-rack-all-weather-vs-winter-tyre-test.htm) and other results of the same search | Tyre tests, extracts | 50–0 km/h on snow: summer tyre 51.1 m, best winter tyre 27.1 m (0.19 g and 0.36 g). Dry 43.0 to 43.1 m, wet 52.9 to 54.7 m | Two tyre sets with different grip on snow. Which page held which figure could not be confirmed | Medium |
| 4 | [Springer chapter, brake tests on snow](https://link.springer.com/chapter/10.1007/978-3-031-70392-8_8) | Conference paper, extract | ABS uses about 85 % of the peak friction on packed snow, more than 40 tyres | Target for the ABS check on snow | Medium |
| 5 | [Chalmers/VTI field tests](https://research.chalmers.se/publication/543381/file/543381_Fulltext.pdf) | Paper, extract | 0.28–0.44 on prepared snow and ice tracks | Winter tyres on snow: 0.34 | Medium |
| 6 | [Univ. of Oradea, braking on snow](https://imt.uoradea.ro/auo.fmte/files-2020-v1/2-AI%20Radu-Comparison%20of%20passenger%20vehicle%20braking%20distance%20when%20traveling%20on%20snow%20and%20asphalt%20at%20different%20velocities.pdf) | Paper, extract | 0.33 on compacted, 0.16 on fresh snow | Same | Medium |
| 7 | [Anti-lock braking systems, quoting Tekniikan Maailma](https://engineering.fandom.com/wiki/Anti-lock_braking_systems) | Wiki citing a magazine test | VW Golf V, winter tyres: dry 45 m locked, 32 m with ABS; snow 53 and 64 m; ice 255 and 404 m | ABS shortens dry stops and may lengthen them on loose snow | Low to medium |
| 8 | [Engineering ToolBox, rolling resistance](https://engineeringtoolbox.com/rolling-friction-resistance-d_1303.html) | Reference table, extract | Car tyres: 0.010–0.015 on concrete and new asphalt, 0.02 on rolled gravel | 0.012 asphalt, 0.02 gravel. Snow and grass were not found: estimated | Medium |

## Water

| # | Source | Observed | In CodeArena |
|---|---|---|---|
| 9 | [NASA TN D-2056, Horne and Dreher](https://ntrs.nasa.gov/api/citations/19640000612/downloads/19640000612.pdf), extract | Total hydroplaning near 10.35·√p mph (p in psi), about 61 mph at 35 psi, for smooth tyres in deep water | Critical speed from the tyre pressure of each car |
| 10 | Wray and Ehrlich (NASA), extract of the same search | Speed falls with about the sixth root of the film thickness, rises with tread depth and road texture | Factor for depth. The reference depth of 2.5 mm and the tread factor are **assumptions** |

## Cars

Power, torque, mass, top speed and tests of each car, with their sources, are in
[VEHICLE_SPECIFICATION_PROFILES.md](VEHICLE_SPECIFICATION_PROFILES.md). Conflicts met: Gentra top speed 164 or 179 km/h and
0–100 in 11.9 or 13.1 s; 300 SL mass 1,215 to 1,500 kg; G 500 mass 2,354 to 2,468 kg.

| # | Source | Observed |
|---|---|---|
| 11 | [Car and Driver on Yahoo, 2017 Tahoe 4WD](https://news.yahoo.com/2017-chevrolet-tahoe-4wd-223600640.html) | 0–60 mph 7.2 s, 70–0 mph 191 ft, 0.75 g, 5,751 lb |
| 12 | [Car and Driver sheet, 2016 Malibu 1.5T](https://autos.yahoo.com/chevrolet-malibu-1-5t-simply-170500124.html) | 70–0 mph 171 ft, 0.86 g, 3,159 lb |
| 13 | [Edmunds, 2025 BMW M2 manual](https://edmunds.com/car-news/2025-bmw-m2-manual-tested.html) | 0–60 mph 4.3 s, 60–0 mph 113 ft, 1.07 g |
| 14 | [NHTSA-based table in Penn State notes](https://www.me.psu.edu/sommer/me481/notes_07_04.pdf) | Small car: centre of mass 0.519 m, yaw inertia 1,799 kg·m²; large car 0.585 m, 2,893 kg·m² |

## Sound and marks

| # | Source | Observed | In CodeArena |
|---|---|---|---|
| 15 | [arXiv, engine speed from audio](https://arxiv.org/pdf/2611.38673), extract | One exhaust pulse per cylinder every two turns; energy at half orders and their multiples | Engine loops are built from such pulses |
| 16 | [Skid mark](https://www.wikipedia.org/wiki/Skid_mark) and [tyre-mark evidence](https://www.arnolditkin.com/trucking-safety/mechanical-failures/wheels-tires-hubs/tire-mark-evidence/), extracts | Locked wheels leave dark lines, ABS faint or none; cornering leaves scuffs | Marks follow the sliding speed of each tyre, not the brake pedal |

## Rules of the road

| # | Source | Observed |
|---|---|---|
| 17 | [uzpdd.uz, chapter 11](https://uzpdd.uz/pddtext.php?id=11) | Built-up areas 70 km/h; Tashkent, Nukus and centres of regions and districts 60; near schools 30; courtyards 20 |
| 18 | [yuz.uz on resolution 172 of 12.04.2022](https://yuz.uz/ru/news/v-uzbekistane-utverjden-nove-pravila-dorojnogo-dvijeniya) | The 60 km/h limit is set by the road-safety commission |
| 19 | [FHWA, road weather impact](https://ops.fhwa.dot.gov/weather/roadimpact.htm), extract | Arterials with signals: speeds 10–25 % lower on wet, 30–40 % on snowy or slushy pavement. Used only to compare the AI traffic with |

The official text on lex.uz was not found by the search: check it before relying on these limits outside the game.

## Not found, therefore estimated

Lateral tyre curves, tyre load sensitivity, spring rates and roll gradients of the cars, drag coefficients of most of them, final drives of
the Uzbek models, gear ratios of the Damas, friction of grass and slush. Each such number is marked as an estimate where it is used.
