import { WORLD_MAP_EXTENT } from "@/features/world/config/mapStyle";
import type { Route } from "../route/route";
import { EDUCATION_COLOR, ROUTE_COLOR } from "../store";
import type { PlanImage } from "./planImage";

export interface MiniMapPoi {
  x: number;
  z: number;
  color: string;
  icon: CanvasImageSource | null;
}
export interface MiniMapFrame {
  /** CSS pixels, and device pixels per CSS pixel. */
  width: number;
  height: number;
  ratio: number;
  x: number;
  z: number;
  /** Heading of the player, radians, 0 = south. */
  yaw: number;
  /** CSS pixels per metre. */
  scale: number;
  headingUp: boolean;
  north: string;
  plan: PlanImage | null;
  route: Route | null;
  passed: number;
  target: { x: number; z: number; /** A learning destination has a marker of its own. */ education?: boolean } | null;
  pois: readonly MiniMapPoi[];
  /** The player's own cars. */
  cars: readonly { x: number; z: number }[];
}

const MARGIN = 11;

/** Clockwise turn of the player's arrow on a map with north up, radians. */
const arrowTurn = (yaw: number) => Math.PI - yaw;

/** Where the player stands on the mini-map: lower when the map turns, to see more of the way ahead. */
export const anchorOf = ({ width, height, headingUp }: Pick<MiniMapFrame, "width" | "height" | "headingUp">) => ({ left: width / 2, top: height * (headingUp ? 0.66 : 0.5) });

/** World point to CSS pixels of the mini-map. */
export function toMiniMap(f: Pick<MiniMapFrame, "width" | "height" | "headingUp" | "x" | "z" | "yaw" | "scale">, x: number, z: number) {
  const turn = f.headingUp ? -arrowTurn(f.yaw) : 0;
  const [dx, dz] = [(x - f.x) * f.scale, (z - f.z) * f.scale];
  const { left, top } = anchorOf(f);
  return { left: left + dx * Math.cos(turn) - dz * Math.sin(turn), top: top + dx * Math.sin(turn) + dz * Math.cos(turn) };
}

/** Keeps a point that lies outside on the edge, in its direction from the player. */
export function clampToEdge(f: Pick<MiniMapFrame, "width" | "height" | "headingUp">, p: { left: number; top: number }, margin = MARGIN) {
  const a = anchorOf(f);
  const [dx, dy] = [p.left - a.left, p.top - a.top];
  const reach = (d: number, low: number, high: number) => (d > 0 ? high / d : d < 0 ? low / d : Infinity);
  const k = Math.min(1, reach(dx, margin - a.left, f.width - margin - a.left), reach(dy, margin - a.top, f.height - margin - a.top));
  return { left: a.left + dx * k, top: a.top + dy * k, outside: k < 1 };
}

function strokeRoute(ctx: CanvasRenderingContext2D, f: MiniMapFrame, route: Route): void {
  const reach = Math.hypot(f.width, f.height) / f.scale + 20;
  const near = ([x, z]: readonly [number, number]) => Math.abs(x - f.x) < reach && Math.abs(z - f.z) < reach;
  const path = (from: number, to: number) => {
    ctx.beginPath();
    let pen = false;
    for (let i = 1; i < route.points.length; i += 1) {
      const [s0, s1] = [route.along[i - 1]!, route.along[i]!];
      const [a, b] = [route.points[i - 1]!, route.points[i]!];
      if (s1 <= from || s0 >= to || (!near(a) && !near(b) && s1 - s0 < reach)) {
        pen = false;
        continue;
      }
      const at = (s: number) => {
        const t = s1 > s0 ? Math.max(0, Math.min(1, (s - s0) / (s1 - s0))) : 0;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as const;
      };
      if (!pen) ctx.moveTo(...at(from));
      ctx.lineTo(...at(to));
      pen = true;
    }
  };
  ctx.lineJoin = ctx.lineCap = "round";
  const stroke = (color: string, pixels: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = pixels / f.scale;
    ctx.stroke();
  };
  path(Math.max(0, f.passed - 60), f.passed);
  stroke("rgb(138 147 168 / 0.55)", 3);
  path(f.passed, route.length);
  stroke("#0b1020", 7);
  stroke(ROUTE_COLOR, 4.5);
}

/** A small car seen from its front, on a violet disc. */
function drawCar(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.beginPath();
  ctx.arc(x, y, 7.5, 0, Math.PI * 2);
  ctx.fillStyle = "#8b5cf6";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  // Roof, body and two wheels.
  ctx.moveTo(x - 2.4, y - 3.4);
  ctx.lineTo(x + 2.4, y - 3.4);
  ctx.lineTo(x + 3.4, y - 0.4);
  ctx.lineTo(x + 4.2, y + 0.4);
  ctx.lineTo(x + 4.2, y + 2.4);
  ctx.lineTo(x - 4.2, y + 2.4);
  ctx.lineTo(x - 4.2, y + 0.4);
  ctx.lineTo(x - 3.4, y - 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 3.8, y + 2.2, 1.7, 1.6);
  ctx.fillRect(x + 2.1, y + 2.2, 1.7, 1.6);
}

