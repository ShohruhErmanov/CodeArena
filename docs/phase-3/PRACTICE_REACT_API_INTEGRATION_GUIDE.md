# React practice: API guide

No endpoint was added for React. The three practice endpoints were extended with new values only, so HTML, CSS and
JavaScript clients keep working. Tables and JSON samples were generated on 2026-12-19 from a local API on the test database; `backend/prisma/seed-data/practice/` stays the source of truth.

Base path `/api`. Success is `{"data": …}`, failure is `{"error": {"code", "message", "details"?}}`. The session is an httpOnly
cookie. Every `POST` needs the header `x-codearena-request: 1`. `Accept-Language: en | uz | ru` selects the language of titles,
instructions, requirements, feedback and error messages; codes never change.

| Endpoint | React additions |
|---|---|
| `GET /practice/lessons` | `track` may be `"REACT"` |
| `GET /practice/challenges/:code` | `environment` may be `"REACT"`; `starterJs` and `latestSubmission.js` hold `App.jsx` |
| `POST /practice/challenges/:code/submissions` | `js` holds `App.jsx` (at most 20,000 characters) |

TypeScript types: `src/features/practice/api.ts`.

## 1. Catalogue

`GET /api/practice/lessons` returns all lessons of all topics with the caller's state. Lesson 42 for a new learner:

```json
{
  "number": 42,
  "track": "REACT",
  "title": "React and Vite",
  "summary": "What React and Vite do, the first component and how the app starts on the page.",
  "note": null,
  "status": "ACTIVE",
  "challenges": [
    {
      "code": "react-first-component",
      "title": "Your first component",
      "description": "Write the component every Vite project starts with: App.",
      "difficulty": "BEGINNER",
      "xpReward": 10,
      "estimatedMinutes": 10,
      "state": "AVAILABLE",
      "completedAt": null,
      "prerequisites": []
    },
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
  ]
}
```

`data.progress` counts all four topics together. For React alone, count the challenges of the lessons with `track === "REACT"`.

## 2. One challenge

`GET /api/practice/challenges/react-first-component`:

```json
{
  "code": "react-first-component",
  "title": "Your first component",
  "description": "Write the component every Vite project starts with: App.",
  "learningObjective": "Know that a component is a function that returns JSX, and that React shows what it returns.",
  "instructions": "React builds a page from components: functions that return JSX. Vite is the tool that starts the project and shows your changes at once. Here the editor plays the role of src/App.jsx.\n- Inside the div, add an h1 with the text Hello, React!\n- Below it, add a p that shows Built with Vite. Take the word Vite from the tool variable with curly braces: {tool}.\n- Keep \"export default\": the page shows the component you export.",
  "difficulty": "BEGINNER",
  "starterHtml": "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"UTF-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>My first React app</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <div id=\"root\"></div>\n  <script type=\"module\" src=\"App.jsx\"></script>\n</body>\n</html>\n",
  "starterCss": "body { margin: 0; padding: 20px; font-family: system-ui, sans-serif; color: #1c2333; background: #f5f7fb; line-height: 1.5; }\nh1, h2, h3 { margin: 0 0 8px; line-height: 1.25; }\nul { padding-left: 20px; }\nbutton, input, select, textarea { font: inherit; padding: 6px 12px; margin: 2px; border: 1px solid #b9c3d9; border-radius: 8px; background: #fff; }\nbutton { cursor: pointer; background: #2563eb; border-color: #2563eb; color: #fff; }\nbutton:disabled { opacity: 0.5; cursor: not-allowed; }\nnav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }\na { color: #2563eb; }\na.active, [aria-current=\"page\"], [aria-pressed=\"true\"] { font-weight: 700; outline: 2px solid #f59e0b; }\nlabel { display: block; margin: 8px 0; }\narticle, .card { padding: 12px 16px; margin: 8px 0; background: #fff; border: 1px solid #dde4f2; border-radius: 12px; }\ntable { width: 100%; border-collapse: collapse; background: #fff; }\nth, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #dde4f2; }\n.badge { padding: 2px 10px; border-radius: 999px; background: #e0e9ff; font-size: 0.85em; }\n.error, [role=\"alert\"] { color: #b91c1c; }\n.empty, .loading { color: #64748b; }\n.done { text-decoration: line-through; color: #64748b; }\n.skeleton { height: 64px; margin: 8px 0; border-radius: 12px; background: #dde4f2; }\n.dark { background: #111827; color: #f3f4f6; }\n",
  "starterJs": "// src/App.jsx\nconst tool = \"Vite\";\n\nexport default function App() {\n  return (\n    <div>\n      {/* Write the h1 and the p here */}\n    </div>\n  );\n}\n",
  "environment": "REACT",
  "xpReward": 10,
  "estimatedMinutes": 10,
  "lesson": {
    "number": 42,
    "title": "React and Vite",
    "track": "REACT"
  },
  "requirements": [
    {
      "id": "heading",
      "label": "The h1 says Hello, React!"
    },
    {
      "id": "paragraph",
      "label": "The paragraph says Built with Vite"
    },
    {
      "id": "expression",
      "label": "The word Vite comes from the tool variable"
    },
    {
      "id": "std-js-runs",
      "label": "The code runs without syntax or runtime errors"
    }
  ],
  "state": "AVAILABLE",
  "completion": null,
  "latestSubmission": null,
  "submissions": [],
  "prerequisites": []
}
```

