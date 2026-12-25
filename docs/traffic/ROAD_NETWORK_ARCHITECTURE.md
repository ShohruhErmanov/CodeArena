# Road network

`src/features/traffic/network/`. The graph is **computed from the two layouts the city is drawn from**, not typed in by hand, so
a road that moves takes its lanes along.

| File | Job |
|---|---|
| `cityRoads.ts` | Reads the layouts: middle line, widths, limit, one-way direction, rings. `LEFT_OUT` lists what is not used and why |
| `path.ts` | A line with length: position and heading at a distance, projection, smooth bends |
| `network.ts` | Builds lanes, junctions, stop lines, turns, conflicts, right of way, crossings |
| `route.ts` | A* over lanes by driving time |

## Data

- **Lane**: `road` (between junctions), `turn` (through a junction) or `arc` (part of a roundabout). Has its path, limit, `next`
  and `prev`, room to both sides, the oncoming lane, conflicts, who goes first, crossings, and the comfortable speed at every
  metre (sideways acceleration 2.1 m/s², braking before bends included).
- **Junction**: middle, shape, arms, lanes, whether it has lights, whether it must be kept clear, capacity of a roundabout.
- **Arm**: one road at a junction with its stop line, arriving and leaving lane, and light phase.
- **Crossing**: a zebra (or one of the eight unpainted ways across the plaza ring), the lanes it cuts and the arm it belongs to.

Now: 460 lanes (136 road, 286 turn, 38 arc), 45 junctions, 135 crossings (127 painted).

Stop lines lie 3.8 m in front of the pavement edge of the crossing road, the zebra between them, exactly where the city paints
them. Two paths conflict when their middles come nearer than 2.25 m; a conflict is a crossing, a merge or a common origin.

## Building it

`loadRoadNetwork()` builds in slices of 6 ms (about 0.4 s of work in total) so the page never stalls; `roadNetwork()` does the
same at once, for tests. The result is cached for the life of the page.

## Checked by `network.test.ts`

Every junction is found; lanes join without gaps or kinks; everybody is on the right-hand side; every lane reaches every
other; no path leaves the carriageway or touches a solid; turns are at least 3 m in radius; conflicts are mutual with exactly
one side yielding; lights and crossings match the painted ones.
