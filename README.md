# CodeArena

A 3D city for practising programming. Learners walk through districts, enter buildings, solve coding challenges and build a developer profile. Progress, rewards and grading are controlled by the server.

![A player in the developer workspace of Company Headquarters](docs/3d/company-interior/workspace.jpg)

> **Status: active development.** Not deployed publicly. The code runner is deliberately switched off in production until it has its own isolated host ([deployment guide](docs/phase-3/DEPLOYMENT_GUIDE.md)).

## Problem

Programming exercises are usually a flat list. CodeArena gives them a place: a technology is a neighbourhood, a lesson is a floor and a challenge is a window that lights up when it is solved.

## Features

- **World:** six districts, enterable buildings, an open world, day and night, weather, traffic and drivable cars
- **Practice:** HTML, CSS, JavaScript, React, Node.js and Express challenges with a code editor
- **Skills:** assessments, mentor review, projects and public portfolios
- **Career and economy:** XP and ranks, plus CA Coins kept in a server-side wallet
- **Access:** student, mentor, company owner, admin and super admin roles

## Architecture

```mermaid
flowchart LR
  UI["React + React Three Fiber"] -->|"/api"| API["NestJS modular monolith"]
  API --> DB[("PostgreSQL via Prisma")]
  API -->|"submission, no expected answers"| BOX["Sandbox container: no network, read-only"]
  BLENDER["Blender scripts (Python)"] --> GLB["Optimised GLB models"] --> UI
```

| Path | Contents |
|---|---|
| `src/` | Web client: `features/`, `three/`, `pages/`, `i18n/` |
| `backend/` | API, Prisma schema, migrations and tests |
| `scripts/`, `assets-src/` | Blender and asset pipeline |
| `docs/` | [3D](docs/3d/3D_ARCHITECTURE.md), [API](docs/phase-3/API_REFERENCE.md), [database](docs/phase-3/DATABASE_SCHEMA.md), [vehicles](docs/vehicles/VEHICLE_ARCHITECTURE.md) |

**Stack:** React 19, TypeScript, Vite, Three.js, Zustand, Tailwind CSS · NestJS 12, Prisma 7, PostgreSQL 17 · Blender 4.5 · Vitest

## Run locally

You need Node.js 20.19 or newer and Docker.

```bash
cp .env.example .env                    # set POSTGRES_PASSWORD
cp backend/.env.example backend/.env    # same password, plus a random JWT_SECRET
npm install
npm --prefix backend install
npm run db:up
npm --prefix backend run prisma:deploy
npm run api:build
npm --prefix backend run db:seed
npm run api:start                       # API on port 3000
npm run dev                             # second terminal: http://localhost:5173
```

## Tests

```bash
npm run typecheck && npm run lint && npm test
npm run api:test
npm run api:test:integration            # needs the test database
```

## Security

Sessions use HTTP-only cookies with CSRF protection, role guards and rate limits. Submissions run in a container without network access, with a read-only file system, no capabilities and time and output limits. The [security review](docs/phase-3/SECURITY_REVIEW.md) lists findings and open items.

## Known limits

- No CI workflow and no browser end-to-end tests yet
- Performance on real phones is not confirmed

## Authors

[Shohruh Ermanov](https://github.com/ShohruhErmanov) and [Eldor Khalikov](https://github.com/MCduck-eli).

## Licence and credits

No licence has been chosen for the source code yet, so all rights are reserved. Third-party 3D models keep their own CC0 or CC BY licences: see [sources](assets-src/third-party/README.md) and the `/credits` page in the app.
