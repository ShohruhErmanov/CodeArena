import { BufferAttribute, BufferGeometry, Color, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type MeshStandardMaterial, type Object3D } from "three";
import { applyClimate } from "@/three/materials/climateMaterial";
import { uNight } from "../decorBatch";
import { CAR_PIECES, type ShowItem, type ShowPiece } from "./site";

type Finish = "matte" | "gloss" | "paint" | "chrome" | "glass" | "room" | "pane" | "window" | "cabin";
const CARS: ReadonlySet<ShowPiece> = new Set<ShowPiece>(CAR_PIECES);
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
  return climate ? applyClimate(material) : material;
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

export interface ShowBatches {
  /** Everything but the cars, and the cars, which are seen from less far. */
  fixed: InstancedMesh[];
  cars: InstancedMesh[];
  dispose: () => void;
}

export function showCars(batches: ShowBatches | null, visible: boolean): void {
  for (const mesh of batches?.cars ?? []) mesh.visible = visible;
}

/** One mesh per piece and finish: a site is a few dozen draws, whatever stands on it. `lite`: cars of few triangles. */
export function buildShow(scene: Object3D, items: readonly ShowItem[], { lite, castShadow }: { lite: boolean; castShadow: boolean }): ShowBatches {
  scene.updateMatrixWorld(true);
  const sources = new Map<string, Mesh<BufferGeometry, MeshStandardMaterial>[]>();
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const name = node.name.split("__")[0]!;
    sources.set(name, [...(sources.get(name) ?? []), node as Mesh<BufferGeometry, MeshStandardMaterial>]);
  });
  const groups = new Map<string, ShowItem[]>();
  for (const item of items) {
    const name = lite && CARS.has(item.piece) ? `${item.piece}-lite` : item.piece;
    groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  const materials = new Map<string, MeshStandardMaterial>();
  const result: ShowBatches = {
    fixed: [],
    cars: [],
    dispose: () => {
      for (const mesh of [...result.fixed, ...result.cars]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.dispose();
      }
      for (const material of materials.values()) material.dispose();
    },
  };
  for (const [name, own] of groups) {
    const meshes = sources.get(name);
    if (!meshes) throw new Error(`missing piece ${name}`);
    const { piece } = own[0]!;
    const logo = isLogo(piece);
    for (const source of meshes) {
      const finish = (source.name.split("__")[1] ?? piece) as Finish;
      // Snow and rain fall on the buildings. The rooms are dry, and a dealer keeps glass, logos and cars clean.
      const outdoors = !logo && !CARS.has(piece) && finish !== "pane" && finish !== "room";
      const key = `${finish} ${outdoors}`;
      if (!materials.has(key)) materials.set(key, lit(source.material, logo, outdoors));
      const mesh = new InstancedMesh(shapeOf(source, logo), materials.get(key), own.length);
      mesh.name = `dealership-${source.name}`;
      own.forEach((item, i) => {
        mesh.setMatrixAt(i, matrixOf(item));
        if (finish === "paint") mesh.setColorAt(i, new Color(item.paint ?? "#ffffff"));
      });
      // The body and the wheels give a car its whole shadow.
      const solid = CARS.has(piece) ? finish === "paint" || finish === "matte" : finish !== "pane" && finish !== "room";
      mesh.castShadow = castShadow && !logo && solid;
      mesh.receiveShadow = !logo && finish !== "pane";
      if (finish === "window") mesh.renderOrder = 1;
      if (finish === "pane") mesh.renderOrder = 2;
      mesh.computeBoundingSphere();
      (CARS.has(piece) ? result.cars : result.fixed).push(mesh);
    }
  }
  return result;
}
