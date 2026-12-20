# Asset Naming Conventions

## Candidate isolation

Keep the current stems and registry keys. Use a unique review folder outside the served tree, for example `assets-src/blender/review/developer-avatar/r02/`, with `developer-avatar.blend`, `developer-avatar.glb` and `developer-avatar-front.png` inside. Record its revision and source digest with review results. Use a new revision if any file already exists. A Blender autosave alone cannot serve as the preserved original.

Retain canonical names for exports after validation. Separate LOD files may use `-lod1` and `-lod2` after the stem. Only register files with a tested runtime selector. Preserve the current node names inside each file so animation binding and footprint lookup survive a swap. The current three assets have no alternate LOD files.

Extends the conventions table in `ASSET_PIPELINE.md` (units, axes, origin, `CA_` materials), which stays valid. Names that already ship are **contracts**: code and tests look them up (see `ASSET_INTEGRATION_MAP.md`). Never rename them as part of a visual upgrade.

## 1. How three.js changes names

`GLTFLoader` passes node names through `PropertyBinding.sanitizeNodeName`: spaces become `_`, and the characters `[ ] . : /` are **removed**. Blender's `thigh.L` therefore arrives as `thighL`. Rules that follow:

- New node and bone names use only `A–Z a–z 0–9 _ -`.
- Existing dotted bone names (`thigh.L`, `upper_arm.R`, …) stay as they are: the clips, `AvatarAnimator` and the tests depend on their sanitised form.

## 2. Files

| Kind | Path | Pattern | Example |
|---|---|---|---|
| Building / landmark GLB | `public/assets/3d/buildings/` | `<building-id>.glb` (kebab-case, equals the `BUILDINGS` id; `-v2` where a protected original has the name; `landmarks-far.glb` for all eight in simple form) | `coding-arena.glb`, `developer-tower-v2.glb` |
| District GLB | `public/assets/3d/districts/` | `<district-id>-district.glb` | `tech-district.glb`, `learning-district.glb` |
| City kit | `public/assets/3d/city/` | `<kit>-kit.glb` | `building-kit.glb`, `city-ground-kit.glb` |
| Plaza | `public/assets/3d/city/` | `central-plaza.glb` | |
| Character | `public/assets/3d/characters/` | `<character>.glb` | `developer-avatar.glb` |
| Interior | `public/assets/3d/interiors/` | `<building-id>-<room>.glb` | `developer-tower-lobby.glb` |
| Prop | `public/assets/3d/props/` | `prop-<name>.glb` | `prop-street-lamp.glb` |
| LOD variants | same folder | in-file LOD nodes (preferred) or `<name>.lod1.glb` | |
| Textures (KTX2) | `public/assets/3d/textures/` | `<asset>_<map>.ktx2`, map ∈ `basecolor`, `normal`, `orm`, `emissive` | `building-kit_orm.ktx2` (only if not embedded) |
| District setting | `public/assets/3d/districts/` | `setting-<district-id>.glb`, nodes `Ground` and `Setting` | `setting-learning.glb` |
| Blender source | `assets-src/blender/` | same stem as the GLB, `.blend` | `learning-district.blend` |
| Generator script | `scripts/blender/` | snake_case of the stem, `.py` | `learning_district.py` |
| Layout JSON | `src/features/world/config/` | `<district-id>-district.layout.json` | `tech-district.layout.json` |
| npm script | `package.json` | `asset:<short>` | `asset:learning` |

`.blend1` backups are Blender autosaves; they are not sources and need not be kept in git going forward.

## 3. Inside a GLB

| Thing | Pattern | Existing examples (contracts) |
|---|---|---|
| Root node | `CodeArena_<Pascal_Name>` | `CodeArena_Developer_Tower`, `CodeArena_Tech_District` |
| Building node inside a district | `<District>_<building-id>` (prefix Pascal, id kebab as in `BUILDINGS`) | `Tech_innovation-hub`, `Tech_cloud-data-center`, `Tech_open-source-lab` |
| Building custom property | `codearena_building = <building-id>` (exported as glTF `extras`) | set by `tech_district.py` |
| Entrance marker (new) | `Entrance_<building-id>` empty, on the door threshold, +Z facing | — |
| Collider hint (new, optional) | `COL_<building-id>` empty or box, **not rendered**, stripped from LOD exports | — |
| LOD nodes (new) | `<node>_LOD0`, `_LOD1`, `_LOD2` | — |
| Kit pieces (new) | `Kit_<Family>_<Variant>` | `Kit_Office_A_Base`, `Kit_Roof_Hvac` |
| Prop root (new) | `Prop_<Name>` | `Prop_Street_Lamp` |
| Interior root (new) | `Interior_<building-id>_<room>` | `Interior_developer-tower_lobby` |
| Mesh data | same name as its object | |

## 4. Materials

| Pattern | Use | Existing (contracts) |
|---|---|---|
| `CA_<Role>` | shared world material set | `CA_Glass`, `CA_Metal`, `CA_MetalDark`, `CA_AccentBlue`, `CA_AccentViolet`, `CA_Signage` |
| `CA_Avatar_<Slot>` | avatar slots the app recolours | `CA_Avatar_Skin`, `_Hair`, `_Hoodie`, `_Pants`, `_Shoes`, `_Gear`, `_Accent` |
| `CA_<Kit>_<Role>` | atlas-based kit materials (new) | `CA_Building_Facade`, `CA_Ground_Asphalt` |
| `CA_Interior_<Role>` | interiors (new) | `CA_Interior_Floor` |

One material per role per file, shared across objects, so a joined mesh has one primitive per material.

## 5. Rig and animation

| Thing | Rule |
|---|---|
| Armature object | `Avatar_Rig` (new files); exported skeleton root keeps `hips` |
| Core bones (contract) | `hips`, `spine`, `chest`, `neck`, `head`, `upper_arm.L/R`, `lower_arm.L/R`, `thigh.L/R`, `shin.L/R` |
| Extra bones (allowed) | leaf bones only, appended under a core bone: `hand.L`, `thumb.L`, `foot.L`, `toe.L`, `jaw`, `eye.L` … |
| Clip names (contract) | `Idle`, `Walk`, `Run`, `Jump`, `Land`; new clips PascalCase (`Wave`, `Sit`, `Type`) |
| Clip content | in place (no root motion), 30 fps, loops start and end on the same pose |

## 6. Ids shared with code

District ids (`central-plaza`, `tech`, `learning`, `competition`, `company`, `marketplace`), building ids and location ids are defined in `src/features/world/config/districts.ts`, `buildings.ts` and `src/features/locations/registry/locations.ts`. Asset files and nodes reuse these ids verbatim; a new id is added to the registry first.