For React, `starterHtml` and `starterCss` are the given page and are read-only in the workspace.

## 3. Submit

```http
POST /api/practice/challenges/react-first-component/submissions
Content-Type: application/json
x-codearena-request: 1

{"html": "", "css": "", "js": "export default function App() { return <h1>Hi</h1>; }"}
```

`html` and `css` are ignored for React: the server always grades against its own page. The answer to the code above:

```json
{
  "submissionId": "6a6bd146-def5-4a49-b68b-7df82608f8c0",
  "submittedAt": "2026-12-19T17:31:12.789Z",
  "passed": false,
  "passedCount": 1,
  "totalCount": 4,
  "results": [
    {
      "id": "heading",
      "label": "The h1 says Hello, React!",
      "passed": false,
      "message": "h1 should give \"Hello, React!\", but your code gave \"Hi\"."
    },
    {
      "id": "paragraph",
      "label": "The paragraph says Built with Vite",
      "passed": false,
      "message": "The page has no element that matches p"
    },
    {
      "id": "expression",
      "label": "The word Vite comes from the tool variable",
      "passed": false,
      "message": "Use curly braces in JSX to show a variable: {tool}."
    },
    {
      "id": "std-js-runs",
      "label": "The code runs without syntax or runtime errors",
      "passed": true
    }
  ],
  "xpAwarded": 0,
  "firstCompletion": false,
  "alreadyCompleted": false,
  "completion": null,
  "totalXp": 0
}
```

The first passing submission:

```json
{
  "submissionId": "ed8e540e-87d6-4527-99cc-dcd28489ac79",
  "submittedAt": "2026-12-19T17:31:15.970Z",
  "passed": true,
  "passedCount": 4,
  "totalCount": 4,
  "results": [
    {
      "id": "heading",
      "label": "The h1 says Hello, React!",
      "passed": true
    },
    {
      "id": "paragraph",
      "label": "The paragraph says Built with Vite",
      "passed": true
    },
    {
      "id": "expression",
      "label": "The word Vite comes from the tool variable",
      "passed": true
    },
    {
      "id": "std-js-runs",
      "label": "The code runs without syntax or runtime errors",
      "passed": true
    }
  ],
  "xpAwarded": 10,
  "firstCompletion": true,
  "alreadyCompleted": false,
  "completion": {
    "completedAt": "2026-12-19T17:31:15.981Z",
    "xpAwarded": 10
  },
  "totalXp": 10
}
```

Passing again gives `"firstCompletion": false` and `"xpAwarded": 0`. The last 10 submissions are in `submissions` of the
challenge, the newest one with its code and results in `latestSubmission`.

## 4. Errors

| Status | Code | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | code too long, malformed challenge code, unknown fields such as `passed` or `xpAwarded` |
| 401 | `UNAUTHENTICATED` | no session |
| 403 | `CSRF_HEADER_MISSING` | a `POST` without the header |
| 403 | `CHALLENGE_LOCKED` | the previous challenge is not completed |
| 404 | `NOT_FOUND` | no such challenge |
| 429 | rate limit | more than `PRACTICE_RATE_LIMIT` submissions per minute (default 30) |
| 503 | `RUNNER_BUSY` | the sandbox queue is full, or this learner already has a run; nothing is recorded, try again |
| 503 | `RUNNER_UNAVAILABLE` | the sandbox is off or broken; nothing is recorded |

A locked challenge:

```json
{
  "error": {
    "code": "CHALLENGE_LOCKED",
    "message": "Complete the prerequisite challenges first",
    "details": {
      "prerequisites": [
        "react-first-component"
      ]
    }
  }
}
```

A submission that tries to set its own result:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed",
    "details": [
      "property passed should not exist",
      "property xpAwarded should not exist"
    ]
  }
}
```
