#!/usr/bin/env node
/**
 * Turns the ready-made models of the car dealerships (assets-src/third-party/dealerships/, sources and licences in
 * sources.json there) into one file. The buildings and cars are downloads: here they are recoloured, turned to face +Z, put
 * on the ground at their size in metres and simplified. Added are only glass in the empty window frames, a floor, wall
 * faces and a lit ceiling behind them, a door frame in the portal, and planes that carry the logos.
 *
 * A piece is one mesh per finish, named `<piece>__<finish>`; cars take their paint from the app
 * (src/features/world/openworld/dealerships/showBatch.ts). The alpha of a vertex colour says how much it glows at night.
 *
 * Stages .cache/assets/dealerships.glb (Mercedes-Benz and BMW) and dealership-chevrolet.glb, a file of its own so that nobody
 * loads the cars of a dealership they are not at, and writes the sizes the layout works with (dealerships/sizes.json) and the credits
 * (src/three/loaders/dealershipCredits.json). Publish:
 * `npm run asset:optimize -- .cache/assets/dealerships.glb public/assets/3d/districts/dealerships.glb`, the other likewise.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import sharp from "sharp";
import { CARS, PALETTE_CARS, readCar, readPaletteCar, SOURCES } from "./lib/dealership-cars.mjs";
import { hexToLinear, place, readCorners, simplify, weld } from "./lib/pieces.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const known = new Map(JSON.parse(readFileSync(path.join(SOURCES, "sources.json"), "utf8")).map((s) => [s.file, s]));

let output, buffer, scene, total;
const materials = new Map();
/** The meshes added from here on go to this file. */
function open(title) {
  output = new Document();
  buffer = output.createBuffer();
  output.createExtension(EXTTextureWebP).setRequired(true);
  scene = output.createScene(title);
  materials.clear();
  total = 0;
}
/** Roughness, metalness and opacity of the finishes. */
const FINISHES = { matte: [0.82, 0, 1], gloss: [0.24, 0.08, 1], paint: [0.26, 0.3, 1], chrome: [0.2, 1, 1], glass: [0.07, 0.1, 1], room: [0.35, 0, 1], pane: [0.05, 0, 0.16], window: [0.04, 0.05, 0.42], cabin: [0.75, 0, 1] };
const materialOf = (finish) => {
  if (!materials.has(finish)) {
    const [roughness, metalness, opacity] = FINISHES[finish];
    const material = output.createMaterial(`CA_Dealer_${finish}`).setRoughnessFactor(roughness).setMetallicFactor(metalness).setBaseColorFactor([1, 1, 1, opacity]);
    materials.set(finish, opacity < 1 ? material.setAlphaMode("BLEND") : material);
  }
  return materials.get(finish);
};
const hex = ([r, g, b]) => `#${[r, g, b].map((v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("")}`;

function addMesh(name, material, { vertices, indices }, uv = false) {
  const accessor = (type, from, to) => output.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
  const primitive = output.createPrimitive().setMaterial(material).setIndices(output.createAccessor().setType("SCALAR").setArray(Uint16Array.from(indices)).setBuffer(buffer))
    .setAttribute("POSITION", accessor("VEC3", 0, 3)).setAttribute("NORMAL", accessor("VEC3", 3, 6))
    .setAttribute(...(uv ? ["TEXCOORD_0", accessor("VEC2", 6, 8)] : ["COLOR_0", accessor("VEC4", 6, 10)]));
  scene.addChild(output.createNode(name).setMesh(output.createMesh(name).addPrimitive(primitive)));
  return indices.length / 3;
}

// ── Showrooms ──────────────────────────────────────────────────────────────────────────────────────

/** Two triangles; corners counter-clockwise from the front. */
function quad(points, finish, colour, glow = 0) {
  const [a, b, c] = points;
  const [u, v] = [b.map((k, i) => k - a[i]), c.map((k, i) => k - a[i])];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n);
  return [0, 1, 2, 0, 2, 3].map((i) => ({ p: [...points[i]], n: n.map((k) => k / l), c: [...hexToLinear(colour), glow], finish }));
}
const GLASS = "#dcebf2";
/** Upright panes and walls, in metres of the finished building. `z`: facing +Z or, for `back`, -Z; `x` likewise. */
const across = ([x0, x1], [y0, y1], z, finish, colour, glow = 0, back = false) =>
  quad(back ? [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]] : [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], finish, colour, glow);
