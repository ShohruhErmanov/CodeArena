/** The cars of the two dealerships, as the showrooms (build-dealerships.mjs) and the streets (build-owned-cars.mjs) need them. */
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { hexToLinear, place, readCorners } from "./pieces.mjs";

const reader = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
export const SOURCES = path.resolve(import.meta.dirname, "../../../assets-src/third-party/dealerships");
/** Every tyre has this colour: by it the wheels are found. */
export const TYRE = "#131416";
/** Tinted windows, seen through; lamps keep the finish `glass`. */
const WINDOW = "#1c262c";

/** What the materials of the cars that are kept as downloaded are, by name: finish and colour. The others lie out of sight. */
const SL = {
  main_color: ["paint", "#ffffff"],
  chrome: ["chrome", "#dfe4ea"],
  "mid-chrome": ["chrome", "#9ea4aa"],
  "Material.001": ["chrome", "#c6cbd1"],
  black: ["matte", "#101113"],
  tire: ["matte", TYRE],
  material: ["matte", "#101113"],
  "Material.007": ["matte", "#17181a"],
  "Material.004": ["window", WINDOW],
  Material: ["glass", "#dfe6ee"],
  "Material.003": ["glass", "#b0500d"],
  "Material.005": ["glass", "#8f0b12"],
  "Material.006": ["glass", "#8f0b12"],
};
const G_CLASS = {
  "Material.001": ["paint", "#ffffff"],
  "Material.002": ["chrome", "#dfe4ea"],
  "Material.006": ["chrome", "#a9afb5"],
  "Material.008": ["chrome", "#5b6067"],
  "Material.014": ["chrome", "#c6cbd1"],
  "Material.015": ["chrome", "#dfe4ea"],
  "Material.003": ["matte", "#101113"],
  "Material.007": ["matte", TYRE],
  "Material.009": ["matte", "#0c0d0f"],
  "Material.004": ["window", WINDOW],
  "Material.005": ["glass", "#dfe6ee"],
  "Material.012": ["glass", "#5d080d"],
  "Material.013": ["glass", "#a30d16"],
};
const E36 = {
  CarPaint: ["paint", "#ffffff"],
  Cover: ["matte", "#101113"],
  Plastic: ["matte", "#17181a"],
  "Tire.001": ["matte", TYRE],
  Windows: ["window", WINDOW],
  HeadLights: ["glass", "#dfe6ee"],
  RearLights: ["glass", "#8f0b12"],
  Light: ["chrome", "#dfe4ea"],
  Mirror: ["chrome", "#dfe4ea"],
  Exhaust: ["chrome", "#c6cbd1"],
  "MainColor.001": ["chrome", "#c6cbd1"],
  "SeconadryColor.001": ["chrome", "#5b6067"],
  "Textures.001": ["chrome", "#8d9298"],
  LicencePlate: ["matte", "#e4e7ea"],
};
/** The glass of a triangle, or null. */
const glassOf = (own) => (own[0].finish === "glass" ? [0, 1, 2].map((k) => (own[0].p[k] + own[1].p[k] + own[2].p[k]) / 3) : null);
const eachTriangle = (corners, change) => {
  for (let i = 0; i < corners.length; i += 3) change(corners.slice(i, i + 3));
};
/** The AMG GT has one glass for windows and lamps: those at the ends, below the windows, are headlamps and rear lamps. */
function amgLamps(corners) {
  eachTriangle(corners, (own) => {
    const middle = glassOf(own);
    if (middle && middle[1] < 0.95 && Math.abs(middle[2]) > 1.35) for (const corner of own) corner.c = [...hexToLinear(middle[2] > 0 ? "#dfe6ee" : "#8f0b12"), 0];
  });
}
/** Dark glass above the waist of a car whose file has one glass for everything is its windows. */
const darkWindows = (waist) => (corners) => eachTriangle(corners, (own) => {
  const middle = glassOf(own);
  if (middle && middle[1] > waist && own[0].c.slice(0, 3).every((v) => v < 0.01)) for (const corner of own) [corner.finish, corner.c] = ["window", [...hexToLinear(WINDOW), 0]];
});

