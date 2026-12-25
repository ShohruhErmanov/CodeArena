#!/usr/bin/env node
/**
 * Turns five of the city's drivable cars into light models for its traffic (src/features/traffic/). Only cars under
 * CC BY 4.0 are used: the non-commercial ones must not be copied. Sources, authors and licences: external-assets.json.
 *
 * Every car becomes three meshes: `<Name>_Near` with cabin and seats, `<Name>_Glass` (its windows, drawn see-through) and
 * `<Name>_Far`, one closed shell with dark windows. Only what can be seen from outside is kept: the car is looked at from
 * all around, and triangles that no view shows are left out before it is simplified.
 *
 * There are no textures. COLOR_0 holds the colour (sRGB) and in its alpha the slot: 0 as it is, 1 body paint, 2 glass,
 * 3 head lamps, 4 tail lamps, 5 reversing lamps, 6 and 7 the left and right turn signals. _FINISH holds the wheel the
 * vertex belongs to (0 none, 1 front left, 2 front right, 3 rear left, 4 rear right), roughness and metalness.
 * The wheel axles are written to src/features/traffic/config/trafficCars.json together with the measures of each car.
 *
 * Stages .cache/assets/traffic-cars.glb; publish it with
 * `npm run asset:optimize -- .cache/assets/traffic-cars.glb public/assets/3d/traffic/traffic-cars.glb`.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "public/assets/3d/external/vehicles");
const OUTPUT = path.join(ROOT, ".cache/assets/traffic-cars.glb");
const CONFIG = path.join(ROOT, "src/features/traffic/config/trafficCars.json");

/** `paint`: the palette colour of the body work, sRGB. */
const CARS = [
  { name: "Cobalt", file: "chevrolet-cobalt-ltz-2014-f91cbe-lite.glb", paint: [22, 24, 25] },
  { name: "Damas", file: "chevrolet-damas-70f855-lite.glb", paint: [221, 228, 230] },
  { name: "Onix", file: "chevrolet-onix-bfd798-lite.glb", paint: [233, 232, 237] },
  { name: "Equinox", file: "chevrolet-equinox-rs-5ce094-lite.glb", paint: [224, 163, 2] },
  { name: "Traverse", file: "2025-chevrolet-traverse-lt-da39e6-lite.glb", paint: [93, 97, 101] },
];
const TRIANGLES = { near: 8600, wheel: 260, glass: 420, far: 1600, farGlass: 200, farWheel: 56 };
const SLOT = { body_palette: 0, glass_palette: 2, lamp_head: 3, lamp_tail: 4, lamp_reverse: 5, lamp_turn_l: 6, lamp_turn_r: 7 };
const WHEELS = ["Wheel_FL", "Wheel_FR", "Wheel_RL", "Wheel_RR"];
const DARK_GLASS = [17, 21, 27];

await MeshoptDecoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const images = new Map();
async function pixels(texture) {
  if (!texture) return null;
  if (!images.has(texture)) images.set(texture, await sharp(texture.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  return images.get(texture);
}
const texel = (image, u, v) => {
  const { width, height } = image.info;
  const at = (Math.min(height - 1, Math.max(0, Math.floor(v * height))) * width + Math.min(width - 1, Math.max(0, Math.floor(u * width)))) * 4;
  return image.data.subarray(at, at + 4);
};
const encode = (value) => Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055));

/** All triangles of a car in one frame: per corner position, normal and look; per triangle the part it belongs to. */
async function readCar(car) {
  const document = await io.read(path.join(SOURCES, car.file));
  const soup = { position: [], normal: [], look: [], part: [] };
  const pivots = {};
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const wheel = WHEELS.indexOf(node.getName()) + 1;
    if (wheel) pivots[wheel] = node.getWorldTranslation();
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial();
      const slot = SLOT[material.getName()];
      if (slot === undefined) throw new Error(`${car.name}: unknown material ${material.getName()}`);
      const colours = await pixels(material.getBaseColorTexture());
      const finishes = await pixels(material.getMetallicRoughnessTexture());
      const [P, N, U, I] = [primitive.getAttribute("POSITION"), primitive.getAttribute("NORMAL"), primitive.getAttribute("TEXCOORD_0"), primitive.getIndices()];
      const [p, n, u] = [[], [], []];
      for (let i = 0; i < I.getCount(); i += 1) {
        const at = I.getScalar(i);
        P.getElement(at, p);
        N.getElement(at, n);
        soup.position.push(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]);
        const w = [m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]];
        const length = Math.hypot(...w) || 1;
        soup.normal.push(w[0] / length, w[1] / length, w[2] / length);
        // One colour per triangle: the palettes have hard edges.
        if (i % 3 === 0) {
          let rgb = material.getBaseColorFactor().slice(0, 3).map(encode);
          let [rough, metal] = [material.getRoughnessFactor() * 255, material.getMetallicFactor() * 255];
          if (colours) {
            U.getElement(at, u);
            rgb = [...texel(colours, u[0], u[1]).subarray(0, 3)];
            if (finishes) [rough, metal] = [texel(finishes, u[0], u[1])[1], texel(finishes, u[0], u[1])[2]];
          }
          let own = slot;
          if (slot === 0 && rgb.every((value, k) => Math.abs(value - car.paint[k]) < 3)) {
            own = 1;
            rgb = [255, 255, 255];
          }
          soup.look.push([...rgb, own, wheel, Math.round(rough), Math.round(metal)]);
          soup.part.push(wheel);
        }
      }
    }
  }
  return { soup, pivots };
}

