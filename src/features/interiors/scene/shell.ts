import { BoxGeometry, BufferAttribute, BufferGeometry, Color, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, type Material, type Mesh, type Object3D, type Texture } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { openingsOf, roomSolids, WALL, wallSlabs } from "../room";
import type { InteriorPlan, Slab, SurfaceStyle, WallSide } from "../types";

const WALLS: readonly WallSide[] = ["south", "north", "east", "west"];
const FRAME = 0.07;

/** A box whose UVs are metres on every face, so a map keeps its real scale. */
export function slabGeometry({ min, max }: Slab): BufferGeometry {
  const [w, h, d] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  const geometry = new BoxGeometry(w, h, d);
  const uv = geometry.getAttribute("uv") as BufferAttribute;
  // BoxGeometry's faces: ±x (d by h), ±y (w by d), ±z (w by h), four vertices each.
  const spans = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]] as const;
  for (let i = 0; i < uv.count; i++) {
    const [u, v] = spans[Math.floor(i / 4)]!;
    uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }
  return geometry.translate((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2);
}

function floorGeometry(minX: number, maxX: number, minZ: number, maxZ: number, y: number, up = true): BufferGeometry {
  const [w, d] = [maxX - minX, maxZ - minZ];
  const geometry = new PlaneGeometry(w, d).rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  const uv = geometry.getAttribute("uv") as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
  return geometry.translate((minX + maxX) / 2, y, (minZ + maxZ) / 2);
}

/** Frames and glass of the windows and the door, as slabs. */
function joinery(plan: InteriorPlan): Slab[] {
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const slabs: Slab[] = [];
  for (const wall of WALLS) {
    const flat = wall === "south" || wall === "north";
    const face = (flat ? hd : hw) + WALL / 2;
    const side = wall === "south" || wall === "east" ? 1 : -1;
    const bar = (surface: string, from: number, to: number, bottom: number, top: number, half: number): Slab =>
      flat
        ? { surface, min: [from, bottom, side * face - half], max: [to, top, side * face + half] }
        : { surface, min: [side * face - half, bottom, from], max: [side * face + half, top, to] };
    for (const o of openingsOf(plan, wall)) {
      slabs.push(bar("glass", o.from, o.to, o.sill, o.head, 0.01));
      slabs.push(bar("metal", o.from, o.to, o.sill, o.sill + FRAME, 0.05), bar("metal", o.from, o.to, o.head - FRAME, o.head, 0.05));
      // Mullions about every 1.6 m; the door gets one in the middle, between its two leaves.
      const count = Math.max(1, Math.round((o.to - o.from) / 1.6));
      const panes = o.sill === 0 ? 2 : count;
      for (let i = 0; i <= panes; i++) {
        const at = Math.min(o.to - FRAME / 2, Math.max(o.from + FRAME / 2, o.from + ((o.to - o.from) * i) / panes));
        slabs.push(bar("metal", at - FRAME / 2, at + FRAME / 2, o.sill, o.head, 0.05));
      }
      if (o.sill === 0) {
        const mid = (o.from + o.to) / 2;
        slabs.push(bar("metal", mid - 0.13, mid - 0.09, 0.85, 1.55, 0.09), bar("metal", mid + 0.09, mid + 0.13, 0.85, 1.55, 0.09));
      }
    }
  }
  return slabs;
}

/** Skirting along the walls, left out at the door. */
function skirting(plan: InteriorPlan): Slab[] {
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const { x, width } = plan.door;
  const [top, out] = [0.1, 0.02];
  return [
    { surface: "metal", min: [-hw, 0, hd - out], max: [x - width / 2, top, hd] },
    { surface: "metal", min: [x + width / 2, 0, hd - out], max: [hw, top, hd] },
    { surface: "metal", min: [-hw, 0, -hd], max: [hw, top, -hd + out] },
    { surface: "metal", min: [-hw, 0, -hd], max: [-hw + out, top, hd] },
    { surface: "metal", min: [hw - out, 0, -hd], max: [hw, top, hd] },
  ];
}

