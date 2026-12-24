import { MAP_EXTENT, WORLD_MAP_EXTENT } from "../config/mapStyle";

/** What the map shows: the world point in the middle and the pixels per metre. */
export interface MapView {
  x: number;
  z: number;
  scale: number;
}
export interface MapSize {
  width: number;
  height: number;
}

export const MAX_ZOOM = 32;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** The scale at which the whole world fits, and the one at which the old city does. */
export const fitScale = ({ width, height }: MapSize) => Math.max(Math.min(width, height), 1) / (WORLD_MAP_EXTENT * 2);
export const cityScale = (size: MapSize) => (fitScale(size) * WORLD_MAP_EXTENT) / MAP_EXTENT;

/** Keeps the zoom within its limits and the city on the screen. */
export function clampView(view: MapView, size: MapSize): MapView {
  const fit = fitScale(size);
  const scale = clamp(view.scale, fit, fit * MAX_ZOOM);
  const reach = (pixels: number) => Math.max(0, WORLD_MAP_EXTENT - pixels / (2 * scale));
  const [rx, rz] = [reach(size.width), reach(size.height)];
  return { scale, x: clamp(view.x, -rx, rx), z: clamp(view.z, -rz, rz) };
}

/** World point → pixels from the map's top-left corner. */
export const project = (view: MapView, size: MapSize, x: number, z: number) => ({
  left: size.width / 2 + (x - view.x) * view.scale,
  top: size.height / 2 + (z - view.z) * view.scale,
});

/** Zooms around a pixel: the place under the pointer stays under it. */
export function zoomAt(view: MapView, size: MapSize, factor: number, left = size.width / 2, top = size.height / 2): MapView {
  const { scale } = clampView({ ...view, scale: view.scale * factor }, size);
  const move = 1 / view.scale - 1 / scale;
  return clampView({ scale, x: view.x + (left - size.width / 2) * move, z: view.z + (top - size.height / 2) * move }, size);
}

export const panBy = (view: MapView, size: MapSize, dx: number, dy: number): MapView =>
  clampView({ ...view, x: view.x - dx / view.scale, z: view.z - dy / view.scale }, size);

/** Clockwise turn of an arrow that points up, for a heading of 0 = south (+Z) and π / 2 = east (+X). */
export const arrowDegrees = (yaw: number) => 180 - (yaw * 180) / Math.PI;

export type LabelSide = "below" | "above";
interface LabelRequest {
  id: string;
  left: number;
  top: number;
  text: string;
}
const LABEL = { charWidth: 7.2, padding: 14, height: 22, offset: 32, marker: 18 };

/**
 * Which marker names fit without covering another name, a marker or the player: under the marker, else above it, else
 * none (it then shows on hover). Earlier labels have the first choice. Widths are estimates, so nothing is measured.
 */
export function placeLabels(labels: readonly LabelRequest[], obstacles: readonly { left: number; top: number }[]): Map<string, LabelSide> {
  const taken = [...labels, ...obstacles].map((p) => ({ owner: "id" in p ? p.id : null, left: p.left, top: p.top, halfWidth: LABEL.marker, halfHeight: LABEL.marker }));
  const placed = new Map<string, LabelSide>();
  for (const { id, left, top, text } of labels) {
    const halfWidth = (text.length * LABEL.charWidth + LABEL.padding) / 2;
    const halfHeight = LABEL.height / 2;
    for (const side of ["below", "above"] as const) {
      const y = top + (side === "below" ? LABEL.offset : -LABEL.offset);
      const free = taken.every((b) => b.owner === id || Math.abs(b.left - left) >= b.halfWidth + halfWidth || Math.abs(b.top - y) >= b.halfHeight + halfHeight);
      if (!free) continue;
      placed.set(id, side);
      taken.push({ owner: null, left, top: y, halfWidth, halfHeight });
      break;
    }
  }
  return placed;
}
