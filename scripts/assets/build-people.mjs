#!/usr/bin/env node
/**
 * Turns eleven third-party characters and a hat into one file for the city's pedestrians (src/features/world/people/).
 * Sources, authors and licences: assets-src/third-party/README.md.
 *
 * The men share one skeleton and one set of clips, and so do the women, so the file holds two rigs and, per
 * character, one mesh for near by and one for afar. Vertex colours replace the materials: the alpha value says which
 * colour of a person the vertex takes (SLOTS), the RGB value is then a shade of that colour. The characters are faceted,
 * so there are no normals: the app's material shades every triangle flat, and the vertices can be shared.
 *
 * Bare arms and legs are slots of their own: in the colour of the clothes they are long sleeves and trousers, so the same
 * models dress for the cold. The hat is part of every character but the ones in HATLESS; the app only shows it in winter.
 *
 * Stages .cache/assets/city-people.glb; publish it with
 * `npm run asset:optimize -- <staged> <out> --float-positions` (the meshes of a rig must share its bind pose).
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { mergeDocuments, prune, resample, unpartition } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import { AnimationMixer, Bone, Matrix4, Quaternion, QuaternionKeyframeTrack, AnimationClip, Object3D, Vector3, VectorKeyframeTrack } from "three";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SOURCES = path.join(ROOT, "assets-src/third-party/people");
const OUTPUT = path.join(ROOT, ".cache/assets/city-people.glb");

/** Colour of a vertex: its own, or a shade of one of the person's colours. Same order as `SLOTS` in look.ts. */
const SLOTS = ["own", "skin", "hair", "top", "bottom", "hat", "arms", "legs"];
/** Skin on these joints is arms (with the shoulders and the waist) or legs; hands, feet, neck and head stay skin. */
const BARE = [[/^(Hips|Abdomen|Torso|Chest|Shoulder|UpperArm|LowerArm)/, SLOTS.indexOf("arms")], [/^(UpperLeg|LowerLeg)/, SLOTS.indexOf("legs")]];
const NEAR_TRIANGLES = 2600;
const FAR_TRIANGLES = 420;
/** Of these, the hat. */
const HAT_TRIANGLES = { near: 180, far: 44 };
/** A helmet and a mohawk leave no room for one. */
const HATLESS = new Set(["Worker", "Street"]);
const CLIPS = { Walk: "Walk", Idle_Neutral: "Idle", Wave: "Wave", Interact: "Talk", Run: "Run", HitRecieve: "Stumble", Death: "Fall", Roll: "Tumble" };
/** Too small to see from a few metres: the hand keeps the relaxed pose these have while standing. */
const FINGER = /^(Index|Middle|Ring|Pinky|Thumb)\d\.([LR])$/;

/** For each slot: the materials that take it, first the one that shows the person's colour unchanged. */
const CHARACTERS = [
  { rig: "Man", name: "Business", file: "business-man", hair: ["Hair", "Eyebrows"], top: ["Suit"], bottom: [] },
  { rig: "Man", name: "Casual", file: "casual-character", hair: ["Hair", "Eyebrows"], top: ["LightBrown"], bottom: ["LightBlue"] },
  { rig: "Man", name: "Hoodie", file: "hoodie-character", hair: ["Hair", "Eyebrows"], top: ["Purple"], bottom: ["LightBlue"] },
  { rig: "Man", name: "Worker", file: "worker", hair: ["Moustache", "Eyebrows"], top: ["LightBrown"], bottom: ["Brown", "Brown2"] },
  { rig: "Man", name: "Backpacker", file: "adventurer-man", hair: ["Hair", "Eyebrows"], top: ["Green", "LightGreen"], bottom: ["Brown", "Brown2"] },
  { rig: "Man", name: "Summer", file: "beach-character", hair: ["Hair", "Eyebrows"], top: ["LightBrown"], bottom: ["Red_Dark"] },
  { rig: "Woman", name: "Casual", file: "woman-casual", hair: ["Hair_Blond", "Hair_Brown"], top: ["White"], bottom: ["Orange"] },
  { rig: "Woman", name: "Dress", file: "woman-dress", hair: ["Red", "Brown"], top: ["LimeGreen"], bottom: [] },
  { rig: "Woman", name: "Suit", file: "woman-suit", hair: ["Hair_Blond", "Hair_Brown"], top: ["Black"], bottom: [] },
  { rig: "Woman", name: "Backpacker", file: "adventurer-woman", hair: ["Hair_Brown"], top: ["LightGreen", "Green"], bottom: ["Brown_02", "Brown2"] },
  { rig: "Woman", name: "Street", file: "punk-woman", hair: ["Pink", "Hair_Brown"], top: [], bottom: ["Black"] },
];

