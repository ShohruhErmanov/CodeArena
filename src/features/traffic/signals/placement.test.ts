import { describe, expect, it } from "vitest";
import { buildOpenWorld, CITY_PROPS } from "@/features/world/config/worldLayout";
import { surfaceAt } from "@/features/world/config/streets";
import { openLayout } from "@/features/world/openworld/layout";
import { inOldCity, surfaceKindAt } from "@/features/world/openworld/terrain";
import { resolveCircle } from "@/features/character/physics/collision";
import { roadNetwork } from "../network/network";
import { signalPosts } from "./placement";

const net = roadNetwork();
const posts = signalPosts(net);
const count = (piece: string) => posts.filter((p) => p.piece === piece).length;

describe("lights and signs", () => {
  it("stand at every signalled junction, two for every line", () => {
    for (const j of net.junctions.values()) {
      if (!j.signals) continue;
      for (const arm of j.arms.filter((a) => a.arrives)) expect(posts.filter((p) => p.arm === arm.id).length, arm.id).toBe(2);
    }
    expect(count("Walk_Post")).toBe(net.crossings.filter((c) => c.arm && net.junctions.get(c.junction)!.signals).length * 2);
    expect(count("Sign_Yield")).toBeGreaterThan(15);
    expect(count("Sign_No_Entry") + count("Sign_One_Way")).toBeGreaterThan(3);
  });

  it("take the places of the old lamps, whose solids are there", () => {
    const old = [...CITY_PROPS, ...openLayout().props].filter((p) => p.piece === "Traffic_Light");
    const missing = old.filter((o) => !posts.some((p) => p.piece === "Signal_Post" && p.x === o.x && p.z === o.z && Math.cos(p.yaw - o.yaw) > 0.8));
    expect(missing).toEqual([]);
  });

  it("stand on the pavement and in nothing solid", () => {
    const world = buildOpenWorld(Infinity);
    const wrong = posts.flatMap((p) => {
      const kind = inOldCity(p.x, p.z) ? surfaceAt(p.x, p.z) : surfaceKindAt(p.x, p.z);
      const others = { ...world, colliders: world.colliders.filter((c) => c.kind !== "cylinder" || Math.hypot(c.x - p.x, c.z - p.z) > 0.01) };
      const solid = resolveCircle(others, p.x, p.z, 0.1, world.terrain!(p.x, p.z), 0.35).collided;
      return kind === "road" || solid ? [`${p.piece} ${p.x.toFixed(1)} ${p.z.toFixed(1)} ${kind} ${solid} ${p.arm ?? p.crossing?.id}`] : [];
    });
    expect(wrong).toEqual([]);
  });

  it("face the drivers and the people they are for", () => {
    for (const p of posts) {
      if (p.arm) {
        const arm = [...net.junctions.values()].flatMap((j) => j.arms).find((a) => a.id === p.arm)!;
        const lane = net.lanes.get(arm.arrives!)!.path;
        const from = lane.pose(lane.length - 12);
        const [dx, dz] = [from.x - p.x, from.z - p.z];
        expect((dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / Math.hypot(dx, dz), p.arm).toBeGreaterThan(0.8);
      }
      if (p.crossing) expect((p.crossing.x - p.x) * Math.sin(p.yaw) + (p.crossing.z - p.z) * Math.cos(p.yaw)).toBeGreaterThan(1);
    }
  });
});
