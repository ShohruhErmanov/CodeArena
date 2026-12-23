#!/usr/bin/env node
/**
 * Turns the third-party models of the seasons and of the New Year (assets-src/third-party/seasons/) into one file of
 * pieces. Sources, authors and licences: assets-src/third-party/README.md. Nothing here is modelled: the meshes are the
 * downloaded ones, only recoloured, recentred, simplified and regrouped.
 *
 * Each piece is one node with one mesh, standing on y = 0 and centred on x = z = 0 at the size given below. All share one
 * material, so the app (src/features/world/climate/seasonal/) draws everything in one call: the colour is in the vertex
 * colours, and their alpha says how much the vertex glows at night (bulbs and ornaments).
 *
 * Stages .cache/assets/seasons.glb; publish it with
 * `npm run asset:optimize -- .cache/assets/seasons.glb public/assets/3d/seasons/seasons.glb`.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "assets-src/third-party/seasons");
const OUTPUT = path.join(ROOT, ".cache/assets/seasons.glb");

const BARK = { White: "#cfd0c6", Black: "#3a3733" };
const SNOW = "#eef3f8";

/**
 * `height` (or `length` along x) in metres; `colours` replaces source materials by name (sRGB); `glow` lists the materials
 * that shine at night, 0 to 1; `triangles` is the most a piece may keep.
 */
const PIECES = {
  birch: { file: "birch", height: 5.2, colours: { ...BARK, Green: "#7fae4a", DarkGreen: "#4f8238" } },
  "birch-gold": { file: "birch", height: 5.2, colours: { ...BARK, Green: "#e0a92e", DarkGreen: "#b9761f" } },
  "birch-amber": { file: "birch", height: 5.2, colours: { ...BARK, Green: "#c8622a", DarkGreen: "#8e3a1e" } },
  "birch-bare": { file: "birch-bare", height: 5, colours: BARK },
  "birch-snow": { file: "birch-snow", height: 5.6, colours: { ...BARK, Snow: SNOW, Green: "#7d7a5c", DarkGreen: "#5c5a45" } },
  cherry: { file: "cherry-tree", height: 5 },
  "bush-snow": { file: "bush-snow", height: 1, colours: { Snow: SNOW, Green: "#5f6f4c" } },
  "flower-red": { file: "flower", height: 0.55, colours: { Flowers: "#d9453b" } },
  "flower-yellow": { file: "flower", height: 0.5, colours: { Flowers: "#f2c230" } },
  "flower-violet": { file: "flower", height: 0.52, colours: { Flowers: "#9a6bd0" } },
  "christmas-tree": {
    file: "christmas-tree", height: 1, triangles: 5200,
    // mat10 needles, mat11 their shade, mat9 leaves of the ribbons, mat12 star and gold, the rest ornaments and gifts.
    glow: { mat12: 1, mat8: 0.6, mat5: 0.8, mat3: 0.8, mat1: 0.7 },
  },
  "holiday-lights": {
    file: "holiday-lights", length: 1, triangles: 760,
    glow: { "09___Default": 1, "03___Default": 1, "02___Default": 1, "07___Default": 1, "08___Default": 1 },
  },
  present: { file: "present", height: 0.42 },
  snowman: { file: "snowman", height: 1.7, colours: { mat21: SNOW } },
  snowflake: { file: "snowflake", height: 1, colours: { Snowflake: "#cfe9ff" }, glow: { Snowflake: 0.9 } },
};

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hexToLinear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

const io = new NodeIO();
await MeshoptSimplifier.ready;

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

const transformPoint = (m, [x, y, z], w) => [0, 1, 2].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12] * w);

/** All triangles of a source as corners: position, normal, colour, glow. */
async function readSource({ file, colours = {}, glow = {} }) {
  const document = await io.read(path.join(SOURCES, `${file}.glb`));
  const names = new Set(document.getRoot().listMaterials().map((m) => m.getName()));
  for (const name of [...Object.keys(colours), ...Object.keys(glow)]) if (!names.has(name)) throw new Error(`${file}: no material ${name}`);
  const corners = [];
  for (const node of document.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const material = primitive.getMaterial();
      const texture = material.getBaseColorTexture() && (await pixelsOf(material.getBaseColorTexture()));
      const own = colours[material.getName()];
      const [position, normal, uv] = ["POSITION", "NORMAL", "TEXCOORD_0"].map((s) => primitive.getAttribute(s));
      const matrix = node.getWorldMatrix();
      const indices = primitive.getIndices()?.getArray() ?? Array.from({ length: position.getCount() }, (_, i) => i);
      for (const i of indices) {
        const base = own ? hexToLinear(own) : material.getBaseColorFactor().slice(0, 3);
        const texel = !own && texture ? sample(texture, uv.getElement(i, [])) : [1, 1, 1];
        const n = normal ? transformPoint(matrix, normal.getElement(i, []), 0) : [0, 1, 0];
        const length = Math.hypot(...n) || 1;
        corners.push({
          p: transformPoint(matrix, position.getElement(i, []), 1),
          n: n.map((v) => v / length),
          c: [...base.map((v, k) => v * texel[k]), glow[material.getName()] ?? 0],
        });
      }
    }
  }
  return corners;
}