const io = new NodeIO();
await MeshoptSimplifier.ready;

const matrixOf = (array, index) => new Matrix4().fromArray(array, index * 16);

/** The node tree of a document as three.js objects, so that three.js can pose it. */
function sceneOf(document) {
  const objects = new Map();
  const build = (node) => {
    const object = new Bone();
    object.name = node.getName();
    object.position.fromArray(node.getTranslation());
    object.quaternion.fromArray(node.getRotation());
    object.scale.fromArray(node.getScale());
    objects.set(node, object);
    node.listChildren().forEach((child) => object.add(build(child)));
    return object;
  };
  const scene = new Object3D();
  document.getRoot().listScenes()[0].listChildren().forEach((node) => scene.add(build(node)));
  return { scene, objects };
}

function clipOf(document, name, objects) {
  const animation = document.getRoot().listAnimations().find((a) => a.getName().endsWith(`|${name}`));
  if (!animation) throw new Error(`No clip ${name}`);
  const tracks = animation.listChannels().map((channel) => {
    const target = `${objects.get(channel.getTargetNode()).uuid}.${channel.getTargetPath() === "rotation" ? "quaternion" : "position"}`;
    const times = channel.getSampler().getInput().getArray();
    const values = channel.getSampler().getOutput().getArray();
    return channel.getTargetPath() === "rotation" ? new QuaternionKeyframeTrack(target, times, values) : new VectorKeyframeTrack(target, times, values);
  });
  return { animation, clip: new AnimationClip(name, -1, tracks) };
}

/** Bind pose and standing pose of a rig, read from its first character. */
function readRig(document) {
  const skin = document.getRoot().listSkins()[0];
  const joints = skin.listJoints();
  const kept = joints.filter((joint) => !FINGER.test(joint.getName()));
  const { scene, objects } = sceneOf(document);
  scene.updateMatrixWorld(true);
  // The sources keep their vertices in tiny units and let the skeleton enlarge them. Here the bind pose is in metres,
  // so that bounds and culling are right: `toMetres` is what the root joint does to a vertex at rest.
  const toMetres = objects.get(joints[0]).matrixWorld.clone().multiply(matrixOf(skin.getInverseBindMatrices().getArray(), 0));
  const mixer = new AnimationMixer(scene);
  mixer.clipAction(clipOf(document, "Idle_Neutral", objects).clip).play();
  mixer.setTime(0.2);
  scene.updateMatrixWorld(true);
  const inverseBind = new Map(joints.map((joint, i) => [joint.getName(), matrixOf(skin.getInverseBindMatrices().getArray(), i).multiply(toMetres.clone().invert())]));
  const posed = new Map(joints.map((joint) => [joint.getName(), objects.get(joint).matrixWorld.clone().multiply(inverseBind.get(joint.getName()))]));
  return { names: kept.map((joint) => joint.getName()), inverseBind, posed };
}

/** How a joint of the source moves a vertex in the rig's bind pose, and which kept joint carries it afterwards. */
function jointMap(skin, rig) {
  const inverse = skin.getInverseBindMatrices().getArray();
  return skin.listJoints().map((joint, i) => {
    const name = joint.getName();
    const toBind = rig.inverseBind.get(name).clone().invert().multiply(matrixOf(inverse, i));
    const side = FINGER.exec(name)?.[2];
    if (!side) return { target: rig.names.indexOf(name), matrix: toBind };
    const wrist = `Wrist.${side}`;
    return { target: rig.names.indexOf(wrist), matrix: rig.posed.get(wrist).clone().invert().multiply(rig.posed.get(name)).multiply(toBind) };
  });
}

