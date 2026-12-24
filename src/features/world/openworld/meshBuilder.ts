import { BufferAttribute, BufferGeometry } from "three";

export type Vec = readonly [number, number, number];

/** Collects quads and boxes of one surface. UVs are metres, as the shared surface maps expect. */
export class MeshBuilder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly uv: number[] = [];
  /** Per vertex: metres until another surface begins. Fragments below zero are cut away (cutMaterial.ts). */
  private readonly room: number[] = [];
  private readonly index: number[] = [];

  /** Corners counter-clockwise as seen from the front. Flat ground takes its UVs from the world, walls from `uv`. */
  quad(corners: readonly [Vec, Vec, Vec, Vec], normal: Vec, room: readonly number[] = [1, 1, 1, 1], uv?: readonly (readonly [number, number])[]): void {
    const first = this.position.length / 3;
    corners.forEach((c, i) => {
      this.position.push(...c);
      this.normal.push(...normal);
      this.uv.push(...(uv?.[i] ?? [c[0], c[2]]));
      this.room.push(room[i]!);
    });
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  /** A square bar from a to b; `width` across, `height` along the up side. */
  beam(a: Vec, b: Vec, width: number, height = width): void {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const;
    const length = Math.hypot(...d) || 1;
    const along: Vec = [d[0] / length, d[1] / length, d[2] / length];
    const flat = Math.hypot(along[0], along[2]);
    // Sideways is level; a bar that stands upright takes the x axis.
    const side: Vec = flat < 1e-4 ? [1, 0, 0] : [-along[2] / flat, 0, along[0] / flat];
    const up: Vec = [along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0]];
    const corner = (end: Vec, s: number, u: number): Vec => [0, 1, 2].map((i) => end[i]! + (side[i]! * s * width) / 2 + (up[i]! * u * height) / 2) as unknown as Vec;
    const face = (n: Vec, sign: number, points: readonly [Vec, Vec, Vec, Vec], w: number, l: number) =>
      this.quad(points, [n[0] * sign, n[1] * sign, n[2] * sign], undefined, [[0, 0], [l, 0], [l, w], [0, w]]);
    for (const sign of [1, -1]) {
      face(side, sign, [corner(a, sign, -sign), corner(a, sign, sign), corner(b, sign, sign), corner(b, sign, -sign)], height, length);
      face(up, sign, [corner(a, sign, sign), corner(a, -sign, sign), corner(b, -sign, sign), corner(b, sign, sign)], width, length);
    }
    face(along, 1, [corner(b, -1, -1), corner(b, 1, -1), corner(b, 1, 1), corner(b, -1, 1)], height, width);
    face(along, -1, [corner(a, 1, -1), corner(a, -1, -1), corner(a, -1, 1), corner(a, 1, 1)], height, width);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(this.position), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    geometry.setAttribute("room", new BufferAttribute(new Float32Array(this.room), 1));
    geometry.setIndex(this.index);
    geometry.computeBoundingSphere();
    return geometry;
  }
}
