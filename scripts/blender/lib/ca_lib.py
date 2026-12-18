"""Shared authoring library for CodeArena Blender scripts.

Usage inside Blender (MCP execute_blender_code, or --python):
    import sys; sys.path.insert(0, r"<repo>/scripts/blender/lib"); import ca_lib as ca
    kit = ca.Kit("learning-academy"); kit.box(...); kit.save_blend(p); kit.export_glb(p)

Coordinates are Blender metres: X east, Y north (three.js -Z), Z up. Entrances face -Y (three.js +Z).
Materials and colours come from src/three/materials/library.json, the file the app reads at runtime.
UVs are authored in metres; the app divides by the surface tile size, the Blender preview does the same.
"""
import json
import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

REPO = Path(__file__).resolve().parents[3]
LIBRARY = json.loads((REPO / "src/three/materials/library.json").read_text(encoding="utf8"))
ATMOSPHERE = json.loads((REPO / "src/three/lighting/atmosphere.json").read_text(encoding="utf8"))
TEXTURES = REPO / "public/assets/3d/textures"
# The first production models and sources: replacements get new file names (see scripts/assets/protected-assets.mjs).
ORIGINALS = {stem + ext for stem in ("developer-tower", "developer-avatar", "tech-district") for ext in (".glb", ".blend")}