/** All parts of a character as one list of vertices: position, colour, two joints, two weights. */
function readCharacter(document, character, rig) {
  const root = document.getRoot();
  const slots = { ...character, skin: ["Skin", "Skin_Darker"] };
  const materials = new Map(root.listMaterials().map((m) => [m.getName(), m.getBaseColorFactor()]));
  const shade = (name) => {
    const slot = SLOTS.findIndex((s) => s !== "own" && slots[s]?.includes(name));
    const color = materials.get(name).slice(0, 3);
    if (slot < 1) return [...color, 0];
    const base = materials.get(slots[SLOTS[slot]][0]);
    return [...color.map((value, i) => Math.min(1, value / base[i])), slot / 255];
  };
  for (const name of ["hair", "top", "bottom"].flatMap((s) => slots[s])) if (!materials.has(name)) throw new Error(`${character.file}: no material ${name}`);

  const vertices = [];
  const indices = [];
  const seen = new Map();
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const joints = jointMap(node.getSkin(), rig);
    for (const primitive of mesh.listPrimitives()) {
      const color = shade(primitive.getMaterial().getName());
      const get = (semantic) => primitive.getAttribute(semantic);
      const remap = Array.from({ length: get("POSITION").getCount() }, (_, i) => {
        const carried = new Map();
        const position = new Vector3();
        const at = new Vector3().fromArray(get("POSITION").getElement(i, []));
        const weights = get("WEIGHTS_0").getElement(i, []);
        const total = weights.reduce((a, b) => a + b, 0);
        get("JOINTS_0").getElement(i, []).forEach((joint, k) => {
          const weight = weights[k] / total;
          if (weight <= 0) return;
          const { target, matrix } = joints[joint];
          position.addScaledVector(at.clone().applyMatrix4(matrix), weight);
          carried.set(target, (carried.get(target) ?? 0) + weight);
        });
        const [[a, wa], [b, wb] = [0, 0]] = [...carried].sort((x, y) => y[1] - x[1]);
        const strength = wa / (wa + wb);
        const bare = color[3] * 255 === SLOTS.indexOf("skin") && BARE.find(([joint]) => joint.test(rig.names[a]))?.[1];
        const vertex = [...position.toArray(), ...color.slice(0, 3), bare ? bare / 255 : color[3], a, b, strength, 1 - strength];
        const key = vertex.map((v) => v.toFixed(4)).join();
        if (!seen.has(key)) {
          seen.set(key, vertices.length);
          vertices.push(vertex);
        }
        return seen.get(key);
      });
      for (const index of primitive.getIndices().getArray()) indices.push(remap[index]);
    }
  }
  return { vertices, indices: Uint32Array.from(indices) };
}

function simplify({ vertices, indices }, triangles, error) {
  const positions = Float32Array.from(vertices.flatMap((v) => v.slice(0, 3)));
  // Colours count, so that a collar, a belt or an eye survives as long as possible.
  const attributes = Float32Array.from(vertices.flatMap((v) => [v[3], v[4], v[5], v[6] * 255]));
  const [result] = MeshoptSimplifier.simplifyWithAttributes(
    indices, positions, 3, attributes, 4, [0.6, 0.6, 0.6, 0.6], null, triangles * 3, error, ["Permissive", "Prune"],
  );
  const used = [...new Set(result)];
  const order = new Map(used.map((index, i) => [index, i]));
  return { vertices: used.map((index) => vertices[index]), indices: Uint16Array.from(result, (index) => order.get(index)) };
}

