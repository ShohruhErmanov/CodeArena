import { BufferAttribute, BufferGeometry, CylinderGeometry } from "three";
import { headingOf } from "../route/steps";
import { samples } from "../graph/graph";
import type { Route } from "../route/route";

/** Metres between two rows of the ribbon, and how much of the way ahead is shown on the ground. */
const STEP = 2.5;
export const SHOWN = 170;
const HALF = { car: 0.75, walk: 0.32 } as const;
/** Above the paving, clear of its painted lines. */
const LIFT = 0.07;
/** One arrow of the pattern, metres. */
const ARROW = { car: 5, walk: 2.5 } as const;

/** The route as a strip that lies on the ground, on bridges on their deck. */
export function ribbonOf(route: Route, heightAt: (x: number, z: number) => number): BufferGeometry {
  const line = samples(route.points, STEP);
  const position = new Float32Array(line.length * 6);
  const uv = new Float32Array(line.length * 4);
  const index: number[] = [];
  line.forEach(([x, z], i) => {
    const heading = headingOf(line[i - 1] ?? [x, z], line[i + 1] ?? [x, z]);
    const [sx, sz] = [Math.cos(heading) * HALF[route.transport], -Math.sin(heading) * HALF[route.transport]];
    const y = heightAt(x, z) + LIFT;
    position.set([x + sx, y, z + sz, x - sx, y, z - sz], i * 6);
    const v = (route.length * i) / Math.max(1, line.length - 1) / ARROW[route.transport];
    uv.set([0, v, 1, v], i * 4);
    if (i > 0) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Shows only the stretch ahead of the player. */
export function showAhead(geometry: BufferGeometry, route: Route, passed: number): void {
  const rows = geometry.getAttribute("position").count / 2 - 1;
  const step = route.length / Math.max(1, rows);
  const from = Math.min(rows, Math.max(0, Math.ceil(passed / step)));
  geometry.setDrawRange(from * 6, Math.min(rows - from, Math.ceil(SHOWN / step)) * 6);
}

/** A column of light over the destination that thins out towards the top. */
export function beaconGeometry(): BufferGeometry {
  const geometry = new CylinderGeometry(0.7, 0.7, 36, 16, 1, true);
  geometry.translate(0, 18, 0);
  const position = geometry.getAttribute("position");
  const colors = new Float32Array(position.count * 4).fill(1);
  for (let i = 0; i < position.count; i += 1) colors[i * 4 + 3] = position.getY(i) > 18 ? 0 : 0.75;
  geometry.setAttribute("color", new BufferAttribute(colors, 4));
  return geometry;
}
