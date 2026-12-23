#!/usr/bin/env node
/**
 * Turns the third-party models of the two walkable offices into one file per office.
 * Sources, authors and licences (all CC0): assets-src/third-party/README.md. Nothing here is modelled: the meshes are
 * the downloaded ones, only scaled, turned, recoloured, simplified and regrouped.
 *
 * Each piece becomes one node, named after the piece, standing on y = 0 (hanging pieces hang from y = 0), centred on
 * x = z = 0, in metres, its front to +Z, with its size in `extras.size`. Two kinds of pieces:
 * - flat: low-poly models; their colours are baked into vertex colours and they share OF_Body, lamps use OF_Glow,
 * - pbr: Poly Haven models; they keep their own materials with 512 px WebP maps.
 * `surface:<name>` nodes are small quads that carry the floor and wall materials.
 *
 * Stages .cache/assets/node-office.glb and express-studio.glb; publish each with
 * `npm run asset:optimize -- .cache/assets/<file> public/assets/3d/interiors/<file>`.
 */
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTTextureWebP } from "@gltf-transform/extensions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const THIRD_PARTY = path.join(ROOT, "assets-src/third-party");
const OUT = path.join(ROOT, ".cache/assets");
const TEXTURE = 512;

const flat = (file, height, extra = {}) => ({ kind: "flat", file: `offices/models/${file}.glb`, height, ...extra });
const campus = (file, height, extra = {}) => ({ kind: "flat", file: `backend/${file}.glb`, height, ...extra });
const pbr = (name, extra = {}) => ({ kind: "pbr", file: `offices/polyhaven/${name}/${name}.gltf`, ...extra });

/**
 * `height`/`size`: metres (one number keeps the proportions). `turn`: quarter turns about y that bring the front to +Z.
 * `colours`: by material name. `tones`: for models with a colour texture, the nearest key becomes the value.
 * `keep`: share of the triangles that stays. `tint`: multiplies the base colour of a pbr piece. `hangs`: top at y = 0.
 */
