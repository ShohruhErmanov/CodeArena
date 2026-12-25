"""Helpers shared by the vehicle scripts: load a third-party car in the car frame and find its loose parts.

Car frame (Blender): X across (the driver's side, the car's left, is +X), front toward -Y, Z up, origin at the
bottom centre, metres. It becomes x = X, y = Z, z = -Y in three.js, so the car faces +Z there.
"""
import math
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector


def load(path):
    """Imports a .glb, .gltf, .fbx or .obj into an empty scene."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    suffix = Path(path).suffix.lower()
    if suffix in {".glb", ".gltf"}:
        bpy.ops.import_scene.gltf(filepath=str(path))
    elif suffix == ".fbx":
        bpy.ops.import_scene.fbx(filepath=str(path))
    elif suffix == ".obj":
        bpy.ops.wm.obj_import(filepath=str(path))
    else:
        raise SystemExit(f"Unsupported source format: {suffix}")


def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH"]


def coords(mesh):
    co = np.empty(len(mesh.vertices) * 3, np.float32)
    mesh.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


def normalise(height, yaw_degrees):
    """Bakes transforms and parents into the meshes and moves the car into the car frame. Names each object
    "<parent>/<name>" in the custom property "path", so parts can be found by the author's own grouping."""
    objs = meshes()
    bpy.context.view_layer.update()
    turn = Matrix.Rotation(math.radians(yaw_degrees), 4, "Z")
    for o in objs:
        o["path"] = (o.parent.name if o.parent else "") + "/" + o.name
    placed = [(o, turn @ o.matrix_world) for o in objs]
    for o, matrix in placed:
        if o.data.users > 1:
            o.data = o.data.copy()
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
        o.data.transform(matrix)
        if matrix.determinant() < 0:
            o.data.flip_normals()
    for o in [o for o in bpy.context.scene.objects if o.type != "MESH"]:
        bpy.data.objects.remove(o, do_unlink=True)
    lo = np.min([coords(o.data).min(0) for o in objs if o.data.vertices], 0)
    hi = np.max([coords(o.data).max(0) for o in objs if o.data.vertices], 0)
    scale = height / float(hi[2] - lo[2])
    centre = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]))
    for o in objs:
        o.data.transform(Matrix.Scale(scale, 4) @ Matrix.Translation(-centre))
        o.data.update()
    return scale


def face_table(mesh):
    """Per face: centre, bounds and loose-part number (faces joined by vertex position, so UV seams do not split)."""
    n = len(mesh.polygons)
    co = coords(mesh)
    loops = np.empty(len(mesh.loops), np.int64)
    mesh.loops.foreach_get("vertex_index", loops)
    start = np.empty(n, np.int64)
    total = np.empty(n, np.int64)
    mesh.polygons.foreach_get("loop_start", start)
    mesh.polygons.foreach_get("loop_total", total)
    _, weld = np.unique(np.round(co, 4), axis=0, return_inverse=True)
    weld = weld.reshape(-1)
    face_of = np.repeat(np.arange(n), total)
    corner = weld[loops]
    first = corner[start]
    label = np.arange(weld.max() + 1 if len(weld) else 0)
    a, b = corner, first[face_of]
    while True:
        low = np.minimum(label[a], label[b])
        before = label.copy()
        np.minimum.at(label, a, low)
        np.minimum.at(label, b, low)
        label = label[label]
        if np.array_equal(before, label):
            break
    while not np.array_equal(label, label[label]):
        label = label[label]
    pts = co[loops]
    lo = np.minimum.reduceat(pts, start) if n else np.zeros((0, 3))
    hi = np.maximum.reduceat(pts, start) if n else np.zeros((0, 3))
    centre = np.add.reduceat(pts, start) / total[:, None] if n else np.zeros((0, 3))
    return {"centre": centre, "lo": lo, "hi": hi, "part": label[first], "tris": total - 2}


def islands(table):
    """[(face mask index array, lo, hi, triangles)] for every loose part."""
    result = []
    order = np.argsort(table["part"], kind="stable")
    if not len(order):
        return result
    parts = table["part"][order]
    cuts = np.flatnonzero(np.diff(parts)) + 1
    for faces in np.split(order, cuts):
        result.append((faces, table["lo"][faces].min(0), table["hi"][faces].max(0), int(table["tris"][faces].sum())))
    return result