/** A graduation cap on a cyan disc with a light ring: the largest marker, so that a new player finds it. */
function drawEducation(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = EDUCATION_COLOR;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.fillStyle = "#0b1020";
  // The board, the head under it and the tassel.
  ctx.beginPath();
  ctx.moveTo(x, y - 5);
  ctx.lineTo(x + 7, y - 1.6);
  ctx.lineTo(x, y + 1.8);
  ctx.lineTo(x - 7, y - 1.6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 0.9);
  ctx.lineTo(x, y + 2.9);
  ctx.lineTo(x + 4, y + 0.9);
  ctx.lineTo(x + 4, y + 3.6);
  ctx.quadraticCurveTo(x, y + 6.4, x - 4, y + 3.6);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x + 5.4, y - 1.4, 1.1, 5);
}

/** One picture of the mini-map. Everything heavy (the plan) is ready; this only places it. */
export function drawMiniMap(ctx: CanvasRenderingContext2D, f: MiniMapFrame): void {
  const { ratio } = f;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = "#0d1626";
  ctx.fillRect(0, 0, f.width, f.height);

  const turn = f.headingUp ? -arrowTurn(f.yaw) : 0;
  const { left, top } = anchorOf(f);
  ctx.save();
  ctx.translate(left, top);
  ctx.rotate(turn);
  ctx.scale(f.scale, f.scale);
  ctx.translate(-f.x, -f.z);
  if (f.plan) {
    // Only the part that can be seen.
    const reach = Math.hypot(f.width, f.height) / f.scale;
    const clamp = (v: number) => Math.max(-WORLD_MAP_EXTENT, Math.min(WORLD_MAP_EXTENT, v));
    const [x0, x1, z0, z1] = [clamp(f.x - reach), clamp(f.x + reach), clamp(f.z - reach), clamp(f.z + reach)];
    const s = f.plan.scale;
    if (x1 > x0 && z1 > z0) ctx.drawImage(f.plan.canvas, (x0 + WORLD_MAP_EXTENT) * s, (z0 + WORLD_MAP_EXTENT) * s, (x1 - x0) * s, (z1 - z0) * s, x0, z0, x1 - x0, z1 - z0);
  }
  if (f.route) strokeRoute(ctx, f, f.route);
  ctx.restore();

  for (const poi of f.pois) {
    const p = toMiniMap(f, poi.x, poi.z);
    if (p.left < -12 || p.top < -12 || p.left > f.width + 12 || p.top > f.height + 12) continue;
    ctx.beginPath();
    ctx.arc(p.left, p.top, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1020";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = poi.color;
    ctx.stroke();
    if (poi.icon) ctx.drawImage(poi.icon, p.left - 5.5, p.top - 5.5, 11, 11);
  }
  for (const car of f.cars) {
    const p = toMiniMap(f, car.x, car.z);
    if (p.left < -10 || p.top < -10 || p.left > f.width + 10 || p.top > f.height + 10) continue;
    drawCar(ctx, p.left, p.top);
  }
  if (f.target?.education) {
    const p = clampToEdge(f, toMiniMap(f, f.target.x, f.target.z), 14);
    drawEducation(ctx, p.left, p.top);
  } else if (f.target) {
    const p = clampToEdge(f, toMiniMap(f, f.target.x, f.target.z));
    ctx.beginPath();
    ctx.arc(p.left, p.top, p.outside ? 6 : 7.5, 0, Math.PI * 2);
    ctx.fillStyle = ROUTE_COLOR;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#0b1020";
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.left, p.top, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1020";
    ctx.fill();
  }

  // The player: an arrow with a light edge, the same as on the full map.
  ctx.save();
  ctx.translate(left, top);
  ctx.rotate(arrowTurn(f.yaw) + turn);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7.5, 8.5);
  ctx.lineTo(0, 4.5);
  ctx.lineTo(-7.5, 8.5);
  ctx.closePath();
  ctx.fillStyle = "#3d8bff";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  ctx.restore();

  const far = 4 * WORLD_MAP_EXTENT;
  const n = clampToEdge(f, toMiniMap(f, f.x, f.z - far), 12);
  ctx.font = "700 11px 'IBM Plex Sans Variable', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#0b1020";
  ctx.strokeText(f.north, n.left, n.top);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(f.north, n.left, n.top);
}