const OFFICES = {
  "node-office": {
    pieces: {
      desk: pbr("metal_office_desk", { keep: 0.6 }),
      "office-chair": flat("office-chair", 1.13, { colours: { Chair: "#2f5a3a", Black: "#15181c", Grey: "#5c646d" } }),
      monitor: flat("monitor", 0.48, { colour: "#14171b" }),
      keyboard: flat("keyboard", null, { size: [0.44, 0.025, 0.16], colours: { metalDark: "#1b1f24", metalMedium: "#3a4149" } }),
      mouse: flat("mouse", 0.035, { colour: "#1b1f24" }),
      laptop: campus("laptop", 0.23, { colours: { metalDark: "#22272d", metal: "#8f989f", metalMedium: "#5b646c" }, turn: 2 }),
      cup: campus("cup", 0.1, { colour: "#e9ece6" }),
      printer: flat("printer", 0.36, { tones: { "#101010": "#2a2f35", "#ffffff": "#eef0ee" } }),
      "meeting-table": campus("long-table", null, { size: [3.2, 0.75, 1.25], colours: { wood: "#3b3f43" } }),
      shelves: pbr("steel_frame_shelves_03", { keep: 0.8 }),
      "books-row": flat("books-row", 0.26, { colours: { carpetDarker: "#2e6b3f", carpetWhite: "#e4e6e1", plant: "#7fae6a", metal: "#4a525a" } }),
      "books-lean": flat("books-lean", 0.25),
      sofa: pbr("sofa_02", { size: [2.15, 0.84, 0.97] }),
      "lounge-chair": pbr("mid_century_lounge_chair", { keep: 0.8 }),
      "coffee-table": pbr("coffee_table_round_01", { keep: 0.8, size: [1.1, 0.42, 1.1] }),
      "coffee-cart": pbr("CoffeeCart_01", { keep: 0.35, only: /cart|props|mugs/, crop: { minX: -0.93 } }),
      "wall-clock": pbr("wall_clock", { keep: 0.6, size: [0.46, 0.46, 0.07], skip: /glass/ }),
      "industrial-lamp": pbr("hanging_industrial_lamp", { keep: 0.6, hangs: true, glow: /glass/ }),
      "potted-plant": pbr("potted_plant_02", { keep: 0.22, size: [0.95, 1.14, 0.9] }),
      "snake-plant": campus("snake-plant", 1.15, { colours: { Black: "#2a2e33", Brown: "#4a3a2c", Plant_Green: "#3f8a4a" } }),
      bin: campus("bin", 0.42, { colour: "#30363c" }),
    },
    surfaces: { carpet: "poly_wool_herringbone", tiles: "rubber_tiles", wall: "painted_plaster_wall", wood: "oak_veneer_01" },
  },
  "express-studio": {
    pieces: {
      "studio-desk": flat("work-table", null, { size: [1.6, 0.74, 0.8], colour: "#e9e4e2" }),
      "communal-table": campus("long-table", null, { size: [4.4, 0.76, 1.3], colours: { wood: "#a9825c" } }),
      "studio-chair": flat("desk-chair", 1.05, { colours: { metalMedium: "#5d5863", carpet: "#b0678c" } }),
      "lounge-chair": pbr("modern_arm_chair_01", { keep: 0.6 }),
      monitor: flat("monitor", 0.48, { colour: "#d9d6da" }),
      keyboard: flat("keyboard", null, { size: [0.44, 0.025, 0.16], colours: { metalDark: "#cfcbd1", metalMedium: "#f1eef2" } }),
      mouse: flat("mouse", 0.035, { colour: "#efecef" }),
      laptop: campus("laptop", 0.23, { colours: { metalDark: "#3a3540", metal: "#d4cfd8", metalMedium: "#aaa3b0" }, turn: 2 }),
      cup: campus("cup", 0.1, { colour: "#d58db0" }),
      couch: flat("couch", null, { size: [2.2, 0.85, 1.0], colours: { Couch_Blue: "#6f4f78", Black: "#2a2530" } }),
      "couch-corner": flat("couch-corner", null, { size: [2.7, 0.86, 2.0], colour: "#4b4356" }),
      "coffee-table": pbr("modern_coffee_table_01", { keep: 0.8, turn: 1 }),
      credenza: pbr("modern_wooden_cabinet", { keep: 0.25 }),
      shelves: pbr("wooden_display_shelves_01", { turn: 1, size: [1.3, 1.9, 0.42] }),
      "zigzag-shelf": flat("shelf-zigzag", 2.0, { colour: "#2f2936" }),
      "books-row": flat("books-row", 0.26, { colours: { carpetDarker: "#8d4a70", carpetWhite: "#efe9ec", plant: "#c98bab", metal: "#5a4f68" } }),
      "books-lean": flat("books-lean", 0.25),
      "picture-frame": pbr("hanging_picture_frame_01", { size: [0.84, 1.2, 0.04], skip: /glass|artwork/ }),
      corkboard: flat("corkboard", 1.1),
      "globe-lamp": pbr("modern_ceiling_lamp_01", { keep: 0.7, hangs: true, glow: /globe|glass/ }),
      pendant: flat("pendant", 0.95, { hangs: true, colours: { Grey: "#2b2730", LightMetal: "#3a3442", Light: "glow" } }),
      "coffee-machine": flat("coffee-machine", 0.42, { colours: { metalMedium: "#3a3540", metal: "#cfc9d2", carpetWhite: "#ffffff" } }),
      fridge: flat("fridge", 1.75, { tones: { "#ffffff": "#d8d3da", "#101010": "#2f2a35" } }),
      speaker: flat("speaker", 0.95, { colours: { wood: "#2f2936", metalMedium: "#6b6376" } }),
      "round-table": campus("round-table", null, { size: [1.15, 0.74, 1.15], colour: "#efe9e6" }),
      "succulent": pbr("potted_plant_04", { keep: 0.35 }),
      "leaf-plant": campus("leaf-plant", 1.35, { colours: { Black: "#e6dfe2", Brown: "#4a3a30", Plant_Green: "#4f8f5a" } }),
      "snake-plant": campus("snake-plant", 1.1, { colours: { Black: "#d3a3ba", Brown: "#4a3a30", Plant_Green: "#46865a" } }),
      bin: campus("bin", 0.42, { colour: "#cfc7cf" }),
    },
    surfaces: { parquet: "herringbone_parquet", rug: "poly_wool_herringbone", wall: "painted_plaster_wall", brick: "dark_brick_wall" },
  },
};

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hexToLinear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

