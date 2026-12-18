"""Signed-distance sculpting for organic CodeArena models (characters, cloth, hair).

A shape is a function f(points Nx3) -> distances (negative inside). Shapes blend with smin/smax,
become a mesh through OpenVDB (bundled with Blender), are decimated and projected back onto the
exact surface. Normals come from the field gradient, so shading stays smooth at low triangle counts.
"""
import bmesh
import bpy
import numpy as np
import openvdb as vdb


def V(*c):
    return np.array(c, dtype=np.float64)


def unit(v):
    return v / np.linalg.norm(v)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def rot(axis, degrees):
    """3x3 rotation about a named axis (right-handed)."""
    c, s = np.cos(np.radians(degrees)), np.sin(np.radians(degrees))
    return {"x": np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), "y": np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]),
            "z": np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[axis]


def ell(p, c, r, m=None):
    """Ellipsoid; m is an optional 3x3 orientation."""
    q = p - np.asarray(c)
    if m is not None:
        q = q @ m
    r = np.asarray(r, dtype=np.float64)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-9)


def cone(p, a, b, ra, rb=None, flat=None, ratio=1.0):
    """Round cone from a to b. flat/ratio squash the section along one direction (ratio < 1 is thinner)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    rb = ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    q = p - a - t[:, None] * ab
    r = ra + (rb - ra) * t
    if flat is None:
        return np.linalg.norm(q, axis=1) - r
    f = unit(np.asarray(flat, float))
    along = q @ f
    rest = np.linalg.norm(q - along[:, None] * f, axis=1)
    return (np.sqrt(rest**2 + (along / ratio) ** 2) - r) * (0.5 + 0.5 * ratio)


def chain(p, pts, radii, k=0.0, **kw):
    """Union of round cones through a list of points."""
    d = None
    for i in range(len(pts) - 1):
        e = cone(p, pts[i], pts[i + 1], radii[i], radii[i + 1], **kw)
        d = e if d is None else (smin(d, e, k) if k else np.minimum(d, e))
    return d


def rbox(p, c, half, r, m=None):
    """Box with rounded edges; half are the outer half sizes."""
    q = p - np.asarray(c)
    if m is not None:
        q = q @ m
    q = np.abs(q) - (np.asarray(half) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r


def _smooth_table(table):
    t = np.array(table, float)
    z = np.linspace(t[0, 0], t[-1, 0], 400)
    cols = [np.interp(z, t[:, 0], t[:, i]) for i in range(1, t.shape[1])]
    kernel = np.hanning(41)
    kernel /= kernel.sum()
    return z, [np.convolve(np.pad(c, 20, "edge"), kernel, "valid") for c in cols]


def profile(table, n=2.3):
    """Vertical body with elliptical sections. Rows: z, half width, half depth, y centre."""
    z, (a, b, yc) = _smooth_table(table)

    def f(p):
        aa, bb, cc = np.interp(p[:, 2], z, a), np.interp(p[:, 2], z, b), np.interp(p[:, 2], z, yc)
        q = ((np.abs(p[:, 0]) / aa) ** n + (np.abs(p[:, 1] - cc) / bb) ** n) ** (1 / n)
        side = (q - 1) * np.minimum(aa, bb)
        return smax(side, np.maximum(z[0] - p[:, 2], p[:, 2] - z[-1]), 0.02)
    return f


def gradient(f, p, e=0.0008):
    g = np.empty_like(p)
    for i in range(3):
        o = np.zeros(3)
        o[i] = e
        g[:, i] = (f(p + o) - f(p - o)) / (2 * e)
    return g


def project(f, p, steps=4, limit=0.004):
    """Moves points onto f = 0, at most `limit` metres."""
    start = p.copy()
    for _ in range(steps):
        g = gradient(f, p)
        p = p - (f(p) / np.maximum((g * g).sum(1), 0.05))[:, None] * g
    move = p - start
    length = np.linalg.norm(move, axis=1, keepdims=True)
    return start + move * np.minimum(1, limit / np.maximum(length, 1e-9))


def surface(name, f, lo, hi, voxel, triangles, importance=None, normal_e=0.0008, bias=1e-4):
    """Meshes f = 0 inside the box lo..hi. importance(points) in 0..1 keeps more triangles there.

    bias is the weight of importance against the shape error (Blender adds length * weight * bias to the edge cost).
    """
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    n = np.ceil((hi - lo) / voxel).astype(int) + 1
    axes = [lo[i] + np.arange(n[i]) * voxel for i in range(3)]
    field = np.empty(n, np.float32)
    yy, zz = np.meshgrid(axes[1], axes[2], indexing="ij")
    for start in range(0, n[0], 12):
        xs = axes[0][start:start + 12]
        pts = np.column_stack([np.repeat(xs, yy.size), np.tile(yy.ravel(), len(xs)), np.tile(zz.ravel(), len(xs))])
        field[start:start + 12] = f(pts).reshape(len(xs), n[1], n[2])
    grid = vdb.FloatGrid(voxel * 4)
    grid.copyFromArray(np.clip(field, -voxel * 4, voxel * 4))
    pts, quad = grid.convertToQuads(isovalue=0.0)
    me = bpy.data.meshes.new(name)
    me.from_pydata((pts * voxel + lo).tolist(), [], quad.tolist())
    me.update()
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    _keep_largest(obj)
    mod = obj.modifiers.new("Decimate", "DECIMATE")
    mod.use_symmetry = abs(lo[0] + hi[0]) < 1e-9  # centred parts stay mirror-symmetric in x
    if importance is not None:
        w = np.round(np.clip(importance(points(obj)), 0, 0.9), 1)  # 1.0 would lock vertices
        group = obj.vertex_groups.new(name="keep")
        for level in np.unique(w):
            group.add(np.nonzero(w == level)[0].tolist(), float(level), "REPLACE")
        mod.vertex_group, mod.invert_vertex_group, mod.vertex_group_factor = "keep", False, bias
    # The weighting changes the yield, so search for the ratio that meets the target.
    low, high = 0.0005, 1.0
    for _ in range(9):
        mod.ratio = (low * high) ** 0.5
        ev = obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        if sum(len(poly.vertices) - 2 for poly in ev.polygons) > triangles:
            high = mod.ratio
        else:
            low = mod.ratio
    mod.ratio = low
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.vertex_groups.clear()
    obj.data.vertices.foreach_set("co", project(f, points(obj), limit=voxel * 2).ravel())
    set_normals(obj, f, normal_e)
    return obj


def points(obj):
    co = np.empty(len(obj.data.vertices) * 3)
    obj.data.vertices.foreach_get("co", co)
    return co.reshape(-1, 3)


def field_normals(f, p, e):
    n = gradient(f, p, e)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def set_normals(obj, f, e=0.0008):
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()
    obj.data.normals_split_custom_set_from_vertices(field_normals(f, points(obj), e).tolist())


def _keep_largest(obj):
    """Drops interior bubbles and stray islands, keeps outward winding."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    seen, best = set(), []
    for v in bm.verts:
        if v in seen:
            continue
        stack, island = [v], []
        seen.add(v)
        while stack:
            u = stack.pop()
            island.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if w not in seen:
                    seen.add(w)
                    stack.append(w)
        if len(island) > len(best):
            best = island
    keep = set(best)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()


def occlusion(f, p, n, reach=(0.008, 0.02, 0.045, 0.09)):
    """Ambient occlusion from the field itself: 1 open, towards 0 enclosed."""
    occ, weight = np.zeros(len(p)), 0.0
    for i, h in enumerate(reach):
        w = 0.75**i
        occ += w * np.clip((h - f(p + n * h)) / h, 0, 1)
        weight += w
    return 1 - occ / weight
