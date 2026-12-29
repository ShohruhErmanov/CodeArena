# The electric scooter

Since 2026-12-28 an electric scooter stands beside every player who enters the city. Code: `src/features/scooter/`.

## Model

"Tier scooter" by Niilo Poutanen, CC BY 4.0
([Sketchfab](https://sketchfab.com/3d-models/tier-scooter-9479a6d3f1474971afde26b33fe96c55)). Entry `tier-scooter-9479a6` in
`external-assets.json`; the credit on `/credits` must stay. Sketchfab needs a sign-in to download, so the same file was taken from the
public Objaverse copy (`allenai/objaverse` on Hugging Face), at the owner's request in chat and not through the terminal grant of
`SKETCHFAB_PIPELINE.md`. sha256 of the original: `fbfb9b4b1c2e261dddd1588d05bd31897f35daac9e5bc6976e003307b5a6a745`.

`npm run asset:scooter` (Node, no Blender) makes five nodes of it: `Body`, `Steer`, `Wheel_Front`, `Wheel_Rear`, `Stand`, each with its
origin where it turns. It scales the model by 0.8 (1.22 m high, as a real one), puts the colours into one palette, simplifies the
finest parts, leaves out the hire company's name and QR code, and writes the pivots, deck and grips to `config/scooterModel.json`.
Then delete the published files and run the `optimize-external.mjs` line in the script's header. 36,620 triangles, 348 kB; lite copy
17,697 triangles, 222 kB.

## Riding

- E beside it (or the hand button): the player walks to its left side, takes the grips, folds the stand with the right foot, steps on
  the deck with it and keeps the left foot on the ground. E again brakes, puts the foot down and does the same backwards.
- W or the stick: throttle. S: brake; at a stand it is pushed back. A and D steer. Everything else (camera, zoom) is as on foot.
- `moves.ts` holds both sequences as keyframes; one foot always stands (tested). `kickFoot.ts` is the left foot while riding: it stays
  where it is on the ground while the scooter leaves (the push), comes up at 1 m/s and goes down below 0.6 m/s.
- `physics.ts`: two wheels rolling where they point, 25 km/h at most, the handlebar limited by a sideways acceleration of 3 m/s², lean
  from speed and bend. The numbers in `config/scooter.ts` are estimated, except the speed limit.
- `systems/scooterPose.ts` places hands and feet with the drivers' two-bone IK (`vehicles/avatar/driverPose.ts`, whose optional `soles`
  keep the feet flat).

## Rules

- Frame order: cars (-1), scooter (-0.5), player on foot and camera (0). While `onScooter()` the scooter owns the player's body.
- It navigates and grants nothing and is not saved: every visit starts with it beside the spawn point (`HOME`). After fast travel it
  comes along when there is room.
- Pedestrians and traffic see it as something that moves (`streetCars.ts`, `traffic/runtime.ts`); parked it is solid.
- When a door or a person is in reach too, E belongs to whichever the player is nearer to; after fast travel that is the door.
- Right after getting off at a door, E means the door until the player has walked away from the scooter once.
- The GPS keeps to its walking routes.