const VIEWS = (() => {
  const views = [];
  for (const height of [-0.08, 0.16, 0.45, 0.9]) for (let i = 0; i < 12; i += 1) views.push([Math.sin((i * Math.PI) / 6 + height), height, Math.cos((i * Math.PI) / 6 + height)]);
  return [...views, [0.01, 1, 0.01]].map((v) => v.map((value) => value / Math.hypot(...v)));
})();

/** Triangles that at least one view from outside shows. `through`: windows let the view pass. */
function visible(soup, through) {
  const size = 640;
  const scale = size / 6.2;
  const seen = new Uint8Array(soup.look.length);
  const depth = new Float32Array(size * size);
  const owner = new Int32Array(size * size);
  for (const [fx, fy, fz] of VIEWS) {
    const flat = Math.hypot(fx, fz);
    const right = [fz / flat, 0, -fx / flat];
    const up = [fy * right[2], fz * right[0] - fx * right[2], -fy * right[0]];
    depth.fill(-Infinity);
    owner.fill(-1);
    for (let t = 0; t < soup.look.length; t += 1) {
      if (through && soup.look[t][3] === 2) continue;
      const q = [0, 1, 2].map((k) => {
        const [x, y, z] = [soup.position[(t * 3 + k) * 3], soup.position[(t * 3 + k) * 3 + 1] - 0.8, soup.position[(t * 3 + k) * 3 + 2]];
        return [(x * right[0] + z * right[2]) * scale + size / 2, (x * up[0] + y * up[1] + z * up[2]) * scale + size / 2, x * fx + y * fy + z * fz];
      });
      const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]);
      if (Math.abs(area) < 1e-9) continue;
      const [x0, x1] = [Math.floor(Math.min(q[0][0], q[1][0], q[2][0])), Math.ceil(Math.max(q[0][0], q[1][0], q[2][0]))];
      const [y0, y1] = [Math.floor(Math.min(q[0][1], q[1][1], q[2][1])), Math.ceil(Math.max(q[0][1], q[1][1], q[2][1]))];
      for (let y = Math.max(0, y0); y <= Math.min(size - 1, y1); y += 1) {
        for (let x = Math.max(0, x0); x <= Math.min(size - 1, x1); x += 1) {
          const a = ((q[1][0] - x) * (q[2][1] - y) - (q[2][0] - x) * (q[1][1] - y)) / area;
          const b = ((q[2][0] - x) * (q[0][1] - y) - (q[0][0] - x) * (q[2][1] - y)) / area;
          const c = 1 - a - b;
          if (a < -0.01 || b < -0.01 || c < -0.01) continue;
          const d = a * q[0][2] + b * q[1][2] + c * q[2][2];
          if (d > depth[y * size + x]) {
            depth[y * size + x] = d;
            owner[y * size + x] = t;
          }
        }
      }
    }
    for (const t of owner) if (t >= 0) seen[t] = 1;
  }
  return seen;
}

/** Simplifies some triangles of the soup to about `target`, keeping edges between colours. */
function reduce(soup, triangles, target, error) {
  const vertices = new Map();
  const [position, normal, look, index] = [[], [], [], []];
  for (const t of triangles) {
    for (let k = 0; k < 3; k += 1) {
      const at = (t * 3 + k) * 3;
      const p = soup.position.slice(at, at + 3);
      const n = soup.normal.slice(at, at + 3);
      const key = `${p.map((v) => Math.round(v * 2000))}|${n.map((v) => Math.round(v * 6))}|${soup.look[t]}`;
      let id = vertices.get(key);
      if (id === undefined) {
        id = look.length;
        vertices.set(key, id);
        position.push(...p);
        normal.push(...n);
        look.push(soup.look[t]);
      }
      index.push(id);
    }
  }
  let result = new Uint32Array(index);
  if (result.length / 3 > target) {
    const attributes = new Float32Array(look.length * 6);
    look.forEach((l, i) => attributes.set([normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2], l[0] / 255, l[1] / 255, l[2] / 255], i * 6));
    const positions = new Float32Array(position);
    [result] = MeshoptSimplifier.simplifyWithAttributes(result, positions, 3, attributes, 6, [0.35, 0.35, 0.35, 0.6, 0.6, 0.6], null, target * 3, error, ["Prune"]);
    if (result.length / 3 > target * 1.25) [result] = MeshoptSimplifier.simplifySloppy(result, positions, 3, null, target * 3, error * 1.5);
  }
  return { position, normal, look, index: [...result] };
}

