import type { CylinderCollider } from "@/features/character/physics/collision";

/** Solids lent to whatever of the traffic is nearest to the player; everything else is too far away to be touched. */
const CARS = 10;
export const CIRCLES_PER_CAR = 3;
const POSTS = 6;
const AWAY = 1e5;

const solid = (id: string, height: number): CylinderCollider => ({ kind: "cylinder", id, x: AWAY, z: AWAY, radius: 0.1, height, seeThrough: true, moves: true });
const cars = Array.from({ length: CARS * CIRCLES_PER_CAR }, (_, i) => solid(`traffic-${i}`, 1.5));
const posts = Array.from({ length: POSTS }, (_, i) => solid(`signal-${i}`, 3.4));

/** The same objects in every collision world, moved in place. */
export const trafficColliders = (): readonly CylinderCollider[] => [...cars, ...posts];

export interface SolidCar {
  /** Middle, half width and the reach to both ends of a car. */
  x: number;
  z: number;
  yaw: number;
  half: number;
  front: number;
  rear: number;
}

const put = (c: CylinderCollider, x: number, z: number, radius: number) => {
  c.x = x;
  c.z = z;
  c.radius = radius;
};

/** `near`: the nearest cars first, as many as there are solids for. */
export function placeCars(near: readonly SolidCar[]): void {
  for (let i = 0; i < CARS; i += 1) {
    const car = near[i];
    for (let k = 0; k < CIRCLES_PER_CAR; k += 1) {
      const c = cars[i * CIRCLES_PER_CAR + k]!;
      if (!car) {
        put(c, AWAY, AWAY, 0.1);
        continue;
      }
      const radius = car.half * 0.95;
      const along = car.front - radius - ((car.front + car.rear - radius * 2) * k) / (CIRCLES_PER_CAR - 1);
      put(c, car.x + Math.sin(car.yaw) * along, car.z + Math.cos(car.yaw) * along, radius);
    }
  }
}

export function placePosts(near: readonly { x: number; z: number }[]): void {
  posts.forEach((c, i) => put(c, near[i]?.x ?? AWAY, near[i]?.z ?? AWAY, 0.09));
}
export const SOLID_CARS = CARS;
export const SOLID_POSTS = POSTS;
