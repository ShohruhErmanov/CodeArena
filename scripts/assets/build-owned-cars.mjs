#!/usr/bin/env node
/**
 * The cars of the dealerships as cars to drive: the same ready-made models (lib/dealership-cars.mjs, licences in
 * assets-src/third-party/dealerships/sources.json), each in a file of its own, painted, with the four wheels as nodes of
 * their own (`body`, `wheel_fl` …) so that they can turn, and so is the steering wheel (`steering`). Windows are tinted glass over
 * a cabin; no door moves.
 *
 * Stages .cache/assets/cars/<car>.glb and writes where the wheels, the driver and the roof above are to src/features/vehicles/config/ownedCarRigs.json.
 * Publish each with `npm run asset:optimize -- .cache/assets/cars/<car>.glb public/assets/3d/vehicles/<car>.glb`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { CARS, readCar, TYRE } from "./lib/dealership-cars.mjs";
import { hexToLinear, simplify, weld } from "./lib/pieces.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const STAGE = path.join(ROOT, ".cache/assets/cars");
const TRIANGLES = 13000;
/** Of a cabin that another car lent, besides. */
const CABIN = 5000;
/** Of the lining of the roof. */
const LINING = 900;
/** Of a steering wheel: it is right before the driver's eyes. */
const STEERING = 1100;
/** The colour a car is sold in. */
const PAINT = { "bmw-x5": "#0d56a8", "bmw-m2": "#1f7fd1", "bmw-m3-e36": "#b3131b", "mercedes-amg-gt": "#c99a12", "mercedes-300-sl": "#b9bfc6", "mercedes-g-class": "#16181c" };
/** Roughness, metalness and opacity. */
const FINISHES = { matte: [0.82, 0], paint: [0.26, 0.3], chrome: [0.2, 1], glass: [0.07, 0.1], cabin: [0.75, 0], window: [0.05, 0.1, 0.3] };

const tyre = hexToLinear(TYRE);
const isTyre = ({ finish, c }) => finish === "matte" && c.slice(0, 3).every((v, k) => Math.abs(v - tyre[k]) < 1e-4);
const round = (v) => Math.round(v * 1000) / 1000;
const rigs = {};
/** Height of a triangle above a place on the ground, or null beside it. */
function heightAt([a, b, c], x, z) {
  const [[ax, , az], [bx, , bz], [cx, , cz]] = [a.p, b.p, c.p];
  const area = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  if (Math.abs(area) < 1e-9) return null;
  const u = ((bx - x) * (cz - z) - (bz - z) * (cx - x)) / area;
  const v = ((cx - x) * (az - z) - (cz - z) * (ax - x)) / area;
  return u < 0 || v < 0 || u + v > 1 ? null : u * a.p[1] + v * b.p[1] + (1 - u - v) * c.p[1];
}
mkdirSync(STAGE, { recursive: true });

