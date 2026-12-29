#!/usr/bin/env node
/**
 * Turns "Tier scooter" by Niilo Poutanen (Sketchfab, CC BY 4.0; source, author and licence: external-assets.json) into the
 * electric scooter one rides (src/features/scooter/).
 *
 * The many parts of the author's file become five nodes that move: Body, Steer (handlebar, tube, fork), Wheel_Front,
 * Wheel_Rear and Stand, each with its origin where it turns, front +Z, metres, wheels on y = 0. Colours go into one small
 * palette (base, roughness/metalness, glow), so each node is one draw call; only the gauge keeps the author's picture.
 * The marks of the hire company (its name on the tube, deck and column, its QR code) are left out.
 *
 * Stages .cache/assets/scooter.glb and writes the pivots to src/features/scooter/config/scooterModel.json. Publish it with
 * `node scripts/assets/optimize-external.mjs .cache/assets/scooter.glb public/assets/3d/external/vehicles/tier-scooter-9479a6.glb --lite-ratio=0.4`
 * (it never overwrites: delete the old files first).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCE = path.join(ROOT, "assets-src/external/sketchfab/9479a6d3f1474971afde26b33fe96c55/source.glb");
const OUTPUT = path.join(ROOT, ".cache/assets/scooter.glb");
const CONFIG = path.join(ROOT, "src/features/scooter/config/scooterModel.json");

/** The author's scooter stands 1.52 m high on wheels of 36 cm. Made 0.8 as large it has the size of a real one: 1.22 m, 29 cm. */
const SCALE = 0.8;
/** In the author's frame (front +X): the axles, and two points on the axis the handlebar turns about. */
const AXLE = { front: [0.579, 0.181, 0], rear: [-0.544, 0.181, 0] };
const COLUMN = { top: [0.252, 1.4, 0], bottom: [0.451, 0.63, 0] };
const STAND = [0.29, 0.13, 0];
/** Middle of the left grip. */
const GRIP = [0.282, 1.493, -0.222];

/** Which node every mesh of the file belongs to; `null`: left out. The tyres are one mesh, split at the middle. */
const PARTS = {
  Object_4: "Steer", Object_6: "Body", Object_8: "tyres", Object_10: "Body", Object_12: "Body", Object_14: "Wheel_Front", Object_16: "Steer",
  Object_18: "Steer", Object_20: "Steer", Object_22: "Steer", Object_24: "Body", Object_26: "Stand", Object_28: "Stand", Object_30: "Steer",
  Object_32: "Steer", Object_33: "Steer", Object_35: "Steer", Object_37: "Steer", Object_38: "Steer", Object_40: null, Object_42: null,
  Object_44: "Steer", Object_46: "Steer", Object_48: "Steer", Object_49: "Steer", Object_51: "Body", Object_53: "Wheel_Rear", Object_55: "Steer",
  Object_57: "Body", Object_59: "Steer", Object_61: "Steer", Object_63: "Steer", Object_65: "Steer", Object_67: "Steer", Object_69: "Steer",
  Object_71: "Steer", Object_73: "Body", Object_74: "Body", Object_76: "Steer", Object_78: "Steer",
};
/** sRGB colour, roughness, metalness, glow (sRGB). Near black is lifted a little: a pure black shows no shape at night. */
const PALETTE = {
  Shiny_Black_2: [[26, 27, 29], 0.3, 0], Shiny_Black: [[24, 25, 27], 0.48, 0.4], Tire: [[20, 20, 21], 0.85, 0], Black_Plastic: [[28, 29, 31], 0.62, 0],
  Guide: [[22, 23, 24], 0.4, 0.4], Metal: [[196, 199, 203], 0.32, 1], Side_reflector: [[235, 140, 12], 0.35, 0, [70, 34, 0]], Blinker: [[232, 86, 14], 0.3, 0, [60, 18, 0]],
  Throttle: [[0, 170, 128], 0.45, 0], Blinkers: [[255, 116, 0], 0.4, 0], Glass: [[235, 240, 245], 0.15, 0], Light: [[255, 255, 255], 0.3, 0, [255, 250, 235]],
  Rear_light: [[205, 32, 10], 0.3, 0, [190, 22, 8]], Floor: [[30, 31, 33], 0.8, 0], Blue: [[0, 178, 142], 0.28, 0.15], Charger: [[22, 23, 25], 0.65, 0],
};
const SLOTS = Object.keys(PALETTE);
const CELL = 16;
/** Triangles kept of the parts drawn far finer than they are ever seen. */
const KEEP = { Object_46: 3600, Object_44: 1500, Object_8: 3000, Object_30: 2200, Object_53: 1500, Object_57: 1500, Object_63: 700, Object_67: 700, Object_14: 1000, Object_26: 700 };

