# CodeArena Sketchfab MCP

An MCP server (STDIO) and local CLIs that let ChatGPT Desktop and Claude Code find, licence-check, download and prepare
Sketchfab models for CodeArena. It uses the official Sketchfab Data API v3 and Download API; it never
bypasses a download restriction. Pipeline guide: [docs/3d/SKETCHFAB_PIPELINE.md](../docs/3d/SKETCHFAB_PIPELINE.md).

## Setup

```powershell
npm --prefix sketchfab-mcp install
npm --prefix sketchfab-mcp run build
$env:CODEARENA_ROOT = (Get-Location).Path
node sketchfab-mcp/test/smoke.mjs --init
```

Use [Desktop registration](../docs/3d/CHATGPT_DESKTOP_MCP.md) for the working directory, local configuration and acceptance checks. Existing clients must supply the absolute CODEARENA_ROOT environment variable when starting Node. Use the compiled entry point directly. Never send npm banners to the protocol stream.

Search, details, licences, authors and previews need no account. Downloads need one of:

1. **OAuth 2.0 (recommended).** Follow [Sketchfab registration](https://sketchfab.com/developers/oauth). The [official example](https://sketchfab.com/developers/oauth/python) lists support@sketchfab.com for obtaining client credentials. Include the app name CodeArena, grant type Authorization Code, the exact redirect URI `http://127.0.0.1:53682/callback`, and your Sketchfab username.
2. **Personal API token (fallback).** `SKETCHFAB_API_TOKEN` in the user environment outside the checkout. OAuth wins when both exist.

Do not commit credentials. For each approved model run `npm --prefix sketchfab-mcp run approve -- <uid> <category>` at the project root. Follow the [approval procedure](../docs/3d/SKETCHFAB_PIPELINE.md) for single-use grants. OAuth sign-in alone does not authorize a batch.

### Windows OAuth setup

From the checkout root in an interactive PowerShell terminal:

```powershell
npm.cmd run mcp:build
npm.cmd --prefix sketchfab-mcp run auth -- setup
```

Enter the Client ID and Client Secret separately when prompted. Both fields are hidden. Do not paste credentials into chat, commands, screenshots or TOML. The command stores the pair under `%USERPROFILE%\.codearena\sketchfab-client.dpapi` using Windows current-user protection. It reuses an existing application. The legacy environment variables `SKETCHFAB_CLIENT_ID` and `SKETCHFAB_CLIENT_SECRET` take precedence as a pair. Do not mix sources. A partial environment configuration must be corrected first.

Open the printed authorization link on this computer within five minutes. Verify the Sketchfab domain, review the app permissions and authorize. Leave the terminal open until the loopback callback completes. Check `npm.cmd --prefix sketchfab-mcp run auth -- status` for `"kind": "oauth"`. For an expired link run `npm.cmd --prefix sketchfab-mcp run auth` again. Restart the Desktop MCP server after rebuilding, then check `sketchfab_auth_status`.

The original OAuth token store remains separate at `~/.codearena/sketchfab-oauth.json`. Treat this file as sensitive. The app uses a refresh token when available. The CLI logout command removes the token file only. To rotate the encrypted application credentials, preserve the prior file under another name outside the checkout and run setup again. Do not share the file or copy it between Windows accounts.

## Tools

| Tool | Needs auth | What it does |
|---|---|---|
| `sketchfab_search_models` | no | One search, every result scored and gated |
| `codearena_find_assets` | no | Several searches for one need, merged and ranked |
| `sketchfab_get_model_details` | no | Selected metadata and the licence gate result |
| `sketchfab_get_model_license` | no | The licence and what it requires of CodeArena |
| `sketchfab_check_download_permission` | no | Gate, authorization state, already-downloaded check |
| `sketchfab_get_author_info` | no | Author profile for attribution |
| `sketchfab_get_model_preview` | no | Thumbnail image (to judge it visually) and viewer link |
| `sketchfab_auth_status` | no | OAuth / API token / none, without secrets |
| `sketchfab_request_download` | yes | Formats and sizes on offer (links are not shown; they expire in minutes) |
| `sketchfab_download_model` | yes | GLB into `assets-src/external/sketchfab/<uid>/`, registry entry, never twice |
| `codearena_process_asset` | no | Blender clean-up + WebGL optimisation into `public/assets/3d/external/` |

Additional tools inspect the project, Git state, 3D architecture and asset inventory, check the Blender bridge, stage and inspect jobs, return PNG previews, publish GLBs, integrate placements, verify metrics and prepare reviews. Use `node sketchfab-mcp/test/smoke.mjs --init` to list the compiled server's tools.

## Licence gate (mandatory, before any score)

Eligible: downloadable by the author's choice, free, not protected or age-restricted, a GLB/glTF archive,
and a licence in `SKETCHFAB_ALLOWED_LICENSES` (default `cc0,by`; `by-sa` opt-in). NonCommercial, NoDerivatives,
Sketchfab Standard/Free Standard/Editorial and paid models are always rejected, as is any model whose licence
cannot be resolved from Sketchfab's own licence list.

## Score (0–100, eligible models only)

Relevance 30% · geometry 20% · textures and materials 15% · download size 20% · reusability 15%, against a
budget class (`prop`, `furniture`, `vegetation`, `building`) in `src/scoring.ts`. Below 45 is not selected.
Metadata cannot judge looks: compare the top candidates with `sketchfab_get_model_preview` before choosing.

## Tests

`npm --prefix sketchfab-mcp test` (gate, scoring, retries, OAuth exchange and refresh, registry, downloads with
expired links and duplicates; no network).
