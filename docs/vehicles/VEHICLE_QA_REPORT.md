# QA report (2026-12-24, updated 2026-12-25)

Checked in the desktop app's browser at 1024×768, and at 375×812, 667×375 and 844×390, at night in winter, with the real
clock and weather. "Test" means an automated test.

| Scenario | Result | How |
|---|---|---|
| A. Walk up, get in, sit, hands on the wheel | pass for all eight cars; Tahoe and Onix looked at pose by pose | browser and tests |
| B. Drive, steer, brake, reverse, handbrake | pass: Tahoe to 28 km/h through two gears | browser and tests |
| C. Get out, close the door, walk on | pass for the cars tried (Damas, Onix, Cobalt, Equinox, Traverse, Malibu; Gentra until the door closed) | browser, and tests for every car except the Malibu |
| D. Refusals | moving, blocked door, in the air, repeated E | tests |
| Collision with another car | pass: the Tahoe stopped at the Damas | browser |
| Reset, cameras, lights, cabin lamp | pass | browser and tests |
| Phone layouts | pass after a fix | browser, emulated |
| Uzbek and Russian texts | present in every language; Uzbek seen in the city | types and browser |
| Credits page | lists every car with its author and licence | browser |
| Captiva, Tracker, Monza (2026-12-25, daylight) | pass: got in, looked from the chase camera and the cockpit, drove about 15 m to 29–32 km/h, braked, got out | browser and tests |

## Defects found and fixed

1. The cockpit hid the whole driver, hands included: now only the head.
2. The fingers were spread instead of holding the wheel.
3. The headlight beam could hardly be seen.
4. The cabin light did not light the cabin.
5. The Cobalt showed headlight glare through a gap under the windscreen.
6. Braking dipped the Tahoe's nose by 6°; now under 3°.
7. The HUD covered the car; it moved to the corner and the key list closes itself.
8. On a phone the camera and light buttons lay under the district button.
9. A car that was still creeping rolled on while its driver got out.
10. The Captiva and the Equinox were dim inside: two sheets of tinted glass one behind the other.
11. The Tracker's and Monza's steering axis was tilted by the paddles behind the wheel.

## Automated checks

Type check, lint and build pass (2026-12-25). Unit and asset tests: 1,055 in two parts, run side by side; 1,045 pass, 8 are
skipped. Two (world map, open world pedestrians) went over their 5 s limit in that crowded run and pass on their own; the first
world map test takes 4.8 s even alone, so it is close to its limit on this computer.

## Not checked

Real phone, 60 Hz frame rate, daylight views of the new cars and how the
sound is heard: the browser's audio starts without errors and the mix has tests, but nobody has listened to it.
