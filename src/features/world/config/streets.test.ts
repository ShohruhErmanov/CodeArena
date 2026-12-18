import { describe, expect, it } from "vitest";
import { resolveCircle } from "@/features/character/physics/collision";
import { SPAWN } from "@/features/character/runtime";
import { LOCATIONS } from "@/features/locations/registry/locations";
import { KIT, frontYaw, stackBuilding } from "./buildingStack";
import { DISTRICT_ORDER, DISTRICTS } from "./districts";
import { PROP_SOLIDS, streetColliders } from "./streetProps";
import { CROSSING_OFFSET, MARKET_SQUARE, pavingHeightAt, RING, STREETS, surfaceAt } from "./streets";
import { buildCollisionWorld, CITY_PROPS, cityBlocksFor } from "./worldLayout";

const PLAYER_RADIUS = 0.35;
const blocks = cityBlocksFor(Infinity);

describe("streets", () => {
  it("classifies the ring, avenues, pavements, the market square and grass", () => {
    expect(surfaceAt(0, RING.apron + 1)).toBe("road");
    expect(surfaceAt(22.5, 22.5)).toBe("walk");
    expect(surfaceAt(0, 60)).toBe("road");
    expect(surfaceAt(6, 60)).toBe("walk");
    expect(surfaceAt(0, (MARKET_SQUARE.minZ + MARKET_SQUARE.maxZ) / 2)).toBe("walk");
    expect(surfaceAt(26, 26)).toBeNull();
    expect(pavingHeightAt(60, -60)).toBeGreaterThan(0); // Tech plate
    expect(pavingHeightAt(26, 26)).toBe(0);
  });

  it("keeps every road and pavement out of the city blocks", () => {
    for (const block of blocks) {
      for (let x = block.x - block.width / 2; x <= block.x + block.width / 2; x += 0.5) {
        for (let z = block.z - block.depth / 2; z <= block.z + block.depth / 2; z += 0.5) {
          expect(surfaceAt(x, z), `paving inside the block at ${block.x.toFixed(0)}, ${block.z.toFixed(0)}`).toBeNull();
        }
      }
    }
  });

  it("connects every secondary street to paving at both ends", () => {
    for (const street of STREETS) {
      const [dx, dz] = [Math.sign(street.to[0] - street.from[0]), Math.sign(street.to[1] - street.from[1])];
      const before = pavingHeightAt(street.from[0] - dx * 3, street.from[1] - dz * 3);
      const after = pavingHeightAt(street.to[0] + dx * 3, street.to[1] + dz * 3);
      expect(before, `${street.id} start`).toBeGreaterThan(0);
      expect(after, `${street.id} end`).toBeGreaterThan(0);
    }
  });
});

