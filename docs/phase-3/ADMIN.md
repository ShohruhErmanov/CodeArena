# Admin dashboard and development administrator

There is one sign-in system. `/admin/login` is the normal sign-in form without registration; it uses
`POST /api/auth/login` and the same `ca_session` cookie as `/signin`.

| Page / endpoint | Access | What it does |
|---|---|---|
| `/admin/login` | everyone | Sign-in, then `/admin`. Administrators who are signed in go straight to `/admin`. |
| `/admin` | ADMIN, SUPER_ADMIN | Totals, every practice challenge per topic, links to authoring and reviews, audit log |
| `GET /api/admin/overview` | `@Roles("ADMIN")` | Account totals and, per practice topic, lessons, challenges, submissions and completions |
| `GET /api/admin/audit-logs` | `@Roles("ADMIN")` | Audit log, paginated (existed before) |

The server decides: `RolesGuard` checks the role that `SessionGuard` reads from the database on every request.
The page checks only avoid showing others a page of refusals.

Administrators can open and submit locked practice challenges. These are real submissions: a solved challenge
gives XP to the administrator's own account and counts in the totals.

## Development administrator

1. In `backend/.env` set `DEV_ADMIN_EMAIL` and `DEV_ADMIN_PASSWORD` (10 to 128 characters). Never commit or share them.
2. Back up the database: `pg_dump -Fc` into `backups/`, and check the file with `pg_restore -l`.
3. Run `npm --prefix backend run build`, then `npm --prefix backend run admin:ensure`.

The command (`backend/scripts/ensure-dev-admin.ts`, logic in `backend/src/modules/admin/dev-admin.ts`):

- runs only with `NODE_ENV=development` on `127.0.0.1:54329/codearena`, and refuses a `DATABASE_URL` with parameters;
- creates the account (user, profile, `JOINED` career event) with the ADMIN role, or gives an existing account the
  configured password and the ADMIN role and ends its sessions (a SUPER_ADMIN keeps that role);
- changes nothing when the password and role already match, and refuses suspended accounts;
- stores the password with the project's scrypt hash and never prints it;
- writes `USER_REGISTERED` / `ROLE_CHANGED` audit rows (`via: "admin:ensure CLI"`, `passwordReset` for a new password).

It needs no migration and no seed. For real environments, grant roles with `role:grant`.
