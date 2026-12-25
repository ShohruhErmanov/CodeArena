import { statSync } from "node:fs";
import path from "node:path";
import type { BatchedMesh, InstancedMesh} from "three";
import { Color, Mesh, Vector3, type Object3D } from "three";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { TRAFFIC_CARS } from "../../src/features/traffic/config/trafficVehicles";
import { loadRoadNetwork, type RoadNetwork } from "../../src/features/traffic/network/network";
import { CarBatch } from "../../src/features/traffic/render/carBatch";
import { CarViews, indicatorOf } from "../../src/features/traffic/render/carViews";
import { DriverBatch } from "../../src/features/traffic/render/drivers";
import { SignalBatch } from "../../src/features/traffic/render/signalBatch";
import { lensesOf } from "../../src/features/traffic/signals/controller";
import { signalPosts } from "../../src/features/traffic/signals/placement";
import { SignalSystem } from "../../src/features/traffic/signals/signals";
import { TrafficSimulation } from "../../src/features/traffic/simulation/trafficSimulation";
import { MODEL_ASSETS } from "../../src/three/loaders/assetRegistry";
import { parseGlb } from "./glb";

/** The traffic's two model files, and what is drawn of the simulation and the controllers with them. */
const file = (id: "trafficSignals" | "trafficCars" | "cityPeople") => path.resolve(import.meta.dirname, "../../public", MODEL_ASSETS[id].path);
let signals: Object3D;
let cars: Object3D;
let network: RoadNetwork;

function trianglesOf(scene: Object3D): number {
  let sum = 0;
  scene.traverse((o) => {
    if (o instanceof Mesh) sum += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return sum;
}

beforeAll(async () => {
  // The numbers of the countdown are painted on a canvas, which Node does not have.
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => null }) });
  [signals, cars, network] = [(await parseGlb(file("trafficSignals"))).scene, (await parseGlb(file("trafficCars"))).scene, await loadRoadNetwork()];
});

describe("traffic models", () => {
  it.each(["trafficSignals", "trafficCars"] as const)("%s keeps its budget", (id) => {
    const { maxBytes, maxTriangles } = MODEL_ASSETS[id];
    expect(statSync(file(id)).size).toBeLessThanOrEqual(maxBytes);
    expect(trianglesOf(id === "trafficCars" ? cars : signals)).toBeLessThanOrEqual(maxTriangles);
  });

  it("have a near and a far body and windows for every car, standing on their wheels at the measured size", () => {
    for (const car of TRAFFIC_CARS) {
      const [near, far, glass] = ["Near", "Far", "Glass"].map((part) => cars.getObjectByName(`${car.id}_${part}`) as Mesh);
      expect(near && far && glass, car.id).toBeTruthy();
      cars.updateMatrixWorld(true);
      near!.geometry.computeBoundingBox();
      const size = near!.geometry.boundingBox!.clone().applyMatrix4(near!.matrixWorld);
      expect(size.min.y, car.id).toBeCloseTo(0, 1);
      expect(size.max.z - size.min.z, car.id).toBeCloseTo(car.length, 0);
      expect(trianglesOf(far!)).toBeLessThan(trianglesOf(near!) / 3);
    }
  });
});

describe("what is drawn", () => {
  it("burns exactly the lenses the controllers ask for, at every moment of the cycle", () => {
    const system = new SignalSystem(network);
    const posts = signalPosts(network);
    const batch = new SignalBatch(signals, posts, system, () => 0, 200, false);
    const lenses = batch.objects.find((o) => o.name === "traffic-lens-lens") as InstancedMesh;
    const driving = posts.filter((p) => p.arm);
    const shown = new Color();
    const wrong = new Set<string>();
    for (let second = 0; second < 70; second += 1) {
      for (let i = 0; i < 30; i += 1) system.step(1 / 30, () => false);
      batch.update(new Vector3(0, 2, 0));
      driving.forEach((post, i) => {
        const { controller, group } = system.controllerAt(post.arm!)!;
        const wanted = lensesOf(controller.light(group), controller.clock);
        (["red", "yellow", "green"] as const).forEach((colour, k) => {
          lenses.getColorAt(i * 3 + k, shown);
          if (Math.max(shown.r, shown.g, shown.b) > 0.5 !== wanted[colour]) wrong.add(`${post.arm} ${colour} ${second}`);
        });
      });
    }
    expect(driving.length).toBeGreaterThan(100);
    expect([...wrong]).toEqual([]);
    batch.dispose();
  });

  it("draws every vehicle of the simulation once, between its last two steps, on the road", async () => {
    const simulation = new TrafficSimulation(network, { seed: 5, count: 30, reach: 215, hidden: 185, interval: 0.5, shapes: TRAFFIC_CARS, weights: TRAFFIC_CARS.map((c) => c.weight), paints: 12 });
    simulation.populate(0);
    const batch = new CarBatch(cars, 34, { castShadow: false, contactOpacity: 0.5 });
    const people = await parseGlb(file("cityPeople"));
    const drivers = new DriverBatch(people.scene, people.animations, false);
    const views = new CarViews(34, 40, () => 0.02);
    const camera = new Vector3(0, 2, 40);
    const signalled = new Set<string>();
    for (let i = 0; i < 900; i += 1) {
      simulation.step();
      const list = views.collect(simulation, 0.5, camera, 1);
      batch.update(list, 1);
      drivers.update(views, camera, 1 / 30);
      expect(list.length).toBe(Math.min(34, simulation.vehicles.length));
      for (const [k, v] of views.vehicles.entries()) {
        expect(Math.hypot(list[k]!.x - v.pose.x, list[k]!.z - v.pose.z)).toBeLessThan(0.6);
        const side = indicatorOf(v);
        if (side) signalled.add(side);
      }
    }
    expect([...signalled].sort()).toEqual(["left", "right"]);
    const bodies = batch.objects.find((o) => o.name === "traffic-bodies") as BatchedMesh;
    expect(Array.from({ length: 34 }, (_, i) => bodies.getVisibleAt(i)).filter(Boolean)).toHaveLength(simulation.vehicles.length);
    batch.dispose();
    drivers.dispose();
  });
});
