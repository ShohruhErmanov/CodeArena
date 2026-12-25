#!/usr/bin/env node
/**
 * Makes the three large car downloads small enough to keep in the repository. Needed again only to start from the originals:
 *
 *   node scripts/assets/prepare-dealership-cars.mjs <folder with the BMW X5 .gltf parts> <Mercedes AMG GT .glb> <BMW M2 .glb>
 *
 * - bmw-x5.glb: the exterior of the BMW X5 (G05) that BMW publishes in fifteen parts, put together: the doors of the other
 *   side, half of the bonnet and the four wheels are copies, as in BMW's own viewer.
 * - mercedes-amg-gt.glb: the exterior of the AMG GT; its cabin stays behind dark windows.
 * - bmw-m2.glb: the exterior of the M2 without its racing livery.
 *
 * Nothing is modelled: parts are chosen, given one of a few finishes (the material's name) and simplified.
 * Sources, versions and licences: assets-src/third-party/dealerships/sources.json.
 */
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { hexToLinear, readCorners, simplify, weld } from "./lib/pieces.mjs";

const [parts, amg, m2] = process.argv.slice(2);
if (!parts || !amg || !m2) {
  console.error("usage: node scripts/assets/prepare-dealership-cars.mjs <x5 parts> <amg-gt.glb> <m2.glb>");
  process.exit(2);
}
const OUT = path.resolve(import.meta.dirname, "../../assets-src/third-party/dealerships");

/** BMW's materials carry only names: finish and colour of each. What is not listed is hidden behind the dark windows. */
const X5 = {
  M_E_common_Paint: ["paint", "#ffffff"],
  M_E_common_Chrome: ["chrome", "#d9dde2"],
  M_E_common_Chrome_matte: ["chrome", "#b4b9bf"],
  M_E_common_Aluminum_light: ["chrome", "#b4b9bf"],
  M_E_common_Aluminum_matte_black: ["chrome", "#3a3d41"],
  M_E_common_Aluminum_glossy_vaporized: ["chrome", "#e8edf2"],
  M_E_common_Aluminum_finegrained: ["chrome", "#aeb3b8"],
  M_E_common_Aluminum_brushed: ["chrome", "#aeb3b8"],
  M_E_common_Rim_Paint_silver: ["chrome", "#c6cbd1"],
  M_E_common_Rim_Paint_gray: ["chrome", "#5b6067"],
  M_E_common_Brake_Discs: ["chrome", "#8d9298"],
  M_E_common_Glass_1sided: ["glass", "#0b1015"],
  M_E_common_Glass_2sided_dark: ["glass", "#0b1015"],
  M_E_common_Glass_Print_dark: ["glass", "#07090c"],
  M_E_common_Glass_glossy_smokedgray: ["glass", "#23272c"],
  M_E_common_Plastic_glossy_black: ["glass", "#0a0b0d"],
  M_E_common_Lens_red: ["glass", "#7d0a10"],
  M_E_common_Glass_opaque_red: ["glass", "#8f0b12"],
  M_E_common_Glass_opaque_lightgray: ["glass", "#c9ced4"],
  M_E_common_Plastic_grained_black: ["matte", "#17181a"],
  M_E_common_Plastic_matte_black: ["matte", "#101113"],
  M_E_common_Tire: ["matte", "#131416"],
};
/** The AMG GT's materials have numbers only; what each one covers was found by colouring them one at a time. */
const AMG = {
  "Material.001": ["paint", "#ffffff"],
  "Material.006": ["matte", "#1a1b1d"],
  "Material.005": ["matte", "#101113"],
  "Material.023": ["matte", "#131416"],
  "Material.032": ["glass", "#0c0d0f"],
  Material: ["glass", "#0b1015"],
  "Material.034": ["glass", "#8f0b12"],
  "Material.012": ["chrome", "#7d1218"],
  "Material.009": ["chrome", "#5b6067"],
  "Material.028": ["chrome", "#c6cbd1"],
  "Material.015": ["chrome", "#8d9298"],
  "Material.010": ["chrome", "#dfe4ea"],
  "Material.011": ["chrome", "#dfe4ea"],
};

