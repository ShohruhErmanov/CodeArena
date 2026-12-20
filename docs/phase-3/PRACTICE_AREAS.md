# Practice areas: one building per technology

The Practice pages follow the city: a technology is a neighbourhood with its own area, a lesson is a
floor of the tower, a challenge is a window that lights up when it is completed.

## Addresses (for the 3D city)

| Address | What it shows |
|---|---|
| `/practice/html`, `/practice/css`, `/practice/javascript`, `/practice/react` | Only that technology: lessons, challenges, progress, XP, locks |
| `/practice/react?lesson=42` | The same area opened at a lesson (`number`); a number from another area is ignored |
| `/practice/frontend/<code>` | A challenge (unchanged) |
| `/practice`, `/practice/frontend` | Nothing of their own: they lead to the city |
| `/` | The city, the only place to choose a technology; every area has a "Back to the city" link |

A 3D building only has to navigate to its address, for example `navigate(areaPath("REACT", 42))`
(`src/features/practice/area/areas.ts`). Signed-out visitors return to the same address after signing in.
The city does not have the four technology buildings yet, so nothing links to the areas from the 3D scene:
see [react-3d-integration-guide.md](../react-3d-integration-guide.md). The Practice link in the top navigation
opens the technology used last (`lastArea.ts`), HTML at first.

## Rules

- An area never links to another technology. A challenge's back link, the success dialog's menu button and
  "Next challenge" (`nextStep`) stay in the challenge's own area.
- States come from the catalogue (`GET /api/practice/lessons`). A lesson is completed when all its challenges
  are, open when any is, else locked. Area progress and XP are sums for display; the server owns both.
- Some challenges depend on another technology (CSS starts after the last HTML challenge). A closed area
  names the challenge and its building.
- Lessons without challenges (Git, placeholders) belong to no area and are not shown.
- `authorAccess` (administrators) makes locked challenges openable.
- Colours and shapes are in `area.css`, keyed by `data-track`. Lit colour means progress or the next step.
