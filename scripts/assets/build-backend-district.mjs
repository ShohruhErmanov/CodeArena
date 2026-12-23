#!/usr/bin/env node
/**
 * Turns the third-party models of the Backend District (assets-src/third-party/backend/) into one file of pieces.
 * Sources, authors and licences: assets-src/third-party/README.md. Nothing here is modelled: the meshes are the
 * downloaded ones, only recoloured, recentred and regrouped.
 *
 * Each piece becomes one node, named after its source file, standing on y = 0 and centred on x = z = 0, with its
 * size in `extras.size`. The app places the pieces with instancing (src/features/world/backend/), so a piece is
 * stored once however often it stands in the district. To keep that to a few draw calls, every piece has at most
 * three primitives, one per shared material:
 * - BK_Body: everything solid; its colour is baked into vertex colours (texture colours included, sampled per vertex),
 * - BK_Glass: windows; the app tints it per building (the Node.js tower is green),
 * - BK_Glow: trims and lamp bulbs; the app lights it.
 * The buildings take the CodeArena night palette instead of their original pastel colours.
 *
 * Stages .cache/assets/backend-district.glb; publish it with
 * `npm run asset:optimize -- .cache/assets/backend-district.glb public/assets/3d/districts/backend-district.glb`.
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "assets-src/third-party/backend");
const OUTPUT = path.join(ROOT, ".cache/assets/backend-district.glb");

/** Kenney's office models: their pastel colours are replaced (sRGB), their windows and trims regrouped. */
const BUILDINGS = new Set(["skyscraper-glass", "skyscraper-ribbed", "skyscraper-corner", "skyscraper-wide", "tower-stacked", "tower-slim", "office-large"]);
const BUILDING_COLOURS = { _defaultMat: "#4b5466", border: "#222a37", door: "#121823", roof: "#2c3544" };
const PIECES = [...BUILDINGS, "streetlight-double", "tree", "bush", "bench", "satellite-dish", "roof-radar", "roof-antenna", "air-conditioner", "metal-fence", "solar-panels"];

/**
 * The developer campus (2026-12-22): sculptures, furniture and planting between the towers. `materials` recolours a
 * source material by its name, `tones` a palette texture: each triangle corner takes the entry nearest to its own
 * colour. Values are sRGB, or "glow" for the parts the app lights. Fabric is white, so the app can tint it per courtyard.
 */
const CAMPUS = {
  "orbit-sculpture": { tones: { "#902020": "#d5dbe6", "#d03020": "glow", "#101010": "glow" } },
  "helix-sculpture": { tones: { "#600020": "#d5dbe6", "#2090a0": "glow" } },
  "spiral-sculpture": { tones: { "#400020": "#d5dbe6", "#303020": "#39424f" } },
  fountain: {},
  "light-totem": { materials: { DarkGrey: "#1b212c", Grey: "#39424f", Light: "#0c1322" } },
  "info-board": { materials: { Wood_Black_UA: "#222a37", Material: "#0c1322", Old_White_Metal: "#48525f" } },
  signpost: { materials: { Brown: "#48525f" } },
  pedestal: { materials: { Marble: "#39424f" } },
  laptop: { materials: { metalDark: "#2c333f", metal: "glow", metalMedium: "#5b6573" } },
  "round-table": { tones: { "#d06030": "#dfe4ec", "#707070": "#5b6472" } },
  "long-table": { materials: { wood: "#b98656" } },
  "picnic-table": { materials: { wood: "#b98656" } },
  "cafe-chair": { materials: { Wood: "#2a313d", Cushing: "#cfd6e2" } },
  "lounge-chair": { materials: { carpet: "#f2f2f2", wood: "#3a3f48" } },
  "lounge-sofa": { materials: { carpetBlue: "#f2f2f2", metal: "#5b6472" } },
  "corner-sofa": { materials: { carpetBlue: "#f2f2f2", metal: "#5b6472" } },
  cup: {},
  hedge: {},
  "large-pot": { tones: { "#d08050": "#39424f", "#905030": "#2b241d" } },
  "snake-plant": {},
  "leaf-plant": {},
  flowers: {},
  bin: { tones: { "#308060": "#39424f", "#207070": "#222a37" } },
};

/**
 * The entrance arch, one piece put together from four models. Each part: the source file, its colour or "glow", its size
 * [x, y, z] and the middle of its base [x, y, z] in metres. `turn` swaps x and z of the source, `lay` puts its height
 * along x. The way through is 16.3 m wide and 7 m high.
 */