const along = ([z0, z1], [y0, y1], x, finish, colour, glow = 0, back = false) =>
  quad(back ? [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]] : [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]], finish, colour, glow);
const level = ([x0, x1], [z0, z1], y, colour, glow, down = false) =>
  quad(down ? [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]] : [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], "room", colour, glow);
/** A bar of a door frame, seen from both sides. */
const bar = (xs, ys, [z0, z1], colour) => [
  ...across(xs, ys, z1, "matte", colour), ...across(xs, ys, z0, "matte", colour, 0, true),
  ...along([z0, z1], ys, xs[1], "matte", colour), ...along([z0, z1], ys, xs[0], "matte", colour, 0, true),
];

/** A block seen from all sides but below. */
const block = (xs, ys, [z0, z1], finish, colour, glow = 0) => [
  ...across(xs, ys, z1, finish, colour, glow), ...across(xs, ys, z0, finish, colour, glow, true),
  ...along([z0, z1], ys, xs[1], finish, colour, glow), ...along([z0, z1], ys, xs[0], finish, colour, glow, true),
  ...quad([[xs[0], ys[1], z1], [xs[1], ys[1], z1], [xs[1], ys[1], z0], [xs[0], ys[1], z0]], finish, colour, glow),
  ...quad([[xs[0], ys[0], z0], [xs[1], ys[0], z0], [xs[1], ys[0], z1], [xs[0], ys[0], z1]], finish, colour, glow),
];

/** What the store with the portal has behind its frames: glass, floor, ceiling and the faces of the walls. */
const portalRoom = ({ frame, floor, ceiling, wall, stripe }) => [
  ...across([-4.05, 12.9], [0.12, 8.04], 8.41, "pane", GLASS),
  // Behind the portal, with the opening for the doors.
  ...across([-14.55, -11.25], [0.12, 8.04], 7.49, "pane", GLASS),
  ...across([-8.75, -4.05], [0.12, 8.04], 7.49, "pane", GLASS),
  ...across([-11.25, -8.75], [3.14, 8.04], 7.49, "pane", GLASS),
  ...bar([-11.33, -11.23], [0.17, 3.22], [7.43, 7.55], frame),
  ...bar([-8.77, -8.67], [0.17, 3.22], [7.43, 7.55], frame),
  ...bar([-11.23, -8.77], [3.12, 3.22], [7.43, 7.55], frame),
  ...along([2.88, 6.2], [0.12, 8.04], -14.55, "pane", GLASS, 0, true),
  ...along([2.88, 6.2], [0.12, 8.04], 14.93, "pane", GLASS),
  ...level([-14.36, 14.75], [-11.1, 8.22], 0.25, floor, 0.3),
  ...level([-14.36, 14.75], [-11.1, 8.22], 7.93, ceiling, 0.9, true),
  ...across([-14.27, 14.65], [0.25, 7.93], -11.05, "room", wall, 0.35),
  ...across([-14.27, 14.65], [5.1, 6.2], -11.02, "room", stripe, 0.5),
  ...along([-11.05, 2.95], [0.25, 7.93], -14.26, "room", wall, 0.35),
  ...along([-11.05, 2.95], [0.25, 7.93], 14.64, "room", wall, 0.35, true),
];

/**
 * `look` gives a triangle its finish and colour from the colour and place it has in the source (null leaves it out), in the
 * units of the source; `ground` is the height of the floor there.
 */
