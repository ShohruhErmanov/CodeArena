/**
 * Reading downloaded models into plain triangles: position, normal, one colour and how much a corner glows at night.
 * Texture colours are sampled per corner: the sources are flat-coloured or painted from a palette, so nothing is lost and
 * hundreds of different models can share one material.
 */
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
await Promise.all([MeshoptSimplifier.ready, MeshoptDecoder.ready]);

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const hexToLinear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

const pixels = new Map();
async function pixelsOf(texture) {
  if (!pixels.has(texture)) {
    const { data, info } = await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    pixels.set(texture, { data, width: info.width, height: info.height });
  }
  return pixels.get(texture);
}

/** Linear colour of a texture at uv, repeat wrapping, nearest pixel. */
function sample({ data, width, height }, [u, v]) {
  const x = Math.min(width - 1, Math.floor((u - Math.floor(u)) * width));
  const y = Math.min(height - 1, Math.floor((v - Math.floor(v)) * height));
  return [0, 1, 2].map((k) => toLinear(data[(y * width + x) * 4 + k] / 255));
}

const toSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
/** The warm greys with which KayKit paints its window panes; nothing else on its walls has them. */
const isPane = (c, n) => {
  const [r, g, b] = c.map(toSrgb);
  return Math.abs(n[1]) < 0.1 && r >= g && g > b && r - b > 0.02 && r - b < 0.11 && r < 0.65;
};

const transform = (m, [x, y, z], w) => [0, 1, 2].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12] * w);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => a.map((v, k) => v - b[k]);
const unit = (v) => {
  const length = Math.hypot(...v) || 1;
  return v.map((c) => c / length);
};

/**
 * Corners of a model, three to a triangle. `colours` replaces materials by name (sRGB), `glow` says which shine at night
 * (0 to 1), `drop` leaves materials out, `panes` lights the window panes of a KayKit house,
 * `only` keeps one node of a file that holds several models.
 */
export async function readCorners(file, { colours = {}, glow = {}, panes = 0, drop = [], only } = {}) {
  const document = await io.read(file);
  const names = new Set(document.getRoot().listMaterials().map((m) => m.getName()));
  for (const name of [...Object.keys(colours), ...Object.keys(glow), ...drop]) if (!names.has(name)) throw new Error(`${file}: no material ${name} in ${[...names].join(", ")}`);
  const corners = [];
  const visit = async (node, inside) => {
    const kept = inside || node.getName() === only;
    if (kept) {
      const matrix = node.getWorldMatrix();
      // A mirrored node turns its triangles inside out.
      const flips = matrix[0] * (matrix[5] * matrix[10] - matrix[6] * matrix[9]) - matrix[4] * (matrix[1] * matrix[10] - matrix[2] * matrix[9]) + matrix[8] * (matrix[1] * matrix[6] - matrix[2] * matrix[5]) < 0;
      for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
        if (primitive.getMode() !== 4) continue;
        const material = primitive.getMaterial();
        const name = material?.getName() ?? "";
        if (drop.includes(name)) continue;
        const texture = material?.getBaseColorTexture();
        const picture = texture && (await pixelsOf(texture));
        const own = colours[name];
        const [position, normal, uv, paint] = ["POSITION", "NORMAL", `TEXCOORD_${material?.getBaseColorTextureInfo()?.getTexCoord() ?? 0}`, "COLOR_0"].map((s) => primitive.getAttribute(s));
        const indices = primitive.getIndices()?.getArray() ?? Array.from({ length: position.getCount() }, (_, i) => i);
        for (let t = 0; t + 2 < indices.length; t += 3) {
          const order = flips ? [0, 2, 1] : [0, 1, 2];
          const points = order.map((k) => transform(matrix, position.getElement(indices[t + k], []), 1));
          const face = unit(cross(minus(points[1], points[0]), minus(points[2], points[0])));
          order.forEach((k, at) => {
            const i = indices[t + k];
            const base = own ? hexToLinear(own) : (material?.getBaseColorFactor() ?? [1, 1, 1]).slice(0, 3);
            const texel = !own && picture && uv ? sample(picture, uv.getElement(i, [])) : [1, 1, 1];
            const painted = !own && paint ? paint.getElement(i, []) : [1, 1, 1];
            const n = normal ? unit(transform(matrix, normal.getElement(i, []), 0)) : face;
            const colour = base.map((v, j) => v * texel[j] * painted[j]);
            corners.push({ p: points[at], n, c: [...colour, panes && isPane(colour, n) ? panes : (glow[name] ?? 0)], uv: uv?.getElement(i, []), texture });
          });
        }
      }
    }
    for (const child of node.listChildren()) await visit(child, kept);
  };
  for (const node of document.getRoot().listScenes()[0].listChildren()) await visit(node, only === undefined);
  if (corners.length === 0) throw new Error(`${file}: nothing read${only ? ` from ${only}` : ""}`);
  return corners;
}

const boundsOf = (corners) => [Math.min, Math.max].map((pick) => [0, 1, 2].map((k) => corners.reduce((a, { p }) => pick(a, p[k]), pick === Math.min ? Infinity : -Infinity)));

/** Turns a model (degrees about the vertical), puts it on the ground in the middle and gives it its size in metres. */
export function place(corners, { height, length, turn = 0, sink = 0 }) {
  const [sin, cos] = [Math.sin((turn * Math.PI) / 180), Math.cos((turn * Math.PI) / 180)];
  const rotate = ([x, y, z]) => [x * cos + z * sin, y, z * cos - x * sin];
  for (const corner of corners) [corner.p, corner.n] = [rotate(corner.p), rotate(corner.n)];
  const [low, high] = boundsOf(corners);
  const scale = height !== undefined ? height / (high[1] - low[1]) : length / Math.max(high[0] - low[0], high[2] - low[2]);
  const origin = [(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2];
  for (const corner of corners) {
    corner.p = corner.p.map((v, k) => (v - origin[k]) * scale);
    corner.p[1] -= sink;
  }
  return high.map((v, k) => (v - low[k]) * scale);
}

/** `textured` corners keep their place in the picture instead of a colour. */
export function weld(corners, textured = false) {
  const vertices = [];
  const seen = new Map();
  const indices = corners.map(({ p, n, c, uv }) => {
    const vertex = [...p, ...n, ...(textured ? [...uv, 0, 0] : c)];
    const key = vertex.map((v) => v.toFixed(3)).join();
    if (!seen.has(key)) seen.set(key, vertices.push(vertex) - 1);
    return seen.get(key);
  });
  return { vertices, indices: Uint32Array.from(indices) };
}

/** At most `triangles`, keeping outlines and colour borders as long as possible. */
export function simplify({ vertices, indices }, triangles, error = 0.05) {
  if (!triangles || indices.length / 3 <= triangles) return { vertices, indices };
  const positions = Float32Array.from(vertices.flatMap((v) => v.slice(0, 3)));
  const attributes = Float32Array.from(vertices.flatMap((v) => v.slice(3)));
  const [result] = MeshoptSimplifier.simplifyWithAttributes(
    indices, positions, 3, attributes, 7, [0.15, 0.15, 0.15, 0.5, 0.5, 0.5, 0.5], null, triangles * 3, error, ["Permissive", "Prune"],
  );
  const used = [...new Set(result)];
  const order = new Map(used.map((index, i) => [index, i]));
  return { vertices: used.map((index) => vertices[index]), indices: Uint32Array.from(result, (index) => order.get(index)) };
}