/** The M2's materials are painted: finish and colour follow from how bright the picture is there. */
const byBrightness = (dark, bright) => (c) => (Math.max(...c) < 0.1 ? dark : bright);
const M2 = {
  MAT_LIVERY: ["paint", "#ffffff"],
  MAT_MECHS: byBrightness(["matte", "#101113"], ["chrome", "#aeb3b8"]),
  MAT_RIM1: byBrightness(["matte", "#131416"], ["chrome", "#8d9298"]),
  MAT_GLASS: ["glass", "#0b1015"],
  MAT_FRONTLIGHT: ["glass", "#dfe6ee"],
  MAT_BACKLIGHT: ["glass", "#8f0b12"],
};

const collected = new Map();
/** Adds the triangles of a file, by finish, `move`d into place; `flip` for a mirrored copy. */
async function add(file, looks, only, moves = [{}]) {
  for (const [name, look] of Object.entries(looks)) {
    let corners;
    try {
      corners = await readCorners(file, { drop: await others(file, name), only });
    } catch {
      continue;
    }
    for (const { x = 0, z = 0, flip = 1 } of moves) {
      for (let i = 0; i < corners.length; i += 3) {
        const own = corners.slice(i, i + 3);
        const [finish, colour] = typeof look === "function" ? look([0, 1, 2].map((k) => (own[0].c[k] + own[1].c[k] + own[2].c[k]) / 3)) : look;
        const c = [...hexToLinear(colour), 0];
        const moved = own.map(({ p, n }) => ({ p: [p[0] + x, p[1], p[2] * flip + z], n: [n[0], n[1], n[2] * flip], c }));
        if (flip < 0) [moved[1], moved[2]] = [moved[2], moved[1]];
        if (!collected.has(finish)) collected.set(finish, []);
        collected.get(finish).push(...moved);
      }
    }
  }
}
const io = new NodeIO();
const names = new Map();
async function others(file, name) {
  if (!names.has(file)) names.set(file, (await readNames(file)));
  return names.get(file).filter((n) => n !== name);
}
async function readNames(file) {
  const { ALL_EXTENSIONS } = await import("@gltf-transform/extensions");
  const document = await io.registerExtensions(ALL_EXTENSIONS).read(file);
  return [...new Set(document.getRoot().listMeshes().flatMap((m) => m.listPrimitives().map((p) => p.getMaterial()?.getName() ?? "")))];
}

async function write(file, title, share) {
  const output = new Document();
  const buffer = output.createBuffer();
  const mesh = output.createMesh(title);
  let total = 0;
  for (const [finish, corners] of [...collected].sort(([a], [b]) => a.localeCompare(b))) {
    const { vertices, indices } = simplify(weld(corners), Math.ceil((corners.length / 3) * share), 0.01);
    const accessor = (type, from, to) => output.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
    mesh.addPrimitive(
      output.createPrimitive().setMaterial(output.createMaterial(finish)).setIndices(output.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer))
        .setAttribute("POSITION", accessor("VEC3", 0, 3)).setAttribute("NORMAL", accessor("VEC3", 3, 6)).setAttribute("COLOR_0", accessor("VEC4", 6, 10)),
    );
    total += indices.length / 3;
    console.log(`${title} ${finish}: ${corners.length / 3} -> ${indices.length / 3} triangles`);
  }
  output.createScene().addChild(output.createNode(title).setMesh(mesh));
  await new NodeIO().write(path.join(OUT, file), output);
  collected.clear();
  console.log(`${file}: ${total} triangles`);
}

const part = (name) => path.join(parts, `O_G05_${name}.gltf`);
for (const name of ["Exterior_Paint", "Exterior_non-Paint", "Headlights", "Tailgate", "Taillights", "LicensePlates"]) await add(part(name), X5);
for (const name of ["Hood", "Doors_F", "Doors_B"]) await add(part(name), X5, undefined, [{}, { flip: -1 }]);
// Wheelbase 2975 mm; the tyres end flush with the arches.
await add(part("Wheels"), X5, undefined, [0, 297.5].flatMap((x) => [{ x, z: 86 }, { x, z: -86, flip: -1 }]));
await write("bmw-x5.glb", "bmw-x5", 0.3);

await add(amg, AMG);
await write("mercedes-amg-gt.glb", "mercedes-amg-gt", 0.4);

await add(m2, M2);
await write("bmw-m2.glb", "bmw-m2", 0.09);