await MeshoptSimplifier.ready;
const source = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(SOURCE);

/** The author's front is +X, the city's +Z. */
const turned = ([x, y, z]) => [-z, y, x];
const placed = (point) => turned(point).map((v) => v * SCALE);
const PIVOT = { Body: [0, 0, 0], Steer: placed(COLUMN.bottom), Wheel_Front: placed(AXLE.front), Wheel_Rear: placed(AXLE.rear), Stand: placed(STAND) };

function read(node) {
  const m = node.getWorldMatrix();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const [X, Y, Z] = [m.slice(0, 3), m.slice(4, 7), m.slice(8, 11)];
  // Normals go through the cofactors: the parts are scaled unevenly.
  const [NX, NY, NZ] = [cross(Y, Z), cross(Z, X), cross(X, Y)];
  const mirrored = X.reduce((sum, v, i) => sum + v * NX[i], 0) < 0;
  return node.getMesh().listPrimitives().map((primitive) => {
    const [P, N, U] = ["POSITION", "NORMAL", "TEXCOORD_0"].map((name) => primitive.getAttribute(name));
    const [position, normal, uv] = [[], [], []];
    for (let i = 0; i < P.getCount(); i += 1) {
      const [p, n] = [P.getElement(i, []), N.getElement(i, [])];
      position.push(...placed([0, 1, 2].map((k) => X[k] * p[0] + Y[k] * p[1] + Z[k] * p[2] + m[12 + k])));
      const w = turned([0, 1, 2].map((k) => (NX[k] * n[0] + NY[k] * n[1] + NZ[k] * n[2]) * (mirrored ? -1 : 1)));
      const length = Math.hypot(...w) || 1;
      normal.push(...w.map((v) => v / length));
      uv.push(...(U ? U.getElement(i, []) : [0, 0]));
    }
    const index = [...primitive.getIndices().getArray()];
    if (mirrored) for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
    return { material: primitive.getMaterial(), position, normal, uv, index };
  });
}

function reduce(shape, target) {
  if (!target || shape.index.length / 3 <= target) return shape;
  const normals = new Float32Array(shape.normal);
  const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(shape.index), new Float32Array(shape.position), 3, normals, 3, [0.3, 0.3, 0.3], null, target * 3, 0.02, ["Prune"]);
  return { ...shape, index: [...index] };
}

const nodes = new Map(Object.keys(PIVOT).map((name) => [name, new Map()]));
function add(name, shape, slot) {
  const key = slot === null ? "gauge" : "scooter";
  const groups = nodes.get(name);
  if (!groups.has(key)) groups.set(key, { position: [], normal: [], uv: [], index: [] });
  const out = groups.get(key);
  const used = new Map();
  for (const i of shape.index) {
    if (!used.has(i)) {
      used.set(i, out.position.length / 3);
      for (let k = 0; k < 3; k += 1) out.position.push(shape.position[i * 3 + k] - PIVOT[name][k]);
      out.normal.push(...shape.normal.slice(i * 3, i * 3 + 3));
      out.uv.push(...(slot === null ? shape.uv.slice(i * 2, i * 2 + 2) : [(slot + 0.5) / SLOTS.length, 0.5]));
    }
    out.index.push(used.get(i));
  }
}

