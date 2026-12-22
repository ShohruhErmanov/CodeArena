# React neighborhood: 3D integration guide

For the developer who builds the React neighborhood in the 3D city. No 3D code was changed for the React module; everything
the city needs already exists in the API. Tables and JSON samples were generated on 2026-12-19 from a local API on the test database; `backend/prisma/seed-data/practice/` stays the source of truth.

**In short:** call `practiceApi.catalog()` once, keep the lessons with `track === "REACT"`, place one building per `number` and one
object per `code`, show the server's `state`, and on click go to `/practice/frontend/<code>`.

The tables for layout planning are in [PRACTICE_REACT_MAPPING_GUIDE.md](PRACTICE_REACT_MAPPING_GUIDE.md).

## 1. What the city may and may not do

| May | Must not |
|---|---|
| read `GET /api/practice/lessons` | submit solutions |
| read `GET /api/developer/profile` for the total XP (optional) | calculate or change XP, completion or unlocks |
| navigate to a challenge page | keep its own copy of the progress as the truth |
| show `title`, `state`, `xpReward`, `difficulty` | write to the database or add endpoints for this |

## 2. Reading the data

```ts
import { practiceApi } from "@/features/practice/api";

const catalog = await practiceApi.catalog();
const buildings = catalog.lessons.filter((lesson) => lesson.track === "REACT");
// buildings[0].number → 42, buildings[0].challenges[0].code → "react-first-component"
```

The client already sends the cookie and the language. Titles arrive translated; load the catalogue again when the language
changes. One object:

```json
{
  "code": "react-root-render",
  "title": "Start the app yourself",
  "description": "Connect React to the page the way main.jsx does in a Vite project.",
  "difficulty": "BEGINNER",
  "xpReward": 10,
  "estimatedMinutes": 10,
  "state": "LOCKED",
  "completedAt": null,
  "prerequisites": [
    {
      "code": "react-first-component",
      "title": "Your first component",
      "completed": false
    }
  ]
}
```

## 3. States

| `state` | Meaning | Object | Click |
|---|---|---|---|
| `LOCKED` | a challenge in `prerequisites` has `completed: false` | closed | do not navigate; show which challenge comes first |
| `AVAILABLE` | open, not passed yet | open | navigate |
| `COMPLETED` | passed; `completedAt` has the time | done | navigate (practising again gives no XP) |

A building has no state of its own. Derive it: completed when all objects are `COMPLETED`; open when at least one is
`AVAILABLE` or `COMPLETED`; otherwise locked.

With `authorAccess: true` (administrators) a `LOCKED` challenge still opens, so allow navigation.

## 4. Navigation

```ts
navigate(`/practice/frontend/${challenge.code}`);
```

Use React Router, not `window.location`, so that the session and the loaded application stay alive. The route exists. Load the
catalogue again when the city mounts, because a challenge may have been completed in between.

Not signed in: the catalogue answers 401, so check `useSessionStore` first and offer sign-in. A challenge page opened without a
session redirects to `/signin` and comes back afterwards.

## 5. Placement rules

1. Join by `number` and `code`. Never use a title as a key.
2. Build the objects from `lesson.challenges`, in the order received. Do not hardcode the 49 codes as the source of truth.
3. A lesson without a place in the city: skip it and warn in development. New content must not break the city.
4. A place whose lesson is missing from the response: show the building closed.
5. Buildings have 2 to 4 objects (lesson 61 has 4).

How locations and interactions work in the current world: [INTERACTION_SYSTEM.md](../3d/INTERACTION_SYSTEM.md) and
[DISTRICT_SYSTEM.md](../3d/DISTRICT_SYSTEM.md). Where the neighborhood stands and how it looks is the 3D developer's decision.

## 6. Checklist

- [ ] The React lessons appear as 20 buildings with 49 objects.
- [ ] A new learner sees only `react-first-component` open.
- [ ] After passing it, `react-root-render` opens when the city is shown again.
- [ ] Labels change with the language; keys do not.
- [ ] The network tab shows no `POST` from the city.
