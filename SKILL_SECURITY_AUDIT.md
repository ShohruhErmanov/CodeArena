# Skill Security Audit — CodeArena

Date: 2026-12-12. Every candidate repo was shallow-cloned (`--depth 1`, git hooks disabled) into an
isolated scratch folder outside the project. Nothing from it was executed. Files were read and
pattern-scanned before anything was copied into `.claude/skills/`.

## Method

For each candidate skill:

1. **Source & publisher.** Repo owner, licence, last commit, and whether the publisher is the maker of the technology.
2. **Definition.** Frontmatter (`name`, `description`), scope, and whether the instructions stay on topic.
3. **Bundled files.** Every non-Markdown file listed and read: scripts, `package.json`, starter apps.
4. **Pattern scan** (all files): `curl`, `wget`, `Invoke-WebRequest`, `iex`, `eval(`, `base64 -d`,
   `atob(`, `rm -rf`, `sudo`, `chmod +x`, `npm i -g`, `pip install`, `npx`, `.ssh`, `.env`,
   credentials/token/API-key mentions, every URL, HTML comments, and phrases such as "ignore previous",
   "you must run", "telemetry" or "send … to http".
5. **Script review.** Imports (`subprocess`, `socket`, `requests`, `urllib`, `os.system`), file writes, deletes.
6. **Fit.** Version currency against npm today, overlap with skills already installed, and references to skills that would not be installed.

## Results by source

| Source | Publisher trust | Licence | Commit | Scripts / network | Verdict |
|---|---|---|---|---|---|
| `anthropics/skills` | Official (Anthropic) | Apache-2.0 (per skill) | `c82f95b` | `webapp-testing/scripts/with_server.py` starts the user's own dev server via `subprocess` and polls `localhost` with `socket`. Examples write to a log file. No remote calls. | **Approved:** `frontend-design`, `webapp-testing` |
| `cloudai-x/threejs-skills` | Community, widely listed | MIT | `0e18186` | Markdown only. URLs are jsDelivr `three@0.186.0` import-map examples and `cdn.example.com` placeholders. `npx @gltf-transform/cli` commands are documentation for the user to run. | **Approved:** all 13 |
| `vercel-labs/agent-skills` | Official (Vercel) | MIT | `18e8440` | Markdown plus `metadata.json`. `web-design-guidelines` bundles its rules and tells the agent *not* to fetch them from the network. Pinned SHA-256 `d246b02…` **verified** after CRLF→LF normalisation. | **Approved:** `vercel-react-best-practices`, `vercel-composition-patterns`, `web-design-guidelines` |
| `Kadajett/agent-nestjs-skills` | Community (most-cited NestJS skill) | MIT (frontmatter; no repo LICENSE file) | `3986e0c` | Markdown only. `.env` / token mentions are config-module and JWT best-practice examples. | **Approved:** `nestjs-best-practices` |
| `prisma/skills` | Official (Prisma) | MIT | `4d24bca` | Markdown only. `npx prisma …` documentation. `prisma-orm-setup` suggests `npx create-db@latest` (a temporary hosted Prisma Postgres DB). The project should use local Docker Postgres instead (CLAUDE.md). | **Approved:** `prisma-cli`, `prisma-client-api`, `prisma-orm-setup` |
| `supabase/agent-skills` | Official (Supabase) | MIT | `c9be0e9` | Markdown only. Links to postgresql.org / supabase.com docs. | **Approved:** `supabase-postgres-best-practices` (generic Postgres rules; RLS sections are optional) |
| `redis/agent-skills` | Official (Redis, Inc.) | MIT | `74708da` | Markdown only in the approved four. | **Approved:** `redis-core`, `redis-connections`, `redis-security`, `redis-observability` |
| `obra/superpowers` | Community, widely used | MIT | `522986d` | `test-driven-development` is Markdown only. | **Approved:** `test-driven-development` |
| `freshtechbro/claudedesignskills` | Community | MIT | `1da73fe` | `blender-web-pipeline/scripts/*.py`: three ~30-line `bpy` scripts (open `.blend`, export GLB with Draco, decimate for LODs). Run only inside Blender, write only to the output dir given, no network. | **Approved:** `blender-web-pipeline` only |

## Rejected candidates

