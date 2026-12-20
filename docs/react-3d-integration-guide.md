# Connecting the React building to Practice

For the developer who works on the 3D city. This guide only describes the work: nothing in the 3D code was changed for it.

Written on 2026-12-20 from the 3D code at `origin/main` (`df76382`) and the Practice code in Eldor's working copy.
Paths are relative to the repository root.

## 1. Read this first

1. **There is no JavaScript building in the repository.** A search of `src/features/world`, `src/features/locations` and the
   world texts at `df76382` finds no HTML, CSS, JavaScript or React building, and no link from the city to `/practice`.
   If you have a JavaScript building locally, push it or compare it with section 3: the React building should use the same mechanism.
   This guide uses what does exist as its model: the **Learning Academy**, which has every part a technology building needs
   except the link to Practice.
2. **The React lessons and the practice areas are not on `origin/main` yet.** At `df76382`, `PracticeTrack` has no `REACT`, and
   `src/features/practice/area/` does not exist. Wait until Eldor has pushed that work, merge it, then start.
   Both sides changed `CLAUDE.md`, so expect to merge that file by hand.
3. **The city is now the only place to choose a technology.** The old "Choose a building" page is gone: `/practice` and
   `/practice/frontend` lead to `/`. Until buildings link to Practice, a learner reaches CSS, JavaScript and React only by address.
   The "Practice" link in the top navigation opens the technology used last, HTML at first.

## 2. What you connect to

| Address | Opens |
|---|---|
| `/practice/react` | All React lessons, at the learner's current one |
| `/practice/react?lesson=42` | The same page at lesson 42 (any number from 42 to 61) |
| `/practice/frontend/<code>` | One challenge, for example `/practice/frontend/react-first-component` |

The other technologies work the same way: `/practice/html`, `/practice/css`, `/practice/javascript`.

Do not write these addresses by hand. `src/features/practice/area/areas.ts` has:

| Function | Result |
|---|---|
| `areaPath("REACT")` | `/practice/react` |
| `areaPath("REACT", 42)` | `/practice/react?lesson=42` |
| `challengePath(code)` | `/practice/frontend/<code>` |
| `areaLessons(catalog, "REACT")` | The React lessons that have challenges, in order |
| `lessonState(lesson)` | `COMPLETED`, `AVAILABLE` or `LOCKED` for a whole lesson |

Signed-out visitors are sent to `/signin` and return to the same address, so the building needs no sign-in logic of its own.

## 3. How a building works today

Follow one building, the Learning Academy, through the code:

| Step | File | What it does |
|---|---|---|
| Footprint, height, model | `src/features/world/config/buildings.ts` | Record `learning-academy` in `BUILDINGS`. Colliders, the 2D map and the models all use this list |
| District | `src/features/world/config/districts.ts` | `DISTRICTS.learning.buildingIds` |
| Door and panel | `src/features/locations/registry/locations.ts` | Record in `LOCATIONS`: `point: frontOf(...)`, `radius`, `panel` |
| Texts | `src/i18n/messages/world.ts`, read by `placeText` in `src/i18n/world.ts` | `places["learning-academy"]` in en, uz and ru |
| Player comes near | `src/features/character/components/CharacterSystem.tsx` | `findNearestInteractable(LOCATIONS, …)`, then `setNearby(id)` |
| Prompt | `src/features/locations/components/InteractionPrompt.tsx` | Shows the name and "E Enter" |
| E, click or touch button | `src/features/locations/interactions/interactionStore.ts` | `open(id)` also switches movement input off |
| Panel | `src/features/locations/components/LocationPanel.tsx` | Chooses the content by `location.panel` |
| Model | `src/three/loaders/assetRegistry.ts`, `src/features/world/districts/Landmarks.tsx` | Near model by `assetId`, far model by the node `<id>_Far` |

Everything up to the panel is data. Only the panel needs new code, once, for all technologies.

## 4. How to identify the React building

Give the location a technology and use only that. Never compare names or titles: they are translated.

- Technology: `"REACT"`, of type `AreaTrack` (`"HTML" | "CSS" | "JAVASCRIPT" | "REACT"`).
- Lessons: by `number`, 42 to 61. Challenges: by `code`.
- Building and location share one id, for example `react-building`. `placeText` and the tests depend on that.

## 5. Steps

### Step 1. A panel that leads to Practice

In `src/features/locations/registry/locations.ts`:

```ts
import type { AreaTrack } from "@/features/practice/area/areas";

export type LocationPanelKind = "developer-tower" | "district-info" | "preview" | "practice";

export interface InteractiveLocation {
  // …existing fields
  /** For "practice" panels: the technology taught here. */
  practiceTrack?: AreaTrack;
}
```

New file `src/features/locations/components/PracticePanel.tsx`:

```tsx
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { areaLessons, areaPath, lessonState, type AreaTrack } from "@/features/practice/area/areas";
import { useCatalog } from "@/features/practice/area/useCatalog";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { useInteractionStore } from "../interactions/interactionStore";

/** Body of a technology building's panel: the way into its practice area. */
export function PracticePanel({ track }: { track: AreaTrack }) {
  const t = useT();
  const close = useInteractionStore((s) => s.close);
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  return (
    <section className="mt-5 grid gap-4">
      {/* close() first: it turns the movement input on again for the return to the city. */}
      <Link to={areaPath(track)} onClick={close} className={buttonVariants()}>
        {t("practice.start")}
      </Link>
      {signedIn && <LessonLinks track={track} onLeave={close} />}
    </section>
  );
}

/** Mounted only with a session: the catalogue answers 401 without one. */
function LessonLinks({ track, onLeave }: { track: AreaTrack; onLeave: () => void }) {
  const t = useT();
  const { catalog, error } = useCatalog();
  if (!catalog) return <p role={error ? "alert" : "status"}>{error ?? t("practice.loading")}</p>;
  return (
    <ol className="grid gap-1.5 text-sm">
      {areaLessons(catalog, track).map((lesson) => (
        <li key={lesson.number}>
          <Link to={areaPath(track, lesson.number)} onClick={onLeave}>
            {lesson.number}. {lesson.title} ({t(`practice.state.${lessonState(lesson)}`)})
          </Link>
        </li>
      ))}
    </ol>
  );
}
```

The lesson list is optional. The button alone is a complete integration, because `/practice/react` already shows every lesson,
challenge and lock.

In `PanelBody` of `LocationPanel.tsx`, before the features section:

```tsx
{location.panel === "practice" && location.practiceTrack && <PracticePanel track={location.practiceTrack} />}
```

**Why `close()` matters:** `open()` calls `setInputEnabled(false)`, and the store outlives the page. If you navigate without
closing, the learner returns to the city with the panel still open and the avatar unable to move.

### Step 2. The building

Where it stands and how it looks is your decision. A new building needs all of these:

1. `buildings.ts`: a record in `BUILDINGS` with `id`, `name`, `districtId`, `center`, `size`, `height`, `assetId`. The centre must lie
   inside the district's bounds. Tech District buildings come from `tech-district.layout.json` and `TECH_ASSETS` instead.
2. `districts.ts`: the id in that district's `buildingIds`.
3. `assetRegistry.ts`: the id in `LandmarkAssetId` and a `landmark(...)` entry in `MODEL_ASSETS`.
4. `scripts/blender/landmark_buildings.py`: a function and its entry in `BUILDINGS`; `scripts/assets/build-landmarks.mjs`: its file in `FILES`.
5. Build both models: `npm run asset:landmarks -- react-building far`, then publish each with `npm run asset:optimize` as the header of
   `build-landmarks.mjs` describes.

**Do not skip `far`.** `SkylineModel` in `Landmarks.tsx` throws when any building has no `<id>_Far` node, and then *all* buildings
fall back to plain blocks.

### Step 3. The location

Append to `LOCATIONS`:

```ts
{
  id: "react-building",
  name: "React Building",
  summary: "React lessons and challenges.",
  description: "Components, state, effects and complete React applications.",
  districtId: "learning", // the district you chose
  buildingId: "react-building",
  point: frontOf("react-building"),
  radius: 5.5,
  panel: "practice",
  practiceTrack: "REACT",
  features: ["Components and props", "State and effects", "Complete projects"],
},
```

Add `places["react-building"]` (`name`, `summary`, `description`, `features.f1` to `f3`) in en, uz and ru in `src/i18n/messages/world.ts`.
Uzbek text uses ʻ (U+02BB) and ʼ (U+02BC); a test checks this.

A JavaScript, HTML or CSS building is then one more record with another `practiceTrack`.

### Step 4. The 2D map

`WorldPage` shows `CityMap2D` without WebGL 2, and the location panel exists only in 3D walking mode. The buildings on the map are
not clickable, so those learners cannot choose a technology. Give the technology buildings a link on the map too, with the same `areaPath`.

### Optional: lessons or challenges as 3D objects

If lessons become floors or buildings and challenges become objects inside, build them from the catalogue and link a lesson with
`areaPath("REACT", lesson.number)` and a challenge with `challengePath(challenge.code)`. States, click rules and placement are in
[PRACTICE_REACT_3D_INTEGRATION_GUIDE.md](phase-3/PRACTICE_REACT_3D_INTEGRATION_GUIDE.md).

## 6. Data and API

