# Practice API: integration guide

Audience: the developer connecting the 3D city to the HTML, CSS and JavaScript practice system. Everything
below was read from the implementation on branch `feature/frontend-practice`
(`backend/src/modules/practice`, `backend/src/common/*`, `src/features/practice/api.ts`), and the
examples are real responses from a local API on the test database (captured 2026-12-18), shortened
where marked with `…`. Nothing here describes planned behaviour unless it says **Recommendation**.

Updated 2026-12-19 for JavaScript practice (lessons 24–41), read from the same files on branch
`feat/assessment-authoring`: the `environment`, `starterJs` and `js` fields, the optional `js` in a submission, and the
runner errors. The example responses are still the 2026-12-18 captures, taken before JavaScript existed.

Related: [PRACTICE_3D_MAPPING_GUIDE.md](PRACTICE_3D_MAPPING_GUIDE.md) (which building shows what),
[PRACTICE_RELEASE_READINESS.md](PRACTICE_RELEASE_READINESS.md) (release state). The curriculum and grading design is
in the code: content in `backend/prisma/seed-data/practice/`, grading in `backend/src/modules/practice/domain/`
(HTML and CSS) and `backend/src/modules/practice/javascript/` (JavaScript).

## 1. The short version

| Need | Call |
|---|---|
| Every lesson and challenge, with the user's state and progress | `GET /api/practice/lessons` |
| One challenge (instructions, starter code, requirement labels, last submission) | `GET /api/practice/challenges/:code` |
| Submit a solution | `POST /api/practice/challenges/:code/submissions` (the existing Practice page does this; the 3D city should not) |
| The user's total XP | `GET /api/developer/profile` → `xp` (also `progress.xpEarned` from practice only) |
| Who is signed in (or `null`) | `GET /api/auth/session` |

There is no separate "start a challenge" endpoint: opening a challenge is `GET
/api/practice/challenges/:code`, and nothing is recorded until a submission is made.

From the frontend, always go through the existing client: `practiceApi` in
`src/features/practice/api.ts` (built on `src/lib/api/client.ts`). It already sends the cookie,
the CSRF header, `Accept-Language`, unwraps `{ data }` and turns errors into `ApiRequestError`.

```ts
import { practiceApi, type Catalog, type ChallengeDetail } from "@/features/practice/api";

const catalog: Catalog = await practiceApi.catalog();            // GET /api/practice/lessons
const detail: ChallengeDetail = await practiceApi.challenge(code); // GET /api/practice/challenges/:code
```

## 2. Conventions that apply to every endpoint

**Base path.** The NestJS app uses the global prefix `api` (`backend/src/main.ts`). In development
Vite proxies `/api` to `http://127.0.0.1:3000` (`vite.config.ts`); in production the API must be
served on the same origin under `/api`, because the session cookie has `path: "/api"`.

**Envelope.** Every success is `{ "data": … }` (`EnvelopeInterceptor`). Every error is
`{ "error": { "code", "message", "details"? } }` (`ApiExceptionFilter`). Branch on `code`, never on
`message`: the message is translated, the code is not.

**Authentication.** Every practice endpoint requires a signed-in user. The global `SessionGuard`
reads the httpOnly cookie `ca_session` (`sameSite: lax`, `secure` in production, `path: /api`).
JavaScript cannot read the cookie; `fetch` sends it automatically with `credentials: "same-origin"`.
There is no bearer token. All roles may use practice; `ADMIN` and `SUPER_ADMIN` may also open and
submit locked challenges (`canBypassLocks`), and the catalogue tells you so with `authorAccess: true`.

**CSRF.** `POST`, `PUT`, `PATCH` and `DELETE` must send `X-CodeArena-Request: 1` (`CsrfGuard`);
otherwise `403 CSRF_HEADER_MISSING`. `GET` does not need it.

**Validation.** The global `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted`: any field the
DTO does not declare is rejected with `400 VALIDATION_FAILED` before anything is written. A client
can never send XP, state, results or completion.

**Language.** Send `Accept-Language: en | uz | ru` (q-values are honoured, anything else falls back
to `en`). Translated: lesson and challenge titles, descriptions, objectives, instructions,
requirement labels, feedback messages and error messages. Never translated: `code`, `number`,
`track`, `state`, `difficulty`, requirement `id`, error `code`, timestamps, numbers. Stored data
(submissions, results) stays English; only the response is localized, and grading is identical in
every language.

