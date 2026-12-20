#!/usr/bin/env node
/**
 * Prepares the third-party stork for the city: metres, body at the origin, project names, credit in the file.
 * The source, its author and its licence are described in assets-src/third-party/README.md.
 * Stages .cache/assets/city-bird.glb; publish it with `npm run asset:optimize`.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCE = path.join(ROOT, "assets-src/third-party/flying-stork.glb");
const OUTPUT = path.join(ROOT, ".cache/assets/city-bird.glb");
/** The source is in centimetres: this gives a stork its real wingspan of about 2 m. */
const SCALE = 0.01;
/** Middle of the body in the source, so a bird banks around itself. */
const BODY = [0.77, 7, 0];

const io = new NodeIO();
const document = await io.read(SOURCE);
const root = document.getRoot();
const [mesh, ...others] = root.listMeshes();
const [primitive] = mesh?.listPrimitives() ?? [];
if (!primitive || others.length > 0) throw new Error("Expected one mesh with one primitive");

function mapPositions(accessor, map) {
  const point = [0, 0, 0];
  for (let i = 0; i < accessor.getCount(); i += 1) accessor.setElement(i, accessor.getElement(i, point).map(map));
}
mapPositions(primitive.getAttribute("POSITION"), (value, axis) => (value - BODY[axis]) * SCALE);
// Morph targets are offsets: they scale but do not move.
for (const target of primitive.listTargets()) mapPositions(target.getAttribute("POSITION"), (value) => value * SCALE);

root.listNodes().forEach((node) => node.setName("CodeArena_City_Bird"));
mesh.setName("City_Bird");
root.listMaterials().forEach((material) => material.setName("CA_Bird"));
root.listAnimations().forEach((animation) => animation.setName("Flap"));
root.getAsset().copyright = "Flying Stork by Google Data Arts Team, CC BY 3.0, https://poly.pizza/m/iO3aMS7KK8; modified";

mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, document);
console.log(`Staged ${path.relative(ROOT, OUTPUT)}`);
