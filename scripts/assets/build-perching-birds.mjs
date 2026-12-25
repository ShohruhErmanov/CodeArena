#!/usr/bin/env node
/**
 * Prepares the city's perching birds: for every kind one downloaded model that stands with folded wings and one that flies
 * with spread wings. They are only turned, sized, recoloured (the dove becomes a town pigeon) and simplified; the wing beat,
 * the walk and the pecking are done by the shader of src/features/world/birds/perchingBatch.ts.
 * Sources, authors and licences: assets-src/third-party/birds/sources.json.
 *
 * Stages .cache/assets/perching-birds.glb and writes src/three/loaders/birdCredits.json. Publish:
 * `npm run asset:optimize -- .cache/assets/perching-birds.glb public/assets/3d/environment/perching-birds.glb`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { hexToLinear, readCorners, simplify, weld } from "./lib/pieces.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "assets-src/third-party/birds");
const OUTPUT = path.join(ROOT, ".cache/assets/perching-birds.glb");

/** From the axes of a source to x = the bird's left, y = up, z = forwards. */
const AS_IS = ([x, y, z]) => [x, y, z];
const FACING_X = ([x, y, z]) => [-z, y, x];
const LYING = ([x, y, z]) => [y, z, x];

const isGrey = ([r, g, b]) => Math.max(r, g, b) < 1.35 * Math.min(r, g, b) + 0.02;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const [SLATE, ASH, NECK, BAR] = ["#7d8797", "#a4acb8", "#46566a", "#3c434f"].map(hexToLinear);
/** A town pigeon: dark head and tail, ash wings. `at` is the place in the model from 0 (back, below) to 1. */
function pigeon(colour, [, up, along], standing) {
  if (standing && !isGrey(colour)) return colour; // Eyes, bill and feet.
  const shade = standing ? 0.75 + 0.35 * colour[0] : 1;
  const head = standing ? up > 0.68 : along > 0.8;
  const tail = along < (standing ? 0.16 : 0.2);
  const tone = head ? NECK : tail ? BAR : mix(SLATE, ASH, standing ? 1 - up : 0.4);
  return tone.map((v) => v * shade);
}
const lifted = (colour) => colour.map((v) => v + 0.012);

/** `length` from bill to tail or `span` over both wings, metres; a little larger than life, so that they can be seen. */
const BIRDS = {
  Crow_Stand: { file: "crow.glb", turn: AS_IS, length: 0.54, colour: lifted },
  Crow_Fly: { file: "crow-flying.glb", turn: LYING, span: 1.12, colour: lifted },
  Pigeon_Stand: { file: "dove.glb", turn: AS_IS, length: 0.4, colour: (c, at) => pigeon(c, at, true) },
  Pigeon_Fly: { file: "bird-flying.glb", turn: AS_IS, span: 0.8, colour: (c, at) => pigeon(c, at, false), triangles: 520 },
  Gull_Stand: { file: "seagull.glb", turn: AS_IS, length: 0.6 },
  Gull_Fly: { file: "gull-flying.glb", turn: FACING_X, span: 0.92 },
};

const known = new Map(JSON.parse(readFileSync(path.join(SOURCES, "sources.json"), "utf8")).map((s) => [s.file, s]));
const output = new Document();
const buffer = output.createBuffer();
const scene = output.createScene("PerchingBirds");
const material = output.createMaterial("CA_Birds").setRoughnessFactor(0.8).setMetallicFactor(0).setDoubleSided(true);

for (const [name, bird] of Object.entries(BIRDS)) {
  const corners = await readCorners(path.join(SOURCES, bird.file));
  for (const c of corners) [c.p, c.n] = [bird.turn(c.p), bird.turn(c.n)];
  const [low, high] = [Math.min, Math.max].map((pick) => [0, 1, 2].map((k) => corners.reduce((a, { p }) => pick(a, p[k]), pick === Math.min ? Infinity : -Infinity)));
  const size = high.map((v, k) => v - low[k]);
  const scale = bird.length ? bird.length / size[2] : bird.span / size[0];
  // Standing birds stand on y = 0 with their feet under the origin; flying ones turn about the middle of the body.
  const near = corners.filter(({ p }) => (bird.length ? p[1] < low[1] + size[1] * 0.06 : Math.abs(p[0] - (low[0] + high[0]) / 2) < size[0] * 0.05));
  const middle = [0, 1, 2].map((k) => near.reduce((sum, { p }) => sum + p[k], 0) / near.length);
  const origin = [(low[0] + high[0]) / 2, bird.length ? low[1] : middle[1], middle[2]];
  for (const c of corners) {
    const at = c.p.map((v, k) => (v - low[k]) / size[k]);
    if (bird.colour) c.c = [...bird.colour(c.c.slice(0, 3), at), 0];
    c.c[3] = 1;
    c.p = c.p.map((v, k) => (v - origin[k]) * scale);
  }
  const { vertices, indices } = simplify(weld(corners), bird.triangles ?? 700, 0.05);
  const accessor = (type, from, to) => output.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
  const primitive = output
    .createPrimitive()
    .setMaterial(material)
    .setIndices(output.createAccessor().setType("SCALAR").setArray(Uint16Array.from(indices)).setBuffer(buffer))
    .setAttribute("POSITION", accessor("VEC3", 0, 3))
    .setAttribute("NORMAL", accessor("VEC3", 3, 6))
    .setAttribute("COLOR_0", accessor("VEC4", 6, 10));
  scene.addChild(output.createNode(name).setMesh(output.createMesh(name).addPrimitive(primitive)));
  console.log(`${name.padEnd(13)} ${indices.length / 3} triangles  ${size.map((v) => (v * scale).toFixed(2)).join(" x ")} m`);
}

const used = [...new Set(Object.values(BIRDS).map((b) => b.file))].map((file) => known.get(file));
output.getRoot().getAsset().copyright = `Birds by ${[...new Set(used.map((s) => s.author))].join(", ")}, CC BY 3.0; modified; list in assets-src/third-party/birds/sources.json`;
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await new NodeIO().write(OUTPUT, output);
const credits = used.map(({ title, author, source, licence, licenceUrl }) => ({ title, author, source, licence, licenceUrl }));
writeFileSync(path.join(ROOT, "src/three/loaders/birdCredits.json"), `${JSON.stringify(credits, null, 2)}\n`);
console.log(`staged ${path.relative(ROOT, OUTPUT)}: ${readFileSync(OUTPUT).length} bytes`);
