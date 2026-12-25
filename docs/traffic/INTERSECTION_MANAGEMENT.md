# Junctions

How `simulation/trafficSimulation.ts` keeps two vehicles from using the same place.

## Permits

Before the line every driver needs a **permit** for the lane through the junction. It is refused, with the reason kept for the
debug view, while

1. the light is red, or yellow and the car can still stop (2.8 m/s²): `signal`; up to 4.2 m/s² if it would reach the line only after the change to red
2. there is no room behind the junction for the whole car plus 2 m: `exit` (the box is kept clear)
3. people are on, or stepping onto, a crossing of the path: `people`
4. somebody with the right of way would arrive at a crossing path within 0.9 s of this car: `right-of-way`
5. a conflicting permit is already in use: `junction`

A permit that has not been used is taken back when the light changes or somebody steps onto the crossing, unless the car can no
longer stop. It ends when the **rear** has left.

## Right of way without lights

Wider road first (main, avenue, street, side street); equals give way to the right; left turns give way to oncoming traffic;
cars on a roundabout go before those entering. Somebody who has waited 6 s among equals is served in order of arrival, after
30 s even priority traffic lets them in, so nobody waits for ever.

## Against gridlock

Kept-clear boxes, a cap on the number of cars on each roundabout, order of arrival among equals, routes that avoid closed lanes,
and as a last resort a car that has not moved for 45 s disappears **once nobody can see it**.

## Shapes in the city

Six four-way junctions (two with lights), T-junctions with and without lights, one-way side streets, three bends, four
roundabouts and the plaza ring. The full list is in TRAFFIC_CITY_AUDIT.md.

At the side streets beside the ring only right turns are possible, because the queue at the lights stands across their mouths.
