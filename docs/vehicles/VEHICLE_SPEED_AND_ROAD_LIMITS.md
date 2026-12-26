# Speed and road limits

Three different things, kept apart: what a car can do, what the road allows, and what a driver chooses.

## 1. What the car can do

Nothing sets a top speed. It is where the pull of the engine in the best gear meets air and rolling resistance, or an electronic limiter
where the real car has one ([PHYSICS_VALIDATION_REPORT.md](PHYSICS_VALIDATION_REPORT.md) lists them all: 119 km/h for the Damas, 304 for
the AMG GT). The player may drive faster than the law, as in reality; nothing holds the car back.

The city's roads are too short and too crowded for the faster cars to get there; the figures come from trials on an endless flat road.

## 2. What the road allows

| Road | Limit, km/h | Code |
|---|---|---|
| Wide roads of the open world | 60 | `LIMIT.main` |
| Avenues and streets | 40 | `LIMIT.avenue`, `LIMIT.street` |
| Everything inside the old city | at most 40 | `CITY_LIMIT` |
| Streets of the residential quarters | 20 | `LIMIT.quarter` |
| Roundabouts and the ring | 30 (AI cars enter at 25) | `speedLimit.ts`, `network.ts` |

They are set in one place, `src/features/traffic/network/cityRoads.ts`; lanes, AI drivers and the sign on the dashboard read them from there.
The dashboard shows a round red-rimmed sign; the speed turns amber more than 3 km/h above it. There is no fine and no penalty.

### Uzbekistan's rules

| Rule, as found | Source |
|---|---|
| Built-up areas 70 km/h; Tashkent, Nukus and centres of regions and districts 60 | [uzpdd.uz, chapter 11](https://uzpdd.uz/pddtext.php?id=11) |
| Near schools and similar places 30; courtyards 20 | same |
| The 60 km/h limit goes back to resolution 172 of 12 April 2022 | [yuz.uz](https://yuz.uz/ru/news/v-uzbekistane-utverjden-nove-pravila-dorojnogo-dvijeniya) |

**Uncertain:** the official text on lex.uz was not found, and both pages were read as search extracts. Check it before using these numbers for
anything but this game. The 60 and the 20 follow the rules above; **40 and 30 are the project's own choice** for narrow streets full of people,
within what a road sign may lower. No motorway exists in the city, so its limits are not modelled.

## 3. What an AI driver chooses

The smallest of these, at every metre ahead:

- the limit, times the driver's habit (86 to 100 %);
- the speed at which the bend ahead uses only a comfortable share of the grip;
- the speed that the road's grip leaves: ×√grip;
- in fog, heavy rain or snow, a speed from which the car stops in half of what can be seen;
- the car ahead, red lights, people, junctions, parked cars and the player (Intelligent Driver Model).

How fast it gets there depends on the car's profile: a Damas pulls away slower than a Traverse, and no AI car brakes or accelerates harder than
its tyres and its engine allow. See [SEASONAL_DRIVING_PHYSICS.md](SEASONAL_DRIVING_PHYSICS.md) for the speeds measured.

## Changing a limit

Edit `LIMIT` in `cityRoads.ts`. A place with its own rule (a school) needs a road of its own or a case in `limitOf`.
Then run `src/features/traffic`.