const SHOWROOMS = {
  // "Store" with a black roof and a sign post: silver walls, black gloss and chrome.
  "showroom-mercedes": {
    file: "car-store.glb", length: 31, turn: 180, ground: 1,
    look: (colour, [x, y, z]) => {
      if (x < -40 || colour === "#ffffff") return null;
      if (colour === "#38393e") return ["gloss", "#0b0d10"];
      if (colour === "#971c1c") return y > 15 && y < 19 ? ["chrome", "#c9ced4"] : ["gloss", "#0e1114", [-0.2, 0, 0]];
      if (colour === "#322c29") return ["matte", "#1b1d20"];
      // The closed half of the front is a dark panel, for the star.
      if (colour === "#858585" && x > 32 && z < -5.8) return ["gloss", "#23272c"];
      return colour === "#858585" ? ["matte", "#b9bdc2"] : ["matte", "#7d8186"];
    },
    // The left half of the glass door in the front slides open: a piece of its own.
    door: { x: [8, 10.5], y: [0.1, 4.62], z: [7.58, 7.76] },
    doorPane: across([8.1, 10.4], [0.18, 4.52], 7.65, "pane", GLASS),
    extra: [
      ...across([-2.07, 8.04], [0.12, 6.73], 7.65, "pane", GLASS),
      ...across([8.04, 10.46], [4.58, 6.73], 7.65, "pane", GLASS),
      ...across([10.46, 13.25], [0.12, 6.73], 7.65, "pane", GLASS),
      ...along([5.37, 7.47], [0.12, 6.73], 13.67, "pane", GLASS),
      ...along([5.37, 7.47], [0.12, 6.73], -2.55, "pane", GLASS, 0, true),
      ...level([-13.15, 13.6], [-9.85, 7.55], 0.24, "#d9d6cf", 0.3),
      ...level([-13.15, 13.6], [-9.85, 7.55], 6.34, "#f4f1ea", 0.9, true),
      ...across([-13.1, 13.5], [0.24, 6.34], -9.8, "room", "#30343a", 0.35),
      ...along([-9.8, 4.75], [0.24, 6.34], -13.08, "room", "#8f9399", 0.35),
      ...along([-9.8, 0], [0.24, 6.34], 13.5, "room", "#8f9399", 0.35, true),
      ...across([-13.1, -2.8], [0.24, 6.34], 4.75, "room", "#8f9399", 0.35, true),
    ],
  },
  // "Store" with a portal: white and blue.
  "showroom-bmw": {
    file: "portal-store.glb", length: 33, turn: -90, ground: -18,
    look: (colour, [x, y]) => {
      if (colour === "#19025d") return ["gloss", "#0f5fbf"];
      if (colour === "#262626") return y > 25.5 ? ["gloss", "#eef1f4"] : ["matte", "#24282d"];
      if (colour === "#b6b6b6") return ["matte", "#d5d9dd"];
      return colour === "#b1b1b1" ? ["matte", x > 40 ? "#e9ecef" : "#e3e6ea"] : ["matte", "#8d9298"];
    },
    extra: portalRoom({ frame: "#24282d", floor: "#e6e9ec", ceiling: "#f2f5f8", wall: "#e9edf1", stripe: "#0f5fbf" }),
  },
  // The same store the other way round, in graphite with a golden portal, a canopy on columns before the glass front
  // and a glazed lantern on the roof.
  "showroom-chevrolet": {
    of: "chevrolet", file: "portal-store.glb", length: 33, turn: -90, ground: -18, mirror: true,
    look: (colour, [x, y]) => {
      if (colour === "#19025d") return ["gloss", "#d9a21b"];
      if (colour === "#262626") return y > 25.5 ? ["gloss", "#23272c"] : ["matte", "#1b1e22"];
      if (colour === "#b6b6b6") return ["matte", "#6d737a"];
      return colour === "#b1b1b1" ? ["matte", x > 40 ? "#454b52" : "#565c64"] : ["matte", "#8d9298"];
    },
    extra: [
      ...portalRoom({ frame: "#1b1e22", floor: "#d8d5cf", ceiling: "#f4f1ea", wall: "#ded9cf", stripe: "#d9a21b" }),
      ...block([-3.4, 12.6], [5.35, 5.65], [8.6, 11.4], "gloss", "#23272c"),
      ...block([-3.4, 12.6], [5.4, 5.6], [11.4, 11.46], "gloss", "#d9a21b", 0.6),
      ...[-3, 4.6, 12.2].flatMap((x) => block([x - 0.14, x + 0.14], [0.05, 5.35], [11, 11.28], "chrome", "#a9afb5")),
      ...block([-1, 11], [9, 11.7], [-7, 1.5], "gloss", "#dcebf2", 0.55),
      ...block([-1.5, 11.5], [11.7, 12.05], [-7.5, 2], "gloss", "#23272c"),
    ],
  },
  // The sign post that comes with the first store, once for each brand.
  "pylon-mercedes": { file: "car-store.glb", height: 9, ground: -3, look: (colour, [x]) => (x < -40 && colour !== "#971c1c" ? (colour === "#2e2f35" ? ["gloss", "#0b0d10"] : ["chrome", "#a9afb5"]) : null) },
  "pylon-chevrolet": { of: "chevrolet", file: "car-store.glb", height: 8.2, ground: -3, look: (colour, [x]) => (x < -40 && colour !== "#971c1c" ? (colour === "#2e2f35" ? ["gloss", "#23272c"] : ["gloss", "#d9a21b"]) : null) },
  "pylon-bmw": { file: "car-store.glb", height: 7.5, ground: -3, look: (colour, [x]) => (x < -40 && colour !== "#971c1c" ? (colour === "#2e2f35" ? ["gloss", "#eef1f4"] : ["gloss", "#0f5fbf"]) : null) },
};

