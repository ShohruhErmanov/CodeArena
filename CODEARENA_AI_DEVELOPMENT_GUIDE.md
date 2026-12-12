# CodeArena — AI Development Guide

How Claude Code should combine the installed skills when building CodeArena. Every skill named here
exists either in `.claude/skills/` (project), in `~/.claude/skills/` (user), as a built-in, or in an
enabled plugin. Nothing here is hypothetical. Skills load by matching their description to the task,
and you can force one by typing `/<skill-name>`.

## 1. Ownership

| Domain | Lead skill | Supporting skills |
|---|---|---|
| **3D development (overall)** | `threejs-react-three-fiber` (all scene code is R3F) | the `threejs-*` topic skill for the subsystem at hand |
| Scene graph, renderer, cameras, loop | `threejs-fundamentals` | `threejs-react-three-fiber` (Canvas, `useFrame`, `frameloop`) |
| Offices, campuses, props | `threejs-geometry` (instancing/batching) | `threejs-materials`, `threejs-textures` |
| Lighting & mood | `threejs-lighting` | `threejs-postprocessing` |
| Avatars & animation | `threejs-animation` (AnimationMixer, blending) | `threejs-loaders` (skinned glTF) |
| Asset pipeline | `blender-web-pipeline` (export) → `threejs-asset-pipeline` (gltf-transform: Draco/meshopt/KTX2) | `threejs-loaders`, `threejs-textures` |
| Shaders / VFX (boss battles, holograms) | `threejs-shaders` | `threejs-postprocessing` |
| Interaction (desks, terminals, doors) | `threejs-interaction` | `threejs-react-three-fiber` (pointer events) |
| 3D performance | `threejs-performance` | `gstack-benchmark` (regressions), `vercel-react-best-practices` (re-renders) |
| **2D UI** (HUD, dashboards, shop, wallet) | `frontend-design` | `ui-styling` (shadcn/Tailwind), `ui-ux-pro-max`, `design-system`, `figma:figma-design-to-code` |
| React architecture | `vercel-composition-patterns` | `vercel-react-best-practices` |
| UI / accessibility review | `web-design-guidelines` | `gstack-design-review` |
| **Backend architecture** | `nestjs-best-practices` | `postman:api-engineer` (contracts), `gstack-plan-eng-review` |
| **Database** | `prisma-orm-setup` (schema, config) | `prisma-client-api` (queries, transactions), `prisma-cli` (migrate), `supabase-postgres-best-practices` (indexes, constraints, locking) |
| Cache, leaderboards, pub/sub, rate limits | `redis-core` | `redis-connections`, `redis-observability` |
| Jobs (BullMQ) | `redis-connections` (connection rules) + `nestjs-best-practices` | No dedicated skill; use the BullMQ docs |
| Realtime (WebSockets) | `nestjs-best-practices` | `auth-security` (socket auth) |
| **Testing** | `test-driven-development` (unit/service logic) | `webapp-testing` (browser checks), `gstack-qa`, `gstack-verify`, `postman:api-testing` |
| **Performance** | `threejs-performance` (GPU/CPU) | `gstack-benchmark` (web vitals), `vercel-react-best-practices`, `redis-observability`, `supabase-postgres-best-practices` (query plans) |
| **Security** | `nestjs-security-scan` | `owasp-web`, `auth-security`, `api-security`, `redis-security`, `docker-security`, `devsecops`, built-in `security-review`, `gstack-cso` |
| Specs & docs | `gstack-spec` | `gstack-document-generate`, `gstack-diagram`, `postman:api-documentation` |
| Review & ship | built-in `code-review` | `gstack-review`, `simplify`, `gstack-ship` |

## 2. How skills collaborate on typical CodeArena work

**New 3D zone (e.g. "Virtual IT Company office")**
1. `gstack-spec` → acceptance criteria and a performance budget (draw calls, triangles, texture MB).
2. `blender-web-pipeline` → export GLB; `threejs-asset-pipeline` → optimize (meshopt/Draco, KTX2, resize).
3. `threejs-react-three-fiber` + `threejs-loaders` → lazy-loaded `<Zone>` with `useGLTF` and Suspense.
4. `threejs-geometry` (instanced desks), `threejs-lighting` (baked plus one shadow caster), `threejs-materials`.
5. `threejs-interaction` → clickable workstations open the 2D coding lab (`frontend-design` + `ui-styling`).
6. `threejs-performance` → check `renderer.info`, dispose on unmount; `gstack-benchmark` for regressions.

**Economy feature (CA Coins / Gems, shop purchase)**
1. `test-driven-development` → write the failing service tests first (balances, idempotency, overdraft).
2. `prisma-orm-setup` / `supabase-postgres-best-practices` → ledger tables, constraints, indexes.
3. `prisma-client-api` → interactive transactions; `nestjs-best-practices` → module, DTO validation, guards.
4. `redis-core` → cached balances and leaderboards (never the source of truth).
5. `nestjs-security-scan` + `auth-security` → RBAC and replay/race review; `postman:api-testing` → contract tests.

**Competitions / boss battles (realtime)**
`nestjs-best-practices` (gateways, guards) → `redis-core` (sorted-set leaderboards, pub/sub fan-out) →
`redis-connections` (separate pub/sub and command clients) → `threejs-shaders` / `threejs-postprocessing`
for battle VFX → `webapp-testing` for multi-tab E2E smoke tests.

## 3. Rules for using skills

- **Installed packages beat skill text.** If a skill's API differs from the version in `package.json`,
  follow the package's types and docs, and note the gap.
- **One lead skill per task.** Load supporting skills only for the subsystem you are touching. Do not
  load all 13 `threejs-*` skills at once.
- **Do not mix workflow systems.** Use gstack (user level) for planning, verifying and shipping. The
  rejected superpowers workflow skills stay out for that reason.
- **Server-authoritative economy and progression:** see CLAUDE.md.
- **Adding skills:** vet with the method in `SKILL_SECURITY_AUDIT.md`, copy into `.claude/skills/<name>/`,
  record in `.claude/skills-lock.json`, then update this guide and `SKILL_INVENTORY.md`.

## 4. Known gaps and how to cover them

| Gap | Cover with |
|---|---|
| Game architecture (ECS vs. component state, game loop ↔ Zustand) | Write a project skill `codearena-game-architecture` after the first vertical slice (`anthropic-skills:skill-creator` or `gstack-write-skill`) |
| Character controller and physics (Rapier) | `@react-three/rapier` docs; later a project skill |
| Quest, reward and economy rules | Project skill generated from the product spec (single source of truth for XP and coin formulas) |
| BullMQ | Official BullMQ docs; `redis-connections` for connection handling |
| Multiplayer presence and sync | Project skill after picking Socket.IO vs. native WS and the authority model |
