# Skill Inventory — CodeArena

Project-level skills installed in `.claude/skills/` on 2026-12-12. They load automatically in Claude Code
sessions started in `D:\Loyhalar\CodeArena`. Provenance (repo, path, commit, SKILL.md SHA-256) is
machine-readable in `.claude/skills-lock.json`.

> Hashes in the lock file were taken on Windows after git's CRLF conversion
> (`core.autocrlf=true`). Normalise to LF before comparing them with upstream.

**Totals:** 29 project skills · 13 × 3D/Three.js · 1 × 3D assets · 4 × frontend · 9 × backend/database ·
2 × quality.

## Installed project skills

| # | Skill | Category | Source | Commit | Location | Validation | Dependencies | Known limitations |
|---|---|---|---|---|---|---|---|---|
| 1 | `threejs-fundamentals` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-fundamentals) | `0e18186` | `.claude/skills/threejs-fundamentals/` (1 files) | ✅ valid | None | Examples use three r186 (npm today: r187); WebGPU/TSL sections optional |
| 2 | `threejs-geometry` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-geometry) | `0e18186` | `.claude/skills/threejs-geometry/` (1 files) | ✅ valid | None | — |
| 3 | `threejs-materials` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-materials) | `0e18186` | `.claude/skills/threejs-materials/` (1 files) | ✅ valid | None | — |
| 4 | `threejs-lighting` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-lighting) | `0e18186` | `.claude/skills/threejs-lighting/` (1 files) | ✅ valid | None | — |
| 5 | `threejs-textures` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-textures) | `0e18186` | `.claude/skills/threejs-textures/` (1 files) | ✅ valid | None | — |
| 6 | `threejs-animation` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-animation) | `0e18186` | `.claude/skills/threejs-animation/` (1 files) | ✅ valid | None | — |
| 7 | `threejs-loaders` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-loaders) | `0e18186` | `.claude/skills/threejs-loaders/` (1 files) | ✅ valid | None | — |
| 8 | `threejs-shaders` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-shaders) | `0e18186` | `.claude/skills/threejs-shaders/` (1 files) | ✅ valid | None | — |
| 9 | `threejs-postprocessing` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-postprocessing) | `0e18186` | `.claude/skills/threejs-postprocessing/` (1 files) | ✅ valid | None | — |
| 10 | `threejs-interaction` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-interaction) | `0e18186` | `.claude/skills/threejs-interaction/` (1 files) | ✅ valid | None | — |
| 11 | `threejs-performance` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-performance) | `0e18186` | `.claude/skills/threejs-performance/` (1 files) | ✅ valid | None | — |
| 12 | `threejs-asset-pipeline` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-asset-pipeline) | `0e18186` | `.claude/skills/threejs-asset-pipeline/` (1 files) | ✅ valid | `npx @gltf-transform/cli` (fetched on use) | — |
| 13 | `threejs-react-three-fiber` | 3D Development | [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills/tree/0e181866f095b5f06d005133876e926515390d95/skills/threejs-react-three-fiber) | `0e18186` | `.claude/skills/threejs-react-three-fiber/` (1 files) | ✅ valid | None | Targets fiber 9.8 / drei 10.7 / React 19.2 |
| 14 | `blender-web-pipeline` | 3D Assets | [freshtechbro/claudedesignskills](https://github.com/freshtechbro/claudedesignskills/tree/1da73febff0c3e1dfefc07f8a5ef8f7d1dfdb6cd/.claude/skills/blender-web-pipeline) | `1da73fe` | `.claude/skills/blender-web-pipeline/` (8 files) | ✅ valid | Blender 4.x (not installed) for scripts | Scripts are minimal (30 lines each) |
| 15 | `frontend-design` | Frontend Engineering | [anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) | `c82f95b` | `.claude/skills/frontend-design/` (2 files) | ✅ valid | None | 2D UI aesthetics; pair with `ui-styling` for shadcn specifics |
| 16 | `vercel-react-best-practices` | Frontend Engineering | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) | `18e8440` | `.claude/skills/vercel-react-best-practices/` (76 files) | ✅ valid | None | Many rules are Next.js/server-component specific. Apply the client-side React rules to a Vite SPA. |
| 17 | `vercel-composition-patterns` | Frontend Engineering | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/composition-patterns) | `18e8440` | `.claude/skills/vercel-composition-patterns/` (14 files) | ✅ valid | None | — |
| 18 | `web-design-guidelines` | Frontend Engineering / Accessibility | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines) | `18e8440` | `.claude/skills/web-design-guidelines/` (2 files) | ✅ valid | None | Rules snapshot pinned to upstream commit 434b7f9 |
| 19 | `nestjs-best-practices` | Backend Engineering | [Kadajett/agent-nestjs-skills](https://github.com/Kadajett/agent-nestjs-skills/tree/3986e0cede33958e000f959031cbee0cd83c2941/skills/nestjs-best-practices) | `3986e0c` | `.claude/skills/nestjs-best-practices/` (43 files) | ✅ valid | None | Community skill; examples use Jest. Check against NestJS 12. |
| 20 | `prisma-cli` | Database Engineering | [prisma/skills](https://github.com/prisma/skills/tree/4d24bca610f6abe794a3f973c906d1fa0526a366/prisma-cli) | `4d24bca` | `.claude/skills/prisma-cli/` (21 files) | ✅ valid | `prisma` package in the project | — |
| 21 | `prisma-client-api` | Database Engineering | [prisma/skills](https://github.com/prisma/skills/tree/4d24bca610f6abe794a3f973c906d1fa0526a366/prisma-client-api) | `4d24bca` | `.claude/skills/prisma-client-api/` (9 files) | ✅ valid | `@prisma/client` 7.x | — |
| 22 | `prisma-orm-setup` | Database Engineering | [prisma/skills](https://github.com/prisma/skills/tree/4d24bca610f6abe794a3f973c906d1fa0526a366/prisma-orm-setup) | `4d24bca` | `.claude/skills/prisma-orm-setup/` (9 files) | ⚠ valid; 3 optional links unresolved | `prisma` 7.x; Postgres (Docker) | Links to 3 uninstalled Prisma skills (upgrade/hosted DB). Suggests `npx create-db` hosted DB; use Docker Postgres instead. |
| 23 | `supabase-postgres-best-practices` | Database Engineering | [supabase/agent-skills](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) | `c9be0e9` | `.claude/skills/supabase-postgres-best-practices/` (36 files) | ✅ valid | None | Supabase RLS rules optional; core Postgres rules apply |
| 24 | `redis-core` | Backend Engineering (Redis) | [redis/agent-skills](https://github.com/redis/agent-skills/tree/74708dab4b3f81a9845803c3f642a4f7d443af69/skills/redis-core) | `74708da` | `.claude/skills/redis-core/` (3 files) | ✅ valid | Redis server (Docker) | — |
| 25 | `redis-connections` | Backend Engineering (Redis) | [redis/agent-skills](https://github.com/redis/agent-skills/tree/74708dab4b3f81a9845803c3f642a4f7d443af69/skills/redis-connections) | `74708da` | `.claude/skills/redis-connections/` (6 files) | ✅ valid | Redis client (ioredis / node-redis) | — |
| 26 | `redis-security` | Backend Engineering (Redis) | [redis/agent-skills](https://github.com/redis/agent-skills/tree/74708dab4b3f81a9845803c3f642a4f7d443af69/skills/redis-security) | `74708da` | `.claude/skills/redis-security/` (4 files) | ✅ valid | Redis server | — |
| 27 | `redis-observability` | Backend Engineering (Redis) | [redis/agent-skills](https://github.com/redis/agent-skills/tree/74708dab4b3f81a9845803c3f642a4f7d443af69/skills/redis-observability) | `74708da` | `.claude/skills/redis-observability/` (3 files) | ✅ valid | Redis server; Redis Insight optional | — |
| 28 | `webapp-testing` | Quality (E2E testing) | [anthropics/skills](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing) | `c82f95b` | `.claude/skills/webapp-testing/` (6 files) | ✅ valid | Python (`py`) + `pip install playwright` + `playwright install chromium` | Python Playwright helpers, not the TS `@playwright/test` runner |
| 29 | `test-driven-development` | Quality (Testing discipline) | [obra/superpowers](https://github.com/obra/superpowers/tree/522986dabe61efd8bee711a6ffe30df679cf6195/skills/test-driven-development) | `522986d` | `.claude/skills/test-driven-development/` (2 files) | ✅ valid | None | Strict TDD; use for game-economy/business logic, not visual 3D tuning |

Validation legend: ✅ means the frontmatter parses, `name` matches its folder, the description is present and
≤1024 chars, every bundled reference resolves, all files are readable, and no name clashes with user-level or
plugin skills. **Discovery by Claude Code has not been confirmed yet**; see the installation report.

## Capability map (requested categories → actual skills)

| Category | Project skills | Already available (user / built-in / plugin) | Gap |
|---|---|---|---|
| **A. 3D development** | `threejs-fundamentals`, `-geometry`, `-materials`, `-lighting`, `-textures`, `-animation`, `-loaders`, `-shaders`, `-postprocessing`, `-interaction`, `-performance`, `-asset-pipeline`, `-react-three-fiber`, `blender-web-pipeline` | — | Physics (Rapier) has no vetted skill |
| **B. Game development** | `threejs-interaction` (picking, controls), `threejs-animation` (character clips), `test-driven-development` (economy logic) | — | **No vetted skill** for game architecture, character controllers, quests, economy or multiplayer. Write project skills once the architecture exists. |
| **C. Frontend** | `frontend-design`, `vercel-react-best-practices`, `vercel-composition-patterns`, `web-design-guidelines` | `ui-styling`, `ui-ux-pro-max`, `design-system`, `figma:*` | Zustand / Motion: none (docs are enough) |
| **D. Backend** | `nestjs-best-practices`, `prisma-orm-setup`, `prisma-client-api`, `prisma-cli`, `supabase-postgres-best-practices`, `redis-core`, `redis-connections`, `redis-security`, `redis-observability` | `nestjs-security-scan`, `auth-security`, `api-security`, `postman:*` | BullMQ and WebSocket gateways: no official skill |
| **E. Quality & security** | `test-driven-development`, `webapp-testing`, `web-design-guidelines` (a11y) | `code-review`, `security-review`, `gstack-verify`, `gstack-qa`, `gstack-benchmark`, `gstack-review`, `owasp-web`, `docker-security`, `devsecops` | Vitest-specific skill: none (built-in knowledge is enough) |
| **F. Product engineering** | — | `gstack-spec`, `gstack-plan-eng-review`, `gstack-plan-ceo-review`, `gstack-document-generate`, `gstack-diagram`, `postman:api-documentation`, `anthropic-skills:docs` | — |
