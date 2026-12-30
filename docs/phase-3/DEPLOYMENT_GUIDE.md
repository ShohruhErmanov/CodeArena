# Deployment guide

This guide covers the current build: the React app plus the NestJS API on PostgreSQL 17. There is no container image or CI pipeline for the API yet. Commands assume the repository root. Secret values never appear here; set them in a git-ignored `.env` file or the host's secret store.

## 1. Environment variables

**Backend** (`backend/.env`, or the process environment; the API refuses to start if a value is missing or invalid, and never echoes values):

| Name | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes | | `postgresql://…`. In production, a non-owner role (section 4) |
| `JWT_SECRET` | yes | | At least 32 random characters. Rotating it signs everyone out |
| `NODE_ENV` | | `development` | `development`, `test` or `production`. Production sets `Secure` cookies, never runs players' code in Docker and hides the API docs |
| `PORT` | | `3000` | |
| `HOST` | | `127.0.0.1` | Bind address. Keep loopback behind a reverse proxy on the same host. Use an IP address: `localhost` may bind only IPv6 `[::1]`, which a proxy pointed at `127.0.0.1` cannot reach |
| `API_DOCS` | | `true`, or `false` in production | Serves `/api/docs` and `/api/docs-json` |
| `CORS_ORIGINS` | | none | Comma-separated. Leave empty when the app and API share an origin |
| `TRUST_PROXY` | | `false` | `true` or a hop count behind a reverse proxy, so rate limits see real client IPs |
| `AUTH_RATE_LIMIT` | | `10` | Register and login requests per minute per IP |
| `RECRUITMENT_RATE_LIMIT` | | `30` | Changes to CV and applications per minute per IP |
| `EMPLOYMENT_RATE_LIMIT` | | `30` | Answers to offers, steps of the first day and resignations per minute per IP |
| `WORK_RATE_LIMIT` | | `30` | Sprints, hints, pull requests and merges per minute per IP |
| `ASSESSMENT_RATE_LIMIT`, `VERIFICATION_RATE_LIMIT`, `REVIEW_RATE_LIMIT`, `PROMOTION_RATE_LIMIT` | | 20, 10, 30, 10 | Per minute per IP |
| `CODE_RUNNER` | | `docker` (dev/test), `disabled` (production) | `lambda` runs players' code in AWS, see [JUDGE_ON_AWS.md](JUDGE_ON_AWS.md). In production `docker` counts as `disabled` |
| `AWS_REGION`, `JUDGE_FUNCTION` | with `lambda` | | Region and name of the judge function. The SDK reads the key from `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`, or takes the server's role |
| `CODE_RUNNER_IMAGE` | | pinned `node:22-alpine@sha256:2dcba0c1…` | Must be pulled in advance (`--pull never`) |
| `TEST_DATABASE_URL` | tests only | | The `codearena_test` database. Never point it at real data |

**Root** `.env`: `POSTGRES_PASSWORD` for `docker-compose.yml`.

The example files (`.env.example`, `backend/.env.example`) are committed, so they must never hold real values.

## 2. Local development database

```powershell
npm run db:up
```

This starts Postgres 17 on `127.0.0.1:54329`. The init script creates `codearena_test` on first start only.

## 3. Upgrading a database (development or production)

Never run `prisma migrate reset` or `migrate dev` against a database that holds data. Upgrades are always back up → deploy → seed → verify.

1. **Back up** (section 5) and keep the file until the upgrade is verified.
2. **Build:** `npm run api:build`. This generates the Prisma client and compiles the seed.
3. **Migrate:** `npm --prefix backend run prisma:deploy`. Migrations are additive and run in order.
4. **Seed:** `npm --prefix backend run db:seed`. The seed is idempotent and create-only: it skips existing codes and occupied publication targets, and never overwrites administrator edits.
5. **Verify:**
   - `cd backend; npx prisma migrate status` reports "Database schema is up to date".
   - Row counts of `users`, `developer_profiles`, `assessment_attempts` and `audit_logs` are unchanged. Compare a count query before and after.
   - A second seed run creates nothing.
