import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type MeshStandardMaterial, type Object3D } from "three";
import { addLamplight, applyClimate } from "@/three/materials/climateMaterial";
import { addLacquer } from "@/three/materials/lacquer";
import { uNight } from "../decorBatch";
import { isCar, type ShowItem, type ShowPiece } from "./site";

type Finish = "matte" | "gloss" | "paint" | "chrome" | "glass" | "room" | "pane" | "window" | "cabin";
const isLogo = (piece: ShowPiece) => piece.startsWith("logo-");

/** Joints of large floor tiles, thinner than a pixel from afar. */
const ROOM_FLOOR = `
  if ( vFacing > 0.5 ) {
    vec2 tile = vRoom.xz / 1.2;
    vec2 joint = abs( fract( tile ) - 0.5 );
    vec2 soft = fwidth( tile );
    vec2 line = smoothstep( 0.5 - 0.006 - soft, vec2( 0.5 ), joint );
    diffuseColor.rgb *= 1.0 - 0.3 * max( line.x, line.y ) * clamp( 0.05 / max( soft.x, soft.y ), 0.0, 1.0 );
  }`;
/** Rows of lamps in the ceiling. */
const ROOM_CEILING = `
  if ( vFacing < -0.5 ) {
    vec2 place = vec2( fract( vRoom.x / 3.2 ) * 3.2 - 1.6, fract( vRoom.z / 2.4 ) * 2.4 - 1.2 );
    vec2 edge = 1.0 - smoothstep( vec2( 0.95, 0.06 ), vec2( 0.98, 0.09 ) + fwidth( vRoom.xz ), abs( place ) );
    totalEmissiveRadiance += vec3( 1.0, 0.95, 0.86 ) * edge.x * edge.y * 1.6;
  }`;

/** The file's own materials, lit at night: rooms by the alpha of their colours, logos as a whole. */
export function lit(source: MeshStandardMaterial, logo: boolean, climate: boolean): MeshStandardMaterial {
  const material = source.clone();
  material.vertexColors = !logo;
  if (logo) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -2;
    material.roughness = 0.35;
  }
  // Panes and logos are drawn over what is behind them.
  if (material.transparent) material.depthWrite = false;
  const room = source.name.endsWith("room");
  if (room) material.roughness = 0.42;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = uNight;
    if (!logo) {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float glow;\nvarying float vGlow;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vGlow;");
    }
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uNight;").replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += ${logo ? "diffuseColor.rgb * ( 0.12 + uNight * 0.85 )" : `vColor.rgb * vec3( 1.0, 0.93, 0.82 ) * vGlow * ${room ? "( 1.0 - uNight * 0.45 )" : "( 0.25 + uNight * 1.3 )"}`};`,
    );
    if (room) {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRoom;\nvarying float vFacing;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoom = position;\nvFacing = normal.y;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vRoom;\nvarying float vFacing;")
        .replace("#include <color_fragment>", `#include <color_fragment>\n${ROOM_FLOOR}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${ROOM_CEILING}`);
    }
  };
  material.customProgramCacheKey = () => (logo ? "dealer-logo" : room ? "dealer-room" : "dealer");
  if (source.name.endsWith("paint")) addLacquer(material);
  return climate ? applyClimate(material) : addLamplight(material);
}

/** Geometry with its place in the file baked in, and the glow of its colours as an attribute of its own. */
export function shapeOf(mesh: Mesh<BufferGeometry>, logo: boolean): BufferGeometry {
  const { position, normal, color, uv } = mesh.geometry.attributes;
  if (!position || !normal || !(logo ? uv : color)) throw new Error(`${mesh.name} is incomplete`);
  const copy = (from: typeof position, size: number) => {
    const values = new Float32Array(from.count * size);
    for (let i = 0; i < from.count; i += 1) for (let k = 0; k < size; k += 1) values[i * size + k] = from.getComponent(i, k);
    return new BufferAttribute(values, size);
  };
  const shape = new BufferGeometry();
  shape.setAttribute("position", copy(position, 3));
  shape.setAttribute("normal", copy(normal, 3));
  if (logo) shape.setAttribute("uv", copy(uv!, 2));
  else {
    shape.setAttribute("color", copy(color!, 3));
    shape.setAttribute("glow", new BufferAttribute(Float32Array.from({ length: color!.count }, (_, i) => color!.getW(i)), 1));
  }
  shape.setIndex(mesh.geometry.index);
  return shape.applyMatrix4(mesh.matrixWorld);
}

const UP = new Vector3(0, 1, 0);
const matrixOf = ({ x, y, z, yaw, scale }: ShowItem) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, yaw), new Vector3(scale, scale, scale));

