import {
  AdditiveBlending, BatchedMesh, BufferAttribute, BufferGeometry, DoubleSide, FrontSide, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, Points, ShaderMaterial, type Object3D,
} from "three";
import { applyClimate } from "@/three/materials/climateMaterial";
import { readPiece } from "../climate/seasonal/seasonBatch";
import { sizeOf, type DecorItem, type DecorPiece } from "./decor";
import type { VIEW } from "./sectors";

/** Things that grow: they bend with the wind and turn with the seasons, and must not hide the player. */
const GROWS = /^(tree-|flower-|hedge|reeds)/;
export const grows = (piece: DecorPiece): boolean => GROWS.test(piece);

/** 0 by day, 1 at night: lit windows, lamps and signs. */
export const uNight = { value: 0 };
export function setNight(share: number): void {
  uNight.value = share;
}

function decorMaterial(plants: boolean): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ name: plants ? "CA_Decor_Plants" : "CA_Decor", vertexColors: true, roughness: plants ? 0.95 : 0.75, metalness: 0, side: plants ? DoubleSide : FrontSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = uNight;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glow;\nvarying float vGlow;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = glow;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlow;\nuniform float uNight;")
      // Glass is dark by day; lamplight behind it is warm.
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += ( vColor.rgb * 0.6 + vec3( 0.5, 0.33, 0.14 ) ) * vGlow * uNight * 1.5;");
  };
  material.customProgramCacheKey = () => "open-decor";
  return applyClimate(material, plants ? { surface: "crowns", sways: true } : {});
}

/** Beds and flowers that are not there in winter. */
const SUMMERY: ReadonlySet<DecorPiece> = new Set<DecorPiece>(["flower-bush", "flower-group", "flower-roses"]);

/** How far away a piece is still drawn: a chair is a speck long before a boat is. */
export function reachOf({ piece, scale }: DecorItem, view: (typeof VIEW)["high"], low: boolean): number {
  const size = Math.max(...sizeOf(piece)) * scale;
  if (piece.startsWith("tree-")) return view.tree;
  return Math.min(view.building, Math.max(40, size * 34) * (low ? 0.5 : 1));
}

const UP = new Vector3(0, 1, 0);
const matrixOf = ({ x, y, z, yaw, scale }: DecorItem, into: Matrix4): Matrix4 =>
  into.compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(UP, yaw), new Vector3(scale, scale, scale));

const meshOf = (scene: Object3D, piece: DecorPiece): Mesh<BufferGeometry, MeshStandardMaterial> => {
  const node = scene.getObjectByName(piece);
  const mesh = node instanceof Mesh ? node : node?.getObjectByProperty("isMesh", true);
  if (!(mesh instanceof Mesh)) throw new Error(`missing piece ${piece}`);
  return mesh as Mesh<BufferGeometry, MeshStandardMaterial>;
};
/** Courts and signs, whose drawing is a picture: they cannot share the painted material. */
export const isPictured = (scene: Object3D, piece: DecorPiece): boolean => meshOf(scene, piece).geometry.hasAttribute("uv");

/** All pictured pieces of one kind. The picture and the shape belong to the loaded file; only the material is a copy. */
export function picturedMesh(scene: Object3D, piece: DecorPiece, items: readonly DecorItem[]): { mesh: InstancedMesh; dispose: () => void } {
  const source = meshOf(scene, piece);
  scene.updateMatrixWorld(true);
  const material = applyClimate(source.material.clone());
  const mesh = new InstancedMesh(source.geometry, material, items.length);
  mesh.name = `open-decor-${piece}`;
  mesh.receiveShadow = true;
  const matrix = new Matrix4();
  items.forEach((item, i) => mesh.setMatrixAt(i, matrixOf(item, matrix).multiply(source.matrixWorld)));
  mesh.computeBoundingSphere();
  return {
    mesh,
    dispose: () => {
      mesh.removeFromParent();
      mesh.dispose();
      material.dispose();
    },
  };
}

/** Where a lamp shines: metres above its foot and in front of it, and the width of its glow. */
const LAMPS: Partial<Record<DecorPiece, { y: number; z: number; size: number }>> = {
  "lamp-post": { y: 3.05, z: 0, size: 2.6 },
  "street-light": { y: 5.8, z: 0.85, size: 3.8 },
};

