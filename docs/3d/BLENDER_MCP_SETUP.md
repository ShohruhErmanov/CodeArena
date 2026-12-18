# Blender: MCP status and headless pipeline

## Probe result · Claude Code · 2026-12-15

**Passed.** Blender MCP is usable for production. The probe ran in a separate Blender 4.5.10 LTS that Claude started for this purpose: `--factory-startup --offline-mode`, its own `BLENDER_USER_RESOURCES` profile, add-on file checked against the pinned SHA-256, server on 127.0.0.1:9876. Before any change the scene query returned an unsaved scene with 0 objects. Telemetry consent was `false`; Poly Haven, Sketchfab, Poly Pizza, Tripo, Hunyuan3D, Hyper3D and Meshy all reported `off`.

| Operation | Tool | Result |
|---|---|---|
| Status, scene query | `get_addon_status`, `get_scene_info` | protocol 15 on both sides; empty scene |
| Mesh, bevel, UV, material, light, camera | `execute_blender_code` | asymmetric 1 m reference object with a UV grid |
| Two-joint rig, automatic weights, action | `execute_blender_code` | 112 vertices weighted, 30-frame bend |
| Preview and render | `look`, EEVEE | both produced images |
| `.blend` save and reopen | `execute_blender_code` | 500,309 B |
| GLB export | `execute_blender_code` | 53,632 B with an embedded PNG; 35,672 B without |
| three.js parse | `GLTFLoader` in Node | 454 triangles, 1 skin, clip `Bend` 1.25 s. The textured file was not parsed in Node (no image decoder there) |

Known limits: the bridge keeps its old socket after Blender restarts, so the first call then fails with WinError 10054 and the second one works. After `wm.open_mainfile` the window context is gone until the next call, so run export in a separate call. Scenes created with `bpy.data.scenes.new` have EEVEE shadows switched off; `ca_lib.studio()` switches them on.

Not used: `search_assets`, `import_asset`, `generate_3d`.

## Current connection check · Claude Code · 2026-12-15

**Registered in Claude Code; Blender itself not yet verified. Production modelling has not started.** With the user's approval the command below was run on 2026-12-15 (local scope). `claude mcp get blender` reports the bridge as connected. That proves only that the bridge process starts: Blender was closed, so no Blender tool has been called and the scratch probe is still pending. The table records the state before registration. This section supersedes the Codex check below, which predates the bridge install.

| Check | Result |
|---|---|
| Blender tools in the session | none (tool search returns nothing) |
| `claude mcp list` | no Blender server; no `.mcp.json` in the repo |
| Codex registration | present (`mcp_servers.blender`). It applies to Codex only |
| Bridge (MCP for Blender 2.2.6) | installed at `%LOCALAPPDATA%/CodeArena-MCP/blender-2.2.6/env/Scripts/mcp-for-blender.exe`; not started in this check |
| Blender add-on | both installed copies and the bridge's bundled copy have the same SHA-256, equal to the hash pinned in `scripts/blender/reference_mcp.py` |
| Blender 4.5 | installed, not running; nothing listens on 127.0.0.1:9876 |

The missing link was the Claude Code registration, added with:

```powershell
claude mcp add blender --scope local -e DISABLE_TELEMETRY=true -- "$env:LOCALAPPDATA\CodeArena-MCP\blender-2.2.6\env\Scripts\mcp-for-blender.exe" --host 127.0.0.1 --port 9876
```

`local` scope limits it to this project on this computer and writes nothing to the repository. To undo it: `claude mcp remove blender --scope local`. Tools load when a session starts, so restart the session afterwards. Then start a separate, empty Blender with the add-on server on 9876 and run the probe in "Resume safely". Keep the asset download and generator integrations off.

## Earlier connection check · Codex · 2026-12-13

**Unavailable to this session.** Searching the live tool registry returned zero Blender tools. Both the resource and template queries returned `unknown MCP server 'blender' for the selected environment`. The user Codex configuration had no Blender reference. The local executable reported **Blender 4.5.10 LTS**. A host-side read-only check confirmed that Blender owned the loopback listener on port 9876. The open Blender window showed unsaved work. No connection was made directly to the socket and the scene was left untouched.