function join(parts) {
  const out = { position: [], normal: [], look: [], index: [] };
  for (const part of parts) {
    const from = out.look.length;
    const used = new Map();
    for (const i of part.index) {
      if (!used.has(i)) {
        used.set(i, from + used.size);
        out.position.push(...part.position.slice(i * 3, i * 3 + 3));
        out.normal.push(...part.normal.slice(i * 3, i * 3 + 3));
        out.look.push(part.look[i]);
      }
      out.index.push(used.get(i));
    }
  }
  return out;
}

const output = new Document();
const buffer = output.createBuffer();
const scene = output.createScene("traffic-cars");
const material = output.createMaterial("traffic");
function write(name, { position, normal, look, index }) {
  const accessor = (type, array, normalized = false) => output.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
  const primitive = output
    .createPrimitive()
    .setAttribute("POSITION", accessor("VEC3", new Float32Array(position)))
    .setAttribute("NORMAL", accessor("VEC3", new Float32Array(normal)))
    .setAttribute("COLOR_0", accessor("VEC4", new Uint8Array(look.flatMap((l) => l.slice(0, 4))), true))
    .setAttribute("_FINISH", accessor("VEC4", new Uint8Array(look.flatMap((l) => [l[4], l[5], l[6], 0]))))
    .setIndices(accessor("SCALAR", new Uint16Array(index)))
    .setMaterial(material);
  if (look.length > 65535) throw new Error(`${name} has too many vertices`);
  scene.addChild(output.createNode(name).setMesh(output.createMesh(name).addPrimitive(primitive)));
}

const measures = {};
for (const car of CARS) {
  const { soup, pivots } = await readCar(car);
  const all = soup.look.map((_, t) => t);
  const open = visible(soup, true);
  const closed = visible(soup, false);
  const wheel = (keep, target, error) => [1, 2, 3, 4].map((w) => reduce(soup, all.filter((t) => keep[t] && soup.part[t] === w), target, error));
  const near = join([reduce(soup, all.filter((t) => open[t] && !soup.part[t] && soup.look[t][3] !== 2), TRIANGLES.near, 0.02), ...wheel(open, TRIANGLES.wheel, 0.05)]);
  const glass = join([reduce(soup, all.filter((t) => soup.look[t][3] === 2), TRIANGLES.glass, 0.02)]);
  const isGlass = (t) => soup.look[t][3] === 2;
  const far = join([
    reduce(soup, all.filter((t) => closed[t] && !soup.part[t] && !isGlass(t)), TRIANGLES.far, 0.08),
    reduce(soup, all.filter((t) => closed[t] && isGlass(t)), TRIANGLES.farGlass, 0.03),
    ...wheel(closed, TRIANGLES.farWheel, 0.2),
  ]);
  for (const l of far.look) if (l[3] === 2) [l[0], l[1], l[2]] = DARK_GLASS;
  write(`${car.name}_Near`, near);
  write(`${car.name}_Glass`, glass);
  write(`${car.name}_Far`, far);

  // Measures: the body from all corners, the axles from the wheels.
  const bounds = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < soup.position.length; i += 3) {
    for (let k = 0; k < 3; k += 1) {
      bounds[k * 2] = Math.min(bounds[k * 2], soup.position[i + k]);
      bounds[k * 2 + 1] = Math.max(bounds[k * 2 + 1], soup.position[i + k]);
    }
  }
  const round = (value) => Math.round(value * 1000) / 1000;
  const [front, rear] = [(pivots[1][2] + pivots[2][2]) / 2, (pivots[3][2] + pivots[4][2]) / 2];
  measures[car.name] = {
    length: round(bounds[5] - bounds[4]), width: round(bounds[1] - bounds[0]), height: round(bounds[3]),
    wheelbase: round(front - rear), overhang: round(bounds[5] - front), middle: round((front + rear) / 2),
    wheelRadius: round(pivots[1][1]), pivots: [1, 2, 3, 4].map((w) => pivots[w].map(round)),
  };
  console.log(car.name, { from: soup.look.length, near: near.index.length / 3, glass: glass.index.length / 3, far: far.index.length / 3 }, measures[car.name]);
}
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, output);
writeFileSync(CONFIG, `${JSON.stringify(measures, null, 2)}\n`);
