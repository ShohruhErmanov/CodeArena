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
      const group = groups[groupOf(material?.getName() ?? "")];
      const factor = bodyColour(piece, material);
      const texture = material?.getBaseColorTexture();
      const pixels = texture && !BUILDINGS.has(piece) ? await pixelsOf(texture) : null;
      const position = primitive.getAttribute("POSITION");
      const uv = primitive.getAttribute("TEXCOORD_0");
      const indices = primitive.getIndices();
      const count = indices ? indices.getCount() : position.getCount();
      for (let i = 0; i < count; i += 1) {
        const index = indices ? indices.getScalar(i) : i;
        const [x, y, z] = position.getElement(index, []);
        group.positions.push(...transformPoint(matrix, x, y, z));
        const tint = pixels && uv ? sample(pixels, ...uv.getElement(index, [])) : [1, 1, 1];
        group.colours.push(factor[0] * tint[0], factor[1] * tint[1], factor[2] * tint[2]);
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

for (const piece of PIECES) {
  const groups = await readPiece(piece);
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
  "Models by Kenney (https://kenney.nl) and Quaternius (https://quaternius.com), CC0 1.0, via https://poly.pizza; recoloured and regrouped";
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, output);
console.log(`staged ${path.relative(ROOT, OUTPUT)} (${readFileSync(OUTPUT).length} bytes)`);