const ARCH_NAME = "entrance-arch";
const ARCH = [
  ...[-8.8, 8.8].flatMap((x) => [
    { source: "gate-column", colour: "#39424f", size: [1.3, 10, 1.3], at: [x, 0, 0] },
    ...[-0.62, 0.62].map((z) => ({ source: "gate-light", colour: "glow", size: [0.16, 6.2, 0.16], at: [x, 1.6, z] })),
  ]),
  // They end at the edge of the panel: its back is recessed, so a longer truss would show in front of the letters.
  ...[-6.75, 6.75].flatMap((x) => [-0.24, 0.24].map((z) => ({ source: "gate-truss", colour: "#8b96a6", size: [3.1, 1.4, 0.16], at: [x, 7.65, z], turn: true }))),
  { source: "gate-panel", colour: "#141c2b", size: [10.6, 2.3, 0.8], at: [0, 7.2, 0], turn: true },
  { source: "gate-light", colour: "glow", size: [10.7, 0.12, 0.88], at: [0, 7.1, 0], lay: true },
  { source: "gate-light", colour: "glow", size: [10.7, 0.12, 0.88], at: [0, 9.5, 0], lay: true },
];

const GLASS = /^window$/;
const GLOW = /^(trim|Light)$/;

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hexToLinear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

const io = new NodeIO();

/** Decoded pixels of a texture, read once. */
const pixelCache = new Map();
async function pixelsOf(texture) {
  if (!pixelCache.has(texture)) {
    const { data, info } = await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    pixelCache.set(texture, { data, width: info.width, height: info.height });
  }
  return pixelCache.get(texture);
}

/** Linear colour of a texture at uv, repeat wrapping, nearest pixel: the atlases are blocks of flat colour. */
function sample({ data, width, height }, u, v) {
  const wrap = (t) => t - Math.floor(t);
  const x = Math.min(width - 1, Math.floor(wrap(u) * width));
  const y = Math.min(height - 1, Math.floor(wrap(v) * height));
  const i = (y * width + x) * 4;
  return [toLinear(data[i] / 255), toLinear(data[i + 1] / 255), toLinear(data[i + 2] / 255)];
}

function groupOf(materialName) {
  if (GLASS.test(materialName)) return "glass";
  if (GLOW.test(materialName)) return "glow";
  return "body";
}

/** What the campus recolouring says about one triangle corner: a colour, "glow", or nothing. */
function recolour(piece, materialName, colour) {
  const { materials = {}, tones } = CAMPUS[piece] ?? {};
  if (materials[materialName]) return materials[materialName];
  if (!tones) return null;
  const distance = (hex) => hexToLinear(hex).reduce((sum, c, i) => sum + (c - colour[i]) ** 2, 0);
  return Object.entries(tones).reduce((best, tone) => (distance(tone[0]) < distance(best[0]) ? tone : best))[1];
}

function bodyColour(piece, material) {
  const name = material?.getName() ?? "";
  if (BUILDINGS.has(piece) && BUILDING_COLOURS[name]) return hexToLinear(BUILDING_COLOURS[name]);
  return (material?.getBaseColorFactor() ?? [1, 1, 1, 1]).slice(0, 3);
}

function transformPoint(m, x, y, z) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}

/** Flat triangles of a source file in world space, grouped by shared material, with their colours. */
async function readPiece(piece) {
  const source = await io.read(path.join(SOURCES, `${piece}.glb`));
  const groups = { body: { positions: [], colours: [] }, glass: { positions: [], colours: [] }, glow: { positions: [], colours: [] } };
  for (const node of source.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const matrix = node.getWorldMatrix();
    for (const primitive of mesh.listPrimitives()) {
      if (primitive.getMode() !== 4) throw new Error(`${piece}: only triangle lists are supported`);
      const material = primitive.getMaterial();
      const materialName = material?.getName() ?? "";
      const group = groups[groupOf(materialName)];
      const factor = bodyColour(piece, material);
      const texture = material?.getBaseColorTexture();
      const pixels = texture && !BUILDINGS.has(piece) ? await pixelsOf(texture) : null;
      const position = primitive.getAttribute("POSITION");
      const uv = primitive.getAttribute("TEXCOORD_0");
      const indices = primitive.getIndices();
      const count = indices ? indices.getCount() : position.getCount();
      let target = group;
      for (let i = 0; i < count; i += 1) {
        const index = indices ? indices.getScalar(i) : i;
        const [x, y, z] = position.getElement(index, []);
        const tint = pixels && uv ? sample(pixels, ...uv.getElement(index, [])) : [1, 1, 1];
        const colour = factor.map((c, channel) => c * tint[channel]);
        const wanted = CAMPUS[piece] ? recolour(piece, materialName, colour) : null;
        // A triangle is lit as a whole or not at all: its first corner decides.
        if (i % 3 === 0 && wanted) target = wanted === "glow" ? groups.glow : groups.body;
        target.positions.push(...transformPoint(matrix, x, y, z));
        target.colours.push(...(wanted && wanted !== "glow" ? hexToLinear(wanted) : colour));
      }
    }
  }
  return groups;
}