**Rate limits.** Global: 300 requests per minute per client. Submissions: 30 per minute
(`PRACTICE_RATE_LIMIT`, optional env override). Exceeding either gives `429 RATE_LIMITED`.

**Content type.** JSON only. Request bodies need `Content-Type: application/json`.

## 3. Endpoints

### 3.1 `GET /api/practice/lessons`: curriculum, states and progress

| | |
|---|---|
| Auth | Session cookie required |
| Headers | `Accept-Language` (optional) |
| Params | none |
| Query | none (no pagination: the whole curriculum, 41 lessons / 99 challenges; 23 / 50 on 2026-12-18) |

Lessons come in `number` order, challenges in display order (`sortOrder`). Only active challenges
are listed. Lessons without challenges are included (`PLACEHOLDER`, `UNSUPPORTED`).

```http
GET /api/practice/lessons HTTP/1.1
Cookie: ca_session=…
Accept-Language: en
```

```json
{
  "data": {
    "authorAccess": false,
    "progress": { "total": 50, "completed": 2, "available": 2, "xpEarned": 20, "xpAvailable": 1505 },
    "lessons": [
      {
        "number": 1,
        "track": "HTML",
        "title": "Introduction to Frontend Development",
        "summary": "What a web page is made of: the HTML document, the browser and your first tags.",
        "note": null,
        "status": "ACTIVE",
        "challenges": [
          {
            "code": "html-first-document",
            "title": "Your first HTML document",
            "description": "Write a complete, valid HTML document from an empty editor.",
            "difficulty": "BEGINNER",
            "xpReward": 10,
            "estimatedMinutes": 5,
            "state": "COMPLETED",
            "completedAt": "2026-12-17T12:53:51.424Z",
            "prerequisites": []
          },
          {
            "code": "html-headings-hierarchy",
            "title": "Headings and paragraphs",
            "…": "…",
            "state": "COMPLETED",
            "prerequisites": [{ "code": "html-first-document", "title": "Your first HTML document", "completed": true }]
          }
        ]
      },
      {
        "number": 12,
        "track": "GIT",
        "title": "Git and Project History",
        "summary": "Recording project history with Git.",
        "note": "Git practice needs a terminal or a repository sandbox, which CodeArena does not have yet. …",
        "status": "UNSUPPORTED",
        "challenges": []
      },
      {
        "number": 13,
        "track": null,
        "title": null,
        "summary": "Placeholder: the title and content of lesson 13 have not been provided.",
        "note": "Lesson 13 is reserved. …",
        "status": "PLACEHOLDER",
        "challenges": []
      }
    ]
  }
}
```

A locked challenge, as it appears inside `challenges`:

```json
{
  "code": "html-images",
  "title": "Image gallery with captions",
  "description": "Show three images with alternative text and captions.",
  "difficulty": "EASY",
  "xpReward": 20,
  "estimatedMinutes": 10,
  "state": "LOCKED",
  "completedAt": null,
  "prerequisites": [{ "code": "html-links", "title": "Links: in-page, external and email", "completed": false }]
}
```

Field notes:

- The example above was captured before JavaScript practice: today `progress.total` is 99 and `xpAvailable` 2905,
  and lessons 24–41 (`track: "JAVASCRIPT"`) follow lesson 23 in the list.
- `progress.total`: active challenges; `available`: challenges in state `AVAILABLE` (not counting
  completed); `xpEarned`: XP from practice completions only; `xpAvailable`: sum of all rewards.
- `state` is computed per request: `COMPLETED` if the user has a completion row, else `AVAILABLE`
  if every prerequisite is completed, else `LOCKED`. Administrators still see `LOCKED` (with
  `authorAccess: true`); they can open those challenges anyway.
- Lesson `title` is `null` only for lesson 13. `track` is `null` only for lesson 13.

Errors: `401 UNAUTHENTICATED`, `429 RATE_LIMITED`, `500 INTERNAL_ERROR`.

### 3.2 `GET /api/practice/challenges/:code`: open one challenge

| | |
|---|---|
| Auth | Session cookie required |
| Headers | `Accept-Language` (optional) |
| Path param | `code`: must match `^[a-z0-9-]{3,80}$` |

Returns the challenge only if it exists, is active, its lesson is `ACTIVE`, and it is unlocked for
the caller (or the caller is an administrator). The hidden validation rules (`checks`) are never
returned: only their public `id` + `label` as `requirements`.

