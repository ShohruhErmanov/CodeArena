# CodeArena — Claude Code project instructions

CodeArena is an immersive 3D programming-education, developer-career and virtual-economy platform
(3D world, avatars, virtual IT companies, career ranks, challenges, competitions, marketplace,
CA Coins / CA Gems economy, mentor and admin dashboards).

**Status:** Phase 1 (3D foundation) complete: see `docs/3d/PHASE_1_IMPLEMENTATION.md` and
`docs/3d/3D_ARCHITECTURE.md`. Setup reports live at the repo root (`*_AUDIT.md`, `SKILL_*.md`, `CODEARENA_*.md`).

Commands: `npm run dev` · `npm run build` · `npm run typecheck` · `npm run lint` · `npm test` ·
`npm run asset:tower` (regenerates the tower GLB with local Blender 4.5). Node 20.20 is installed, so
Vitest stays on 4.x and TypeScript on 6.0.x (typescript-eslint does not support TS 7 yet).

## Target stack (not yet installed)

- Frontend: React + TypeScript + Vite, React Three Fiber, Three.js, @react-three/drei, Zustand,
  Tailwind CSS, shadcn/ui, Motion.
- 3D: WebGL2 (WebGPU optional later), glTF/GLB from Blender, Draco/meshopt + KTX2, Web Workers.
- Backend: NestJS + TypeScript, PostgreSQL, Prisma, Redis, BullMQ, WebSockets.
- Infra: Docker, GitHub Actions, automated tests, performance monitoring.

Add a dependency only when a task needs it, and say why.

## Which skill to use

Full routing table: `CODEARENA_AI_DEVELOPMENT_GUIDE.md`. Short version:

| Work | Project skills (`.claude/skills/`) |
|---|---|
| R3F components, hooks, drei | `threejs-react-three-fiber` (+ the `threejs-*` topic skill below) |
| Scene, camera, renderer, loop | `threejs-fundamentals` |
| Meshes, instancing, batching | `threejs-geometry` |
| Materials / lighting / textures | `threejs-materials`, `threejs-lighting`, `threejs-textures` |
| Character & clip animation | `threejs-animation` |
| glTF, Draco, KTX2 loading | `threejs-loaders` |
| Asset optimisation (gltf-transform) | `threejs-asset-pipeline` |
| Blender → glTF export | `blender-web-pipeline` |
| Shaders / post-processing | `threejs-shaders`, `threejs-postprocessing` |
| Picking, controls, drag | `threejs-interaction` |
| FPS, draw calls, memory | `threejs-performance` |
| 2D UI look and feel | `frontend-design` |
| React performance & structure | `vercel-react-best-practices`, `vercel-composition-patterns` |
| UI / accessibility review | `web-design-guidelines` |
| NestJS modules, DI, guards | `nestjs-best-practices` |
| Prisma schema / client / CLI | `prisma-orm-setup`, `prisma-client-api`, `prisma-cli` |
| Postgres schema & queries | `supabase-postgres-best-practices` (generic Postgres rules) |
| Redis | `redis-core`, `redis-connections`, `redis-security`, `redis-observability` |
| Tests first | `test-driven-development` |
| Browser E2E checks | `webapp-testing` |

User-level skills also apply here: `ui-styling` (shadcn/Tailwind), `ui-ux-pro-max`, `design-system`,
`nestjs-security-scan`, `owasp-web`, `api-security`, `auth-security`, `docker-security`,
`devsecops`, and the `gstack-*` workflow skills (`gstack-verify`, `gstack-investigate`,
`gstack-review`, `gstack-qa`, `gstack-benchmark`, `gstack-cso`).

## Rules

- **Library versions win over skills.** Skills are snapshots (see `.claude/skills-lock.json`).
  When a skill and the installed package's types/docs disagree, follow the installed package.
  `prisma-*` skills target Prisma ORM 7; the R3F skill targets fiber 9 / drei 10 / React 19.
- **3D budget:** WebGL2 baseline; design for a mid-range laptop at 60 fps and a phone fallback.
  Instance repeated props, compress meshes (Draco/meshopt) and textures (KTX2), lazy-load zones,
  dispose GPU resources on unmount, respect `prefers-reduced-motion`.
- **Economy and progression are server-authoritative.** CA Coins, CA Gems, XP, ranks and rewards
  change only in NestJS services inside DB transactions, never from client-side state.
- **RBAC everywhere:** student, mentor, company owner, admin. Guard every endpoint and socket event.
- **Secrets:** never read, print or commit `.env` files, keys or tokens. Project settings deny
  reading them.
- **Testing:** Vitest for units, Playwright for E2E, Jest/supertest for NestJS. A task is done when
  its tests pass and you ran them.
- **Skill hygiene:** do not install new skills without the vetting steps in
  `SKILL_SECURITY_AUDIT.md`; record each one in `.claude/skills-lock.json`.