/** Moves every group so the piece stands on y = 0, centred on x = z = 0; returns its size. */
function recentre(groups) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const { positions } of Object.values(groups)) {
    for (let i = 0; i < positions.length; i += 1) {
      min[i % 3] = Math.min(min[i % 3], positions[i]);
      max[i % 3] = Math.max(max[i % 3], positions[i]);
    }
  }
  const offset = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const { positions } of Object.values(groups)) {
    for (let i = 0; i < positions.length; i += 1) positions[i] -= offset[i % 3];
  }
  return [max[0] - min[0], max[1] - min[1], max[2] - min[2]].map((v) => Math.round(v * 1000) / 1000);
}

/** The parts of the arch in place, as one piece. */
async function readArch() {
  const arch = { body: { positions: [], colours: [] }, glass: { positions: [], colours: [] }, glow: { positions: [], colours: [] } };
  for (const { source, colour, size, at, turn, lay } of ARCH) {
    const parts = await readPiece(source);
    recentre(parts);
    // Turning about y, or about z for a bar that lies down: both keep the triangles' winding.
    const place = ([x, y, z]) => (turn ? [z, y, -x] : lay ? [y, -x, z] : [x, y, z]);
    const points = Object.values(parts).flatMap(({ positions }) => Array.from({ length: positions.length / 3 }, (_, i) => place(positions.slice(i * 3, i * 3 + 3))));
    const min = [0, 1, 2].map((axis) => Math.min(...points.map((p) => p[axis])));
    const max = [0, 1, 2].map((axis) => Math.max(...points.map((p) => p[axis])));
    const base = [at[0] - size[0] / 2, at[1], at[2] - size[2] / 2];
    const target = colour === "glow" ? arch.glow : arch.body;
    for (const p of points) {
      target.positions.push(...p.map((v, axis) => base[axis] + ((v - min[axis]) / (max[axis] - min[axis])) * size[axis]));
      target.colours.push(...hexToLinear(colour === "glow" ? "#ffffff" : colour));
    }
  }
  return arch;
}

/** Face normals: the models are faceted, and flat shading keeps them so. */
function flatNormals(positions) {
  const normals = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(i, i + 9);
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length; ny /= length; nz /= length;
    for (let k = 0; k < 3; k += 1) normals.set([nx, ny, nz], i + k * 3);
  }
  return normals;
}

const output = new Document();
const buffer = output.createBuffer();
const scene = output.createScene("BackendDistrict");
const materials = {
  body: output.createMaterial("BK_Body").setRoughnessFactor(0.72).setMetallicFactor(0.05),
  glass: output.createMaterial("BK_Glass").setBaseColorFactor([0.1, 0.16, 0.22, 1]).setRoughnessFactor(0.18).setMetallicFactor(0.5),
  glow: output.createMaterial("BK_Glow").setBaseColorFactor([0.3, 0.9, 0.45, 1]).setEmissiveFactor([0.3, 0.9, 0.45]),
};

for (const piece of [...PIECES, ...Object.keys(CAMPUS), ARCH_NAME]) {
  const groups = piece === ARCH_NAME ? await readArch() : await readPiece(piece);
  const size = recentre(groups);
  const mesh = output.createMesh(piece);
  let triangles = 0;
  for (const [name, group] of Object.entries(groups)) {
    if (group.positions.length === 0) continue;
    const positions = new Float32Array(group.positions);
    triangles += positions.length / 9;
    const primitive = output
      .createPrimitive()
      .setMaterial(materials[name])
      .setAttribute("POSITION", output.createAccessor().setType("VEC3").setArray(positions).setBuffer(buffer))
      .setAttribute("NORMAL", output.createAccessor().setType("VEC3").setArray(flatNormals(positions)).setBuffer(buffer));
    if (name === "body") primitive.setAttribute("COLOR_0", output.createAccessor().setType("VEC3").setArray(new Float32Array(group.colours)).setBuffer(buffer));
    mesh.addPrimitive(primitive);
  }
  scene.addChild(output.createNode(piece).setMesh(mesh).setExtras({ size }));
  console.log(`${piece.padEnd(20)} ${String(triangles).padStart(5)} triangles, ${size.join(" x ")} (source units)`);
}

output.getRoot().getAsset().copyright =
  "Models by Kenney (https://kenney.nl), Quaternius (https://quaternius.com), Isa Lousberg, Kay Lousberg, CreativeTrio and Uykucukoala, CC0 1.0, via https://poly.pizza; recoloured and regrouped";
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, output);
console.log(`staged ${path.relative(ROOT, OUTPUT)} (${readFileSync(OUTPUT).length} bytes)`);