The missing link is the MCP client registration and tool exposure. A running add-on alone does not provide tools to this chat. The Claude Code and headless results below are historical evidence. For this reconstruction the primary authoring interface is Blender MCP. The previous recommendation to use headless production independently is superseded.

| Operation | Verified through MCP here |
|---|---|
| Scene discovery, object creation, mesh editing, modifiers | Blocked |
| UVs, materials, lighting, cameras, rendering | Blocked |
| Skeleton, skin weights, actions and animation playback | Blocked |
| Save, reopen, GLB/glTF export and round trip | Blocked |

### Resume safely

1. Register the reviewed Blender MCP bridge in the **active Codex client** and refresh the session. Verify tool discovery and server identity. Configuration in a different client only covers that client.
2. Protect the unsaved scene. Use a separate, identifiable scratch instance and endpoint. Verify its identity and file state through a read-only scene query before any mutation. Stop if it points to the working scene or the endpoint is ambiguous.
3. Exercise the operation matrix on a disposable asymmetric one-metre reference object and a two-joint animated test piece. Add a UV checker, bevel, light and camera. Use a unique scratch directory outside production paths. Record tool names, Blender version and any missing operation. Only use reviewed Blender Python through the connected session for a specific missing operation and record why.
4. Render a still, save and reopen the scratch source, export binary glTF, verify referenced images and parse it with the application loader. Check scale, normals, UVs, skin and clip playback. Record evidence in [3D_ACCEPTANCE_REPORT.md](3D_ACCEPTANCE_REPORT.md) before starting [the production pipeline](BLENDER_PIPELINE.md).

No temporary scene, export or render was attempted here. No client configuration was changed.

## Previous Claude Code and headless observations

Audit date: 2026-12-13 (Phase 0). Blender **4.5.10 LTS** (build 2026-05-19) at `C:/Program Files/Blender Foundation/Blender 4.5/blender.exe`.

## 1. MCP status: not connected

| Check | Result |
|---|---|
| Blender tools in this Claude Code session (tool registry search for "blender") | **none**. No Blender MCP tool can be called from the agent today. |
| Blender MCP server configured for Claude Code (user, project `.mcp.json`, plugins) | **none** (no `.mcp.json` in the repo, no Blender entry in the user config) |
| Blender-side add-on | **installed**: "MCP for Blender" v1.8 (Siddharth Ahuja), as both `addon.py` and `blender_mcp.py` (identical, 301,352 B) in `%APPDATA%/Blender Foundation/Blender/4.5/scripts/addons/` |
| Add-on socket | a Blender GUI instance (`blender.exe`, PID 26120 at audit time) was **listening on 127.0.0.1:9876**, so the add-on's server was running |
| `uv` / `uvx` (needed to run the `blender-mcp` server) | installed, 0.13.8 |

So the Blender half of the bridge was running, but the Claude half (the MCP server process that exposes tools) was not configured in this session. This audit did not connect to port 9876 and did not touch the running Blender instance, which may hold unsaved user work.

### What the add-on would expose, and why it needs care

The add-on's command surface includes `get_scene_info`, `get_viewport_screenshot`, **`execute_code`** (arbitrary Python inside Blender), and integrations that **download third-party assets or call paid generators**: Poly Haven, Sketchfab, Hyper3D Rodin and Meshy (309 references in the add-on). For CodeArena:

- Project rule: **no external or unlicensed assets**. Poly Haven is CC0, but Sketchfab licences vary per model and AI-generated meshes (Hyper3D, Meshy) have provenance and terms questions. Keep all of these **off** for this project.
- `execute_code` on a localhost socket is arbitrary code execution for any local process that can reach the port. Run the server only while working, and never expose the port beyond 127.0.0.1.
- Interactive edits made through MCP are not reproducible. **The generator scripts in `scripts/blender/` stay the source of truth**: anything tried through MCP must be ported back into a script before it ships.

### How to connect it later (user action, not done in Phase 0)

