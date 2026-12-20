# Reviewing CodeArena assets with Git and GitHub

## Inspect first

Use `codearena_git_status` for the branch and HEAD, `codearena_git_diff` for staged and unstaged line counts and untracked paths, or `codearena_inspect_git` to combine them. Names are bounded and filtered for sensitive files. No patch contents are sent. Inspect the actual patch locally for the exact paths being delivered. Existing unrelated changes belong to the user.

`codearena_git_sync_status` checks the credential-free GitHub origin through local Git, reads the live branch and main refs, then compares both with HEAD using locally available history. It does not fetch, push or change refs. An unavailable commit is reported as missing history. If needed, use the separately authenticated GitHub connector to inspect the remote commit or compare branches. Missing branches, diverged histories, or different local and remote tips require reconciling the intended base before publishing.

## Prepare locally

1. Get explicit authorization for a branch and confirm a clean worktree and the agreed base. Use the host's Git client to create the agreed branch only after these checks. Stop on unrelated changes. Keep current work intact.
2. Call `codearena_prepare_review` with the integrated asset id. Review its four files individually. They are the small source metadata JSON, optimized GLB, registry and placements. Check attribution, source URL, licence, modifications and every changed placement. Keep original downloads, approval receipts, Blender staging, machine config, private files, signed URLs and tokens out of Git.
3. Run the following in the trusted local checkout. These commands run project code and stay outside the MCP command surface.

```powershell
npm.cmd run mcp:build
npm.cmd run mcp:test
npm.cmd test
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
git diff --check
git diff --cached --check
```

4. Check the model in the city at low and high quality, district transitions, clearance, mobile layout, draw calls and credits. Review the current branch against the remote again. Stage only approved files or hunks. Inspect the cached diff, names and sizes. Require explicit approval for the exact commit. Obtain separate approval before pushing the intended branch. Never use blanket staging, history rewriting or a force push.

## Storage and PRs

The current attributes mark GLBs as binary. That alone does not enable Git LFS. Use compact optimized files within the reviewed category budget in `sketchfab-mcp/src/scoring.ts`. Hold large models and editable source files locally until a maintainer selects Git LFS or approved versioned storage and verifies checkout/deployment support. Preserve the licence and accessible attribution wherever the asset ships.

When requested, draft a PR summary with the verified base and head, model provenance, size and triangle changes, screenshots, tests and remaining risks. Use the authenticated GitHub connector or authorized GitHub CLI only after verifying the remote branch contains the reviewed commit and the user requested publication. A local MCP registration grants no GitHub access. No branch, commit, push or PR is created by the inspection tools.