const pixelCache = new Map();
async function pixelsOf(texture) {
  if (!pixelCache.has(texture)) {
    const { data, info } = await sharp(texture.getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    pixelCache.set(texture, { data, width: info.width, height: info.height });
  }
  return pixelCache.get(texture);
}
function sampleTexture({ data, width, height }, u, v) {
  const wrap = (t) => t - Math.floor(t);
  const i = (Math.min(height - 1, Math.floor(wrap(v) * height)) * width + Math.min(width - 1, Math.floor(wrap(u) * width))) * 3;
  return [data[i], data[i + 1], data[i + 2]].map((c) => toLinear(c / 255));
}

const point = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
/** Normals go through the inverse transpose; for these files (rotation and scale) the cofactor matrix does. */
function normalOf(m, [x, y, z]) {
  const c = [
    m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
    m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
    m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4],
  ];
  return normalize([c[0] * x + c[3] * y + c[6] * z, c[1] * x + c[4] * y + c[7] * z, c[2] * x + c[5] * y + c[8] * z]);
}
const normalize = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((c) => c / l);
};

/** Every primitive of a model in world space, indexed, with what its material needs. */
async function readParts(piece) {
  const document = await io.read(path.join(THIRD_PARTY, piece.file));
  const parts = [];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial();
      const name = material?.getName() ?? "";
      if (piece.skip?.test(name)) continue;
      const read = (semantic) => {
        const accessor = primitive.getAttribute(semantic);
        return accessor && Array.from({ length: accessor.getCount() }, (_, i) => accessor.getElement(i, []));
      };
      const positions = read("POSITION").map((p) => point(m, p));
      parts.push({
        name,
        material,
        positions,
        normals: read("NORMAL")?.map((n) => normalOf(m, n)),
        uvs: read("TEXCOORD_0"),
        indices: primitive.getIndices() ? [...primitive.getIndices().getArray()] : positions.map((_, i) => i),
      });
    }
  }
  if (piece.crop) {
    for (const part of parts) {
      const kept = [];
      for (let i = 0; i < part.indices.length; i += 3) {
        const triangle = part.indices.slice(i, i + 3);
        if (triangle.every((k) => part.positions[k][0] >= piece.crop.minX)) kept.push(...triangle);
      }
      part.indices = kept;
    }
  }
  return parts.filter((part) => part.indices.length > 0);
}

/** Turns, scales and centres the parts; returns the piece's size. */
function fit(parts, piece) {
  const turns = piece.turn ?? 0;
  const turned = ([x, y, z]) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][turns];
  for (const part of parts) {
    part.positions = part.positions.map(turned);
    part.normals = part.normals?.map(turned);
  }
  const used = parts.flatMap((part) => [...new Set(part.indices)].map((i) => part.positions[i]));
  const bound = (pick, axis) => used.reduce((best, p) => pick(best, p[axis]), used[0][axis]);
  const min = [0, 1, 2].map((axis) => bound(Math.min, axis));
  const max = [0, 1, 2].map((axis) => bound(Math.max, axis));
  const raw = max.map((v, axis) => v - min[axis]);
  const scale = piece.size ? piece.size.map((v, axis) => v / raw[axis]) : [1, 1, 1].map(() => (piece.height ? piece.height / raw[1] : 1));
  for (const part of parts) {
    part.positions = part.positions.map((p) => [
      (p[0] - (min[0] + max[0]) / 2) * scale[0],
      (p[1] - (piece.hangs ? max[1] : min[1])) * scale[1],
      (p[2] - (min[2] + max[2]) / 2) * scale[2],
    ]);
    part.normals = part.normals?.map((n) => normalize(n.map((c, axis) => c / scale[axis])));
  }
  return raw.map((v, axis) => Number((v * scale[axis]).toFixed(3)));
}