/** Black sheets right under the windows, which hid that the file has no cabin, and scraps of trim (`also`) that belong to no seat. */
const withoutShell = ({ waist, from, to, top = Infinity, also = [] }) => (corners) => {
  const kept = [];
  eachTriangle(corners, (own) => {
    const shell = ["matte", ...also].includes(own[0].finish) && own.every(({ p }) => p[1] > waist && p[1] < top && Math.abs(p[0]) < 0.8 && p[2] > from && p[2] < to);
    if (!shell) kept.push(...own);
  });
  corners.length = 0;
  for (const corner of kept) corners.push(corner);
};

/** Seats, dashboard, wheel, console and door panels of the Chevrolet Tahoe (CC BY 4.0): the cabin of cars whose files have none. */
const DONOR = path.resolve(import.meta.dirname, "../../../public/assets/3d/external/vehicles/chevrolet-tahoe-1dd788.glb");
const DONOR_FLOOR = 0.58;
/** Its measured steering wheel (rig in external-assets.json), and the hips of its driver: height and place along the car (vehicles.ts). */
const DONOR_WHEEL = { pivot: [0.4128, 1.211, 0.6672], axis: [0, 0.3131, -0.9497], radius: 0.2126 };
const DONOR_HIP = [0.9, 0.247];
let donor = null;
async function donorCabin() {
  if (donor) return donor;
  const names = (await reader.read(DONOR)).getRoot().listMaterials().map((m) => m.getName());
  const read = async (material) => {
    const drop = names.filter((m) => m !== material);
    const wheel = await readCorners(DONOR, { drop, only: "Steering_Wheel" });
    const rest = (await Promise.all(["Body", "Door_Driver"].map((only) => readCorners(DONOR, { drop, only })))).flat();
    return [...rest, ...wheel.map((corner) => ({ ...corner, part: "steering" }))];
  };
  donor = [];
  const within = (own, [x, y0, y1, z0, z1]) => own.every(({ p }) => Math.abs(p[0]) < x && p[1] > y0 && p[1] < y1 && p[2] > z0 && p[2] < z1);
  for (const [material, box] of [["tex_interior1", [0.9, 0.5, 1.62, -1.42, 1.3]], ["body_palette", [0.76, 0.6, 1.42, -0.1, 1.3]]]) {
    eachTriangle(await read(material), (own) => {
      // An air freshener hangs from the mirror.
      const [r, g, b] = own[0].c;
      if (within(own, box) && !(g > 0.1 && g > r * 1.6 && g > b * 1.2)) donor.push(...own);
    });
  }
  return donor;
}
/** The donor's floor and the wall behind its dashboard belong to its body: plain ones stand in, seen from inside only. [corners, normal] in its frame. */
const TRIM = [...hexToLinear("#17181b"), 0];
const SHELF = 1.2;
const trimOf = (rear) => {
  const [back, front, half] = [rear ? -1.4 : -0.42, 1.02, 0.84];
  const [floor, dash] = [DONOR_FLOOR + 0.005, 1.36];
  return [
    [[[-half, floor, back], [-half, floor, front], [half, floor, front], [half, floor, back]], [0, 1, 0]],
    [[[-half, floor, front], [-half, dash, front], [half, dash, front], [half, floor, front]], [0, 0, -1]],
    // Behind the seats of a car for two: a wall as high as the seats, and a shelf under the rear window.
    ...(rear ? [] : [
      [[[half, floor, back], [half, SHELF, back], [-half, SHELF, back], [-half, floor, back]], [0, 0, 1]],
      [[[-half, SHELF, back - 0.55], [-half, SHELF, back], [half, SHELF, back], [half, SHELF, back - 0.55]], [0, 1, 0]],
    ]),
  ].flatMap(([[a, b, c, d], n]) => [a, b, c, a, c, d].map((p) => ({ p, n, c: TRIM })));
};
/** `floor`: height of the seats' feet; `z`: moved forward; `rear`: with the back seats; `scale` of width, height and length. */
const withCabin = ({ floor, z = 0, scale, rear = true }) => async (corners) => {
  const placed = (p) => [p[0] * scale[0], (p[1] - DONOR_FLOOR) * scale[1] + floor, p[2] * scale[2] + z];
  const { axis, radius } = DONOR_WHEEL;
  const pivot = placed(DONOR_WHEEL.pivot);
  // The steering wheel stays round: it turns.
  const even = (scale[0] + scale[1]) / 2;
  const wheelAt = (p) => pivot.map((v, k) => v + (p[k] - DONOR_WHEEL.pivot[k]) * even);
  eachTriangle(await donorCabin(), (own) => {
    if (!rear && own.some(({ p }) => p[2] < -0.42)) return;
    corners.push(...own.map(({ p, n, c, part }) => ({ p: part ? wheelAt(p) : placed(p), n, c: [...c.slice(0, 3), 0], finish: "cabin", part })));
  });
  corners.push(...trimOf(rear).map(({ p, n, c }) => ({ p: placed(p), n, c, finish: "cabin" })));
  const [, hipY, hipZ] = placed([0, ...DONOR_HIP]);
  return { steering: { pivot, axis, radius: radius * even }, hip: [hipY, hipZ], floor };
};

