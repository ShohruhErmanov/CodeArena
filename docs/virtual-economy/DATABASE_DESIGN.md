# Virtual economy: database

## Phase 1: `item_ownerships`

Migration `20270102150000_item_ownership`. Additive: one table, the enums `ItemKind` and `ItemStatus`, the audit action `ITEM_PURCHASED`.
No existing table or row is touched.

| Column | Type | Meaning |
|---|---|---|
| `id` | uuid | |
| `user_id` | uuid, → `users`, no cascade | Owner |
| `item_code` | varchar(60) | Code in the server's catalogue |
| `kind` | `ROOM_ITEM`, `ROOM_STYLE`, `VEHICLE_PART`, `PROFILE_COSMETIC` | |
| `copy` | integer ≥ 1 | The first, second … of the same thing |
| `price_paid`, `currency` | integer ≥ 0, `Currency` | What was paid then, whatever it costs today |
| `request_id` | uuid | One wish to buy, chosen by the client |
| `status` | `OWNED`, `REVOKED` | |
| `acquired_at` | timestamptz | |

| Rule | Kept by |
|---|---|
| One request is one purchase | unique (`user_id`, `request_id`) |
| Each copy exists once, so the limit holds in a race too | unique (`user_id`, `item_code`, `copy`) where `status = 'OWNED'` |
| Who bought what, when and for how much never changes; no row is deleted | trigger `item_ownerships_guard`: only `status` may change |
| Numbers make sense | check `item_ownerships_numbers` |

`REVOKED` exists for a correction by an operator, done by hand in the database; no code sets it yet. It gives no coins back, and a later
phase that needs it must add a service with an audit entry. The limit itself is in the catalogue, not in the table: the database only
guarantees that a copy number is not used twice.

## Applied

Development database on 2027-01-02, after `pg_dump -Fc` to `backups/codearena-before-ownership-2027-01-02.dump` (64 tables, checksum
compared with the original). Users, wallets, transactions, homes, cars, furniture, XP and audit rows were counted before and after: equal.
Prisma finds no difference between the schema and the database. A production database gets it with `prisma migrate deploy`.

## Going back

Nothing else refers to the table, so the previous version of the API runs with it in place. Dropping it would delete purchases.

## Later phases

Planned in `PHASE_0_AUDIT.md`, section "Database". Each needs the owner's approval first.