function simplified(part, keep) {
  if (!keep || keep >= 1) return part.indices;
  // Drop repeated vertices first: seams would otherwise stop the simplifier.
  const target = Math.max(3, Math.floor((part.indices.length * keep) / 3) * 3);
  const [indices] = MeshoptSimplifier.simplify(new Uint32Array(part.indices), new Float32Array(part.positions.flat()), 3, target, 0.02);
  return [...indices];
}

/** Drops the vertices no triangle uses. */
function compact(indices, ...attributes) {
  const map = new Map();
  const order = [];
  const out = indices.map((i) => {
    if (!map.has(i)) {
      map.set(i, order.length);
      order.push(i);
    }
    return map.get(i);
  });
  return { indices: out, attributes: attributes.map((values) => values && order.map((i) => values[i])) };
}

async function webp(texture, size, quality = 82) {
  return sharp(texture).resize(size, size, { fit: "fill", withoutEnlargement: true }).webp({ quality }).toBuffer();
}

for (const [office, { pieces, surfaces }] of Object.entries(OFFICES)) {
  const output = new Document();
  output.createExtension(EXTTextureWebP).setRequired(true);
  const buffer = output.createBuffer();
  const scene = output.createScene(office);
  const body = output.createMaterial("OF_Body").setRoughnessFactor(0.62).setMetallicFactor(0.02);
  const glow = output.createMaterial("OF_Glow").setRoughnessFactor(1).setMetallicFactor(0).setEmissiveFactor([1, 1, 1]);
  const accessor = (type, values, array = Float32Array) => output.createAccessor().setType(type).setArray(new array(values.flat())).setBuffer(buffer);
  const primitiveOf = ({ indices, positions, normals, uvs, colours, material }) => {
    const packed = compact(indices, positions, normals, uvs, colours);
    const [p, n, u, c] = packed.attributes;
    const primitive = output.createPrimitive().setMaterial(material).setIndices(accessor("SCALAR", packed.indices, p.length > 65535 ? Uint32Array : Uint16Array));
    primitive.setAttribute("POSITION", accessor("VEC3", p));
    if (n) primitive.setAttribute("NORMAL", accessor("VEC3", n));
    if (u) primitive.setAttribute("TEXCOORD_0", accessor("VEC2", u));
    if (c) primitive.setAttribute("COLOR_0", accessor("VEC3", c));
    return primitive;
  };

  async function flatPrimitives(piece, parts) {
    const groups = { body: { indices: [], positions: [], normals: [], colours: [] }, glow: { indices: [], positions: [], normals: [] } };
    for (const part of parts) {
      const wanted = piece.colour ?? piece.colours?.[part.name];
      const factor = part.material?.getBaseColorFactor().slice(0, 3) ?? [1, 1, 1];
      const texture = part.material?.getBaseColorTexture();
      const pixels = !wanted && texture ? await pixelsOf(texture) : null;
      const group = wanted === "glow" ? groups.glow : groups.body;
      const colourOf = (i) => {
        if (wanted) return hexToLinear(wanted);
        const own = pixels ? sampleTexture(pixels, ...part.uvs[i]).map((c, k) => c * factor[k]) : factor;
        if (!piece.tones) return own;
        const distance = (hex) => hexToLinear(hex).reduce((sum, c, k) => sum + (c - own[k]) ** 2, 0);
        return hexToLinear(Object.entries(piece.tones).reduce((best, tone) => (distance(tone[0]) < distance(best[0]) ? tone : best))[1]);
      };
      const base = group.positions.length;
      group.positions.push(...part.positions);
      group.normals.push(...part.normals);
      group.indices.push(...part.indices.map((i) => i + base));
      if (wanted !== "glow") group.colours.push(...part.positions.map((_, i) => colourOf(i)));
    }
    return [
      ...(groups.body.indices.length ? [primitiveOf({ ...groups.body, material: body })] : []),
      ...(groups.glow.indices.length ? [primitiveOf({ ...groups.glow, material: glow })] : []),
    ];
  }

  const copied = new Map();
  async function pbrMaterial(source) {
    if (copied.has(source)) return copied.get(source);
    const masked = source.getAlphaMode() === "MASK";
    const material = output.createMaterial(source.getName()).setRoughnessFactor(source.getRoughnessFactor()).setMetallicFactor(source.getMetallicFactor()).setBaseColorFactor(source.getBaseColorFactor()).setAlphaMode(source.getAlphaMode()).setAlphaCutoff(source.getAlphaCutoff()).setDoubleSided(masked || source.getDoubleSided());
    const copy = async (texture, quality) => texture && output.createTexture(texture.getName()).setMimeType("image/webp").setImage(await webp(texture.getImage(), TEXTURE, quality));
    material.setBaseColorTexture((await copy(source.getBaseColorTexture())) || null);
    material.setNormalTexture((await copy(source.getNormalTexture(), 80)) || null);
    material.setMetallicRoughnessTexture((await copy(source.getMetallicRoughnessTexture(), 70)) || null);
    copied.set(source, material);
    return material;
  }
  async function pbrPrimitives(piece, parts) {
    const primitives = [];
    const byMaterial = Map.groupBy(parts, (part) => (piece.glow?.test(part.name) ? glow : part.material));
    for (const [source, group] of byMaterial) {
      const merged = { indices: [], positions: [], normals: [], uvs: [] };
      for (const part of group) {
        const base = merged.positions.length;
        merged.positions.push(...part.positions);
        merged.normals.push(...part.normals);
        merged.uvs.push(...(part.uvs ?? part.positions.map(() => [0, 0])));
        merged.indices.push(...simplified(part, piece.keep).map((i) => i + base));
      }
      if (merged.indices.length === 0) continue;
      primitives.push(primitiveOf({ ...merged, ...(source === glow && { uvs: undefined }), material: source === glow ? glow : await pbrMaterial(source) }));
    }
    return primitives;
  }

  let total = 0;
  for (const [name, piece] of Object.entries(pieces)) {
    const parts = await readParts(piece);
    const size = fit(parts, piece);
    const mesh = output.createMesh(name);
    for (const primitive of await (piece.kind === "flat" ? flatPrimitives(piece, parts) : pbrPrimitives(piece, parts))) mesh.addPrimitive(primitive);
    const triangles = mesh.listPrimitives().reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);
    total += triangles;
    scene.addChild(output.createNode(name).setMesh(mesh).setExtras({ size }));
    console.log(`${office}  ${name.padEnd(18)} ${String(triangles).padStart(6)} triangles  ${size.join(" x ")} m`);
  }
  for (const [name, texture] of Object.entries(surfaces)) {
    const map = async (suffix, quality) =>
      output.createTexture(`${texture}_${suffix}`).setMimeType("image/webp").setImage(await webp(path.join(THIRD_PARTY, `offices/textures/${texture}_${suffix}.jpg`), 1024, quality));
    const material = output.createMaterial(`surface:${name}`).setRoughnessFactor(0.8).setMetallicFactor(0).setBaseColorTexture(await map("diff", 78)).setNormalTexture(await map("nor", 72));
    const quad = primitiveOf({
      indices: [0, 1, 2, 0, 2, 3],
      positions: [[-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 0, -0.5], [-0.5, 0, -0.5]],
      normals: Array(4).fill([0, 1, 0]),
      uvs: [[0, 1], [1, 1], [1, 0], [0, 0]],
      material,
    });
    scene.addChild(output.createNode(`surface:${name}`).setMesh(output.createMesh(`surface:${name}`).addPrimitive(quad)));
  }
  output.getRoot().getAsset().copyright =
    "Models and textures by Poly Haven (https://polyhaven.com), Quaternius, Kenney (https://kenney.nl), CreativeTrio and Isa Lousberg via https://poly.pizza, all CC0 1.0; rescaled, recoloured and simplified";
  mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, `${office}.glb`);
  await io.write(file, output);
  console.log(`staged ${path.relative(ROOT, file)}: ${total} triangles, ${statSync(file).size} bytes\n`);
}