/** The bodies have no inside: from the driver's seat one would look through the roof. Its lining is the paint above `waist` seen from within. */
const LINING = "#2b2d31";
const withLining = ({ waist, from, to }) => (corners) => {
  const colour = [...hexToLinear(LINING), 0];
  const lining = [];
  eachTriangle(corners, (own) => {
    // By its middle: long triangles of a pillar reach down into the door.
    const [, y, z] = [0, 1, 2].map((k) => (own[0].p[k] + own[1].p[k] + own[2].p[k]) / 3);
    if (own[0].finish !== "paint" || y < waist || z < from || z > to) return;
    const inside = (corner) => ({ p: corner.p.map((v, k) => v - corner.n[k] * 0.012), n: corner.n.map((v) => -v), c: colour, finish: "cabin", lining: true });
    lining.push(inside(own[0]), inside(own[2]), inside(own[1]));
  });
  for (const corner of lining) corners.push(corner);
};

/** The M3 has seats, a dashboard and a steering wheel of its own: the wheel is told apart, and the cushions, drawn too high for a grown driver, are lowered. */
const E36_WHEEL = [[0.16, 0.51], [0.66, 1.0], [0.46, 0.6]];
const ownCabin = (corners) => {
  const rim = [];
  eachTriangle(corners, (own) => {
    if (own[0].finish !== "matte") return;
    if (own.every(({ p }) => p.every((v, k) => v > E36_WHEEL[k][0] && v < E36_WHEEL[k][1]))) {
      for (const corner of own) corner.part = "steering";
      rim.push(...own.map(({ p }) => p));
    }
    for (const { p } of own) if (Math.abs(p[0]) > 0.1 && Math.abs(p[0]) < 0.6 && p[1] > 0.53 && p[1] < 0.6 && p[2] > -0.24 && p[2] < 0.32) p[1] -= 0.11;
  });
  const [top, bottom] = [rim.reduce((a, b) => (b[1] > a[1] ? b : a)), rim.reduce((a, b) => (b[1] < a[1] ? b : a))];
  const [dy, dz] = [top[1] - bottom[1], top[2] - bottom[2]];
  const length = Math.hypot(dy, dz);
  const x = rim.map((p) => p[0]);
  const pivot = [(Math.min(...x) + Math.max(...x)) / 2, (top[1] + bottom[1]) / 2, (top[2] + bottom[2]) / 2];
  return { steering: { pivot, axis: [0, dz / length, -dy / length], radius: length / 2 }, hip: [0.45, pivot[2] - 0.42], floor: 0.29 };
};