const sizes = {};
const round = (v) => Math.round(v * 100) / 100;
/** The other way round: x changes its sign, and so does the order of the corners. */
function mirrored(corners) {
  const turned = [];
  for (let i = 0; i < corners.length; i += 3) for (const k of [0, 2, 1]) turned.push({ ...corners[i + k], p: [-corners[i + k].p[0], ...corners[i + k].p.slice(1)], n: [-corners[i + k].n[0], ...corners[i + k].n.slice(1)] });
  return turned;
}

async function addShowroom(name, { file, look, extra = [], door, doorPane = [], ground, mirror = false, of: _, ...size }) {
  if (!known.has(file)) throw new Error(`${name}: ${file} has no entry in sources.json`);
  const source = await readCorners(path.join(SOURCES, file));
  let corners = [];
  for (let i = 0; i < source.length; i += 3) {
    const own = source.slice(i, i + 3);
    const finish = look(hex(own[0].c), [0, 1, 2].map((k) => (own[0].p[k] + own[1].p[k] + own[2].p[k]) / 3));
    // `out`: moves a panel clear of the wall it lies in.
    if (finish) for (const { p, n } of own) corners.push({ p: finish[2] ? p.map((v, k) => v + finish[2][k]) : p, n, c: [...hexToLinear(finish[1]), 0], finish: finish[0] });
  }
  const low = Math.min(...corners.map((c) => c.p[1]));
  const high = Math.max(...corners.map((c) => c.p[1]));
  // The floor of the source comes just above the paving; what lies below it is the foundation.
  const reach = [0, 2].map((k) => Math.max(...corners.map((c) => c.p[k])) - Math.min(...corners.map((c) => c.p[k])));
  const scale = size.height ? size.height / (high - low) : size.length / Math.max(...reach);
  const full = place(corners, { ...size, sink: (ground - low) * scale - (name.startsWith("showroom") ? 0.12 : 0) });
  if (door) {
    const leaf = [];
    for (let i = corners.length - 3; i >= 0; i -= 3) {
      if (corners.slice(i, i + 3).every(({ p }) => ["x", "y", "z"].every((axis, k) => p[k] >= door[axis][0] && p[k] <= door[axis][1]))) leaf.push(...corners.splice(i, 3));
    }
    if (leaf.length === 0) throw new Error(`${name}: no door`);
    leaf.push(...doorPane);
    const piece = name.replace("showroom", "door");
    sizes[piece] = { size: [0, 1, 2].map((k) => round(Math.max(...leaf.map((c) => c.p[k])) - Math.min(...leaf.map((c) => c.p[k])))) };
    for (const finish of new Set(leaf.map((c) => c.finish))) total += addMesh(`${piece}__${finish}`, materialOf(finish), weld(leaf.filter((c) => c.finish === finish)));
  }
  corners.push(...extra);
  if (mirror) corners = mirrored(corners);
  // What is in the way of a body: walls and pillars, not the wide foundation and roof.
  const solid = corners.filter((_, i) => {
    const heights = corners.slice(i - (i % 3), i - (i % 3) + 3).map((c) => c.p[1]);
    return Math.max(...heights) > 0.6 && Math.min(...heights) < 3;
  });
  const span = (k) => [Math.min(...solid.map((c) => c.p[k])), Math.max(...solid.map((c) => c.p[k]))].map(round);
  sizes[name] = { size: full.map(round), x: span(0), z: span(2), height: round(Math.max(...corners.map((c) => c.p[1]))) };
  for (const finish of new Set(corners.map((c) => c.finish))) total += addMesh(`${name}__${finish}`, materialOf(finish), weld(corners.filter((c) => c.finish === finish)));
}

