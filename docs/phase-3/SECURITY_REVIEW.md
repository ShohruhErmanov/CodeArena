# Security review register

This is the living list of security and data-integrity findings for Phase 3. Each entry was first recorded in [PHASE_3_ARCHITECTURE_AUDIT.md](PHASE_3_ARCHITECTURE_AUDIT.md) (snapshot of 2026-12-13), and is updated here when its status changes. Every new slice adds its endpoints to the checklist at the end.

## Findings

| ID | Severity | Finding | Status |
|---|---|---|---|
| S1 | High (operational) | Dev DB missing migration `20261213152000_slice21_authoring` | **Fixed in 2.3**: backed up, restore tested, migrated and seeded with no data loss |
| S2 | Medium | Unbounded runner queue; parallel submissions of one attempt each start a container | **Fixed in 2.3**: `RunSlots` (2 running, 8 queued, 1 per user, `RUNNER_BUSY`), attempt claim before execution (`SUBMISSION_IN_PROGRESS`), stale-claim takeover after 120 s. Unit and integration tested |
| S3 | Medium | Swagger public in production | **Fixed in 2.3**: `API_DOCS`, off by default in production (unit tested) |
| S4 | Medium | In-memory, IP-keyed rate limits; no per-account login throttle | Open. Acceptable for a single instance (DEPLOYMENT_GUIDE §7). Revisit before scaling out |
| S5 | Medium | App runs as the DB owner, which can `TRUNCATE audit_logs` | **Mitigation documented** (DEPLOYMENT_GUIDE §4). The role SQL is not yet tested |
| S6 | Low | One admin can author and publish their own assessment | Open (governance decision) |
| S7 | Low | Registration reveals existing emails | Open (accepted; rate limited) |
| S8 | Low | Every mentor sees every pending request | Open. Revisit with companies (3.4) |
| S9 | Info | Node 20 is end-of-life | Open. Plan a dedicated upgrade slice |
| S10 | Info | Bind address hard-coded | **Fixed in 2.3**: `HOST`, default `127.0.0.1` |
| D1 | Data | DISTINGUISHED requires 14 Expert skills; 12 exist | Open. Needs a decision (roadmap) |
| D2 | Data | No rank technical assessment above Junior | Open. Authoring task |
| D3 | Data | Most promotion inputs have no source yet | Open by design. Slices 3.1–3.3 |
| D4 | Data | `assessments.status` and `is_active` both exist | Open. Cleanup migration later |
| — | Info | `npm audit` reports 3 high advisories in `effect`, pulled in by the `prisma` CLI's config loader | Accepted. Dev tooling only, not loaded by the API at runtime |

## Code sandbox (current state)

| Control | Setting |
|---|---|
| Container isolation | No network, read-only root, all capabilities dropped, `no-new-privileges`, user `node` |
| Resource limits | 128 MB memory and swap, 0.5 CPU, 64 pids, 64 open files |
| Time and output | 1 s per call (`vm`), 15 s wall clock with `docker kill`, 64 KB output cap |
| Image | Pinned by digest, `--pull never` |
| Data entering the container | Only code, function name, inputs and per-call timeout. Expected outputs and the user id never enter; comparison happens in the API |
| Admission | 2 running, 8 queued, 1 per user; the attempt is claimed before a run |
| Production | Forced off. A dedicated, isolated runner host needs its own approved security design |

## Endpoint checklist for new slices

Answer these for every new endpoint, in the slice's PR and here:

1. Who can call it (public, session, role)?
2. Which resource can they reach? Ownership or company scope must come from the session.
3. Which fields can they modify? Use a DTO whitelist; never accept rank, XP, REP, role or balances.
4. What server-side validation applies (lengths, URL schemes, enums, state transitions)?
5. What is audited?
6. Can concurrent requests create inconsistent state? Use a conditional update, unique index, idempotency key or serializable transaction.