describe("street furniture", () => {
  it("is the same city on every load and has the pieces the streets need", () => {
    const pieces = new Set(CITY_PROPS.map((p) => p.piece));
    for (const piece of ["Street_Tree", "Plaza_Tree", "Street_Light", "Plaza_Lamp", "Traffic_Light", "Bench", "Bin", "Planter", "Bollard", "Bush", "Grass"] as const) {
      expect(pieces.has(piece), piece).toBe(true);
    }
    expect(CITY_PROPS.filter((p) => p.piece === "Traffic_Light")).toHaveLength(8);
  });

  it("never stands on a road or inside a building", () => {
    // One expect for all: an expect per prop and block takes seconds.
    const name = (p: (typeof CITY_PROPS)[number]) => `${p.piece} at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`;
    const onRoad = CITY_PROPS.filter((p) => Math.hypot(p.x, p.z) > RING.deck && surfaceAt(p.x, p.z) === "road");
    const inBlock = CITY_PROPS.filter((p) => blocks.some((b) => Math.abs(p.x - b.x) < b.width / 2 && Math.abs(p.z - b.z) < b.depth / 2));
    expect(CITY_PROPS.length).toBeGreaterThan(100);
    expect(onRoad.map(name)).toEqual([]);
    expect(inBlock.map(name)).toEqual([]);
  });

  it("gives every solid piece a collider that the camera ignores, and plants none", () => {
    const colliders = streetColliders(CITY_PROPS);
    expect(colliders.every((c) => c.seeThrough && c.id.startsWith("prop-"))).toBe(true);
    CITY_PROPS.forEach((p, i) => {
      expect(colliders.some((c) => c.id === `prop-${i}`), p.piece).toBe(PROP_SOLIDS[p.piece] !== undefined);
    });
  });

  it("stops a player who walks into a lamp, a bench and a pool", () => {
    const world = buildCollisionWorld(96);
    const lamp = CITY_PROPS.find((p) => p.piece === "Plaza_Lamp")!;
    const bench = CITY_PROPS.find((p) => p.piece === "Bench")!;
    for (const [x, z] of [[lamp.x, lamp.z + 0.2], [bench.x, bench.z], [6.3, 18]] as const) {
      expect(resolveCircle(world, x, z, PLAYER_RADIUS, 0.3, 0.4).collided).toBe(true);
    }
  });

  it("keeps arrival points, doors and the walk from spawn to the tower free", () => {
    const world = buildCollisionWorld(96);
    const free = (x: number, z: number) => !resolveCircle(world, x, z, PLAYER_RADIUS, 0, 0.4).collided;
    for (const id of DISTRICT_ORDER) expect(free(...DISTRICTS[id].navigation.entryPoint), `${id} entry`).toBe(true);
    for (const location of LOCATIONS) expect(free(...location.point), location.id).toBe(true);
    for (let z = SPAWN.z + 12; z > 10.5; z -= 0.25) {
      for (const x of [-2.5, 0, 2.5]) expect(free(x, z), `approach at ${x}, ${z}`).toBe(true);
    }
  });

  it("leaves a clear line along both pavements of every avenue", () => {
    const world = buildCollisionWorld(96);
    for (const side of [-1, 1]) {
      for (let t = CROSSING_OFFSET + 4; t < 128; t += 0.25) {
        for (const [x, z] of [[side * 6.4, t], [side * 6.4, -t], [t, side * 6.4], [-t, side * 6.4]] as const) {
            if (Math.abs(x) < 8 && z > MARKET_SQUARE.minZ - 1) continue; // the Marketplace stands across the southern avenue
          expect(resolveCircle(world, x, z, PLAYER_RADIUS, 0, 0.4).collided, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(false);
        }
      }
    }
  });
});

describe("building stacks", () => {
  it("fills each block's footprint and ends at its height", () => {
    blocks.forEach((block, index) => {
      const pieces = stackBuilding(block, index);
      const base = pieces.find((p) => p.piece.startsWith("Base"))!;
      const roof = pieces.find((p) => p.piece.startsWith("Roof"))!;
      const turned = Math.abs(Math.sin(base.yaw)) > 0.5;
      expect(base.scale[turned ? 2 : 0] * KIT.footprint).toBeCloseTo(block.width);
      expect(base.scale[turned ? 0 : 2] * KIT.footprint).toBeCloseTo(block.depth);
      expect(roof.y + KIT.roof * roof.scale[1]).toBeCloseTo(block.height);
      // Doors and floors keep a believable size whatever the block height is.
      expect(base.scale[1]).toBeGreaterThan(0.75);
      expect(base.scale[1]).toBeLessThan(1.31);
      const floors = pieces.filter((p) => p.piece.startsWith("Storey"));
      floors.forEach((floor, i) => expect(floor.y).toBeCloseTo((KIT.base + i * KIT.storey) * base.scale[1]));
    });
  });

  it("uses all four styles and turns every entrance to the nearest paving", () => {
    const styles = new Set(blocks.map((b, i) => stackBuilding(b, i)[0]!.piece));
    expect(styles.size).toBe(4);
    const beside = { x: 20, z: 52, width: 9, depth: 9, height: 12, accent: 0 as const };
    expect(frontYaw(beside)).toBeCloseTo(-Math.PI / 2); // avenue to the west
  });
});
