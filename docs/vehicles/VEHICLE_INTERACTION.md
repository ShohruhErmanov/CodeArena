# Interaction

A prompt appears at the driver's door only. Entry starts with E (or a tap) when the player stands on the ground, the car is
free and there is room for the door to swing.

| Key | Action | Key | Action |
|---|---|---|---|
| W / S | accelerate / brake, then reverse | L | headlights |
| A / D | steer | Z / X | left / right turn signal |
| Space | handbrake | V | hazard lights |
| C | camera | I | cabin light |
| R | reset | H | horn |
| E | get in / out | M | sound on / off |

Touch: steer, accelerate, brake, handbrake, camera, headlights, hazard lights, reset, get out. The upright layout has the
small buttons down the right side; sideways they sit along the bottom.

**Refusals** (a notice in the player's language): moving faster than 0.6 m/s, no room beside the door, in the air, busy.

**HUD:** name, speed, gear with the forward gear, status, handbrake, camera, warning lights. The key list closes after nine
seconds; its button opens it again.

**Lights:** headlights switch on by themselves when the engine starts in the dark; brake and reverse lights follow the pedals;
a turn signal cancels after the turn; the cabin lamp also lights with the door open. The hazard lights stay on after leaving.
The Gentra, the Malibu and the lamps an author did not model separately have a halo only, without a lit lens.

**Sound:** there are no licensed recordings, so engine, tyres, squeal, horn, indicator tick and door are synthesised with Web
Audio. To use recordings later, replace the voices in `audio/carSound.ts`; `audio/mix.ts` already gives pitch and loudness.
Missing assets: engine loops per cylinder count, door open and close, horn, tyre squeal, road noise.
