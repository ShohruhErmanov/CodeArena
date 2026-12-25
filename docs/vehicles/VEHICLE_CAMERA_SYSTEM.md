# Vehicle cameras

C cycles three modes, each easing from where the camera is.

| Mode | Behaviour |
|---|---|
| Chase | behind the car, further back for long cars and higher for tall ones; never inside a wall; drag orbits, the wheel zooms, and it drifts back once the car moves |
| Cockpit | at the driver's eyes, field of view 64°, near plane 5 cm, looking slightly down so that road, dashboard and hands are in view; drag looks round; rigid on the body once the switch has eased in |
| Cinematic | slow low orbit |

The Gentra has no cabin in its model, so it has no cockpit view. While getting in and out the walking camera follows.
`prefers-reduced-motion` removes the easing, the road shake and the orbit.
