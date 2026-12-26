import { BUILDINGS } from "../config/buildings";
import { SETTING_IDS, settingItems } from "../config/districtSettings";
import { AVENUE } from "../config/streets";
import { workerClient } from "@/lib/workerClient";
import type { Place } from "./place";
import type { RouteGrid } from "./routeSearch";
import { getWalkMap, type Route } from "./walkMap";

/** How far in front of a piece people stop, metres from its centre. Pieces without an entry draw nobody. */
const VIEWING: Record<string, number> = {
  stall: 2,
  plinth: 1.5,
  "cafe-set": 1.5,
  scoreboard: 4,
  "code-board": 1.6,
  "media-sign": 2.2,
  "city-relief": 2.6,
  wayfinder: 1.1,
  podium: 1.9,
  "data-rack": 1.5,
  "book-stack": 2,
  "study-table": 1.6,
  totem: 1.3,
  "reflecting-pool": 7.5,
};

/** Free pavement kept behind somebody who looks at a piece, metres. */
const PASSAGE = 1.8;

function doors(): Place[] {
  return BUILDINGS.map((b) => {
    const wall = b.center[1] + b.size[1] / 2;
    const step = getWalkMap().nearestWalkable(b.center[0], wall + 1, 1) ?? { x: b.center[0], z: wall + 1 };
    return { id: `door-${b.id}`, kind: "door", ...step, faceX: b.center[0], faceZ: wall - 0.5 };
  });
}

function gates(): Place[] {
  const middle = (AVENUE.road + AVENUE.walk) / 2 + 0.4;
  return [-1, 1].flatMap((end) =>
    [-middle, middle].flatMap((side): Place[] => [
      { id: `gate-x${end}-${side}`, kind: "gate", x: end * 146, z: side, faceX: end * 149, faceZ: side },
      { id: `gate-z${end}-${side}`, kind: "gate", x: side, z: end * 146, faceX: side, faceZ: end * 149 },
    ]),
  );
}

function spots(): Place[] {
  const map = getWalkMap();
  return SETTING_IDS.flatMap((district) =>
    settingItems(district).flatMap((item, index): Place[] => {
      const distance = VIEWING[item.type];
      if (distance === undefined) return [];
      const outX = Math.sin(item.yaw);
      const outZ = Math.cos(item.yaw);
      const point = map.nearestWalkable(item.x + outX * distance, item.z + outZ * distance, 1.2);
      // Nobody stops where others could not get past behind them.
      if (!point || !map.isLineWalkable(point.x, point.z, point.x + outX * PASSAGE, point.z + outZ * PASSAGE)) return [];
      return [{ id: `spot-${district}-${index}-${item.type}`, kind: "spot", ...point, faceX: item.x, faceZ: item.z }];
    }),
  );
}

let cached: readonly Place[] | null = null;

export function getPlaces(): readonly Place[] {
  return (cached ??= [...doors(), ...gates(), ...spots()]);
}

const routes = new Map<string, Route>();

let loading: Promise<void> | null = null;

/**
 * Works all routes out in a worker before the first pedestrian sets off. One takes about ten milliseconds, and twenty are
 * needed at once when the streets fill. Without a worker each is worked out when somebody first goes there.
 */
export function loadRoutes(): Promise<void> {
  loading ??= (async () => {
    if (typeof Worker === "undefined") return;
    const map = getWalkMap();
    const places = getPlaces();
    const client = workerClient<{ grid: RouteGrid; goals: number[] }, Route[]>(() => new Worker(new URL("./routes.worker.ts", import.meta.url), { type: "module" }));
    try {
      const found = await client.run({ grid: map.grid, goals: places.map((p) => map.goalOf(p.x, p.z)) });
      places.forEach((place, i) => routes.set(place.id, found[i]!));
    } catch (error) {
      console.warn("The ways of the pedestrians are worked out one by one", error);
    }
  })();
  return loading;
}

/** Worked out when somebody first goes there unless `loadRoutes` has, then kept: the city does not change. */
export function routeTo(place: Place): Route {
  let route = routes.get(place.id);
  if (!route) {
    route = getWalkMap().route(place.x, place.z);
    routes.set(place.id, route);
  }
  return route;
}