/** The first of the three beanies: upright, its rim at the origin and 1 wide. Rim and bobble keep the full colour. */
async function readHat() {
  const document = await io.read(path.join(SOURCES, "beanies.glb"));
  const vertices = [];
  const indices = [];
  for (const node of document.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const position = primitive.getAttribute("POSITION");
      const brightness = Math.max(...primitive.getMaterial().getBaseColorFactor().slice(0, 3));
      // Of the first hat: the bobble is the lightest part, then the rim, then the crown.
      const shade = brightness > 0.6 ? 1 : brightness > 0.3 ? 0.85 : 0.5;
      const points = Array.from({ length: position.getCount() }, (_, i) => new Vector3(...position.getElement(i, [])).applyMatrix4(new Matrix4().fromArray(node.getWorldMatrix())));
      const from = vertices.length;
      vertices.push(...points.map((point) => ({ point, shade })));
      for (const i of primitive.getIndices().getArray()) indices.push(from + i);
    }
  }
  // They lie side by side along x.
  const kept = indices.filter((_, i) => [0, 1, 2].every((k) => vertices[indices[i - (i % 3) + k]].point.x < 0.66));
  const used = [...new Set(kept)];
  const mean = (list) => list.reduce((sum, v) => sum.add(v), new Vector3()).divideScalar(list.length);
  const all = used.map((i) => vertices[i].point);
  const part = (shade) => mean(used.filter((i) => vertices[i].shade === shade).map((i) => vertices[i].point));
  // It lies tilted: from the rim to the bobble is up.
  const up = part(1).sub(part(0.85)).normalize();
  const upright = new Quaternion().setFromUnitVectors(up, new Vector3(0, 1, 0));
  const turned = all.map((p) => p.clone().applyQuaternion(upright));
  const low = Math.min(...turned.map((p) => p.y));
  const rim = turned.filter((p) => p.y < low + 0.25);
  const centre = mean(rim);
  const width = Math.max(...rim.map((p) => p.x)) - Math.min(...rim.map((p) => p.x));
  const order = new Map(used.map((index, i) => [index, i]));
  return {
    vertices: used.map((index, i) => ({ point: turned[i].sub(new Vector3(centre.x, low, centre.z)).divideScalar(width), shade: vertices[index].shade })),
    indices: Uint32Array.from(kept, (index) => order.get(index)),
  };
}

/** The hat on a character's head, down to the forehead. */
function hatFor({ vertices }, head, hat) {
  const onHead = vertices.filter((v) => v[7] === head);
  const top = Math.max(...onHead.map((v) => v[1]));
  const skull = onHead.filter((v) => v[1] > top - 0.13 && v[1] < top - 0.04);
  const [minX, maxX, minZ, maxZ] = [0, 2].flatMap((k) => [Math.min(...skull.map((v) => v[k])), Math.max(...skull.map((v) => v[k]))]);
  // Wide enough for the hair, and a little forward: it covers the hairline, not the eyes.
  const [w, d] = [(maxX - minX) * 1.16, (maxZ - minZ) * 1.2];
  return {
    vertices: hat.vertices.map(({ point, shade }) => [
      (minX + maxX) / 2 + point.x * w, top - 0.125 + point.y * 0.24, (minZ + maxZ) / 2 + 0.014 + point.z * d,
      shade, shade, shade, SLOTS.indexOf("hat") / 255, head, 0, 1, 0,
    ]),
    indices: hat.indices,
  };
}

const together = (a, b) => ({ vertices: [...a.vertices, ...b.vertices], indices: Uint16Array.from([...a.indices, ...Array.from(b.indices, (i) => i + a.vertices.length)]) });

/** Keeps the skeleton and the wanted clips of a rig's first character, with names of their own. */
function skeletonOf(document, rigName, inverseBind) {
  const root = document.getRoot();
  for (const animation of root.listAnimations()) {
    const name = CLIPS[animation.getName().split("|")[1]];
    if (!name) {
      animation.dispose();
      continue;
    }
    animation.setName(`${rigName}_${name}`);
    for (const channel of animation.listChannels()) if (FINGER.test(channel.getTargetNode()?.getName() ?? "")) channel.dispose();
  }
  const [skin, ...others] = root.listSkins();
  const joints = skin.listJoints();
  const kept = joints.filter((joint) => !FINGER.test(joint.getName()));
  skin.setInverseBindMatrices(document.createAccessor(`${rigName}_Bind`).setType("MAT4").setBuffer(root.listBuffers()[0]).setArray(new Float32Array(kept.flatMap((joint) => inverseBind.get(joint.getName()).elements))));
  joints.forEach((joint) => skin.removeJoint(joint));
  kept.forEach((joint) => skin.addJoint(joint));
  skin.setName(rigName);
  others.forEach((other) => other.dispose());
  root.listNodes().forEach((node) => {
    if (node.getMesh() || FINGER.test(node.getName())) node.dispose();
  });
  root.listMeshes().forEach((mesh) => mesh.dispose());
  root.listNodes().forEach((node) => node.setName(`${rigName}_${node.getName()}`));
  root.listScenes()[0].listChildren().forEach((node) => node.setName(`${rigName}_Rig`));
  return document;
}

