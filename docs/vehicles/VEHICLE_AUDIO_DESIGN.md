# Vehicle sound

**No recordings are used.** No licensed engine recordings were available, so every sound is made in the browser with Web Audio from the
state of the car. It is recognisable and consistent, and it does not claim to be the voice of a particular model.

`audio/mix.ts` turns the car's state into loudness and pitch (pure, tested); `audio/carSound.ts` plays it;
`components/VehicleAudio.tsx` connects them to the driven car and to the distance.

## Engine

- The pitch is the engine's real cycle: revolutions divided by 120 per second. A three-, four-, six- or eight-cylinder engine differs by which
  harmonics of that cycle are strong, the firing order first. Source: one exhaust pulse per cylinder every two turns
  ([research](REAL_WORLD_VEHICLE_RESEARCH.md) #15). How strong the others are is chosen by ear.
- Three characters (low, middle, high speed) cross over at equal power, so nothing jumps.
- Load opens the sound: full throttle is bright and breathy, engine braking dull. Revolutions come from the gearbox of the physics, so
  a gear change, wheelspin or the limiter is heard because it happens. A change also gives a soft clunk.

## Everything else

| Sound | Follows |
|---|---|
| Tyre roar | Speed and share of hard road |
| Hiss, crunch | Water; gravel, snow, grass and mud |
| Squeal | Sliding speed of the worst tyre on dry asphalt; almost nothing on wet, nothing on snow or ice |
| Wind | Speed above 43 km/h |
| Brakes | Pedal at low speed |
| ABS | About 12 pulses a second while it works |
| Horn, indicator, doors, start, impact | As before |

Inside the car everything is duller and quieter. Outside it falls off with distance from 9 m on. AI cars take their pitch from the same profiles and
gear schedule and hiss on wet roads; only the nearest ones are heard.

M turns all of it off, and the choice is kept. Browsers allow sound only after a key or a click.

## Levels

Peaks of an offline rendering, full scale is 1: idle 0.07, cruise 0.28, full throttle 0.40 (V8 0.41), squeal 0.16, wet road 0.19, gravel 0.17,
everything at once 0.66. Nothing clips.

## Limits

No turbo whistle, exhaust crackle, Doppler effect or echo between houses. If licensed recordings are ever added, their source and
licence belong on `/credits`, and `mix.ts` can drive them unchanged.
