#!/usr/bin/env node
/**
 * Finds where a bird can sit in the trees the city draws. It reads the published models, so a perch is a point on a real
 * branch (or on top of a crown), with room for the body and at least one way out that wings fit through.
 *
 * Writes src/features/world/birds/perches.json: for each tree the perches as [x, y, z, kind, ways out], metres in the
 * axes of the model. kind: 0 = wood, 1 = leaves (gone or moving when the season or a storm says so). Ways out: one digit for
 * each of 16 directions (0 = +z, then towards +x): the lowest free climb of CLIMBS, "-" when the tree is in the way.
 * Run it again (`npm run asset:perches`) after a tree model changes; tests/assets/perching-birds.test.ts compares them.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

const ROOT = path.resolve(import.meta.dirname, "../..");
const OUTPUT = path.join(ROOT, "src/features/world/birds/perches.json");
const FILES = {
  "districts/open-world-decor": ["tree-oak", "tree-grand", "tree-round", "tree-birch", "tree-blossom", "tree-willow", "tree-fir", "tree-pine"],
  "arcade/arc-street-props": ["Street_Tree", "Plaza_Tree", "Tree_Lite"],
  "seasons/seasons": ["birch-bare", "birch-snow"],
};
const CLIMBS = [0, 0.35, 0.8];
const WAY = 3.6;
const BODY = { up: 0.27, room: 0.2 };
const WING = 0.42;
const LOWEST = 1.7;
const APART = 0.55;
const MOST = { wood: 9, leaves: 5 };

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const add = (a, b, t = 1) => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The same test as the shader that lets leaves fall (`crowns` in climateMaterial.ts). */
const isLeaf = ([r, g, b]) => (g > r * 1.12 && g > b * 1.2) || (b > g * 1.3 && r > g * 1.6);

function trianglesOf(node) {
  const m = node.getWorldMatrix();
  const world = ([x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[r + 4] * y + m[r + 8] * z + m[r + 12]);
  return node.getMesh().listPrimitives().flatMap((primitive) => {
    const [position, colour] = [primitive.getAttribute("POSITION"), primitive.getAttribute("COLOR_0")];
    const material = primitive.getMaterial().getName();
    const index = primitive.getIndices().getArray();
    return Array.from({ length: index.length / 3 }, (_, t) => {
      const [a, b, c] = [0, 1, 2].map((k) => world(position.getElement(index[t * 3 + k], [])));
      const normal = cross(sub(b, a), sub(c, a));
      const size = Math.hypot(...normal);
      const leaf = material.startsWith("CA_Lea") || (!/Bark|Wood|Stone|Paint|Accent/.test(material) && isLeaf(colour.getElement(index[t * 3], [])));
      return { a, e1: sub(b, a), e2: sub(c, a), up: size ? normal[1] / size : 0, area: size / 2, leaf, seat: !/Stone|Paint|Accent/.test(material) };
    }).filter((t) => t.area > 1e-7);
  });
}

/** Distance to the first triangle along a ray, both sides. */
function reach(triangles, from, way, limit) {
  let nearest = limit;
  for (const { a, e1, e2 } of triangles) {
    const p = cross(way, e2);
    const det = dot(e1, p);
    if (Math.abs(det) < 1e-9) continue;
    const s = sub(from, a);
    const u = dot(s, p) / det;
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1);
    const v = dot(way, q) / det;
    if (v < 0 || u + v > 1) continue;
    const t = dot(e2, q) / det;
    if (t > 1e-4 && t < nearest) nearest = t;
  }
  return nearest;
}

const AROUND = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [-0.35, 0.3, 0.8].map((e) => [Math.sin((i * Math.PI) / 4) * Math.cos(e), Math.sin(e), Math.cos((i * Math.PI) / 4) * Math.cos(e)]));

function waysOut(triangles, body) {
  return Array.from({ length: 16 }, (_, i) => {
    const [sin, cos] = [Math.sin((i * Math.PI) / 8), Math.cos((i * Math.PI) / 8)];
    const climb = CLIMBS.findIndex((e) => {
      const way = [sin * Math.cos(e), Math.sin(e), cos * Math.cos(e)];
      return [[0, 0], [WING, 0.05], [-WING, 0.05], [0, 0.2], [0, -0.14]].every(([side, up]) =>
        // The wings open only when the bird has left the branch.
        reach(triangles, add(add(body, [cos * side, up, -sin * side]), way, side ? 0.25 : 0), way, WAY) >= WAY);
    });
    return climb < 0 ? "-" : String(climb);
  }).join("");
}

const round = (v) => Math.round(v * 1000) / 1000;
const result = {};
for (const [file, names] of Object.entries(FILES)) {
  const document = await io.read(path.join(ROOT, `public/assets/3d/${file}.glb`));
  for (const name of names) {
    const node = document.getRoot().listNodes().find((n) => n.getName() === name);
    if (!node) throw new Error(`${file}: no ${name}`);
    const triangles = trianglesOf(node);
    const candidates = [];
    // The tip of a conifer: its sides are too steep to sit on anywhere else.
    if (/fir|pine/.test(name)) {
      for (const { a, e1, e2 } of triangles) for (const p of [a, add(a, e1), add(a, e2)]) if (p[1] > LOWEST) candidates.push({ p: add(p, [0, -0.03, 0]), leaf: false });
    }
    for (const t of triangles) {
      if (!t.seat || Math.abs(t.up) < (t.leaf ? 0.8 : 0.3)) continue;
      const count = Math.min(24, Math.ceil(t.area / 0.02));
      for (let i = 0; i < count; i += 1) {
        let [u, v] = [(0.5 + i * 0.7549) % 1, (0.5 + i * 0.5698) % 1];
        if (u + v > 1) [u, v] = [1 - u, 1 - v];
        const p = add(add(t.a, t.e1, 0.15 + u * 0.55), t.e2, 0.15 + v * 0.55);
        if (p[1] >= LOWEST) candidates.push({ p, leaf: t.leaf });
      }
    }
    const top = candidates.reduce((max, { p }) => Math.max(max, p[1]), 0);
    const kept = [];
    const found = { wood: 0, leaves: 0 };
    // Wood first and from the outside in: that is where birds are seen.
    const order = candidates.filter(({ p, leaf }) => !leaf || p[1] > top * 0.62).sort((x, y) => x.leaf - y.leaf || Math.hypot(y.p[0], y.p[2]) - Math.hypot(x.p[0], x.p[2]));
    for (const { p, leaf } of order) {
      const kind = leaf ? "leaves" : "wood";
      if (found[kind] >= MOST[kind] || kept.some((k) => distance(k, p) < APART)) continue;
      const body = add(p, [0, BODY.up, 0]);
      // It must be the upper side, and nothing may stick into the bird.
      if (reach(triangles, add(p, [0, 0.05, 0]), [0, 1, 0], 0.62) < 0.62) continue;
      if (AROUND.some((way) => reach(triangles, body, way, BODY.room) < BODY.room)) continue;
      const ways = waysOut(triangles, body);
      if (!/\d/.test(ways)) continue;
      kept.push([...p.map(round), leaf ? 1 : 0, ways]);
      found[kind] += 1;
    }
    result[name] = kept;
    console.log(`${name.padEnd(13)} ${triangles.length} triangles, ${candidates.length} places tried: ${found.wood} on wood, ${found.leaves} on leaves`);
  }
}
writeFileSync(OUTPUT, `{\n${Object.entries(result).map(([name, list]) => `  "${name}": [\n${list.map((p) => `    ${JSON.stringify(p)}`).join(",\n")}\n  ]`).join(",\n")}\n}\n`);