export interface ShellPart {
  surface: string;
  geometry: BufferGeometry;
}

/** The whole room without its furniture, one geometry per surface. */
export function buildShell(plan: InteriorPlan): ShellPart[] {
  const [hw, hd] = [plan.width / 2, plan.depth / 2];
  const groups = new Map<string, BufferGeometry[]>();
  const add = (surface: string, geometry: BufferGeometry) => groups.set(surface, [...(groups.get(surface) ?? []), geometry]);
  for (const slab of [...WALLS.flatMap((w) => wallSlabs(plan, w)), ...joinery(plan), ...skirting(plan), ...plan.slabs]) add(slab.surface, slabGeometry(slab));
  add(plan.walls.floor, floorGeometry(-hw, hw, -hd, hd, 0));
  add(plan.walls.ceiling, floorGeometry(-hw, hw, -hd, hd, plan.height, false));
  plan.floors.forEach((f, i) => add(f.surface, floorGeometry(f.minX, f.maxX, f.minZ, f.maxZ, 0.004 + i * 0.002)));
  return [...groups].map(([surface, list]) => {
    const geometry = mergeGeometries(list);
    list.forEach((g) => g.dispose());
    return { surface, geometry };
  });
}

export interface Paint {
  material: Material;
  /** The material's own copies of the file's maps, to be disposed with it. */
  textures: readonly Texture[];
}

/** Paints a surface; the images of its maps belong to the office's file. */
export function surfaceMaterial(style: SurfaceStyle, scene: Object3D): Paint {
  if (style.glow) return { material: new MeshBasicMaterial({ color: new Color(style.color).multiplyScalar(style.glow), toneMapped: false }), textures: [] };
  const material = new MeshStandardMaterial({ color: style.color, roughness: style.roughness ?? 0.85, metalness: style.metalness ?? 0 });
  if (style.opacity !== undefined) {
    material.transparent = true;
    material.opacity = style.opacity;
    material.depthWrite = false;
  }
  if (style.map) {
    const node = scene.getObjectByName(`surface:${style.map}`) ?? scene.getObjectByName(`surface${style.map}`);
    if (!node) throw new Error(`office file: missing surface ${style.map}`);
    const source = (node as Mesh).material as MeshStandardMaterial;
    const repeat = 1 / (style.repeat ?? 1);
    const own = (texture: MeshStandardMaterial["map"]) => {
      if (!texture) return null;
      const copy = texture.clone(); // shares the image; only the repeat is its own
      copy.repeat.set(repeat, repeat);
      return copy;
    };
    material.map = style.reliefOnly ? null : own(source.map);
    material.normalMap = own(source.normalMap);
  }
  return { material, textures: [material.map, material.normalMap].filter((texture) => texture !== null) };
}

/** Soft dark patches under everything that stands on the floor: they ground the furniture without ambient occlusion. */
export function buildGrounding(plan: InteriorPlan): BufferGeometry {
  const spread = 0.28;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const patch = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const base = positions.length / 3;
    const inset = Math.min(0.12, (maxX - minX) / 3, (maxZ - minZ) / 3);
    const ring = (grow: number, alpha: number) => {
      for (const [x, z] of [[minX - grow, minZ - grow], [maxX + grow, minZ - grow], [maxX + grow, maxZ + grow], [minX - grow, maxZ + grow]] as const) {
        positions.push(x, 0.02, z);
        colors.push(0, 0, 0, alpha);
      }
    };
    ring(-inset, 0.5);
    ring(spread, 0);
    indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      indices.push(base + i, base + j, base + 4 + i, base + j, base + 4 + j, base + 4 + i);
    }
  };
  for (const solid of roomSolids(plan)) {
    if ("rect" in solid) patch(solid.rect.minX, solid.rect.maxX, solid.rect.minZ, solid.rect.maxZ);
    else patch(solid.x - solid.radius * 0.8, solid.x + solid.radius * 0.8, solid.z - solid.radius * 0.8, solid.z + solid.radius * 0.8);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 4));
  geometry.setIndex(indices);
  return geometry;
}
