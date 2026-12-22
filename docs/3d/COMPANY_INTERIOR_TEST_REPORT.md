# Company interiors: test report

2026-12-22, development computer (Windows 11, AMD Radeon integrated graphics), Vite development server.

## Automated

| Check | Result |
|---|---|
| Type check, lint, production build | pass |
| Frontend tests | 71 files, 650 passed, 7 skipped |
| of these for interiors | `interiors.test.ts` 20, `overlay.test.tsx` 7, `tests/assets/interiors.test.ts` 6 |
| Backend unit tests | 666 passed, **1 failed** |
| Backend integration tests | 140 passed, **18 failed** |

No backend file was changed. The unit failure (`practice-js-grader`, "mounts jsdom…") expects `/node_modules/` in a path that Windows
writes with backslashes. The integration failures are all in `practice-javascript` and `practice-react`: runs that mount jsdom
into the Docker sandbox hit the 15 s limit, and later ones get `503`. The likely cause is slow mounts from Windows; it was not
investigated further, and there is no run from before this work to compare with.

## In the browser

Headless Chrome with the real GPU, 1440×810, unless stated otherwise. Pictures: [company-interior/](company-interior/).

| Check | Result |
|---|---|
| Walk in, door on its hinge, hand on the leaf, door shuts | works |
| Walk out, back on the pavement, free to move | works |
| Lift: call, choose, ride lobby to executive floor | works |
| Stairs, executive floor to workspace, on foot | works |
| Ten rooms seen; eight panels opened in Uzbek | works |
| Failed download of the furniture, panel, retry | works |
| Plaza, walking, getting into the Malibu and driving | works |
| Console | no errors in normal use |

Found and fixed here: the entrance stayed half open; the camera ran into the visitor's back in the doorway; the district's slabs hid the
executive floor; seated staff slid out of their chairs; the floor display was covered on phones.

### Speed

100 frames each, frame rate not capped, median and 95th percentile in ms. Draw calls and triangles are the app's own display.

| Tier | Place | Median | p95 | Draw calls | Triangles |
|---|---|---|---|---|---|
| High | street | 9.9 | 12.2 | 150 | 779,165 |
| High | lobby | 9.7 | 12.1 | 114 | 533,425 |
| High | workspace | 10.6 | 14.5 | 140 | 636,707 |
| High | executive | 8.5 | 11.9 | 119 | 670,433 |
| Medium | street | 8.7 | 11.2 | 110 | 388,337 |
| Medium | workspace | 9.7 | 13.6 | 89 | 317,340 |
| Low | street | 7.0 | 8.3 | 79 | 169,761 |
| Low | workspace | 9.0 | 12.9 | 59 | 161,709 |

Ready 3.9 s after arriving at the door on a cold start from the local server. Four rounds of leaving and coming back on Low gave the same
counts each time (99 geometries and 61 textures away, 113 and 81 near): nothing leaks. GPU memory in bytes was not measured.

## Not checked

- A real phone. Touch was emulated at 390×844 (enter, lift panel, retry).
- Panels with a signed-in account in the browser; the component test covers them with a mocked API.
- Safari and Firefox.
- Opening the four room doors on screen: the tests cover them; in the browser only the refusal at the server room was seen.