```http
GET /api/practice/challenges/html-text-formatting HTTP/1.1
Cookie: ca_session=…
Accept-Language: uz
```

```json
{
  "data": {
    "code": "html-text-formatting",
    "title": "Muhim soʻzlarni ajratib koʻrsating",
    "description": "Muhim va urgʻuli soʻzlarni toʻgʻri matn darajasidagi elementlar bilan belgilang.",
    "learningObjective": "<strong> (muhimlik) va <em> (urgʻu) farqini biling hamda mavzularni <hr> bilan ajrating.",
    "instructions": "Dasturlashni oʻrganish haqida ikkita qisqa paragraf yozing.\n- Bitta paragrafda muhim ibora…",
    "difficulty": "BEGINNER",
    "starterHtml": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF…",
    "starterCss": "",
    "xpReward": 10,
    "estimatedMinutes": 5,
    "lesson": { "number": 1, "title": "Frontend dasturlashga kirish", "track": "HTML" },
    "requirements": [
      { "id": "two-p", "label": "Kamida ikkita paragraf" },
      { "id": "strong", "label": "Paragrafda <strong> matn bor" },
      "…"
    ],
    "state": "AVAILABLE",
    "completion": null,
    "latestSubmission": null,
    "submissions": [],
    "prerequisites": [{ "code": "html-first-document", "title": "Birinchi HTML hujjatingiz" }]
  }
}
```

Field notes:

- The example above was captured before JavaScript practice. Today every challenge detail also has
  `starterJs` (`""` for HTML and CSS challenges) and `environment`, and `latestSubmission` also has `js`.
- `environment` says which workspace the challenge needs: `HTML_CSS` (HTML and CSS editors, graded statically),
  `JS_CONSOLE` (a JavaScript challenge with no page of its own: `starterHtml` is empty) or `JS_DOM` (JavaScript that
  works on the page given in `starterHtml`).
- `instructions` is plain text; lines starting with `- ` are bullet items. Render as text, never as
  HTML (it contains literal tags such as `<strong>`).
- `completion` is `{ completedAt, xpAwarded }` once the user has passed, otherwise `null`.
- `latestSubmission` is the newest submission with its `html`, `css` and localized `results`
  (`{ id, label, passed, message? }[]`), or `null`. `submissions` lists up to the 10 newest
  (`{ id, passed, passedCount, totalCount, createdAt }`), newest first. There is no separate
  history endpoint.

Errors:

| Status | `code` | When | Example body |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | `code` does not match the pattern | `{"error":{"code":"VALIDATION_FAILED","message":"Request validation failed","details":["code must be a challenge code"]}}` |
| 401 | `UNAUTHENTICATED` | no or expired session | `{"error":{"code":"UNAUTHENTICATED","message":"Sign in to continue"}}` |
| 403 | `CHALLENGE_LOCKED` | prerequisites not completed (non-admin) | `{"error":{"code":"CHALLENGE_LOCKED","message":"Сначала выполните предыдущие задания","details":{"prerequisites":["html-links"]}}}` (with `Accept-Language: ru`) |
| 404 | `NOT_FOUND` | unknown, inactive, or in a non-`ACTIVE` lesson | `{"error":{"code":"NOT_FOUND","message":"Challenge not found"}}` |

`details.prerequisites` of `CHALLENGE_LOCKED` lists the codes of **all** prerequisites of the
challenge (not only the missing ones). Use the catalogue's `prerequisites[].completed` to tell which
are missing.

### 3.3 `POST /api/practice/challenges/:code/submissions`: submit a solution

The Practice page already implements this; the 3D city should send the learner to that page rather
than submit code itself (see the mapping guide). Documented for completeness.

| | |
|---|---|
| Auth | Session cookie required |
| Headers | `Content-Type: application/json`, `X-CodeArena-Request: 1`, `Accept-Language` (optional) |
| Path param | `code` as above |
| Body | `{ "html": string, "css": string, "js"?: string }`: each at most 20 000 characters, no U+0000, no other fields |
| Status | `200` for every evaluated submission, passed or not |
| Rate limit | 30 per minute |

```http
POST /api/practice/challenges/html-first-document/submissions HTTP/1.1
Cookie: ca_session=…
Content-Type: application/json
X-CodeArena-Request: 1
Accept-Language: en

{ "html": "<h1>Hi</h1>", "css": "" }
```

