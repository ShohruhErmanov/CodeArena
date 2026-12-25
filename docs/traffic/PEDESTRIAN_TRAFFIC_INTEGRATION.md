# People and traffic

The people of the city are the same as before (`src/features/world/people`); they got rules for the road, passed in as an
interface (`people/roadRules.ts`) so that they do not depend on the traffic.

`pedestrians/roadRules.ts` answers one question, `mayGoOn(position, velocity)`:

- At a crossing with lights, people step off the kerb only at green with enough time left to walk across at 1.25 m/s. The end of
  the pedestrian green flashes; whoever is on the crossing walks on.
- Without lights they step off when every car near enough can still stop, and cars then have to let them pass.
- They wait within 0.9 m of the kerb, behind one another, and never stop on the road.

In the other direction `isSafeToCross`, `walkers` and `holdForPeople` in the simulation: drivers see who is on a crossing or about
to step on, brake for them, wait, and drive on when they have passed. People and players anywhere else on the road are
obstacles that cars brake for.

The player on foot counts as such an obstacle everywhere, crossing or not. The player may walk at red; cars still brake.

Only people near the player exist (the crowd of the old city and the strollers outside), so distant crossings are empty.