| Request | Use from the city |
|---|---|
| `GET /api/practice/lessons` | Yes, through `useCatalog()` or `practiceApi.catalog()` in `src/features/practice/api.ts` |
| `GET /api/practice/challenges/:code` | No, the challenge page does this |
| `POST /api/practice/challenges/:code/submissions` | Never, only the challenge page submits |

The catalogue needs a session (401 without one) and arrives translated. JavaScript and React come from the same response; only `track` differs:

| | JavaScript | React |
|---|---|---|
| `lesson.track` | `JAVASCRIPT` | `REACT` |
| Lessons | 18 (24 to 41) | 20 (42 to 61) |
| Challenges | 49 | 49 |
| First challenge, open to everyone | `js-first-output` | `react-first-component` |
| Address | `/practice/javascript` | `/practice/react` |

Challenge states are `LOCKED`, `AVAILABLE` and `COMPLETED`, decided by the server. A locked challenge is not a link, unless
`catalog.authorAccess` is true (administrators).

### React lessons and challenges

For planning only. At run time read them from the catalogue.

| Lesson | Title | Challenges |
|---|---|---|
| 42 | React and Vite | `react-first-component`, `react-root-render` |
| 43 | JSX and Components | `react-jsx-profile`, `react-portfolio-components` |
| 44 | Props | `react-course-card`, `react-button-variants` |
| 45 | State and useState | `react-counter`, `react-reaction-panel` |
| 46 | Conditional Rendering | `react-welcome-panel`, `react-user-cabinet` |
| 47 | Lists, map and key | `react-news-list`, `react-news-filter` |
| 48 | Controlled Forms | `react-signup-form`, `react-form-validation` |
| 49 | Component Architecture and Lifting State Up | `react-temperature-sync`, `react-shopping-cart` |
| 50 | useEffect | `react-title-effect`, `react-live-timer`, `react-pomodoro` |
| 51 | React and APIs | `react-countries-load`, `react-countries-explorer` |
| 52 | React Router | `react-router-pages`, `react-router-news-detail` |
| 53 | Context API | `react-theme-context`, `react-user-context` |
| 54 | Custom Hooks | `react-use-toggle`, `react-use-local-storage` |
| 55 | Task Manager, Part 1 | `react-task-add`, `react-task-toggle-delete`, `react-task-edit` |
| 56 | Task Manager, Part 2 | `react-task-priority`, `react-task-filter-stats`, `react-task-reducer` |
| 57 | React and AI Prompts | `react-prompt-builder`, `react-ai-landing`, `react-ai-code-review` |
| 58 | Admin Dashboard | `react-admin-sidebar`, `react-data-table`, `react-admin-students` |
| 59 | Expense Tracker | `react-expense-balance`, `react-expense-form`, `react-expense-manager` |
| 60 | Product Catalog | `react-catalog-load`, `react-catalog-filters`, `react-catalog-favorites` |
| 61 | News Platform | `react-news-home`, `react-news-article`, `react-news-comments`, `react-news-platform` |

## 7. Checks

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. These tests cover a new building and will fail if a part is missing:

| Test | Checks |
|---|---|
| `src/features/world/config/districts.test.ts` | Building inside its district; door outside every collider |
| `src/features/locations/interactions/proximity.test.ts` | Unique ids, one location per building, at least one feature |
| `src/features/world/config/landmarks.test.ts` | Detailed model visible from the door |
| `tests/assets/landmarks.test.ts` | Near and far model, footprint, materials |

In the browser:

- [ ] Walk to the building: the prompt shows its name in en, uz and ru.
- [ ] E, the mouse and the touch button open the panel.
- [ ] The button opens `/practice/react`, with React lessons only.
- [ ] A lesson link opens that lesson.
- [ ] "Back to the city" returns to `/`, the panel is closed and **the avatar can walk**.
- [ ] Signed out: the button leads to sign-in, then to `/practice/react`.
- [ ] A new learner finds only `react-first-component` open; after passing it, `react-root-render` opens.
- [ ] The network tab shows no `POST …/submissions` from the city.
- [ ] The other buildings still have their detailed and distant models.

## 8. Do not change

- `backend/`: grading, XP, unlocking, migrations and seed data. The building needs no new endpoint.
- `src/features/practice/` and `src/pages/Practice*.tsx`: import from them, do not edit them.
- The practice routes in `src/app/router.tsx` and `src/app/routes.tsx`.
- Lesson numbers and challenge codes: learners' progress is stored against them.
- Never calculate XP, completion or locks in the city, and never reset the database.

## 9. What was verified

The code in step 1 was compiled and tested in a throwaway copy of `df76382` with the new Practice code on top, using the Learning
Academy as the building: the type check passed, and a test confirmed the links, the closed panel and the restored movement input.
Step 2 (a new model), step 4 and the walk through the real 3D scene were **not** tried.