def rgb(hex_color):
    def lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    h = hex_color.lstrip("#")
    return tuple(lin(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def _image(name, color):
    img = bpy.data.images.load(str(TEXTURES / (name + ".webp")), check_existing=True)
    img.colorspace_settings.name = "sRGB" if color else "Non-Color"
    return img


def material(name):
    """CA_* material from the shared library, with the tiling maps wired for Blender previews."""
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    spec = LIBRARY["materials"][name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    p = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    color = rgb(spec["color"])
    p.inputs["Base Color"].default_value = color
    p.inputs["Roughness"].default_value = spec["roughness"]
    p.inputs["Metallic"].default_value = spec["metalness"]
    if spec.get("emissive"):
        p.inputs["Emission Color"].default_value = color
        p.inputs["Emission Strength"].default_value = spec["emissive"]
    if spec.get("opacity", 1) < 1:
        p.inputs["Alpha"].default_value = spec["opacity"]
        m.surface_render_method = "BLENDED"
    m.use_backface_culling = not spec.get("doubleSided", False)
    m.diffuse_color = color[:3] + (spec.get("opacity", 1),)
    m.roughness, m.metallic = spec["roughness"], spec["metalness"]
    surface = spec.get("surface")
    if surface and (TEXTURES / (surface + "_color.webp")).exists():
        uv = nodes.new("ShaderNodeUVMap")
        uv.uv_map = "UVMap"
        scale = nodes.new("ShaderNodeMapping")
        tile = LIBRARY["surfaces"][surface]["tile"]
        scale.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1)
        link(uv.outputs[0], scale.inputs["Vector"])

        def tex(suffix, is_color):
            t = nodes.new("ShaderNodeTexImage")
            t.image = _image(f"{surface}_{suffix}", is_color)
            link(scale.outputs[0], t.inputs["Vector"])
            return t.outputs["Color"]
        mul = nodes.new("ShaderNodeMix")
        mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
        mul.inputs[0].default_value = 1
        sockets = [i for i in mul.inputs if i.type == "RGBA"]
        sockets[0].default_value = color
        link(tex("color", True), sockets[1])
        link(next(o for o in mul.outputs if o.type == "RGBA"), p.inputs["Base Color"])
        split = nodes.new("ShaderNodeSeparateColor")
        link(tex("orm", False), split.inputs[0])
        rough = nodes.new("ShaderNodeMath")
        rough.operation = "MULTIPLY"
        rough.inputs[1].default_value = spec["roughness"]
        link(split.outputs[1], rough.inputs[0])
        link(rough.outputs[0], p.inputs["Roughness"])
        bump = nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = spec.get("normalScale", 1)
        link(tex("normal", False), bump.inputs["Color"])
        link(bump.outputs[0], p.inputs["Normal"])
    return m


def new_scene(name):
    """Fresh named scene in this Blender. Refuses to run over a file outside the CodeArena sources."""
    path = bpy.data.filepath
    if path and "CodeArena" not in path and "scratchpad" not in path:
        raise RuntimeError("Refusing to touch a file that is not a CodeArena source: " + path)
    scene = bpy.data.scenes.new(name)
    window = bpy.context.window_manager.windows[0]
    window.scene = scene
    for other in [s for s in bpy.data.scenes if s is not scene]:
        bpy.data.scenes.remove(other)
    for data in (bpy.data.objects, bpy.data.meshes, bpy.data.curves, bpy.data.lights, bpy.data.cameras,
                 bpy.data.armatures, bpy.data.actions, bpy.data.materials, bpy.data.worlds, bpy.data.collections):
        for item in list(data):
            data.remove(item)
    scene.unit_settings.system = "METRIC"
    scene.render.fps = 30
    return scene


class Kit:
    """Collects parts under one named root; parts sharing a material become one primitive on export."""

    def __init__(self, node_name, origin=(0, 0, 0), scene=None):
        self.scene = scene or bpy.context.scene
        self.name = node_name
        self.origin = Vector(origin)
        self.collection = bpy.data.collections.new(node_name)
        self.scene.collection.children.link(self.collection)
        self.parts = []
        self.extras = {}

    # ------------------------------------------------------------ primitives
    def mesh(self, name, verts, faces, mat, bevel=0.0, smooth=False, matrix=None, uv=None, segments=2):
        data = bpy.data.meshes.new(name)
        data.from_pydata([tuple(v) for v in verts], [], faces)
        data.materials.append(material(mat))
        data.update()
        obj = bpy.data.objects.new(name, data)
        self.collection.objects.link(obj)
        if matrix is not None:
            obj.matrix_world = matrix
        for poly in data.polygons:
            poly.use_smooth = smooth
        self._metre_uv(obj, uv)
        if bevel:
            b = obj.modifiers.new("Edge", "BEVEL")
            b.width, b.segments, b.limit_method, b.harden_normals = bevel, segments, "ANGLE", True
            for poly in data.polygons:
                poly.use_smooth = True
            obj.modifiers.new("Normals", "WEIGHTED_NORMAL").keep_sharp = True
        self.parts.append(obj)
        return obj

    def _metre_uv(self, obj, uv):
        """Box projection in metres (u along the wall, v up), or explicit per-vertex coordinates."""
        data = obj.data
        layer = data.uv_layers.new(name="UVMap")
        world = obj.matrix_world
        rot = world.to_3x3()
        for poly in data.polygons:
            n = (rot @ poly.normal).normalized()
            for i in poly.loop_indices:
                index = data.loops[i].vertex_index
                if uv is not None:
                    layer.data[i].uv = uv[index]
                    continue
                v = world @ data.vertices[index].co
                if abs(n.z) > 0.7:
                    layer.data[i].uv = (v.x, v.y)
                else:
                    side = Vector((-n.y, n.x, 0)).normalized()
                    layer.data[i].uv = (v.dot(side), v.z)

    def box(self, name, center, size, mat, bevel=0.0, rot_z=0.0, segments=2, taper=(1.0, 1.0)):
        w, d, h = size
        tx, ty = taper
        verts = [(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0),
                 (-w / 2 * tx, -d / 2 * ty, h), (w / 2 * tx, -d / 2 * ty, h),
                 (w / 2 * tx, d / 2 * ty, h), (-w / 2 * tx, d / 2 * ty, h)]
        faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        # center is the middle of the base: easier to stack storeys.
        matrix = Matrix.Translation(Vector(center)) @ Matrix.Rotation(rot_z, 4, "Z")
        return self.mesh(name, verts, faces, mat, bevel, matrix=matrix, segments=segments)

    def prism(self, name, outline, z0, z1, mat, bevel=0.0, smooth=False, segments=2):
        """Extrudes a counter-clockwise (x, y) outline from z0 to z1."""
        n = len(outline)
        verts = [(x, y, z0) for x, y in outline] + [(x, y, z1) for x, y in outline]
        faces = [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
        faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        obj = self.mesh(name, verts, faces, mat, bevel, segments=segments)
        if smooth:
            for poly in obj.data.polygons[2:]:
                poly.use_smooth = True
        return obj

    def lathe(self, name, profile, mat, center=(0, 0, 0), sides=24, smooth=True, scale=(1, 1), arc=math.tau):
        """Revolves (radius, z) points; scale makes ellipses; arc < tau leaves an opening."""
        closed = arc > math.tau - 1e-6
        steps = sides if closed else sides + 1
        verts, uvs = [], []
        length = 0.0
        for j, (r, z) in enumerate(profile):
            if j:
                length += math.hypot(r - profile[j - 1][0], z - profile[j - 1][1])
            for i in range(steps):
                a = arc * i / sides
                verts.append((r * math.cos(a) * scale[0], r * math.sin(a) * scale[1], z))
                uvs.append((a * max(p[0] for p in profile), length))
        faces = []
        for j in range(len(profile) - 1):
            for i in range(sides):
                a, b = j * steps + i, j * steps + (i + 1) % steps
                faces.append((a, b, b + steps, a + steps))
        obj = self.mesh(name, verts, faces, mat, smooth=smooth, matrix=Matrix.Translation(Vector(center)), uv=uvs)
        self._clean(obj)
        return obj

    @staticmethod
    def _clean(obj):
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-5)
        bm.to_mesh(obj.data)
        bm.free()

    def tube(self, name, a, b, r0, mat, r1=None, sides=10, caps=True):
        a, b = Vector(a), Vector(b)
        axis = b - a
        r1 = r0 if r1 is None else r1
        verts = [(r * math.cos(i * math.tau / sides), r * math.sin(i * math.tau / sides), z)
                 for z, r in ((0, r0), (axis.length, r1)) for i in range(sides)]
        faces = [(i, (i + 1) % sides, sides + (i + 1) % sides, sides + i) for i in range(sides)]
        if caps:
            faces += [tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))]
        obj = self.mesh(name, verts, faces, mat, smooth=True,
                        matrix=Matrix.Translation(a) @ axis.to_track_quat("Z", "Y").to_matrix().to_4x4())
        for poly in obj.data.polygons:
            poly.use_smooth = len(poly.vertices) == 4
        return obj

    def text(self, name, body, center, height, mat, rot_z=0.0, depth=0.03, resolution=2, tracking=1.04):
        """Sign facing -Y (three.js +Z) before rot_z. height is the cap height in metres."""
        curve = bpy.data.curves.new(name, "FONT")
        curve.body, curve.align_x, curve.align_y = body, "CENTER", "CENTER"
        curve.size, curve.extrude, curve.resolution_u = height / 0.7, depth / 2, resolution
        curve.space_character = tracking
        curve.materials.append(material(mat))
        obj = bpy.data.objects.new(name, curve)
        self.collection.objects.link(obj)
        obj.matrix_world = (Matrix.Translation(Vector(center)) @ Matrix.Rotation(rot_z, 4, "Z")
                            @ Matrix.Rotation(math.pi / 2, 4, "X"))
        self.parts.append(obj)
        return obj

    # ------------------------------------------------------------ output
    def batch(self):
        """Evaluates every part and joins them into one object: one primitive per material."""
        bpy.context.view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        verts, faces, uvs, normals, mats, slots = [], [], [], [], [], []
        for obj in self.parts:
            ev = obj.evaluated_get(graph)
            geo = ev.to_mesh()
            geo.calc_loop_triangles()
            mat = obj.data.materials[0]
            if mat not in slots:
                slots.append(mat)
            start, world = len(verts), obj.matrix_world
            nm = world.to_3x3().inverted().transposed()
            verts.extend(world @ v.co - self.origin for v in geo.vertices)
            layer, corner = geo.uv_layers.active, geo.corner_normals
            for tri in geo.loop_triangles:
                a, b, c = (verts[start + i] for i in tri.vertices)
                if (b - a).cross(c - a).length_squared < 1e-14:
                    continue
                faces.append([start + i for i in tri.vertices])
                mats.append(slots.index(mat))
                for i in tri.loops:
                    uvs.append(tuple(layer.data[i].uv) if layer else tuple(verts[start + geo.loops[i].vertex_index][:2]))
                    normals.append((nm @ corner[i].vector).normalized())
            ev.to_mesh_clear()
        data = bpy.data.meshes.new(self.name)
        data.from_pydata(verts, [], faces)
        for mat in slots:
            data.materials.append(mat)
        data.polygons.foreach_set("material_index", mats)
        data.polygons.foreach_set("use_smooth", [True] * len(faces))
        data.uv_layers.new(name="UVMap").data.foreach_set("uv", [c for uv in uvs for c in uv])
        data.update()
        data.normals_split_custom_set(normals)
        old = bpy.data.objects.get(self.name)
        if old:
            bpy.data.objects.remove(old)
        out = bpy.data.objects.new(self.name, data)
        out.location = self.origin
        for key, value in self.extras.items():
            out[key] = value
        return out


