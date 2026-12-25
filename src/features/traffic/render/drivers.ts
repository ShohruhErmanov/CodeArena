import type { AnimationClip, Object3D, Vector3 } from "three";
import { createLook, type Look } from "@/features/world/people/look";
import { PeopleBatch, type Figure } from "@/features/world/people/peopleBatch";
import { createRandom } from "@/three/utils/random";
import { TRAFFIC_CARS } from "../config/trafficVehicles";
import type { CarViews } from "./carViews";

/** Most drivers seen at once; only cars near the camera have one, behind the dark glass of the others nobody is missed. */
const DRIVERS = 12;
/** The seat the pose is made for, metres above the feet, and how far the hips are behind the steering wheel. */
const SEAT = 0.3;
const BEHIND = 0.44;
/** Steering wheels are this much above the cushions on average: the arms reach the rest. */
const WHEEL_ABOVE = 0.4;
const SCALE = 0.93;

/** Nobody drives with a helmet or a rucksack on. */
const UNSUITED = ["Man_Worker", "Man_Backpacker", "Woman_Backpacker"];
function driverLook(random: () => number): Look {
  let look = createLook(random);
  while (UNSUITED.includes(look.model)) look = createLook(random);
  return { ...look, scale: look.rig === "Man" ? SCALE : SCALE * 0.95 };
}

/** People of the city at the steering wheels of the near cars, in the same batch technique as the pedestrians. */
export class DriverBatch {
  readonly object: Object3D;
  private readonly batch: PeopleBatch;
  private readonly figures: Figure[];
  private readonly at = new Map<number, number>();

  constructor(scene: Object3D, animations: readonly AnimationClip[], castShadow: boolean) {
    const random = createRandom(77);
    this.figures = Array.from({ length: DRIVERS }, (): Figure => {
      return { look: driverLook(random), x: 0, z: 0, y: 0, heading: 0, gait: 0, moving: 0, idle: random() * 4, gesture: null, gestureTime: 0, gestureWeight: 0, opacity: 0, seated: { clip: "Drive", share: 1 } };
    });
    this.batch = new PeopleBatch(scene, animations, this.figures, {
      castShadow, detailReach: 14, contactOpacity: 0, groundAt: () => 0,
      seats: { seat: SEAT / SCALE, desk: 0.75, table: 0.75, wheel: { height: (SEAT + WHEEL_ABOVE) / SCALE, ahead: BEHIND / SCALE, radius: 0.18 / SCALE } },
    });
    this.object = this.batch.mesh;
    this.object.name = "traffic-drivers";
  }

  update({ views, vehicles }: CarViews, camera: Vector3, delta: number): void {
    const near = views
      .flatMap((view, i) => (view.near ? [{ view, id: vehicles[i]!.id, distance: Math.hypot(view.x - camera.x, view.z - camera.z) }] : []))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, DRIVERS);
    // Every driver stays in their car for as long as it is near.
    for (const id of this.at.keys()) if (!near.some((n) => n.id === id)) this.at.delete(id);
    const free = this.figures.map((_, i) => i).filter((i) => ![...this.at.values()].includes(i));
    for (const { id } of near) if (!this.at.has(id)) this.at.set(id, free.shift()!);
    this.figures.forEach((f) => (f.opacity = 0));
    for (const { view, id } of near) {
      const figure = this.figures[this.at.get(id)!]!;
      const car = TRAFFIC_CARS[view.model]!;
      const [side, , forward] = car.steering;
      const along = forward - BEHIND - car.middle;
      figure.x = view.x + Math.cos(view.yaw) * side + Math.sin(view.yaw) * along;
      figure.z = view.z - Math.sin(view.yaw) * side + Math.cos(view.yaw) * along;
      figure.y = view.y + car.seat - SEAT - Math.sin(view.pitch) * along;
      figure.heading = view.yaw;
      figure.idle += delta;
      figure.opacity = 1;
    }
    this.batch.update(this.figures, camera, delta);
  }

  dispose(): void {
    this.batch.dispose();
  }
}