let gauge = null;
/** Top of the deck between the feet. */
let deck = 0;
for (const node of source.getRoot().listNodes()) {
  if (!node.getMesh()) continue;
  const part = PARTS[node.getName()];
  if (part === undefined) throw new Error(`unknown part ${node.getName()}`);
  if (part === null) continue;
  for (const whole of read(node)) {
    const name = whole.material.getName();
    if (name === "Gauge") gauge = whole.material;
    const slot = name === "Gauge" ? null : SLOTS.indexOf(name);
    if (slot === -1) throw new Error(`unknown material ${name}`);
    const shape = reduce(whole, KEEP[node.getName()]);
    if (name === "Floor") for (let i = 0; i < shape.position.length; i += 3) if (Math.abs(shape.position[i + 2]) < 0.15) deck = Math.max(deck, shape.position[i + 1]);
    if (part !== "tyres") {
      add(part, shape, slot);
      continue;
    }
    for (const [wheel, front] of [["Wheel_Front", true], ["Wheel_Rear", false]]) {
      const index = [];
      for (let i = 0; i < shape.index.length; i += 3) {
        const corners = shape.index.slice(i, i + 3);
        if (shape.position[corners[0] * 3 + 2] > 0 === front) index.push(...corners);
      }
      add(wheel, { ...shape, index }, slot);
    }
  }
}

const output = new Document();
const buffer = output.createBuffer();
const scene = output.createScene("scooter");
const strip = async (paint) => {
  const data = Buffer.alloc(SLOTS.length * CELL * CELL * 3);
  for (let i = 0; i < data.length / 3; i += 1) data.set(paint(PALETTE[SLOTS[Math.floor((i % (SLOTS.length * CELL)) / CELL)]]), i * 3);
  return sharp(data, { raw: { width: SLOTS.length * CELL, height: CELL, channels: 3 } }).png().toBuffer();
};
const picture = (name, image, type = "image/png") => output.createTexture(name).setMimeType(type).setImage(image);
const materials = {
  scooter: output.createMaterial("scooter").setMetallicFactor(1).setRoughnessFactor(1).setEmissiveFactor([1, 1, 1])
    .setBaseColorTexture(picture("palette", await strip(([colour]) => colour)))
    .setMetallicRoughnessTexture(picture("finish", await strip(([, rough, metal]) => [255, Math.round(rough * 255), Math.round(metal * 255)])))
    .setEmissiveTexture(picture("glow", await strip(([, , , glow]) => glow ?? [0, 0, 0]))),
  gauge: output.createMaterial("scooter_gauge").setMetallicFactor(0).setRoughnessFactor(0.25).setEmissiveFactor([1, 1, 1]),
};
for (const [set, texture] of [["setBaseColorTexture", gauge.getBaseColorTexture()], ["setEmissiveTexture", gauge.getEmissiveTexture()]]) {
  materials.gauge[set](picture(set === "setEmissiveTexture" ? "gauge-glow" : "gauge", await sharp(texture.getImage()).resize(512, 512).png().toBuffer()));
}

const triangles = {};
for (const [name, groups] of nodes) {
  const mesh = output.createMesh(name);
  for (const [key, { position, normal, uv, index }] of groups) {
    if (position.length / 3 > 65535) throw new Error(`${name} has too many vertices`);
    const accessor = (type, array) => output.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    mesh.addPrimitive(output.createPrimitive().setMaterial(materials[key]).setIndices(accessor("SCALAR", new Uint16Array(index)))
      .setAttribute("POSITION", accessor("VEC3", new Float32Array(position)))
      .setAttribute("NORMAL", accessor("VEC3", new Float32Array(normal)))
      .setAttribute("TEXCOORD_0", accessor("VEC2", new Float32Array(uv))));
    triangles[name] = (triangles[name] ?? 0) + index.length / 3;
  }
  scene.addChild(output.createNode(name).setMesh(mesh).setTranslation(PIVOT[name]));
}
mkdirSync(path.dirname(OUTPUT), { recursive: true });
mkdirSync(path.dirname(CONFIG), { recursive: true });
await new NodeIO().write(OUTPUT, output);
const axis = turned(COLUMN.top).map((v, i) => v - turned(COLUMN.bottom)[i]);
const round = (list) => list.map((v) => Math.round(v * 10_000) / 10_000 + 0);
writeFileSync(CONFIG, `${JSON.stringify({ $comment: "Measured by scripts/assets/build-scooter.mjs; metres, front +Z, left +X.", pivots: Object.fromEntries(Object.entries(PIVOT).map(([k, v]) => [k, round(v)])), steerAxis: round(axis.map((v) => v / Math.hypot(...axis))), wheelRadius: round([AXLE.front[1] * SCALE])[0], deck: round([deck])[0], grip: round(placed(GRIP)) }, null, 2)}\n`);
console.log(triangles, Object.values(triangles).reduce((a, b) => a + b, 0));
