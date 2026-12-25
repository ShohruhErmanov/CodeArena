import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, LineBasicMaterial, LineSegments, type Vector3 } from "three";
import type { Lane } from "../network/network";
import { forward, right } from "../network/path";
import type { Traffic } from "../runtime";
import { reachOf } from "../simulation/vehicle";
import { useTrafficDebug } from "./debugStore";

const HEIGHT = 0.35;
const REACH = 130;
const LIVE_LINES = 6000;
const COLORS = {
  middle: [0.2, 0.75, 1], edge: [0.25, 0.3, 0.45], turn: [0.85, 0.5, 1], arc: [0.3, 1, 0.8], stop: [1, 1, 1], crossing: [1, 0.85, 0.3], zone: [0.5, 0.5, 0.55],
  red: [1, 0.15, 0.1], yellow: [1, 0.75, 0.1], green: [0.1, 1, 0.45], route: [0.1, 1, 0.45], body: [1, 1, 1], ahead: [1, 0.45, 0.1], permit: [1, 0.2, 0.9],
} as const satisfies Record<string, readonly [number, number, number]>;

class Lines {
  readonly mesh: LineSegments;
  private readonly points: Float32Array;
  private readonly colours: Float32Array;
  private used = 0;
  constructor(private readonly most: number) {
    this.points = new Float32Array(most * 6);
    this.colours = new Float32Array(most * 6);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(this.points, 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute("color", new BufferAttribute(this.colours, 3).setUsage(DynamicDrawUsage));
    this.mesh = new LineSegments(geometry, new LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.85, toneMapped: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 900;
  }
  begin() {
    this.used = 0;
  }
  line(ax: number, az: number, bx: number, bz: number, y: number, c: readonly [number, number, number]) {
    if (this.used >= this.most) return;
    this.points.set([ax, y, az, bx, y, bz], this.used * 6);
    this.colours.set([...c, ...c], this.used * 6);
    this.used += 1;
  }
  end() {
    const { geometry } = this.mesh;
    geometry.setDrawRange(0, this.used * 2);
    geometry.attributes.position!.needsUpdate = true;
    geometry.attributes.color!.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as LineBasicMaterial).dispose();
  }
}

type Ground = (x: number, z: number) => number;

function drawLane(lines: Lines, lane: Lane, ground: Ground): void {
  const step = lane.kind === "road" ? 4 : 1.5;
  const colour = lane.kind === "road" ? COLORS.middle : lane.kind === "arc" ? COLORS.arc : COLORS.turn;
  let a = lane.path.pose(0);
  for (let s = step; s < lane.path.length + step; s += step) {
    const b = lane.path.pose(Math.min(s, lane.path.length));
    const y = ground(a.x, a.z) + HEIGHT;
    lines.line(a.x, a.z, b.x, b.z, y, colour);
    if (lane.kind === "road") {
      const [rx, rz] = right(a.yaw);
      const [sx, sz] = right(b.yaw);
      for (const side of [-lane.room.left, lane.room.right]) lines.line(a.x + rx * side, a.z + rz * side, b.x + sx * side, b.z + sz * side, y, COLORS.edge);
      // An arrow head now and then shows which way it goes.
      if (Math.round(s / step) % 5 === 0) for (const side of [-0.6, 0.6]) lines.line(b.x, b.z, b.x - Math.sin(b.yaw) * 1.4 + sx * side, b.z - Math.cos(b.yaw) * 1.4 + sz * side, y, colour);
    }
    a = b;
  }
}

function drawPlan(lines: Lines, traffic: Traffic, camera: Vector3, ground: Ground): void {
  const { network, simulation } = traffic;
  const near = (x: number, z: number, more = 0) => Math.hypot(x - camera.x, z - camera.z) < REACH + more;
  for (const lane of network.lanes.values()) {
    const middle = lane.path.pose(lane.path.length / 2);
    if (near(middle.x, middle.z, lane.path.length / 2)) drawLane(lines, lane, ground);
  }
  for (const j of network.junctions.values()) {
    if (!near(j.x, j.z)) continue;
    const y = ground(j.x, j.z) + HEIGHT;
    for (let i = 0; i < 24; i += 1) {
      const [a, b] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12];
      lines.line(j.x + Math.sin(a) * j.radius, j.z + Math.cos(a) * j.radius, j.x + Math.sin(b) * j.radius, j.z + Math.cos(b) * j.radius, y, COLORS.zone);
    }
    for (const arm of j.arms) {
      if (!arm.arrives) continue;
      const light = simulation.signals.lightAt(arm.id);
      const colour = light === null ? COLORS.stop : light === "RED" ? COLORS.red : light === "GREEN" || light === "GREEN_FLASHING" ? COLORS.green : COLORS.yellow;
      const [rx, rz] = right(arm.pose.yaw);
      const { x, z } = arm.pose;
      for (const lift of [0, 0.12, 0.24]) lines.line(x, z, x - rx * arm.half, z - rz * arm.half, ground(x, z) + HEIGHT + lift, colour);
    }
  }
  for (const c of network.crossings) {
    if (!near(c.x, c.z)) continue;
    const y = ground(c.x, c.z) + HEIGHT;
    const walk = simulation.signals.walkAt(c);
    const colour = walk === null ? COLORS.crossing : walk.may ? COLORS.green : COLORS.red;
    for (const side of [-c.depth, c.depth]) lines.line(c.x - c.ux * c.half - c.uz * side, c.z - c.uz * c.half + c.ux * side, c.x + c.ux * c.half - c.uz * side, c.z + c.uz * c.half + c.ux * side, y, colour);
  }
}