// ── Cars ───────────────────────────────────────────────────────────────────────────────────────────

/** Triangles near by and on the lower tiers. */
const TRIANGLES = {
  "bmw-x5": [15000, 8000],
  "bmw-m2": [13000, 6000],
  "bmw-m3-e36": [12000, 6000],
  "mercedes-amg-gt": [14000, 6000],
  "mercedes-300-sl": [14000, 6000],
  "mercedes-g-class": [10000, 5000],
  "chevrolet-damas": [22000, 8000],
  "chevrolet-cobalt": [14000, 6000],
  "chevrolet-onix": [14000, 6000],
  "chevrolet-equinox": [14000, 6000],
  "chevrolet-traverse": [14000, 6000],
};
/** Of a cabin that another car lent, besides. */
const CABIN = [4000, 1200];
function addCar(name, { corners, size }) {
  const outside = corners.filter((c) => c.finish !== "cabin").length;
  sizes[name] = { size: size.map(round) };
  for (const [lod, most] of TRIANGLES[name].entries()) {
    let sum = 0;
    for (const finish of new Set(corners.map((c) => c.finish))) {
      const own = corners.filter((c) => c.finish === finish);
      sum += addMesh(`${name}${lod ? "-lite" : ""}__${finish}`, materialOf(finish), simplify(weld(own), finish === "cabin" ? CABIN[lod] : Math.ceil((own.length / outside) * most), 0.05));
    }
    total += sum;
    console.log(`${name}${lod ? "-lite" : ""}: ${corners.length / 3} -> ${sum} triangles, ${size.map(round).join(" x ")} m`);
  }
}

// ── Logos ──────────────────────────────────────────────────────────────────────────────────────────

/** Planes of width 1, facing +Z, middle at the origin. The wordmark is the lettering of the logo file, in white. */
const wordmark = async () => {
  const picture = sharp(path.join(SOURCES, "mercedes-wordmark.svg"), { density: 144 });
  const { width, height } = await picture.metadata();
  const left = Math.round(width * 0.31);
  const { data, info } = await sharp(await picture.extract({ left, top: 0, width: width - left, height }).png().toBuffer()).trim().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) data.fill(255, i, i + 3);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(512);
};
/** A name in plain bold letters, on nothing. */
const lettering = (text, colour = "white") => () =>
  sharp({ text: { text: `<span foreground="${colour}">${text}</span>`, font: "Helvetica Bold", rgba: true, dpi: 900 } }).trim().resize(512);