/** On the ground, in the middle, at the wanted size. */
function place(corners, { height, length }) {
  const low = [0, 1, 2].map((k) => corners.reduce((a, { p }) => Math.min(a, p[k]), Infinity));
  const high = [0, 1, 2].map((k) => corners.reduce((a, { p }) => Math.max(a, p[k]), -Infinity));
  const long = length !== undefined && high[2] - low[2] > high[0] - low[0];
  const scale = height !== undefined ? height / (high[1] - low[1]) : length / Math.max(high[0] - low[0], high[2] - low[2]);
  // A string of lights: its length runs along x and its waves hang down.
  const turn = ([x, y, z]) => (long ? [z, x, y] : [x, y, z]);
  const [middle, base] = [low.map((v, k) => (v + high[k]) / 2), low];
  for (const corner of corners) {
    corner.p = turn(corner.p.map((v, k) => (v - (k === 1 && !long ? base[k] : middle[k])) * scale));
    corner.n = turn(corner.n);
  }
}

function weld(corners) {
  const vertices = [];
  const seen = new Map();
  const indices = corners.map(({ p, n, c }) => {
    const vertex = [...p, ...n, ...c];
    const key = vertex.map((v) => v.toFixed(4)).join();
    if (!seen.has(key)) seen.set(key, vertices.push(vertex) - 1);
    return seen.get(key);
  });
  return { vertices, indices: Uint32Array.from(indices) };
}

function simplify({ vertices, indices }, triangles) {
  if (!triangles || indices.length / 3 <= triangles) return { vertices, indices };
  const positions = Float32Array.from(vertices.flatMap((v) => v.slice(0, 3)));
  const attributes = Float32Array.from(vertices.flatMap((v) => v.slice(3)));
  const [result] = MeshoptSimplifier.simplifyWithAttributes(
    indices, positions, 3, attributes, 7, [0.15, 0.15, 0.15, 0.5, 0.5, 0.5, 0.5], null, triangles * 3, 0.08, ["Permissive", "Prune"],
  );
  const used = [...new Set(result)];
  const order = new Map(used.map((index, i) => [index, i]));
  return { vertices: used.map((index) => vertices[index]), indices: Uint32Array.from(result, (index) => order.get(index)) };
}

const output = new Document();
const buffer = output.createBuffer();
const scene = output.createScene("Seasons");
const material = output.createMaterial("CA_Season").setRoughnessFactor(0.85).setMetallicFactor(0);

for (const [name, piece] of Object.entries(PIECES)) {
  const corners = await readSource(piece);
  place(corners, piece);
  const { vertices, indices } = simplify(weld(corners), piece.triangles);
  const accessor = (type, from, to) =>
    output.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
  const primitive = output
    .createPrimitive()
    .setMaterial(material)
    .setIndices(output.createAccessor().setType("SCALAR").setArray(Uint16Array.from(indices)).setBuffer(buffer))
    .setAttribute("POSITION", accessor("VEC3", 0, 3))
    .setAttribute("NORMAL", accessor("VEC3", 3, 6))
    .setAttribute("COLOR_0", accessor("VEC4", 6, 10));
  scene.addChild(output.createNode(name).setMesh(output.createMesh(name).addPrimitive(primitive)));
  console.log(`${name.padEnd(16)} ${String(corners.length / 3).padStart(6)} -> ${indices.length / 3} triangles, ${vertices.length} vertices`);
}

output.getRoot().getAsset().copyright =
  "Quaternius and CreativeTrio, CC0 1.0; Christmas Tree by Vice Cooper, Holiday lights and Cherry tree by Poly by Google, Snowman by Carlos Sanchez Witt, CC BY 3.0, via https://poly.pizza; modified";
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, output);
console.log(`staged ${path.relative(ROOT, OUTPUT)} (${readFileSync(OUTPUT).length} bytes)`);