for (const name of Object.keys(CARS)) {
  const { corners, size, cabin } = await readCar(name);
  const triangles = [];
  for (let i = 0; i < corners.length; i += 3) triangles.push(corners.slice(i, i + 3));
  // A tyre at each corner of the car; a spare wheel hangs higher.
  const wheels = {};
  for (const [key, sx, sz] of [["fl", 1, 1], ["fr", -1, 1], ["rl", 1, -1], ["rr", -1, -1]]) {
    const own = triangles.filter((t) => t.every((c) => isTyre(c) && c.p[0] * sx > 0 && c.p[2] * sz > 0 && c.p[1] < 0.95 && Math.abs(c.p[2]) < size[2] / 2 - 0.25)).flat();
    if (own.length === 0) throw new Error(`${name}: no tyre ${key}`);
    const [low, high] = [Math.min, Math.max].map((pick) => [0, 1, 2].map((k) => own.reduce((a, { p }) => pick(a, p[k]), pick === Math.min ? Infinity : -Infinity)));
    wheels[key] = { pivot: low.map((v, k) => (v + high[k]) / 2), radius: (high[1] - low[1]) / 2, half: (high[0] - low[0]) / 2 };
  }
  const partOf = (triangle) => Object.keys(wheels).find((key) => {
    const { pivot, radius, half } = wheels[key];
    return triangle.every(({ p }) => Math.abs(p[0] - pivot[0]) < half + 0.03 && Math.hypot(p[1] - pivot[1], p[2] - pivot[2]) < radius + 0.004);
  });
  const parts = new Map();
  for (const triangle of triangles) {
    const key = triangle[0].part ? null : partOf(triangle);
    const part = triangle[0].part ?? (key ? `wheel_${key}` : "body");
    if (!parts.has(part)) parts.set(part, []);
    parts.get(part).push(triangle);
  }

  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene(name);
  const materials = Object.fromEntries(Object.entries(FINISHES).map(([finish, [roughness, metalness, opacity = 1]]) => {
    const material = document.createMaterial(`CA_Car_${finish}`).setRoughnessFactor(roughness).setMetallicFactor(metalness).setBaseColorFactor([1, 1, 1, opacity]);
    return [finish, opacity < 1 ? material.setAlphaMode("BLEND") : material];
  }));
  const paint = hexToLinear(PAINT[name]);
  const outside = corners.filter((c) => c.finish !== "cabin").length;
  let total = 0;
  for (const [part, own] of parts) {
    const mesh = document.createMesh(part);
    for (const finish of new Set(own.map((t) => t[0].finish))) {
      const some = own.filter((t) => t[0].finish === finish).flat().map((c) => (finish === "paint" ? { ...c, c: [...paint, 0] } : { ...c, c: [...c.c.slice(0, 3), 0] }));
      // The lining is right before the eyes and has open edges, which a rough hand would tear.
      const lining = some.filter((c) => c.lining);
      const pieces = [simplify(weld(some.filter((c) => !c.lining)), part === "steering" ? STEERING : finish === "cabin" ? CABIN : Math.ceil((some.length / outside) * TRIANGLES), 0.05)];
      if (lining.length > 0) pieces.push(simplify(weld(lining), LINING, 0.004));
      const vertices = pieces.flatMap((piece) => piece.vertices);
      const indices = pieces.flatMap((piece, i) => Array.from(piece.indices, (index) => index + (i > 0 ? pieces[0].vertices.length : 0)));
      const accessor = (type, from, to) => document.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
      mesh.addPrimitive(document.createPrimitive().setMaterial(materials[finish]).setIndices(document.createAccessor().setType("SCALAR").setArray(Uint16Array.from(indices)).setBuffer(buffer))
        .setAttribute("POSITION", accessor("VEC3", 0, 3)).setAttribute("NORMAL", accessor("VEC3", 3, 6)).setAttribute("COLOR_0", accessor("VEC3", 6, 9)));
      total += indices.length / 3;
    }
    scene.addChild(document.createNode(part).setMesh(mesh));
  }
  for (const material of Object.values(materials)) if (material.listParents().length === 1) material.dispose();
  document.getRoot().getAsset().copyright = "See assets-src/third-party/dealerships/sources.json";
  await new NodeIO().write(path.join(STAGE, `${name}.glb`), document);
  // The body without its mirrors is what bumps into things.
  const waist = corners.reduce((most, { p }) => (p[1] < size[1] * 0.45 ? Math.max(most, Math.abs(p[0])) : most), 0) * 2;
  // The lowest thing over the driver's head.
  const [x, z] = [cabin.steering.pivot[0], cabin.hip[1]];
  const over = triangles.map((t) => heightAt(t, x, z - 0.12)).filter((y) => y !== null && y > cabin.hip[0] + 0.55);
  rigs[name] = {
    size: [waist, size[1], size[2]].map(round),
    wheelRadius: round(wheels.fl.radius),
    wheels: Object.fromEntries(Object.entries(wheels).map(([key, w]) => [key, w.pivot.map(round)])),
    cabin: {
      steering: { pivot: cabin.steering.pivot.map(round), axis: cabin.steering.axis.map(round), radius: round(cabin.steering.radius) },
      seat: round(cabin.hip[0]), hipZ: round(cabin.hip[1]), floor: round(cabin.floor), roof: round(Math.min(...over)),
    },
  };
  console.log(`${name}: ${total} triangles, ${readFileSync(path.join(STAGE, `${name}.glb`)).length} bytes`, JSON.stringify(rigs[name]));
}
writeFileSync(path.join(ROOT, "src/features/vehicles/config/ownedCarRigs.json"), `${JSON.stringify(rigs, null, 2).replace(/\[\s+([-\d.]+),\s+([-\d.]+),\s+([-\d.]+)\s+\]/g, "[$1, $2, $3]")}\n`);