def export_glb(objects, path, animations=False, parent=None):
    """Exports only `objects` (batched roots). Materials carry library values; the app adds the maps."""
    if Path(path).name in ORIGINALS:
        raise RuntimeError("Original model files are protected: " + str(path))
    scene = bpy.context.scene
    stage = bpy.data.collections.new("Export only")
    scene.collection.children.link(stage)
    for obj in objects:
        if obj.name not in scene.objects:
            stage.objects.link(obj)
    if parent:
        root = bpy.data.objects.new(parent, None)
        stage.objects.link(root)
        for obj in objects:
            obj.parent = root
        objects = [root, *objects]
    for obj in scene.objects:
        obj.select_set(obj in objects)
    bpy.context.view_layer.objects.active = objects[0]
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(path), export_format="GLB", use_selection=True, export_yup=True, export_apply=not animations,
        export_animations=animations, export_image_format="NONE", export_cameras=False, export_lights=False,
        export_extras=True, export_texcoords=True, export_normals=True)
    return report(objects, path)


def report(objects, path):
    info = {"glb": os.path.basename(path), "bytes": os.path.getsize(path), "objects": {}}
    for obj in objects:
        if obj.type != "MESH":
            continue
        obj.data.calc_loop_triangles()
        box = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        info["objects"][obj.name] = {
            "triangles": len(obj.data.loop_triangles), "materials": [m.name for m in obj.data.materials],
            "min": [round(min(c[i] for c in box), 2) for i in range(3)],
            "max": [round(max(c[i] for c in box), 2) for i in range(3)]}
    print("CODEARENA_EXPORT_REPORT " + json.dumps(info))
    return info