/** Every car of one model, once in full and once of few triangles; each is drawn by one of the two. */
interface CarBatch {
  items: readonly ShowItem[];
  full: InstancedMesh[];
  lite: InstancedMesh[];
  /** Which of the items are drawn in full now, as bits; -1 before the first look. */
  near: number;
}

export interface ShowBatches {
  /** Everything but the cars, which are seen from less far. */
  fixed: InstancedMesh[];
  cars: CarBatch[];
  /** All of it, to be put into the scene. */
  meshes: InstancedMesh[];
  dispose: () => void;
}

const PAINT = new Color();
function fill(meshes: readonly InstancedMesh[], items: readonly ShowItem[]): void {
  for (const mesh of meshes) {
    mesh.count = items.length;
    items.forEach((item, i) => {
      mesh.setMatrixAt(i, matrixOf(item));
      if (mesh.instanceColor) mesh.setColorAt(i, PAINT.set(item.paint ?? "#ffffff"));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
}

/** Shows the cars within `reach` metres of the plot, and those within `detail` metres of the eye in full. Buffers change only when a car changes sides. */
export function showCars(batches: ShowBatches | null, eye: { x: number; z: number }, away: number, { reach, detail }: { reach: number; detail: number }): void {
  for (const batch of batches?.cars ?? []) {
    const { items, full, lite } = batch;
    const visible = away < reach;
    let near = 0;
    items.forEach((item, i) => {
      // Kept a little longer than needed, so that a car does not flicker between the two at the edge.
      const edge = detail > 0 && batch.near > 0 && batch.near & (1 << i) ? detail + 3 : detail;
      if (Math.hypot(item.x - eye.x, item.z - eye.z) < edge) near |= 1 << i;
    });
    if (visible && near !== batch.near) {
      batch.near = near;
      fill(full, items.filter((_, i) => near & (1 << i)));
      fill(lite, items.filter((_, i) => !(near & (1 << i))));
    }
    for (const mesh of [...full, ...lite]) mesh.visible = visible && mesh.count > 0;
  }
}

/** One mesh per piece and finish: a site is a few dozen draws, whatever stands on it. */
export function buildShow(scene: Object3D, items: readonly ShowItem[], { castShadow }: { castShadow: boolean }): ShowBatches {
  scene.updateMatrixWorld(true);
  const sources = new Map<string, Mesh<BufferGeometry, MeshStandardMaterial>[]>();
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const name = node.name.split("__")[0]!;
    sources.set(name, [...(sources.get(name) ?? []), node as Mesh<BufferGeometry, MeshStandardMaterial>]);
  });
  const groups = new Map<ShowPiece, ShowItem[]>();
  for (const item of items) groups.set(item.piece, [...(groups.get(item.piece) ?? []), item]);
  const materials = new Map<string, MeshStandardMaterial>();
  const batchOf = (name: string, piece: ShowPiece, own: readonly ShowItem[]): InstancedMesh[] => {
    const meshes = sources.get(name);
    if (!meshes) throw new Error(`missing piece ${name}`);
    const [logo, car] = [isLogo(piece), isCar(piece)];
    return meshes.map((source) => {
      const finish = (source.name.split("__")[1] ?? piece) as Finish;
      // Snow and rain fall on the buildings. The rooms are dry, and a dealer keeps glass, logos and cars clean.
      const outdoors = !logo && !car && finish !== "pane" && finish !== "room";
      const key = `${finish} ${outdoors}`;
      if (!materials.has(key)) materials.set(key, lit(source.material, logo, outdoors));
      const mesh = new InstancedMesh(shapeOf(source, logo), materials.get(key), own.length);
      mesh.name = `dealership-${source.name}`;
      if (finish === "paint") mesh.setColorAt(0, PAINT);
      fill([mesh], own);
      // The body and the wheels give a car its whole shadow.
      const solid = car ? finish === "paint" || finish === "matte" : finish !== "pane" && finish !== "room";
      mesh.castShadow = castShadow && !logo && solid;
      mesh.receiveShadow = !logo && finish !== "pane";
      if (finish === "window") mesh.renderOrder = 1;
      if (finish === "pane") mesh.renderOrder = 2;
      // Around all of the model, however many of them it draws later.
      mesh.computeBoundingSphere();
      return mesh;
    });
  };
  const fixed: InstancedMesh[] = [];
  const cars: CarBatch[] = [];
  for (const [piece, own] of groups) {
    if (isCar(piece)) cars.push({ items: own, full: batchOf(piece, piece, own), lite: batchOf(`${piece}-lite`, piece, own), near: -1 });
    else fixed.push(...batchOf(piece, piece, own));
  }
  const meshes = [...fixed, ...cars.flatMap(({ full, lite }) => [...full, ...lite])];
  return {
    fixed,
    cars,
    meshes,
    dispose: () => {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const material of materials.values()) material.dispose();
    },
  };
}