/** Soft light around the lamps at night: points instead of real lights, so any number of them is one draw call. */
export function lampGlow(items: readonly DecorItem[]): { points: Points; dispose: () => void } {
  const [spots, sizes]: [number[], number[]] = [[], []];
  for (const { piece, x, y, z, yaw, scale } of items) {
    const lamp = LAMPS[piece];
    if (!lamp) continue;
    spots.push(x + Math.sin(yaw) * lamp.z * scale, y + lamp.y * scale, z + Math.cos(yaw) * lamp.z * scale);
    sizes.push(lamp.size);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(spots), 3));
  geometry.setAttribute("size", new BufferAttribute(new Float32Array(sizes), 1));
  const material = new ShaderMaterial({
    uniforms: { uNight, uHeight: { value: 800 } },
    vertexShader: /* glsl */ `
      attribute float size;
      uniform float uHeight;
      varying float vNear;
      void main() {
        vec4 seen = viewMatrix * vec4( position, 1.0 );
        vNear = 1.0 - smoothstep( 90.0, 190.0, -seen.z );
        gl_PointSize = min( 260.0, size * uHeight * projectionMatrix[1][1] * 0.5 / max( 0.1, -seen.z ) );
        gl_Position = projectionMatrix * seen;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      varying float vNear;
      void main() {
        float d = length( gl_PointCoord - 0.5 ) * 2.0;
        float soft = pow( max( 0.0, 1.0 - d ), 2.4 );
        gl_FragColor = vec4( vec3( 1.0, 0.72, 0.38 ) * soft * uNight * vNear * 0.9, 1.0 );
        #include <colorspace_fragment>
      }`,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.name = "open-lamp-glow";
  points.frustumCulled = false;
  points.onBeforeRender = (renderer) => {
    material.uniforms.uHeight!.value = renderer.domElement.height;
  };
  return {
    points,
    dispose: () => {
      points.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}

/** Every piece of one material, in one draw call. The loaded file is only read. */
export class DecorBatch {
  readonly mesh: BatchedMesh;
  readonly material: MeshStandardMaterial;
  private readonly seenFrom = new Vector3(Infinity, 0, 0);
  private winter = false;

  constructor(scene: Object3D, private readonly items: readonly DecorItem[], private readonly reach: readonly number[], plants: boolean) {
    const geometries = new Map<DecorPiece, BufferGeometry>();
    for (const { piece } of items) if (!geometries.has(piece)) geometries.set(piece, readPiece(scene, piece));
    const total = (count: (g: BufferGeometry) => number) => [...geometries.values()].reduce((sum, g) => sum + count(g), 0);
    this.material = decorMaterial(plants);
    this.mesh = new BatchedMesh(items.length, total((g) => g.attributes.position!.count), total((g) => g.index!.count), this.material);
    this.mesh.name = plants ? "open-decor-plants" : "open-decor";
    this.mesh.sortObjects = false;
    // Its pieces are culled one by one; the whole reaches around the world.
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    const ids = new Map([...geometries].map(([piece, geometry]) => [piece, this.mesh.addGeometry(geometry)]));
    const matrix = new Matrix4();
    for (const item of items) {
      const id = this.mesh.addInstance(ids.get(item.piece)!);
      this.mesh.setMatrixAt(id, matrixOf(item, matrix));
      this.mesh.setVisibleAt(id, false);
    }
    for (const geometry of geometries.values()) geometry.dispose();
  }

  setWinter(winter: boolean): void {
    if (this.winter === winter) return;
    this.winter = winter;
    this.seenFrom.set(Infinity, 0, 0);
  }

  /** Shows what lies within reach. Looks again only after the camera has moved a few metres. */
  update(camera: Vector3): void {
    if (this.seenFrom.distanceToSquared(camera) < 16) return;
    this.seenFrom.copy(camera);
    this.items.forEach(({ piece, x, z }, i) => this.mesh.setVisibleAt(i, !(this.winter && SUMMERY.has(piece)) && (x - camera.x) ** 2 + (z - camera.z) ** 2 < this.reach[i]! ** 2));
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.material.dispose();
  }
}