def save_blend(path):
    """Saves the editable master (parts, modifiers, live text). Never overwrites the original sources."""
    path = Path(path)
    if path.name in ORIGINALS:
        raise RuntimeError("Original source files are protected: " + str(path))
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, copy=True, relative_remap=False)
    return path.stat().st_size


# ---------------------------------------------------------------- review renders
def studio(target=(0, 0, 2), eye=(10, -16, 6), lens=40, size=(1280, 800)):
    """Blue-hour review lighting built from src/three/lighting/atmosphere.json."""
    scene = bpy.context.scene
    world = bpy.data.worlds.get("CA Dusk") or bpy.data.worlds.new("CA Dusk")
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out, bg = nt.nodes.new("ShaderNodeOutputWorld"), nt.nodes.new("ShaderNodeBackground")
    ramp, sep, geo = nt.nodes.new("ShaderNodeValToRGB"), nt.nodes.new("ShaderNodeSeparateXYZ"), nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(geo.outputs["Generated"], sep.inputs[0])
    # Colour ramps start at 0: remap the vertical direction from -1..1 to 0..1.
    remap = nt.nodes.new("ShaderNodeMapRange")
    remap.inputs["From Min"].default_value = -1
    nt.links.new(sep.outputs[2], remap.inputs["Value"])
    nt.links.new(remap.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    nt.links.new(bg.outputs[0], out.inputs[0])
    stops = ramp.color_ramp.elements
    while len(stops) < len(ATMOSPHERE["sky"]):
        stops.new(1)
    for i, stop in enumerate(ATMOSPHERE["sky"]):
        stops[i].position = (stop["at"] + 1) / 2
        stops[i].color = rgb(stop["color"])
    bg.inputs[1].default_value = ATMOSPHERE["skyStrength"]
    scene.world = world
    light = bpy.data.lights.new("Key", "SUN")
    key = ATMOSPHERE["key"]
    light.energy, light.angle, light.color = key["intensity"], 0.02, rgb(key["color"])[:3]
    lamp = bpy.data.objects.new("Key", light)
    lamp.rotation_euler = Vector((key["offset"][0], -key["offset"][2], key["offset"][1])).to_track_quat("Z", "Y").to_euler()
    scene.collection.objects.link(lamp)
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    aim(cam, eye, target, lens)
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = 32
    scene.eevee.use_raytracing = True
    scene.eevee.use_shadows = True  # off by default in scenes created from Python
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.exposure = math.log2(ATMOSPHERE["exposure"])
    return cam


def aim(cam, eye, target, lens=40):
    cam.location = eye
    cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    cam.data.clip_end = 1000


def render(path):
    bpy.context.scene.render.filepath = str(path)
    bpy.context.scene.render.image_settings.file_format = "PNG"
    bpy.ops.render.render(write_still=True)
