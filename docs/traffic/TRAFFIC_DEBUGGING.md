# Debugging the traffic

**F8** draws the inner life of the traffic over the city, in `npm run dev` or with `?debug` in the address. It is off by default, and
its code is a separate file that a normal visitor's browser never loads.

| Drawn | Meaning |
|---|---|
| Blue lines with arrow heads | Middle of a lane and its direction; dark lines beside them: edges |
| Violet, turquoise | Ways through junctions, lanes of roundabouts |
| Thick bar | Stop line in the colour of its light (white: no light) |
| Yellow, green or red pair of lines | Crossing: free, people may walk, people wait |
| Grey circle | Zone of a junction |
| White outline / pink outline | Vehicle / vehicle that holds a permit for a junction |
| Orange line in front of a car | How far ahead it needs to stop |
| Green line | Its route |

The text shows the number of cars, the time the simulation takes, all states, the nearest junction with its lights, queues and
permits, and the five nearest drivers with speed, state, what holds them and whom they follow.

## In the console and in tests

- `getTraffic()` in `runtime.ts` is the running object: `simulation.vehicles`, `simulation.permits`, `simulation.signals`.
- `simulation.signals.controllers.get(id).setMode("all-red" | "flashing-yellow" | "normal")` switches one junction.
- In tests `simulation.place(lane, s, route, speed)` puts one car exactly where it is needed; `simulation/testing.ts` checks overlaps.

| Something looks wrong | Look at |
|---|---|
| A car waits for nothing | `hold` in the text: it names the reason |
| Nobody enters a street | A parked player's car may close it: `simulation.blocksOn(lane)` |
| No cars at all | Density, "reduce motion", tour mode, or the model file failed (location panel, console) |
