# Projects API (Slice 3.1)

Base path `/api`. The conventions in [API_REFERENCE.md](API_REFERENCE.md#conventions) apply: `{ data, meta? }` envelopes, `X-CodeArena-Request: 1` on every mutation, unknown body fields rejected with 400, and the session cookie as the only source of "me". OpenAPI covers every route at `/api/docs` when `API_DOCS=true`.

Owner routes take the project from the URL and the owner from the session. Another developer's project is always **404**, never 403, so ids cannot be probed.

## Developer: `/projects`

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/projects/technologies` | 200 `[{ code, name }]` (public) | |
| GET | `/projects/summary` | 200 `{ total, drafts, published, archived, pendingReview, verified, recentActivity[8] }` | |
| GET | `/projects?status&search&page&pageSize` | 200 page of owner views (`pageSize` 1–50, default 12; `search` ≤ 100, matches title or summary) | 400 |
| POST | `/projects` | 201 owner view, status DRAFT | 400 `VALIDATION_FAILED` (with `details`), 409 `PROJECT_LIMIT_REACHED` |
| GET | `/projects/:id` | 200 owner view | 400 (not a UUID), 404 |
| PATCH | `/projects/:id` | 200 owner view | 400, 404, 409 `PROJECT_UNDER_REVIEW` / `CONCURRENT_UPDATE`, 422 `NOT_ELIGIBLE` (archived) |
| POST | `/projects/:id/publish` | 200 | 404, 422 `NOT_ELIGIBLE` |
| POST | `/projects/:id/archive` | 200 (withdraws an open submission) | 404, 422 |
| POST | `/projects/:id/restore` | 200 | 404, 422 |
| POST | `/projects/:id/submit` | 201 `{ id, number, status, submittedAt }` | 404, 409 `SUBMISSION_PENDING` / `ALREADY_VERIFIED`, 422 `NOT_ELIGIBLE` |
| POST | `/projects/:id/submissions/:sid/withdrawal` | 200 `{ id, status: "WITHDRAWN" }` | 404, 409 `ALREADY_DECIDED` |
| GET | `/projects/:id/submissions` | 200 `[{ id, number, revision, status, snapshot, submittedAt, decidedAt, review }]`, newest first | 404 |
| GET | `/projects/:id/history?page&pageSize` | 200 page of `{ id, eventType, note, submissionId, createdAt, actor }` | 404 |

**Create body:** `{ title, shortDescription, description, category?, technologies: string[], skills: string[], repositoryUrl?, demoUrl?, visibility? }`. For links, `""` and `null` both mean none.

**Update body:** any subset of the create fields, plus an optional `revision` (the version you loaded). A body that changes nothing returns the project unchanged and writes nothing.

Fields the server owns are rejected: `ownerId`, `status`, `revision` on create, `publishedAt`, verification fields, XP, REP and rank.

**Owner view:** `{ id, title, shortDescription, description, category, status, visibility, repositoryUrl, demoUrl, revision, createdAt, updatedAt, publishedAt, archivedAt, technologies[{code,name}], skills[{code,name}], verification { state, verifiedAt, canSubmit, submitBlockedReason }, latestSubmission, submissionCount }`.

**Review in submissions:** `{ decision, feedback, criteria[{ criterion, rating, note? }], createdAt, reviewer }`. `reviewer` is the mentor's display name.

## Mentor: `/mentor/project-submissions` (MENTOR, ADMIN; SUPER_ADMIN passes)

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/mentor/project-submissions?status&page&pageSize` | 200 page, oldest first, excluding the caller's own projects (`status` default PENDING_REVIEW, `pageSize` ≤ 50) | 403 for other roles |
| GET | `/mentor/project-submissions/:id` | 200 `{ id, number, status, submittedAt, decidedAt, snapshot, developer { displayName, rank }, criteria[{code,name}], history[] }` | 403 `SELF_REVIEW_FORBIDDEN`, 404 |
| POST | `/mentor/project-submissions/:id/review` | 200 `{ id, status, decision }` | 400 `VALIDATION_FAILED` (incomplete review), 403 `SELF_REVIEW_FORBIDDEN`, 404, 409 `ALREADY_DECIDED` |

**Review body:**

```json
{
  "decision": "CHANGES_REQUESTED",
  "feedback": "Add setup steps to the README, then submit again.",
  "criteria": [
    { "criterion": "COMPLETENESS", "rating": "MEETS" },
    { "criterion": "CODE_ORGANIZATION", "rating": "PARTIALLY_MEETS" },
    { "criterion": "SKILL_RELEVANCE", "rating": "MEETS" },
    { "criterion": "DOCUMENTATION", "rating": "DOES_NOT_MEET", "note": "No setup section." },
    { "criterion": "FUNCTIONALITY", "rating": "NOT_ASSESSED" },
    { "criterion": "PRESENTATION", "rating": "MEETS" }
  ]
}
```

All six criteria are required, once each. Feedback of 10–4000 characters is required unless the decision is `APPROVED`. An approval cannot contain `DOES_NOT_MEET`. Developer contact details are never returned.

## Public: `/portfolio`

| Method | Path | Success |
|---|---|---|
| GET | `/portfolio/:name` | 200 `{ displayName, headline, avatar, rank { code, level, title }, publicProjects }` |
| GET | `/portfolio/:name/projects?page&pageSize` | 200 page of public views (`pageSize` ≤ 24) |
| GET | `/portfolio/:name/projects/:projectId` | 200 public view |

The name is matched case-insensitively. **Public view:** `{ id, title, shortDescription, description, category, repositoryUrl, demoUrl, publishedAt, technologies, skills, verified, verifiedAt }`.

Every miss is the same 404 `NOT_FOUND`: an unknown or malformed name, a suspended account, no public project, or a private, draft or archived project.

## Rate limits

| Env var | Default | Applies to |
|---|---|---|
| `PROJECT_RATE_LIMIT` | 30/min | every project mutation (create, edit, transitions, submit, withdraw) |
| `PROJECT_REVIEW_RATE_LIMIT` | 30/min | review decisions |
| `PORTFOLIO_RATE_LIMIT` | 60/min | public portfolio reads |

The global 300/min limit applies on top. Excess requests get 429 `RATE_LIMITED`.

## Error codes added in this slice

`PROJECT_UNDER_REVIEW`, `SUBMISSION_PENDING`, `ALREADY_VERIFIED` and `PROJECT_LIMIT_REACHED`. Existing codes reused: `NOT_FOUND`, `NOT_ELIGIBLE`, `CONCURRENT_UPDATE`, `ALREADY_DECIDED`, `SELF_REVIEW_FORBIDDEN`, `VALIDATION_FAILED`.