const output = new Document();
const scene = output.createScene("City_People");
output.createBuffer();
output.getRoot().setDefaultScene(scene);
const material = output.createMaterial("CA_People").setRoughnessFactor(0.85).setMetallicFactor(0);
const rigs = {};

for (const rigName of ["Man", "Woman"]) {
  const first = path.join(SOURCES, `${CHARACTERS.find((c) => c.rig === rigName).file}.glb`);
  rigs[rigName] = readRig(await io.read(first));
  const source = skeletonOf(await io.read(first), rigName, rigs[rigName].inverseBind);
  const sourceScene = source.getRoot().listScenes()[0];
  const map = mergeDocuments(output, source);
  for (const child of sourceScene.listChildren()) scene.addChild(map.get(child));
  map.get(sourceScene).dispose();
  rigs[rigName].skin = output.getRoot().listSkins().find((skin) => skin.getName() === rigName);
}

const buffer = output.getRoot().listBuffers()[0];
function addMesh(name, rig, { vertices, indices }) {
  const accessor = (type, array, normalized = false) => output.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);
  const column = (from, to) => vertices.flatMap((v) => v.slice(from, to));
  const primitive = output
    .createPrimitive()
    .setMaterial(material)
    .setIndices(accessor("SCALAR", indices))
    .setAttribute("POSITION", accessor("VEC3", Float32Array.from(column(0, 3))))
    .setAttribute("COLOR_0", accessor("VEC4", Float32Array.from(column(3, 7))))
    .setAttribute("JOINTS_0", accessor("VEC4", Uint8Array.from(vertices.flatMap((v) => [v[7], v[8], 0, 0]))))
    .setAttribute("WEIGHTS_0", accessor("VEC4", Float32Array.from(vertices.flatMap((v) => [v[9], v[10], 0, 0]))));
  const mesh = output.createMesh(name).addPrimitive(primitive);
  scene.addChild(output.createNode(name).setMesh(mesh).setSkin(rigs[rig].skin));
  return indices.length / 3;
}

const beanie = await readHat();
for (const character of CHARACTERS) {
  const document = await io.read(path.join(SOURCES, `${character.file}.glb`));
  const full = readCharacter(document, character, rigs[character.rig]);
  const name = `${character.rig}_${character.name}`;
  const hat = HATLESS.has(character.name) ? null : hatFor(full, rigs[character.rig].names.indexOf("Head"), beanie);
  const model = (triangles, hatTriangles, error) =>
    hat ? together(simplify(full, triangles - hatTriangles, error), simplify(hat, hatTriangles, 1)) : simplify(full, triangles, error);
  const near = addMesh(name, character.rig, model(NEAR_TRIANGLES, HAT_TRIANGLES.near, 0.05));
  const far = addMesh(`${name}_Far`, character.rig, model(FAR_TRIANGLES, HAT_TRIANGLES.far, 0.5));
  console.log(`${name}: ${full.indices.length / 3} -> ${near} and ${far} triangles`);
}

output.getRoot().getAsset().copyright =
  "Characters by Quaternius (https://quaternius.com), CC0 1.0; Woman_Suit: CC BY 3.0, https://poly.pizza/m/sOUciDsoVV; hat from Beanies by Poly by Google, CC BY 3.0, https://poly.pizza/m/81nsVRXaniY; modified";
await output.transform(resample(), prune({ keepAttributes: true, keepLeaves: true }), unpartition());
mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, output);
console.log(`Staged ${path.relative(ROOT, OUTPUT)}`);