6. Restart the API.

## 4. Production database role

The schema owner (`codearena` in compose) can `TRUNCATE audit_logs`, because row triggers do not fire on TRUNCATE. Run migrations as the owner, and run the API as a separate login role without TRUNCATE.

The SQL below is a template and **has not yet been tested against this schema**. Try it on a restored copy before production.

```sql
CREATE ROLE codearena_app LOGIN PASSWORD :'app_password';  -- psql variable; never commit the value
GRANT CONNECT ON DATABASE codearena TO codearena_app;
GRANT USAGE ON SCHEMA public TO codearena_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO codearena_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO codearena_app;
-- Append-only history: the triggers already reject these; the role cannot even try.
REVOKE UPDATE, DELETE ON audit_logs, skill_reviews, skill_progress_events FROM codearena_app;
REVOKE ALL ON _prisma_migrations FROM codearena_app;
ALTER DEFAULT PRIVILEGES FOR ROLE codearena IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO codearena_app;
ALTER DEFAULT PRIVILEGES FOR ROLE codearena IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO codearena_app;
```

After each migration that adds an append-only table, repeat its `REVOKE`.

## 5. Backup and restore

**Backup** (custom format, compressed). In Git Bash, set `MSYS_NO_PATHCONV=1` so `/tmp` is not rewritten:

```bash
F=codearena-$(date +%Y%m%dT%H%M%S).dump
docker exec codearena-postgres-1 pg_dump -U codearena -d codearena -Fc -f /tmp/$F
docker cp codearena-postgres-1:/tmp/$F backups/$F
docker exec codearena-postgres-1 rm /tmp/$F
sha256sum backups/$F
```

`backups/` is git-ignored because dumps contain user data, including password hashes. Store production dumps encrypted, off the database host, with a retention policy: daily for 14 days and weekly for 8 weeks is a reasonable start.

**Restore drill.** Restore into a scratch database, never over the live one:

```bash
docker cp backups/$F codearena-postgres-1:/tmp/$F
docker exec codearena-postgres-1 createdb -U codearena codearena_restore_check
docker exec codearena-postgres-1 pg_restore -U codearena -d codearena_restore_check --no-owner /tmp/$F
docker exec codearena-postgres-1 psql -U codearena -d codearena_restore_check -Atc "select count(*) from users"
docker exec codearena-postgres-1 dropdb -U codearena codearena_restore_check
docker exec codearena-postgres-1 rm /tmp/$F
```

This drill was run during Slice 2.3, and the counts matched the live database. To recover for real, stop the API, restore into a new database, verify it, then point `DATABASE_URL` at it.

## 6. API and frontend

- **API:** `npm run api:build`, then `npm run api:start` (which loads `backend/.env`). It listens on `HOST:PORT` under `/api`. Run it under a process supervisor.
- **Frontend:** `npm run build` writes static files to `dist/`.
- **Reverse proxy** (one origin, HTTPS):
  - Serve `dist/`, falling back to `index.html` for client routes.
  - Proxy `/api/` to the API.
  - Set `TRUST_PROXY=1`.
  - The session cookie is `Secure` in production, so HTTPS is required.
- **Health:** `GET /api/health`.

## 7. Production readiness checklist

- [ ] `NODE_ENV=production`, a strong `JWT_SECRET`, HTTPS in front, `TRUST_PROXY` set.
- [ ] API connects as the non-owner role (section 4).
- [ ] `API_DOCS` left off (default), or deliberately enabled.
- [ ] Code runner: `lambda`, and only after the trial in [JUDGE_ON_AWS.md](JUDGE_ON_AWS.md) has passed. Without it assessments, hiring and work with code show as unavailable; a container on the API host's Docker daemon is not a production sandbox.
- [ ] Backups scheduled, and a restore drill done.
- [ ] One API instance only: rate limits and runner slots are in memory per process (see SECURITY_REVIEW.md, S4).
- [ ] Operator role grants through `npm --prefix backend run role:grant -- <email> <ROLE>` (audited).