function drawVehicles(lines: Lines, traffic: Traffic, ground: Ground): void {
  for (const v of traffic.simulation.vehicles) {
    const { x, z, yaw } = v.pose;
    const y = ground(x, z) + 1;
    const [fx, fz] = forward(yaw);
    const [rx, rz] = right(yaw);
    const { front, rear } = reachOf(v.shape);
    const half = v.shape.width / 2;
    const corner = (along: number, across: number) => [x + fx * along + rx * across, z + fz * along + rz * across] as const;
    const corners = [corner(front, -half), corner(front, half), corner(-rear, half), corner(-rear, -half)];
    corners.forEach((c, i) => {
      const next = corners[(i + 1) % 4]!;
      lines.line(c[0], c[1], next[0], next[1], y, v.permits.length > 0 ? COLORS.permit : COLORS.body);
    });
    // How far ahead this driver looks for a place to stop.
    const stop = corner(front + 2 + (v.speed * v.speed) / 5, 0);
    const nose = corner(front, 0);
    lines.line(nose[0], nose[1], stop[0], stop[1], y, COLORS.ahead);
    let from = v.lane.path.pose(v.s);
    for (const [i, lane] of [v.lane, ...v.route.slice(0, 5)].entries()) {
      for (let s = i === 0 ? v.s : 0; s < lane.path.length; s += 5) {
        const to = lane.path.pose(Math.min(lane.path.length, s + 5));
        lines.line(from.x, from.z, to.x, to.z, ground(to.x, to.z) + 0.7, COLORS.route);
        from = to;
      }
    }
  }
}

function describe(traffic: Traffic, camera: Vector3): string {
  const { simulation, network } = traffic;
  const states = new Map<string, number>();
  for (const v of simulation.vehicles) states.set(v.state, (states.get(v.state) ?? 0) + 1);
  const junction = [...network.junctions.values()].reduce((a, b) => (Math.hypot(a.x - camera.x, a.z - camera.z) < Math.hypot(b.x - camera.x, b.z - camera.z) ? a : b));
  const queue = (arm: string) => simulation.vehicles.filter((v) => v.lane.id === arm && v.speed < 0.5).length;
  const near = [...simulation.vehicles].sort((a, b) => Math.hypot(a.pose.x - camera.x, a.pose.z - camera.z) - Math.hypot(b.pose.x - camera.x, b.pose.z - camera.z)).slice(0, 5);
  return [
    `vehicles ${simulation.vehicles.length}/${simulation.options.count} · steps ${traffic.cost.toFixed(2)} ms/frame`,
    [...states].map(([s, n]) => `${s} ${n}`).join(" · "),
    "",
    `junction ${junction.id} (${junction.shape}) · permits ${(simulation.permits.get(junction.id) ?? []).map((p) => `#${p.vehicle.id}${p.entered ? "*" : ""}`).join(" ") || "none"}`,
    ...junction.arms.map((a) => {
      const c = simulation.signals.controllerAt(a.id);
      return `  ${a.id.split("/")[1]} ${c ? `${c.controller.light(c.group)} ${Math.ceil(c.controller.secondsLeft(c.group) ?? 0)}s` : "no light"} · queue ${a.arrives ? queue(a.arrives) : "-"}`;
    }),
    "",
    ...near.map((v) => `#${v.id} ${v.shape.id} ${v.state}${v.hold ? ` (${v.hold})` : ""} ${(v.speed * 3.6).toFixed(0)} km/h · ${v.leader ? `behind #${v.leader.id} ${v.leader.gap.toFixed(1)} m` : "free"} · ${v.lane.id}`),
  ].join("\n");
}

/** The road graph, the junctions and what every driver is up to, drawn over the city. F8. */
export default function TrafficDebug({ traffic }: { traffic: Traffic }) {
  const on = useTrafficDebug((s) => s.on);
  useEffect(() => {
    const toggle = (e: KeyboardEvent) => {
      if (e.code !== "F8") return;
      e.preventDefault();
      useTrafficDebug.setState((s) => ({ on: !s.on }));
    };
    window.addEventListener("keydown", toggle);
    return () => window.removeEventListener("keydown", toggle);
  }, []);
  return on ? <Overlay traffic={traffic} /> : null;
}

function Overlay({ traffic }: { traffic: Traffic }) {
  const scene = useThree((s) => s.scene);
  const text = useRef<HTMLPreElement>(null);
  const [size] = useState({ plan: 24000 });
  const lines = useMemo(() => ({ plan: new Lines(size.plan), live: new Lines(LIVE_LINES) }), [size]);
  const since = useRef(1);
  useEffect(() => {
    scene.add(lines.plan.mesh, lines.live.mesh);
    return () => {
      lines.plan.dispose();
      lines.live.dispose();
    };
  }, [scene, lines]);
  useFrame(({ camera }, delta) => {
    const ground: Ground = (x, z) => traffic.groundAt(x, z);
    lines.live.begin();
    drawVehicles(lines.live, traffic, ground);
    lines.live.end();
    since.current += delta;
    if (since.current < 0.4) return;
    since.current = 0;
    lines.plan.begin();
    drawPlan(lines.plan, traffic, camera.position, ground);
    lines.plan.end();
    if (text.current) text.current.textContent = describe(traffic, camera.position);
  });
  return (
    <Html calculatePosition={() => [0, 0]} zIndexRange={[60, 50]} style={{ pointerEvents: "none" }}>
      <pre ref={text} className="absolute top-20 left-3 w-max max-w-[46rem] rounded-lg bg-black/75 p-3 font-mono text-[11px] leading-snug text-white" />
    </Html>
  );
}