JavaScript challenges (track `JAVASCRIPT`): send the code as `js`; `html` and `css` are still required by the DTO
but ignored, because the page is the challenge's own, and they are stored empty. The code runs in the Docker
`CodeRunner` sandbox and is graded from its report. A non-empty `js` for an HTML or CSS challenge is refused with
`400 VALIDATION_FAILED` ("This challenge takes HTML and CSS only"). Production forces `CODE_RUNNER=disabled`
(`backend/src/config/env.ts`), so there JavaScript submissions answer `503 RUNNER_UNAVAILABLE` until an isolated
runner host exists. When the sandbox does not run the code, nothing is recorded.

Response (shape from `PracticeService.submit`; `results` computed with the real validator for this
input; `submissionId` and `submittedAt` are illustrative):

```json
{
  "data": {
    "submissionId": "3f0c…",
    "submittedAt": "2026-12-18T09:30:00.000Z",
    "passed": false,
    "passedCount": 4,
    "totalCount": 9,
    "results": [
      { "id": "doctype", "label": "The document starts with <!DOCTYPE html>", "passed": false, "message": "Put <!DOCTYPE html> on the very first line." },
      { "id": "html-lang", "label": "The <html> element has a lang attribute", "passed": false, "message": "Write <html lang=\"en\"> (or your language code)." },
      { "id": "charset", "label": "<head> declares the UTF-8 character set", "passed": false, "message": "Add <meta charset=\"UTF-8\"> inside <head>." },
      { "id": "title", "…": "…", "passed": false },
      { "id": "h1", "label": "The body has an <h1> heading with text", "passed": true },
      { "id": "paragraph", "…": "…", "passed": false },
      { "id": "std-html-structure", "…": "…", "passed": true },
      { "id": "std-css-syntax", "…": "…", "passed": true },
      { "id": "std-html-css-only", "…": "…", "passed": true }
    ],
    "xpAwarded": 0,
    "firstCompletion": false,
    "alreadyCompleted": false,
    "completion": null,
    "totalXp": 0
  }
}
```

The three outcomes a client must distinguish:

| Situation | `passed` | `xpAwarded` | `firstCompletion` | `alreadyCompleted` |
|---|---|---|---|---|
| Some requirement failed | `false` | `0` | `false` | `false` |
| First passing submission | `true` | the challenge's `xpReward` | `true` | `false` |
| Passing again later | `true` | `0` | `false` | `true` |

`totalXp` is the user's total XP after the submission (from `developer_profiles.xp`). `completion`
is the (first) completion, if any; a failing submission after a completion keeps it.

How the server guarantees "XP once": the submission, the completion (`INSERT … ON CONFLICT DO
NOTHING` on `(user_id, challenge_id)`), the XP ledger row (unique idempotency key
`PRACTICE_CHALLENGE:<challengeId>:<userId>`), the profile XP increment and an audit row are written
in one transaction. Integration tests cover repeated and 8 concurrent passing submissions.