1. Decide whether MCP is wanted at all. The headless pipeline below already covers every operation Phase 1–8 needs. MCP adds live viewport screenshots and interactive scene inspection.
2. If yes, the user adds the `blender-mcp` server to Claude Code (for example `claude mcp add blender -- uvx blender-mcp`, after vetting the package like a skill, per `SKILL_SECURITY_AUDIT.md`), restarts the session, opens Blender, and starts the add-on's server from *View3D › Sidebar › MCP for Blender* with the asset-integration checkboxes off.
3. A new session then lists the Blender tools; record the tool names and the vetting result in this file.

## 2. Headless pipeline: verified working

`scripts/blender/run-blender.mjs` runs `blender --background --factory-startup --python <script> -- <out.glb> [<out.blend>]`, then requires a `CODEARENA_EXPORT_REPORT` line and a non-empty GLB. `--factory-startup` means the MCP add-on and any user preferences are **not** loaded during asset builds.

### Capability probe (this audit)

A throwaway script (`probe.py`, kept in the session scratchpad, never in `public/` or `assets-src/`) built a scene from scratch and exercised each operation. Total run time 21 s, exit code 0.

| Operation | Result | Evidence |
|---|---|---|
| Create objects | ✅ | cube, cylinder, armature, camera, sun |
| Mesh editing (bmesh + edit-mode operators) | ✅ | extrude, inset, subdivide → 59 verts / 60 faces |
| Materials (Principled BSDF, emission, image texture node) | ✅ | `CA_Probe_Metal`, `CA_Probe_Accent`; packed generated image |
| UVs | ✅ | Smart UV Project + a second UV channel (`UVMap_Lightmap`) |
| Modifiers | ✅ | Bevel and Array applied; Decimate and Weighted Normal applied at export |
| Rigging | ✅ | 2-bone armature, `ARMATURE_AUTO` heat weights: 504 vertices with partial weights per bone (smooth skinning works headless) |
| Animation | ✅ | two actions (Idle, Walk) pushed to NLA tracks; object keyframes |
| Rendering | ✅ | Workbench, **EEVEE Next** and Cycles (CPU, 4 samples) each wrote a 320×180 PNG |
| Save `.blend` | ✅ | 135,877 B, compressed |
| GLB export | ✅ | 102,144 B, skin + 2 animations + WebP texture (`EXT_texture_webp`) |
| GLB export with Draco | ✅ | 21,972 B with `KHR_draco_mesh_compression` (PNG texture; not size-comparable with the WebP export) |
| Re-import GLB into Blender | ✅ | objects, 2 actions, 2 materials, 1 image restored |
| Parse in three.js `GLTFLoader` (Node) | ✅ | texture-free re-export: 2,126 triangles, clips Idle 2.00 s and Walk 1.00 s |

The three production GLBs were also re-parsed with `GLTFLoader` (triangles: tower 6,056, avatar 2,362, Tech 7,184; avatar clips present).

### Limits and blockers

| Item | Status | Impact |
|---|---|---|
| Blender MCP tools | not available | no live viewport from the agent; use workbench/EEVEE renders written to a scratch folder (`CODEARENA_PREVIEW_DIR` already exists for the avatar) |
| meshopt, quantization, KTX2 | **not producible by Blender** | needs `@gltf-transform/cli` (+ `toktx`/KTX-Software for KTX2). Not installed: a dependency decision for Phase 1 |
| Draco | Blender can export it | the app disables Draco because drei would fetch the decoder from gstatic.com; self-host `three/examples/jsm/libs/draco` or stay meshopt-only |
| Node parse of textured or Draco GLBs in tests | images need a DOM decoder, Draco needs `DRACOLoader` + decoder | asset tests must check structure from the JSON chunk, or strip textures in a test copy |
| System Python | not on PATH | irrelevant: Blender bundles its own Python |
| Blender GUI running with the MCP add-on server on :9876 | observed | do not run asset builds that write the same `.blend` while it is open in the GUI |

## 3. Recommendation

Keep the headless, script-driven pipeline as the production path (reproducible, reviewable, CI-friendly). Treat MCP as an optional inspection tool, connected only after the user vets it, with the third-party asset features disabled.
