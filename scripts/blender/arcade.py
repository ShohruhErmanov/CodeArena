"""Build one Arcade model. Run via run-blender.mjs in factory background mode."""
import sys
from pathlib import Path

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
import meridian as m
from arcade_heroes import HEROES
from arcade_courts import COURTS
from arcade_kit import kit

ca = m.ca


def construct(name):
    if name in ("street-props", "building-kit"):
        return kit(name)
    if name in HEROES:
        ca.new_scene("Arcade / " + name)
        base = m.lm.build(name)
        additions = ca.Kit("Solar screens / " + name)
        HEROES[name](additions)
        base.parts.extend(additions.parts)
        return [base]
    district = name.removeprefix("setting-")
    kits = m.ds.build(district)
    detail = kits[-1]
    for obj in detail.parts:
        if district == "company" and obj.name.startswith("Leaves"):
            # The shared leaf material already draws both sides. Remove only
            # identical vertex triples on the clipped hedges.
            mesh = bmesh.new()
            mesh.from_mesh(obj.data)
            seen = set()
            for face in list(mesh.faces):
                key = frozenset(face.verts)
                if key in seen:
                    mesh.faces.remove(face)
                seen.add(key)
            mesh.to_mesh(obj.data)
            mesh.free()
        for mod in obj.modifiers:
            if mod.type == "BEVEL":
                mod.segments = 1
    original = ca.Kit("Meridian / " + district)
    m.SETTINGS[district](original)
    # The legacy sails share vertices between opposing triangles. Give each
    # side its own normals and UVs before Blender validates the joined mesh.
    for sail in list(original.parts):
        if sail.name.startswith("Reading sail"):
            points = [v.co.copy() for v in sail.data.vertices]
            finish = sail.data.materials[0].name
            original.parts.remove(sail)
            bpy.data.objects.remove(sail, do_unlink=True)
            original.mesh("Canopy", points, [(0,1,2),(0,2,3)], finish)
            original.mesh("Lining", points, [(2,1,0),(3,2,0)], finish)
    detail.parts.extend(original.parts)
    court = ca.Kit("Arcade / " + district)
    COURTS[district](court)
    detail.parts.extend(court.parts)
    return kits


def main():
    if not bpy.app.background or bpy.data.filepath:
        raise RuntimeError("Factory background process required")
    glb, source, name = sys.argv[sys.argv.index("--") + 1:]
    preview = Path(glb).with_suffix(".png")
    if any(p.exists() for p in (Path(glb), Path(source), preview)):
        raise FileExistsError("Choose a new output directory")
    kits = construct(name)
    bpy.context.view_layer.update()
    # Frame the editable assembly in its native coordinate system.
    corners = [obj.matrix_world @ m.Vector(v) for k in kits for obj in k.parts for v in obj.bound_box]
    lo, hi = [m.Vector(f(c[i] for c in corners) for i in range(3)) for f in (min, max)]
    target = (lo + hi) / 2
    span = max((hi-lo).x, (hi-lo).y, 1.55*(hi-lo).z)
    eye = target + span * m.Vector((.61, -1.38, .62))
    if name == "setting-central-plaza":
        target, eye = (0,-17,2), (10,-31,7)
    ca.studio(target, eye, 30, (800, 480))
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 5
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 5
    scene.render.filepath = "//" + preview.name
    bpy.ops.file.pack_all()
    ca.save_blend(source)
    ca.render(preview)
    batches = [k.batch() for k in kits]
    for obj in batches:
        # Kit.batch already subtracts the contact-sheet offset in vertex space.
        # Three places each piece independently, so the exported pivot is local.
        obj.location = (0, 0, 0)
        if obj.data.validate(verbose=True) or not obj.data.uv_layers:
            raise ValueError("Invalid mesh or missing UVs: " + obj.name)
    ca.export_glb(batches, glb)


if __name__ == "__main__":
    main()
