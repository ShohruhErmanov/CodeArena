# Projects security review (Slice 3.1)

Scope: the `projects` module (owner, mentor and portfolio controllers), migration `20261213210000_slice31_projects`, and the new web pages. Each control below names the test that proves it. The [SECURITY_REVIEW.md](SECURITY_REVIEW.md) findings from earlier slices still apply.

## Controls

| Threat | Control | Proven by |
|---|---|---|
| **IDOR** (read or change another developer's project) | Every owner query filters by `owner_id` from the session. Mutations lock with `SELECT … WHERE id = $1 AND owner_id = $2 FOR UPDATE` (parameterised). Misses are 404, the same as a missing id. | integration "ownership (IDOR)": 7 endpoints, database row unchanged; unit "answers 404 … and scopes the row lock by owner"; browser check (a mentor got 404 on a developer's project) |
| **Mass assignment** (owner, status, verification, XP, REP, rank) | DTO whitelist with `forbidNonWhitelisted`: unknown fields are 400, never ignored. The owner, status, revision and dates are set only by the server. | unit "rejects server-controlled fields"; integration with `ownerId`, `status`, `verified`, `xp` |
| **Self-review** | The queue excludes the reviewer's own projects. Detail and decision return 403 `SELF_REVIEW_FORBIDDEN` for the owner whatever their role (including SUPER_ADMIN). | unit for MENTOR, ADMIN and SUPER_ADMIN; integration (queue hides it, detail and review refused, another mentor sees it) |
| **Duplicate or concurrent decisions** | Project row lock, then a conditional `updateMany … WHERE status = 'PENDING_REVIEW'`, plus a unique `project_reviews.submission_id`. The loser gets 409 `ALREADY_DECIDED`. | integration: two mentors at once yield exactly one review row; unit: count 0 writes nothing |
| **Duplicate or concurrent submissions** | Row lock, an eligibility check, and the partial unique index `project_submissions_one_pending`. P2002 maps to 409 `SUBMISSION_PENDING`. | integration: three simultaneous submits give one 201 and two 409s with one row; a raw SQL insert is refused by the index |
| **Decision on a withdrawn or archived submission** | Archive and withdraw move it out of PENDING_REVIEW in the same transaction, so a later decision is 409. | integration "archiving withdraws a pending submission…" |
| **Tampering with history** | Triggers make `project_reviews` and `project_events` append-only. `guard_project_submission()` refuses DELETE, any change after a decision, and any change to the snapshot, number, revision, project or submitter. CHECK constraints tie `decided_at` to the status and require feedback unless approved. | integration "database history protection" (5 refused statements) |
| **Stored XSS** | Text is plain and React escapes it. Nothing uses `dangerouslySetInnerHTML`. Control characters are refused. Title and summary are single-line. | browser check (a `<script>` in the description rendered as text, no script element); DTO tests |
| **Unsafe links** (`javascript:`, `data:`, `file:`, `http:`, credentials, internal hosts) | The server accepts https only, with no user info, IP address, `localhost`, `.local` or single-label host, and at most 500 characters. The client renders an anchor only for https (`SafeLink`), with `rel="noopener noreferrer nofollow ugc"` and `target="_blank"`. | 19 URL cases in unit tests; integration (5 unsafe links refused); frontend `SafeLink` test; browser check (the API refused a `javascript:` link sent directly) |
| **SSRF** | The server never fetches, previews or crawls submitted links, and never runs project code. | code review: no HTTP client in the module |
| **Enumeration through the portfolio** | One 404 body for a malformed or unknown name, a suspended account, a developer with no public project, and a private, draft or archived project id. The name pattern is checked before any query. | integration "is the same 404…"; unit "PortfolioService privacy" |
| **Data exposure on the portfolio** | The public projection lists its fields explicitly: no user ids, email, XP, REP, revision, submissions, feedback or reviewer names. | unit key-set assertions; integration scan of the response for the email, user id, private and draft ids, `revision`, `submission`, `ownerId`, `xp` |
| **Data exposure to mentors** | Mentors get the developer's display name and rank title only, never email or ids. | integration (no email in the detail) |
| **CSRF** | The global `X-CodeArena-Request` guard applies to every mutation. | integration (403 without the header) |
| **Abuse and volume** | `PROJECT_RATE_LIMIT` 30/min on mutations, `PROJECT_REVIEW_RATE_LIMIT` 30/min, `PORTFOLIO_RATE_LIMIT` 60/min, the global 300/min. Caps: 100 projects per developer, 50 submissions per project, 12 technologies, 8 skills, 5000-character description, page sizes ≤ 50 (≤ 24 public). | unit project limit; DTO length tests; integration `pageSize=500` is 400 |
| **Privilege via verification** | A decision changes no XP, REP, skill level, rank or balance. A linked skill is a claim and verifies nothing. | integration "grants nothing"; unit (no writes outside projects, events and audit) |
| **Audit** | Every mutation writes `audit_logs` in its own transaction, with metadata (ids, revision, field names) and never the project text. | integration "writes history and audit entries" |

## Residual risks

| Risk | Rating | Notes / next step |
|---|---|---|
| Mentors open links that developers supply | Medium | The links are https and marked `nofollow ugc`, and the review page warns mentors to treat them as unknown links. Look-alike (punycode) hosts are allowed. A link-reputation check, or showing the punycode host, would help. |
| No moderation of public portfolio text or links | Medium | Public content cannot be reported or hidden by an admin yet. Before a public launch, add an admin hide action and a report button. |
| Search treats `%` and `_` as wildcards | Low | Prisma `contains` passes them to `ILIKE`. The search is scoped to the caller's own projects, so it can only over-match their own data. |
| Owner read endpoints have only the global 300/min limit | Low | They are session-scoped and paginated. |
| Display names already leak existence at registration (`DISPLAY_NAME_TAKEN`) | Low | Pre-existing; the portfolio does not add a new oracle. |
| The database owner role can bypass row triggers (`TRUNCATE`, `ALTER TABLE … DISABLE TRIGGER`) | Low | Pre-existing (S-series). Run the API as a non-owner role in production. |
| Rate limits key on client IP | Low | Pre-existing; set `TRUST_PROXY` behind a reverse proxy. |

No dependency was added in this slice.
