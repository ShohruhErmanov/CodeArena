# Claude Code Environment Audit — CodeArena

Audit date: 2026-12-12 · Machine: Windows 11 Pro 10.0.26300 · Auditor: Claude Code (Opus 5.5)

## 1. Summary

| Item | Finding |
|---|---|
| Claude Code | 2.1.329, desktop app (Code tab) |
| Project root | `D:\Loyhalar\CodeArena`. It was **empty** before setup: no source, no git repo, no `package.json`. |
| Project CLAUDE.md | None before setup → created |
| Project `.claude/` | None before setup → created (`settings.json`, `skills/`, `skills-lock.json`) |
| User CLAUDE.md | None (`~/.claude/CLAUDE.md` absent) |
| User skills | 140 directories in `~/.claude/skills` (gstack suite, cybersecurity, Reels/video, design/UI) |
| User commands / agents | None (`~/.claude/commands`, `~/.claude/agents` absent) |
| Plugins enabled | `figma@claude-plugins-official` 2.2.211 (`43a06ff`), `postman@claude-plugins-official` 2.5.0 (`d1f1cb9`) |
| Marketplaces | `claude-plugins-official` → `anthropics/claude-plugins-official` |
| MCP servers (user) | `shohruh-ai-brain` (global). `stitch` exists only for project `D:/React js/FinCore` and does not apply here. |
| Connectors (session) | Claude Docs, Notion, Gmail, Google Drive, Google Calendar, Metricool, claude-artifacts, Figma, Postman, CapCut, Claude in Chrome, computer-use |
| User hooks | One `Stop` hook: `~/.claude/skills/gstack/hosts/claude/hooks/timeline-stop-hook` (gstack timeline) |

Nothing existing was modified. Every new file is project-scoped.

## 2. Toolchain

| Tool | Status | Note |
|---|---|---|
| Node.js | v20.20.0 | ⚠ **Node 20 reached end-of-life in April 2026.** Vite 8, NestJS 12 and Prisma 7 still accept it, but Prisma 8 RC needs ^22.18. Move to Node 22 or 24 LTS before scaffolding. |
| npm | 11.19.1 | OK |
| pnpm | not installed | Optional |
| git | 2.52.0 | OK; `core.autocrlf=true` (see §5) |
| Docker | 29.8.2 CLI | ⚠ Daemon **not running** (Docker Desktop / WSL `docker-desktop` distro stopped) |
| PostgreSQL client (`psql`) | not installed | Use the Docker image instead |
| Redis | not installed | Use the Docker image instead |
| Blender | not on PATH | Needed only for `blender-web-pipeline` scripts |
| GitHub CLI (`gh`) | not installed | Needed for PR workflows, GitHub Actions inspection |
| Python | `py` → 3.14.7; `python` alias → Microsoft Store stub | `webapp-testing` scripts need `py` + `pip install playwright` |
| Global npm packages | `ui-ux-pro-max-cli@2.15.0` | — |

## 3. Skills already available (user level, relevant to CodeArena)

| Area | Skills |
|---|---|
| UI / design | `ui-styling` (shadcn/ui + Tailwind), `ui-ux-pro-max`, `design-system`, `design`, `brand`, `banner-design`, `slides` |
| Security | `nestjs-security-scan`, `owasp-web`, `api-security`, `auth-security`, `docker-security`, `devsecops`, `llm-security`, `sql-injection-analysis`, `xss-analysis`, `ssrf-analysis`, `cloud-security`, `kubernetes-security` |
| Engineering workflow (gstack) | `gstack-verify`, `gstack-investigate`, `gstack-review`, `gstack-qa`, `gstack-qa-only`, `gstack-benchmark`, `gstack-health`, `gstack-cso`, `gstack-spec`, `gstack-plan-eng-review`, `gstack-plan-design-review`, `gstack-document-generate`, `gstack-diagram`, `gstack-ship`, `gstack-careful`, `gstack-guard` and others |
| Built-in (Claude Code) | `code-review`, `simplify`, `security-review`, `init`, `run`, `update-config` |
| Plugins | `figma:*` (design ↔ code, design systems), `postman:*` (API contracts, testing, mocking, CI) |
| Out of scope for CodeArena | Reels/video/motion skills (`3d-motion-graphics`, `remotion-video`, …) are for SHOHRUH.CYBER content. `3d-motion-graphics` mentions Three.js but is scoped to Reels, so it is not a duplicate. |

## 4. Gaps before setup

There were no skills for Three.js/R3F, 3D assets, React architecture, NestJS (only its security scan),
Prisma, PostgreSQL, Redis, testing discipline or browser E2E. See `SKILL_INSTALLATION_REPORT.md` for what
filled them.

## 5. Issues found

| Type | Finding | Action |
|---|---|---|
| Duplicates | None between the new project skills and user/plugin skills (checked by name against 140 user skills and 39 plugin-cache skills) | — |
| Broken references | `prisma-orm-setup` links to `prisma-postgres-upgrade`, `prisma-mongodb-upgrade`, `prisma-postgres-setup`. I left those out on purpose: they are upgrade guides and Prisma's hosted database. | Documented as a limitation |
| Outdated | Rejected candidates targeting R3F v8, three r160 and `framer-motion` imports (see security audit) | Not installed |
| Line endings | `git core.autocrlf=true` converts files to CRLF on checkout, so hashes taken on Windows differ from upstream. Pinned content was verified after normalising to LF. | Noted in `skills-lock.json` |
| Incompatible config | None found | — |
| Odd file | `~/.claude/.claude.json` (1 KB) sits inside `~/.claude`, which is unusual | Left untouched |
