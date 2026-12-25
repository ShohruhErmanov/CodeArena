/** The cars of the two dealerships, as the showrooms (build-dealerships.mjs) and the streets (build-owned-cars.mjs) need them. */
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { hexToLinear, place, readCorners } from "./pieces.mjs";

export const SOURCES = path.resolve(import.meta.dirname, "../../../assets-src/third-party/dealerships");
/** Every tyre has this colour: by it the wheels are found. */
export const TYRE = "#131416";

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
  "Material.004": ["glass", "#0b1015"],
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
  "Material.004": ["glass", "#0b1015"],
  "Material.005": ["glass", "#dfe6ee"],
  "Material.012": ["glass", "#5d080d"],
  "Material.013": ["glass", "#a30d16"],
};
const E36 = {
  CarPaint: ["paint", "#ffffff"],
  Cover: ["matte", "#101113"],
  Plastic: ["matte", "#17181a"],
  "Tire.001": ["matte", TYRE],
  Windows: ["glass", "#0b1015"],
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
/** The AMG GT has one glass for windows and lamps: those at the ends, below the windows, are headlamps and rear lamps. */
function amgLamps(corners) {
  for (let i = 0; i < corners.length; i += 3) {
    const own = corners.slice(i, i + 3);
    if (own[0].finish !== "glass") continue;
    const [y, z] = [1, 2].map((k) => (own[0].p[k] + own[1].p[k] + own[2].p[k]) / 3);
    if (y < 0.95 && Math.abs(z) > 1.35) for (const corner of own) corner.c = [...hexToLinear(z > 0 ? "#dfe6ee" : "#8f0b12"), 0];
  }
}

/** Real length in metres and the turn that makes the car face +Z. */
export const CARS = {
  "bmw-x5": { file: "bmw-x5.glb", length: 4.92, turn: 90 },
  "bmw-m2": { file: "bmw-m2.glb", length: 4.47, turn: 0 },
  "bmw-m3-e36": { file: "bmw-m3-e36.glb", length: 4.43, turn: 0, looks: E36 },
  "mercedes-amg-gt": { file: "mercedes-amg-gt.glb", length: 4.55, turn: 77, complete: amgLamps },
  "mercedes-300-sl": { file: "mercedes-300-sl.glb", length: 4.52, turn: 0, looks: SL },
  "mercedes-g-class": { file: "mercedes-g-class.glb", length: 4.77, turn: 0, looks: G_CLASS },
};

/** A car on the ground at its size: corners with finish and colour (paint is white), and width, height and length. */
export async function readCar(name) {
  const { file, looks, complete, ...size } = CARS[name];
  const all = (await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(path.join(SOURCES, file))).getRoot().listMaterials().map((m) => m.getName());
  const corners = [];
  for (const material of looks ? Object.keys(looks) : all) {
    const own = await readCorners(path.join(SOURCES, file), { drop: all.filter((m) => m !== material) });
    for (const corner of own) corners.push({ ...corner, finish: looks?.[material][0] ?? material, c: looks ? [...hexToLinear(looks[material][1]), 0] : corner.c });
  }
  const full = place(corners, size);
  complete?.(corners);
  return { corners, size: full };
}