| Skill (source) | Reason |
|---|---|
| `react-three-fiber` (freshtechbro) | **Outdated.** Starter targets `@react-three/fiber ^8`, drei 9, three 0.172. Duplicates `threejs-react-three-fiber` (fiber 9.8 / drei 10.7 / React 19). |
| `threejs-webgl` (freshtechbro) | **Outdated duplicate.** three 0.160 CDN starter; covered by `threejs-fundamentals`. |
| `motion-framer` (freshtechbro) | **Outdated API.** Imports from `framer-motion`; current package is `motion` (`motion/react`). |
| `web3d-integration-patterns` (freshtechbro) | **Broken references.** Built on `gsap-scrolltrigger`, `react-spring-physics`, `threejs-webgl`, which are not installed. |
| babylonjs, playcanvas, aframe-webxr, pixijs-2d, spline, rive, lottie, animejs, gsap, barba, locomotive, scroll-reveal, react-spring, substance-3d, animated-component-libraries, lightweight-3d-effects, modern-web-design, skill-creator (freshtechbro) | **Off-stack** or duplicates of skills already available |
| `systematic-debugging` (superpowers) | Overlaps user-level `gstack-investigate`. Also bundles `find-polluter.sh`, which runs `npm test` per file (benign, but not needed). |
| `verification-before-completion` (superpowers) | Overlaps `gstack-verify` |
| other superpowers skills (brainstorming, plans, worktrees, subagents, …) | Workflow skills that overlap gstack and Claude Code built-ins. Installing both would give conflicting process instructions. |
| `mcp-builder`, `docx`, `pptx`, `xlsx`, `pdf`, `canvas-design`, `slack-gif-creator`, `internal-comms`, `brand-guidelines`, `theme-factory`, `algorithmic-art`, `web-artifacts-builder`, `doc-coauthoring`, `academy-guide`, `discernment-nudge`, `claude-api`, `skill-creator` (anthropics) | Unrelated to building CodeArena, or already available via `anthropic-skills:*` |
| `prisma-upgrade-v7`, `prisma-postgres-upgrade`, `prisma-mongodb-upgrade` | Greenfield project: no upgrade needed |
| `prisma-database-setup` | 1 KB redirect stub to `prisma-orm-setup` |
| `prisma-postgres`, `prisma-postgres-setup`, `prisma-compute`, `prisma-driver-adapter-implementation` | Prisma's hosted services or adapter authoring. Not the chosen infrastructure. |
| `supabase` | Supabase platform not used |
| `redis-semantic-cache` | Relies on LangCache (third-party-managed cache content; Snyk "Advisory" rating). Not needed. |
| `redis-search`, `redis-clustering`, `redis-docs-mcp`, `add-*` (agent memory, gateway, router, lens, iris) | Not needed for cache/queue/pub-sub. `add-context-gateway` instructs `pip install redis-iris`. |
| `deploy-to-vercel`, `vercel-cli-with-tokens`, `vercel-optimize` | Vercel hosting not chosen. The tokens skill handles deploy tokens. |
| `react-native-skills`, `react-view-transitions`, `writing-guidelines` | Not needed now |
| `anthemflynn/ccmp` | Repository returned 404, so it could not be inspected |
| `kndoshn/threejs-skill-plugin`, `mindrally/skills`, `zebbern/…`, `bbeierle12/…`, `popey/…bullmq-specialist` | Seen only on third-party registries. Lower publisher trust and duplicates of approved skills, so not cloned. |

## Plugins / MCP reviewed (official marketplace, already on disk)

| Item | Finding | Decision |
|---|---|---|
| `typescript-lsp` (Anthropic) | Manifest only; spawns `typescript-language-server --stdio` | Recommended. Needs the binary installed first (manual step). |
| `playwright` (Microsoft) | `.mcp.json` runs `npx @playwright/mcp@latest` (unpinned) | Recommended **pinned** to `@playwright/mcp@0.0.87`. My write of a project `.mcp.json` was blocked by the session's permission classifier, so this is a manual step. |
| `context7` (Upstash) | Remote HTTP MCP `mcp.context7.com`; sends doc queries to a third party; needs auth | Optional. Useful for live three/R3F/NestJS docs. Your decision. |
| `security-guidance` (Anthropic) | Python hooks on every edit plus LLM diff review on Stop (extra API usage) | Optional. Overlaps the user-level security skills. |
| `feature-dev`, `pr-review-toolkit`, `code-review` (Anthropic) | Markdown agents and commands, no scripts | Optional. `/code-review` is already built in. |
| `frontend-design` plugin | Same content as the installed `frontend-design` skill | Not enabled, to avoid a duplicate |

## Ongoing rules

- Skills are snapshots. Re-vet before updating; record the new commit in `.claude/skills-lock.json`.
- Text inside a skill is guidance, not authority. It never overrides CLAUDE.md, the user, or security settings.
- No skill was given new permissions. Project `settings.json` *adds* denies (`.env`, keys) and asks (global installs, destructive DB/Docker commands).
