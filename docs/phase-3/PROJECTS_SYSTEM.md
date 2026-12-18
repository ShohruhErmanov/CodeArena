# Projects system (Phase 3, Slice 3.1)

Developers describe what they have built, publish it, link it to the skills it shows, and ask a mentor to verify it. A public portfolio shows published projects to anyone. The server owns every rule; the client sends content and asks for transitions.

Related: [PROJECTS_API.md](PROJECTS_API.md) · [PROJECTS_SECURITY_REVIEW.md](PROJECTS_SECURITY_REVIEW.md) · [PROJECTS_TEST_REPORT.md](PROJECTS_TEST_REPORT.md) · [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md#migration-20261213210000_slice31_projects)

## What a project is

| Field | Rules |
|---|---|
| Title | 3–100 characters, one line |
| Summary (`shortDescription`) | 10–200 characters, one line |
| Description | 30–5000 characters, plain text (line breaks kept, CRLF stored as LF) |
| Category | Optional: web app, mobile app, backend/API, library, CLI tool, game, data/AI, DevOps, other |
| Technologies | 1–12, chosen from the seeded catalogue (62 entries in `backend/prisma/seed-data/technologies.ts`). Spelling is normalised (`Node.js` → `nodejs`, `C#` → `csharp`, `TS` → `typescript`). Unknown or retired codes are refused. |
| Skills it shows | 1–8 existing, active skills. A link is a claim only. It never verifies a skill or changes a level. |
| Repository and demo links | Optional, https only, at most 500 characters, no user name or password, no IP address, `localhost`, `.local` or single-label host. The server never opens them. |
| Visibility | `PRIVATE` (default) or `PUBLIC`. Only `PUBLIC` + `PUBLISHED` projects ever appear on the portfolio. |

Text is stored and returned as typed. React escapes it on render, and nothing is rendered as HTML. Control characters are refused.

**Media is not included.** There is no upload or storage system yet, so projects have no screenshots or images. The UI draws a generated cover from the project id, and never presents it as a photo of the project.

## Lifecycle

```
          publish            archive
 DRAFT ───────────► PUBLISHED ───────► ARCHIVED
   │                    ▲                 │
   └──── archive ───────┼─────────────────┤
                        └──── restore ────┘   (back to PUBLISHED if it was ever published, else DRAFT)
```

- **Edits** are refused while archived (422 `NOT_ELIGIBLE`) and while a submission waits for review (409 `PROJECT_UNDER_REVIEW`). Each content edit increments `revision`. A visibility-only change is allowed in any status and does not change the revision (an archived project is never public either way; the web form locks it while archived).
- **Optimistic concurrency:** an edit may include the `revision` the client loaded; a stale one gets 409 `CONCURRENT_UPDATE`. The web form always sends it.
- **Archiving** a project with a pending submission withdraws that submission in the same transaction.
- **Limits:** 100 projects per developer, 50 submissions per project (409 `PROJECT_LIMIT_REACHED` / 422 `NOT_ELIGIBLE`).

## Verification

A submission freezes a **snapshot** of the project (title, summary, description, category, links, technologies and skills) at the current revision. Mentors review the snapshot, never the live project, so later edits cannot change what was reviewed. The database refuses to change a snapshot or delete a submission.

| Rule | Result |
|---|---|
| Project must be PUBLISHED | otherwise 422 `NOT_ELIGIBLE` |
| One open submission per project | 409 `SUBMISSION_PENDING` (also enforced by a partial unique index) |
| Current revision already verified | 409 `ALREADY_VERIFIED` |
| After *changes requested* | the project must be edited (new revision) before resubmitting |
| After *withdrawn* | may resubmit as it is |
| After *rejected* | final for this project |

The developer can withdraw an open submission.

**Verification state** shown to the owner, derived from the submissions and the current revision:

| State | Meaning |
|---|---|
| NOT_SUBMITTED | never submitted |
| PENDING_REVIEW | a submission is open |
| VERIFIED | the current revision was approved |
| OUTDATED | an earlier revision was approved; the project changed since |
| CHANGES_REQUESTED / REJECTED / WITHDRAWN | the latest submission's outcome |

The public "Mentor verified" mark shows only for VERIFIED.

### Mentor review

Mentors and admins (SUPER_ADMIN passes every role check) see a queue, oldest first, that never includes their own projects. Opening or deciding one's own submission returns 403 `SELF_REVIEW_FORBIDDEN`, whatever the role.

A review is structured:

- **Decision:** `APPROVED` (verify), `CHANGES_REQUESTED`, or `REJECTED` (final).
- **Criteria**, each rated exactly once as MEETS, PARTIALLY_MEETS, DOES_NOT_MEET or NOT_ASSESSED, with an optional note of up to 300 characters:
  - project completeness;
  - code organisation evidence;
  - skill relevance;
  - documentation quality;
  - practical functionality evidence;
  - overall presentation.
- **Feedback:** required (10–4000 characters) unless approving. An approval cannot rate any criterion DOES_NOT_MEET.

The web page asks for confirmation before sending, because decisions are permanent. One decision per submission: the project row is locked `FOR UPDATE`, the submission moves out of PENDING_REVIEW with a conditional update, and a unique `submission_id` on reviews backs it up. The loser of a race gets 409 `ALREADY_DECIDED`.

**A decision grants nothing.** No XP, REP, skill level, rank or coins change. Wiring verified projects into the career metrics (`VERIFIED_PROJECTS`) and any rewards belongs to Slice 3.2.

## History and audit

- `project_events` records every lifecycle event: created, updated (with changed field names), published, restored, archived, submitted, withdrawn and reviewed. It is append-only, enforced by a trigger. The history page shows the events with the actor ("You", the mentor's display name, or "CodeArena") and every submission with its snapshot and review.
- `audit_logs` receives PROJECT_CREATED, PROJECT_UPDATED, PROJECT_PUBLISHED (a restore records it with `metadata.restored = true`), PROJECT_ARCHIVED, PROJECT_SUBMITTED, PROJECT_SUBMISSION_WITHDRAWN and PROJECT_REVIEW_DECIDED, in the same transaction as the change. Metadata holds ids, revision numbers and field names, never project text.

## Public portfolio

`/portfolio/:displayName` exists only while the developer's account is active and has at least one PUBLIC + PUBLISHED project. Every other case (bad name, unknown name, suspended account, no public project, a private, draft or archived project id) returns the same 404, so the page does not reveal whether an account exists.

It shows the display name, headline, avatar settings, rank title and the public projects. It never shows email, user ids, XP, REP, revision numbers, submissions, feedback or reviewer names.

Profiles were private before this slice. A developer opts in by making a published project public.

## Web pages

| Path | Who | What |
|---|---|---|
| `/projects` | signed in | Dashboard: real counts, status filter, search, pagination, recent activity, empty/loading/error states |
| `/projects/new`, `/projects/:id/edit` | owner | Form with per-field checks, tag pickers, visibility. Content is locked under review (visibility stays editable). |
| `/projects/:id` | owner | Detail, lifecycle actions (archive and withdraw ask first), verification state and latest feedback |
| `/projects/:id/submit` | owner | Shows exactly what the mentor will see, then submits |
| `/projects/:id/history` | owner | Submissions with snapshots and reviews, and a paginated timeline |
| `/mentor/project-reviews` | MENTOR, ADMIN | Queue by status, frozen snapshot, earlier submissions, structured review with a confirmation step |
| `/portfolio/:name`, `/portfolio/:name/projects/:id` | anyone | Public portfolio |

Links render as anchors only when they are https, with `rel="noopener noreferrer nofollow ugc"`, even though the server already refuses anything else.

## Code map

```
backend/src/modules/projects/
  domain/validation.ts      limits, technology normalisation, text and URL checks (pure)
  domain/lifecycle.ts       transitions, submission eligibility, verification state (pure)
  domain/review.ts          criteria and feedback rules (pure)
  dto/projects.dto.ts       request DTOs with custom validators
  project-views.ts          owner and public projections, snapshots
  projects.service.ts       owner CRUD, transitions, submission, history (transactions + audit)
  project-reviews.service.ts mentor queue, detail, decision
  portfolio.service.ts      public portfolio
  *.controller.ts           projects, mentor/project-submissions, portfolio
src/features/projects/      api.ts, model.ts (client mirrors of the rules), components.tsx
src/pages/Project*.tsx, MentorProjectReviewsPage.tsx, PortfolioPage.tsx
```

## Not in this slice

Project quality scoring, XP/REP rewards, career-metric wiring, media uploads, comments or social features, repository crawling, link fetching, code execution, AI review, companies and the economy. The admin-authored project briefs once sketched in the roadmap were not built; see [PHASE_3_ROADMAP.md](PHASE_3_ROADMAP.md#31-project-system-done).
