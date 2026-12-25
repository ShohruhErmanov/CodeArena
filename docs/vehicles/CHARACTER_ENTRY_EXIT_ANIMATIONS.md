# Getting in and out

The player character has Idle, Walk, Run, Jump and Land clips and none for cars. Entry and exit are therefore procedural:
keyframed channels (`enterTimeline`, `exitTimeline`) drive two-bone IK for arms and legs and turns of the spine, neck and
head, on top of Idle. All positions come from the car's measured hinge, seat, steering wheel and pedals.

## Entry (walk to the door, then 5.4 s)

| Seconds | What happens |
|---|---|
| before 0 | walks to the driver's door and turns to it |
| 0–0.8 | steps up, looks at the handle, the left hand pulls it; the door follows the hand |
| 0.95–1.3 | steps back out of the door's way while it opens |
| 1.5–2.0 | steps into the opening, left hand on the door, right hand to the steering wheel |
| 2.0–2.6 | right leg in, bends under the roof, hips and torso turn |
| 2.6–3.45 | sits down, left leg in |
| 3.45–3.7 | shifts in the seat |
| 3.7–4.9 | looks to the door, reaches its inner grip and pulls it shut |
| 4.9–5.4 | both hands on the wheel, eyes to the road; then the engine starts and driving begins |

## Exit (about 5.6 s)

Look at the mirror, push the door from inside, left leg out, right leg out while standing up with a hand on the door and one
on the wheel, walk round the open door, push it shut by its frame, step away. Handbrake on during the whole exit.

## Hands and head

- On the wheel the palms lie on the rim at ten to two and the finger joints close around it, turning with the wheel (up to
  ±63°; there is no hand-over-hand). On a handle the fingers curl. Rigs without finger bones keep plain hands.
- In the cockpit only the head is hidden, so the driver sees their own arms.

Limits: this is not motion capture; the feet rest at the pedals but do not press them; seat belts and mirrors are not used.