/** Chevrolet and UzAuto Motors are written as plain names: no free logo file is among the sources. */
const NAMES = { "logo-chevrolet": lettering("CHEVROLET"), "logo-uzauto": lettering("UZAUTO MOTORS", "#f2c14b") };
const LOGOS = {
  "logo-bmw": ["bmw-roundel.svg", () => sharp(path.join(SOURCES, "bmw-roundel.svg"), { density: 72 }).resize(384, 384)],
  "logo-star": ["mercedes-star.svg", () => sharp(path.join(SOURCES, "mercedes-star.svg"), { density: 600 }).resize(384, 384)],
  "logo-mercedes": ["mercedes-wordmark.svg", wordmark],
};
async function addLogo(name, draw) {
  const { data, info } = await (await draw()).webp({ quality: 90, alphaQuality: 90 }).toBuffer({ resolveWithObject: true });
  const h = info.height / info.width / 2;
  const material = output.createMaterial(`CA_Dealer_${name}`).setAlphaMode("BLEND").setBaseColorTexture(output.createTexture(name).setImage(data).setMimeType("image/webp"));
  const vertices = [[-0.5, -h, 0, 1], [0.5, -h, 1, 1], [0.5, h, 1, 0], [-0.5, h, 0, 0]].map(([x, y, u, v]) => [x, y, 0, 0, 0, 1, u, v]);
  total += addMesh(name, material, { vertices, indices: [0, 1, 2, 0, 2, 3] }, true);
  sizes[name] = { size: [1, round(h * 2), 0] };
}

// ── The two files ──────────────────────────────────────────────────────────────────────────────────

const STAGE = path.join(ROOT, ".cache/assets");
async function save(file, copyright) {
  output.getRoot().getAsset().copyright = copyright;
  mkdirSync(STAGE, { recursive: true });
  const target = path.join(STAGE, file);
  await new NodeIO().registerExtensions([EXTTextureWebP]).write(target, output);
  console.log(`staged ${path.relative(ROOT, target)}: ${total} triangles, ${readFileSync(target).length} bytes`);
}
const showrooms = (maker) => Object.entries(SHOWROOMS).filter(([, spec]) => spec.of === maker);
const isKnown = (name, file) => {
  if (!known.has(file)) throw new Error(`${name}: ${file} has no entry in sources.json`);
};

open("Dealerships");
for (const [name, spec] of showrooms(undefined)) await addShowroom(name, spec);
for (const [name, { file }] of Object.entries(CARS)) {
  isKnown(name, file);
  addCar(name, await readCar(name));
}
for (const [name, [file, draw]] of Object.entries(LOGOS)) {
  isKnown(name, file);
  await addLogo(name, draw);
}
await save("dealerships.glb", "BMW X5: BMW (digital-car-3d), CC BY 4.0; M2: Manuel Contento, CC BY 4.0; M3 E36: Martin Trafas, CC BY 4.0; AMG GT: Yan Carvalho, CC BY 4.0; 300 SL and G-class: Lexyc16, CC BY 4.0; four cabins from a Chevrolet Tahoe of external-assets.json, CC BY 4.0; showrooms: Mrhadley, CC BY 3.0; modified; logos are trademarks of their owners; list in assets-src/third-party/README.md");

open("Chevrolet dealership");
for (const [name, spec] of showrooms("chevrolet")) await addShowroom(name, spec);
for (const name of Object.keys(PALETTE_CARS)) addCar(name, await readPaletteCar(name));
for (const [name, draw] of Object.entries(NAMES)) await addLogo(name, draw);
await save("dealership-chevrolet.glb", "Showroom: Mrhadley, CC BY 3.0; cars: CC BY 4.0, authors in src/three/loaders/external-assets.json; modified; names are trademarks of their owners");

writeFileSync(path.join(ROOT, "src/features/world/openworld/dealerships/sizes.json"), `${JSON.stringify(sizes, null, 2).replace(/\[\s+([-\d.]+),\s+([-\d.]+)(?:,\s+([-\d.]+))?\s+\]/g, (_, a, b, c) => `[${[a, b, c].filter((v) => v !== undefined).join(", ")}]`)}\n`);
const credits = [...known.values()].map(({ title, author, source, licence, licenceUrl }) => ({ title, author, source, licence, licenceUrl }));
writeFileSync(path.join(ROOT, "src/three/loaders/dealershipCredits.json"), `${JSON.stringify(credits, null, 2)}\n`);
