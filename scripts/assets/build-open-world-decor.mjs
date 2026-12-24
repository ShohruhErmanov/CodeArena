#!/usr/bin/env node
/**
 * Turns the ready-made models of the open world (assets-src/third-party/open-world/, sources and licences in sources.json
 * there) into one file of pieces. Nothing is modelled here: the downloaded meshes are only recoloured, turned to face +Z,
 * put on the ground at their size in metres, simplified and regrouped.
 *
 * Every piece is one node with one mesh; all share one material, so the app draws hundreds of different things in two calls
 * (src/features/world/openworld/components/Decor.tsx). The alpha of a vertex colour says how much it glows at night.
 *
 * Stages .cache/assets/open-world-decor.glb and writes the sizes the layout works with (openworld/decorSizes.json)
 * and the credits (src/three/loaders/openWorldCredits.json). Publish:
 * `npm run asset:optimize -- .cache/assets/open-world-decor.glb public/assets/3d/districts/open-world-decor.glb`.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import sharp from "sharp";
import { PIECES } from "./lib/open-world-pieces.mjs";
import { place, readCorners, simplify, weld } from "./lib/pieces.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "assets-src/third-party/open-world");
const OUTPUT = path.join(ROOT, ".cache/assets/open-world-decor.glb");
const SIZES = path.join(ROOT, "src/features/world/openworld/decorSizes.json");

const CREDITS = path.join(ROOT, "src/three/loaders/openWorldCredits.json");

const known = new Map(JSON.parse(readFileSync(path.join(SOURCES, "sources.json"), "utf8")).map((s) => [s.file, s]));
const output = new Document();
const buffer = output.createBuffer();
output.createExtension(EXTTextureWebP).setRequired(true);
const scene = output.createScene("OpenWorldDecor");
const material = output.createMaterial("CA_Decor").setRoughnessFactor(0.8).setMetallicFactor(0);

/** A material with the picture of the source, no larger than it can be seen. */
async function pictured(name, corners) {
  const [picture, ...more] = new Set(corners.map((c) => c.texture));
  if (!picture || more.length > 0) throw new Error(`${name}: a textured piece needs one picture for all of it`);
  const image = await sharp(Buffer.from(picture.getImage())).resize(512, 512, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  return output.createMaterial(`CA_Decor_${name}`).setRoughnessFactor(0.8).setMetallicFactor(0).setBaseColorTexture(output.createTexture(name).setImage(image).setMimeType("image/webp"));
}

const sizes = {};
let total = 0;
for (const [name, piece] of Object.entries(PIECES)) {
  if (!known.has(piece.file)) throw new Error(`${name}: ${piece.file} has no entry in sources.json`);
  const corners = await readCorners(path.join(SOURCES, piece.file), piece);
  const size = place(corners, piece);
  sizes[name] = size.map((v) => Math.round(v * 100) / 100);
  const { vertices, indices } = simplify(weld(corners, piece.textured), piece.triangles ?? 600, piece.error);
  const accessor = (type, from, to) =>
    output.createAccessor().setType(type).setArray(Float32Array.from(vertices.flatMap((v) => v.slice(from, to)))).setBuffer(buffer);
  const primitive = output
    .createPrimitive()
    .setMaterial(piece.textured ? await pictured(name, corners) : material)
    .setIndices(output.createAccessor().setType("SCALAR").setArray(Uint16Array.from(indices)).setBuffer(buffer))
    .setAttribute("POSITION", accessor("VEC3", 0, 3))
    .setAttribute("NORMAL", accessor("VEC3", 3, 6))
    .setAttribute(...(piece.textured ? ["TEXCOORD_0", accessor("VEC2", 6, 8)] : ["COLOR_0", accessor("VEC4", 6, 10)]));
  scene.addChild(output.createNode(name).setMesh(output.createMesh(name).addPrimitive(primitive)));
  total += indices.length / 3;
  console.log(`${name.padEnd(18)} ${String(corners.length / 3).padStart(6)} -> ${String(indices.length / 3).padStart(5)} triangles  ${sizes[name].join(" x ")} m`);
}

const used = new Set(Object.values(PIECES).map((p) => p.file));
const authors = (licence) => [...new Set([...known.values()].filter((s) => used.has(s.file) && s.licence.startsWith(licence)).map((s) => s.author))].sort().join(", ");
output.getRoot().getAsset().copyright = `CC0 1.0: ${authors("CC0")}; CC BY 3.0: ${authors("CC BY")}; modified; list in assets-src/third-party/README.md`;
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await new NodeIO().registerExtensions([EXTTextureWebP]).write(OUTPUT, output);
writeFileSync(SIZES, `${JSON.stringify(sizes, null, 2).replace(/\[\s+([\d.]+),\s+([\d.]+),\s+([\d.]+)\s+\]/g, "[$1, $2, $3]")}\n`);
// What /credits shows: CC BY asks for title, author, source and licence of every work.
const credits = [...used].map((file) => known.get(file)).map(({ title, author, source, licence, licenceUrl }) => ({ title, author, source, licence, licenceUrl }));
writeFileSync(CREDITS, `${JSON.stringify([...new Map(credits.map((c) => [c.source + c.title, c])).values()].sort((a, b) => a.author.localeCompare(b.author) || a.title.localeCompare(b.title)), null, 2)}\n`);
console.log(`staged ${path.relative(ROOT, OUTPUT)}: ${Object.keys(sizes).length} pieces, ${total} triangles, ${readFileSync(OUTPUT).length} bytes`);