Errors: everything from 3.2, plus `403 CSRF_HEADER_MISSING` (no header),
`400 VALIDATION_FAILED` (missing/oversized/NUL fields, or unknown fields such as
`"property xp should not exist"`), `429 RATE_LIMITED`, `409 CONFLICT` (ledger and completions
disagree: never expected; the transaction is rolled back). JavaScript challenges only: `503 RUNNER_UNAVAILABLE`
(the runner is disabled or did not produce a report) and `503 RUNNER_BUSY` (`details.reason` is `owner-busy` while
the user's previous run is still going, otherwise `queue-full`).

### 3.4 Supporting endpoints (not part of the practice module)

| Endpoint | Auth | Use |
|---|---|---|
| `GET /api/auth/session` | public, never 401 | `null` for visitors, otherwise `{ id, email, role, createdAt, profile: { id, displayName, avatar, rank } }`. The frontend already loads it into `useSessionStore` at start-up. |
| `GET /api/developer/profile` | session | `{ id, displayName, headline, avatar, rank, xp, rep, role, memberSince }`: `xp` is the user's total XP. |

## 4. TypeScript types

These are the frontend types in `src/features/practice/api.ts`; they match the service output
exactly. Import them instead of redefining them.

```ts
export type Difficulty = "BEGINNER" | "EASY" | "INTERMEDIATE" | "ADVANCED";
export type ChallengeState = "LOCKED" | "AVAILABLE" | "COMPLETED";
export type PracticeTrack = "HTML" | "CSS" | "GIT" | "JAVASCRIPT";
/** How a solution runs: a static page, JavaScript with a console, or JavaScript on a given page. */
export type ChallengeEnvironment = "HTML_CSS" | "JS_CONSOLE" | "JS_DOM";
export type LessonStatus = "ACTIVE" | "PLACEHOLDER" | "UNSUPPORTED";

export interface CatalogChallenge {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  xpReward: number;
  estimatedMinutes: number;
  state: ChallengeState;
  completedAt: string | null;
  prerequisites: Array<{ code: string; title: string; completed: boolean }>;
}

export interface CatalogLesson {
  number: number;
  track: PracticeTrack | null;
  title: string | null;
  summary: string | null; // always a string from the server today
  status: LessonStatus;
  note: string | null;
  challenges: CatalogChallenge[];
}

export interface Catalog {
  authorAccess: boolean;
  progress: { total: number; completed: number; available: number; xpEarned: number; xpAvailable: number };
  lessons: CatalogLesson[];
}

export interface CheckResult { id: string; label: string; passed: boolean; message?: string }
export interface SubmissionSummary { id: string; passed: boolean; passedCount: number; totalCount: number; createdAt: string }
export interface Completion { completedAt: string; xpAwarded: number }

export interface ChallengeDetail {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  learningObjective: string;
  instructions: string;
  starterHtml: string;
  starterCss: string;
  starterJs: string;
  environment: ChallengeEnvironment;
  xpReward: number;
  estimatedMinutes: number;
  lesson: { number: number; title: string | null; track: PracticeTrack | null };
  requirements: Array<{ id: string; label: string }>;
  state: ChallengeState;
  completion: Completion | null;
  latestSubmission: (SubmissionSummary & { html: string; css: string; js: string; results: CheckResult[] }) | null;
  submissions: SubmissionSummary[];
  prerequisites: Array<{ code: string; title: string }>;
}

export interface SubmissionOutcome {
  submissionId: string;
  submittedAt: string;
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: CheckResult[];
  xpAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
  completion: Completion | null;
  totalXp: number | null;
}

// Errors (src/lib/api/client.ts)
class ApiRequestError extends Error { status: number; code: string; details?: unknown }
// code: "UNAUTHENTICATED" | "CHALLENGE_LOCKED" | "NOT_FOUND" | "VALIDATION_FAILED" | "CSRF_HEADER_MISSING"
//     | "RATE_LIMITED" | "CONFLICT" | "RUNNER_UNAVAILABLE" | "RUNNER_BUSY" (JavaScript submissions only)
//     | "INTERNAL_ERROR" | "NETWORK_ERROR" (client-side, status 0) | "BAD_RESPONSE"
```

## 5. Answers to the integration questions

1. **Available lessons:** `GET /api/practice/lessons` (`practiceApi.catalog()`); one call gives
   every lesson, challenge and state.
2. **Which lesson a building shows:** by lesson `number` (unique, stable; the seed upserts by it).
   Lessons have no string code today. See the mapping guide.
3. **Which challenge an object shows:** by challenge `code` (unique, kebab-case, never renamed once
   published: progress refers to it).
4. **Challenge details:** `GET /api/practice/challenges/:code`, or simply open the page
   `/practice/frontend/:code`, which loads them.
5. **Starting a challenge:** navigate to `/practice/frontend/:code`. Opening records nothing.
6. **Submission:** done by the Practice page (`POST …/submissions`). The 3D city never submits.
7. **Completion status:** `state` / `completedAt` in the catalogue; `completion` in the detail.
8. **XP:** per challenge `xpReward`; practice total `progress.xpEarned`; overall
   `GET /api/developer/profile` → `xp`. Read-only for clients.
9. **Locked vs unlocked:** `state` (`LOCKED` / `AVAILABLE` / `COMPLETED`) plus `prerequisites[]`
   with `completed` flags; opening a locked one gives `403 CHALLENGE_LOCKED`.
10. **Authentication:** httpOnly `ca_session` cookie; use `useSessionStore` (`status`) on the client;
    `401 UNAUTHENTICATED` when missing.
11. **Errors:** `{ error: { code, message, details? } }`; branch on `code`; show `message` (already
    localized) or use `describeApiError(error)`.
12. **Localization:** `Accept-Language` from the app's language store (the shared client does it);
    refetch after a language change to get new titles (identifiers never change).