/** Real length in metres and the turn that makes the car face +Z. */
export const CARS = {
  "bmw-x5": { file: "bmw-x5.glb", length: 4.92, turn: 90, complete: [darkWindows(1.0), withCabin({ floor: 0.5, z: -0.34, scale: [0.93, 0.95, 0.95] }), withLining({ waist: 1.08, from: -2.2, to: 1.3 })] },
  "bmw-m2": { file: "bmw-m2.glb", length: 4.47, turn: 0, complete: [darkWindows(0.85), withoutShell({ waist: 0.8, from: -1.9, to: 1.2 }), withCabin({ floor: 0.3, z: -0.25, scale: [0.86, 0.9, 0.85] }), withLining({ waist: 0.95, from: -1.9, to: 1.05 })] },
  "bmw-m3-e36": { file: "bmw-m3-e36.glb", length: 4.43, turn: 0, looks: E36, complete: [ownCabin, withLining({ waist: 0.86, from: -1.8, to: 1.0 })] },
  "mercedes-amg-gt": { file: "mercedes-amg-gt.glb", length: 4.55, turn: 77, complete: [amgLamps, darkWindows(0.8), withoutShell({ waist: 0.3, top: 0.92, from: -0.95, to: 0.3, also: ["chrome"] }), withCabin({ floor: 0.24, z: -0.62, scale: [0.84, 0.86, 0.85], rear: false }), withLining({ waist: 0.88, from: -1.7, to: 0.65 })] },
  "mercedes-300-sl": { file: "mercedes-300-sl.glb", length: 4.52, turn: 0, looks: SL, complete: [withoutShell({ waist: 0.64, from: -1.15, to: 0.34 }), withCabin({ floor: 0.2, z: -0.4, scale: [0.72, 0.84, 0.85], rear: false }), withLining({ waist: 0.86, from: -1.3, to: 0.45 })] },
  "mercedes-g-class": { file: "mercedes-g-class.glb", length: 4.77, turn: 0, looks: G_CLASS, complete: [withCabin({ floor: 0.72, z: -0.4, scale: [0.88, 1, 0.92] }), withLining({ waist: 1.25, from: -2.2, to: 0.95 })] },
};

/** Chevrolets of the city's own files (CC BY 4.0, src/three/loaders/external-assets.json): length and the colour of the body in their palette. */
const EXTERNAL = path.resolve(import.meta.dirname, "../../../public/assets/3d/external/vehicles");
export const PALETTE_CARS = {
  "chevrolet-damas": { file: "chevrolet-damas-70f855.glb", length: 3.467, body: "#dde4e6" },
  "chevrolet-cobalt": { file: "chevrolet-cobalt-ltz-2014-f91cbe.glb", length: 4.481, body: "#161819" },
  "chevrolet-onix": { file: "chevrolet-onix-bfd798.glb", length: 4.471, body: "#e9e8ed" },
  "chevrolet-equinox": { file: "chevrolet-equinox-rs-5ce094.glb", length: 4.61, body: "#e0a302" },
  "chevrolet-traverse": { file: "2025-chevrolet-traverse-lt-da39e6.glb", length: 5.195, body: "#5d6165" },
};

/** Like readCar, for a file whose colours lie in one picture of squares. */
export async function readPaletteCar(name) {
  const { file, length, body } = PALETTE_CARS[name];
  const corners = await readCorners(path.join(EXTERNAL, file));
  const paint = hexToLinear(body);
  eachTriangle(corners, (own) => {
    const [first] = own;
    const material = first.texture?.getName() ?? "lamp";
    const bright = Math.max(...first.c.slice(0, 3));
    let finish = bright > 0.12 ? "gloss" : "matte";
    if (material === "lamp") finish = "glass";
    else if (material === "glass_palette") finish = "window";
    else if (material === "body_palette" && first.c.slice(0, 3).every((v, k) => Math.abs(v - paint[k]) < 1e-4)) finish = "paint";
    for (const corner of own) [corner.finish, corner.c] = [finish, [...(finish === "paint" ? [1, 1, 1] : finish === "window" ? hexToLinear(WINDOW) : corner.c.slice(0, 3)), 0]];
  });
  return { corners, size: place(corners, { length }) };
}

/** A car on the ground at its size: corners with finish and colour (paint is white), width, height and length, and where one sits in it. */
export async function readCar(name) {
  const { file, looks, complete = [], ...size } = CARS[name];
  const all = (await reader.read(path.join(SOURCES, file))).getRoot().listMaterials().map((m) => m.getName());
  const corners = [];
  for (const material of looks ? Object.keys(looks) : all) {
    const own = await readCorners(path.join(SOURCES, file), { drop: all.filter((m) => m !== material) });
    for (const corner of own) corners.push({ ...corner, finish: looks?.[material][0] ?? material, c: looks ? [...hexToLinear(looks[material][1]), 0] : corner.c });
  }
  const full = place(corners, size);
  let cabin = null;
  for (const step of complete) cabin = (await step(corners)) ?? cabin;
  return { corners, size: full, cabin };
}
