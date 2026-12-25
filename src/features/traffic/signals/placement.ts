import { resolveCircle, type CollisionWorld } from "@/features/character/physics/collision";
import { surfaceAt } from "@/features/world/config/streets";
import { CITY_PROPS } from "@/features/world/config/worldLayout";
import { openLayout } from "@/features/world/openworld/layout";
import { inOldCity, openGroundAt, surfaceKindAt } from "@/features/world/openworld/terrain";
import type { Arm, Crossing, Junction, RoadNetwork } from "../network/network";
import { forward, right } from "../network/path";

/** One post of traffic-signals.glb. `yaw` is where its face looks (0 = +Z). */
export interface SignalPost {
  piece: "Signal_Post" | "Signal_Mast" | "Walk_Post" | "Sign_Yield" | "Sign_No_Entry" | "Sign_One_Way";
  x: number;
  z: number;
  yaw: number;
  /** Whose light it shows: an arm for drivers, a crossing for people. Signs show none. */
  arm: string | null;
  crossing: Crossing | null;
}

/** Metres between the kerb and a post. */
const FROM_KERB = 0.5;
/** Lights of the first version of the city: the new ones stand exactly there, where the solids already are. */
const SAME = 2.5;

const at = (x: number, z: number, [fx, fz]: readonly [number, number], along: number, [rx, rz]: readonly [number, number], across: number) => ({ x: x + fx * along + rx * across, z: z + fz * along + rz * across });

const solids: CollisionWorld = { colliders: [], walkables: [], bounds: { minX: -1e4, maxX: 1e4, minZ: -1e4, maxZ: 1e4 } };

function isFree(x: number, z: number): boolean {
  if ((inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z)) === "road") return false;
  return !resolveCircle({ ...solids, colliders: openLayout().colliders }, x, z, 0.12, openGroundAt(x, z), 0.35).collided;
}

const AROUND = Array.from({ length: 12 }, (_, i) => [Math.sin((i * Math.PI) / 6), Math.cos((i * Math.PI) / 6)] as const);
/** The nearest free spot in one of the given directions, or else anywhere near: roads bend, and trees stand about. */
function settle<P extends { x: number; z: number }>(post: P, ...ways: readonly (readonly [number, number])[]): P {
  for (const directions of [ways, AROUND]) {
    for (let d = 0; d <= 9; d += 0.35) for (const [dx, dz] of directions) if (isFree(post.x + dx * d, post.z + dz * d)) return { ...post, x: post.x + dx * d, z: post.z + dz * d };
  }
  return post;
}

function lightsOf(junction: Junction, known: readonly { x: number; z: number }[]): SignalPost[] {
  const posts: SignalPost[] = [];
  for (const arm of junction.arms) {
    if (!arm.arrives) continue;
    const { x, z, yaw } = arm.pose;
    const [out, side] = [forward(yaw), right(yaw)];
    // Drivers come towards the junction: their right is the left of the arm.
    const own = at(x, z, out, 0, side, -(arm.half + FROM_KERB));
    const there = known.find((k) => Math.hypot(k.x - own.x, k.z - own.z) < SAME);
    posts.push({ piece: "Signal_Post", x: there?.x ?? own.x, z: there?.z ?? own.z, yaw, arm: arm.id, crossing: null });
    if (junction.shape === "ring") {
      // The entrances to the plaza have a second light on the island side.
      const left = known.find((k) => Math.hypot(k.x - x - side[0] * (arm.half + FROM_KERB), k.z - z - side[1] * (arm.half + FROM_KERB)) < SAME);
      if (left) posts.push({ piece: "Signal_Post", x: left.x, z: left.z, yaw, arm: arm.id, crossing: null });
      continue;
    }
    const opposite = junction.arms.find((a) => a !== arm && Math.cos(a.pose.yaw - yaw) < -0.8);
    if (opposite) {
      // Behind the junction on the driver's right, with the light above the lane.
      const o = opposite.pose;
      const post = at(o.x, o.z, forward(o.yaw), 0, right(o.yaw), opposite.half + FROM_KERB);
      posts.push({ piece: "Signal_Mast", ...settle(post, forward(o.yaw), right(o.yaw)), yaw, arm: arm.id, crossing: null });
    } else {
      // The stem of a T: straight ahead on the far pavement.
      const across = Math.max(...junction.arms.filter((a) => a !== arm).map((a) => a.half));
      const middle = at(junction.x, junction.z, out, -(across + FROM_KERB), side, 0);
      posts.push({ piece: "Signal_Post", ...settle(middle, [-out[0], -out[1]]), yaw, arm: arm.id, crossing: null });
    }
  }
  return posts;
}

function walkLightsOf(crossing: Crossing, junction: Junction): SignalPost[] {
  const [u, side] = [[crossing.ux, crossing.uz] as const, [-crossing.uz, crossing.ux] as const];
  const inward = side[0] * (junction.x - crossing.x) + side[1] * (junction.z - crossing.z) > 0 ? 1 : -1;
  return [-1, 1].map((end) => ({
    piece: "Walk_Post",
    ...settle(at(crossing.x, crossing.z, u, end * (crossing.half + FROM_KERB), side, inward * (crossing.depth + 0.4)), [u[0] * end, u[1] * end], [side[0] * inward, side[1] * inward]),
    // It is read from the other side of the road.
    yaw: Math.atan2(-u[0] * end, -u[1] * end),
    arm: null,
    crossing,
  }));
}

function signsOf(network: RoadNetwork, junction: Junction, arm: Arm): SignalPost[] {
  const { x, z, yaw } = arm.pose;
  const [out, side] = [forward(yaw), right(yaw)];
  const signs: SignalPost[] = [];
  const sign = (piece: SignalPost["piece"], across: number, face: number) => signs.push({ piece, ...at(x, z, out, 0, side, across * (arm.half + FROM_KERB)), yaw: face, arm: null, crossing: null });
  if (arm.arrives) {
    const turns = network.lanes.get(arm.arrives)!.next.map((id) => network.lanes.get(id)!);
    // Where even the way to the right has to wait for somebody, the whole arm gives way.
    const right = turns.find((t) => t.turn === "right") ?? turns.find((t) => t.turn === "straight") ?? turns[0]!;
    if (right.yieldsTo.size > 0) sign("Sign_Yield", -1, yaw);
  }
  if (junction.shape !== "bend" && arm.kind === "quarter") {
    if (!arm.leaves) sign("Sign_No_Entry", 1, yaw + Math.PI);
    else if (!arm.arrives) sign("Sign_One_Way", 1, yaw + Math.PI);
  }
  return signs;
}

/** Every light and sign of the city, from the same junctions that the traffic drives by. */
export function signalPosts(network: RoadNetwork): SignalPost[] {
  const known = [...CITY_PROPS, ...openLayout().props].filter((p) => p.piece === "Traffic_Light");
  const posts: SignalPost[] = [];
  for (const junction of network.junctions.values()) {
    if (junction.signals) {
      posts.push(...lightsOf(junction, known));
      for (const crossing of network.crossings) if (crossing.junction === junction.id && crossing.arm) posts.push(...walkLightsOf(crossing, junction));
    } else for (const arm of junction.arms) posts.push(...signsOf(network, junction, arm));
  }
  return posts;
}
