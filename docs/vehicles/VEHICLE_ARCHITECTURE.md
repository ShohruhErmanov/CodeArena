# Vehicle architecture

Code: `src/features/vehicles/`. Per-frame values live in plain runtime objects; React and Zustand only get what the HUD
shows, ten times a second. No dependency was added.

| Part | File |
|---|---|
| Cars: anchors from the measured rig, door, seat, lamps | `config/vehicles.ts`, `config/lamps.ts` |
| What each car is: mass, engine, gears, tyres, springs, aids | `config/profiles.ts` ([specification](VEHICLE_SPECIFICATION_PROFILES.md)) |
| Motion ([physics](REALISTIC_VEHICLE_PHYSICS.md)) | `physics/vehiclePhysics.ts`, `chassis.ts`, `tyre.ts`, `powertrain.ts`, `limits.ts`; `engine.ts` for starting and the needle |
| Road under the tyres | `src/features/world/climate/roadSurface.ts` ([surfaces](ROAD_SURFACE_SYSTEM.md)) |
| Marks, smoke, spray | `effects/`, `components/TyreEffects.tsx` ([marks](TIRE_MARK_SYSTEM.md)) |
| Driving aids chosen by the player | `aidsStore.ts` |
| Test drives | `validation/trials.ts` ([report](PHYSICS_VALIDATION_REPORT.md)) |
| Driver states, door, entry and exit choreography | `state/vehicleMachine.ts` |
| Light switches and levels | `state/lights.ts` |
| Lamps on the model: lenses, halos, beam, cabin lamp | `lights/lampSet.ts` |
| Sound: mix (pure), procedural voices, preference | `audio/mix.ts`, `audio/carSound.ts`, `audio/soundStore.ts` |
| Driver posture: IK, hands, head | `avatar/driverPose.ts` |
| One runtime per car, colliders, matrices | `runtime.ts` |
| Frame loop | `systems/vehicleLoop.ts` |
| Drawing, cameras, HUD, touch | `components/` |
| Texts (en, uz, ru) | `src/i18n/messages/vehicles.ts` |

## States

```
onFoot → entering → seated → exiting → onFoot        door: closed → opening → open → closing → closed
status while seated: ready, driving, braking, reversing   camera: chase → cockpit → cinematic → chase
```

One driver machine for the whole city makes a second car, or a second entry, impossible. Presses made while getting in or
out are dropped.

## Adding a car

1. Pass the licence gate and register the original ([pipeline](../3d/SKETCHFAB_PIPELINE.md)).
2. Write `condense.json`, run the Blender steps, look at the renders ([BLENDER_PREPARATION.md](BLENDER_PREPARATION.md)).
3. Add a profile (mark what is estimated), a `fromRig` entry and lamp positions; add the placement in `external-placements.json`.
4. Run `src/features/vehicles` and `tests/assets/vehicles.test.ts`: they check proportions, reach, lamps, parking and size.
