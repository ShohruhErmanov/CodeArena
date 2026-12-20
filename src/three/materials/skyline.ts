import { Mesh, type BufferGeometry, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { MaterialLibrary } from "./materialLibrary";
import { mergeModel } from "./mergedSurface";

export interface SkylinePart {
  id: string;
  node: Object3D;
  position: readonly [x: number, z: number];
}

export interface SkylineOptions {
  castShadow: boolean;
  /** True: hidden parts still cast, so the detailed model that replaces them need not. */
  hiddenCast: boolean;
}

/**
 * Many simple models in one mesh: one draw call, and single parts can be left out. The index holds
 * the visible parts first; the colour pass draws only those, the shadow pass may draw all of them.
 */
export class Skyline {
  readonly mesh: Mesh<BufferGeometry>;
  private readonly slices = new Map<string, Uint32Array>();
  private readonly hidden = new Set<string>();
  private readonly total: number;
  private drawn: number;

  constructor(parts: readonly SkylinePart[], library: MaterialLibrary, { castShadow, hiddenCast }: SkylineOptions) {
    let vertices = 0;
    const geometries = parts.map(({ id, node, position }) => {
      const { meshes } = mergeModel(node, library, { castShadow, untextured: true });
      const geometry = meshes[0]!.geometry.translate(position[0], 0, position[1]);
      const start = vertices;
      this.slices.set(id, Uint32Array.from(geometry.index!.array, (i) => i + start));
      vertices += geometry.getAttribute("position").count;
      return geometry;
    });
    const merged = mergeGeometries(geometries);
    if (!merged) throw new Error("could not merge the skyline");
    for (const geometry of geometries) geometry.dispose();
    this.total = this.drawn = merged.index!.count;
    this.mesh = new Mesh(merged, library.surface("plain"));
    this.mesh.name = "skyline";
    this.mesh.castShadow = castShadow;
    this.mesh.receiveShadow = true;
    this.mesh.onBeforeRender = () => merged.setDrawRange(0, this.drawn);
    this.mesh.onBeforeShadow = () => merged.setDrawRange(0, hiddenCast ? this.total : this.drawn);
  }

  setHidden(id: string, hide: boolean): void {
    if (this.hidden.has(id) === hide) return;
    if (hide) this.hidden.add(id);
    else this.hidden.delete(id);
    const index = this.mesh.geometry.index!;
    let at = 0;
    const write = (hiddenParts: boolean) => {
      for (const [part, slice] of this.slices) {
        if (this.hidden.has(part) !== hiddenParts) continue;
        index.array.set(slice, at);
        at += slice.length;
      }
    };
    write(false);
    this.drawn = at;
    write(true);
    index.needsUpdate = true;
  }

  /** Triangles drawn in the colour pass. */
  get triangles(): number {
    return this.drawn / 3;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
  }
}
