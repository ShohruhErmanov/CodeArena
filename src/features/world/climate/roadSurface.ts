import { surfaceAt } from "@/features/world/config/streets";
import { inOldCity, surfaceKindAt } from "@/features/world/openworld/terrain";
import { settleContact, SUMMER_TYRE, SURFACES, WINTER_TYRE, type RoadContact, type Surface } from "@/features/vehicles/physics/tyre";
import { useCalendar } from "./calendarStore";
import { climate, type Climate } from "./climateState";
import { outdoorNoise, smoothstep } from "./groundNoise";

/**
 * What lies on the ground at a place: the same water, snow, slush and ice that the shader draws there, read from the same
 * climate. There is no second weather for the cars. See docs/vehicles/ROAD_SURFACE_SYSTEM.md.
 */
export type Ground = "asphalt" | "gravel" | "grass";

const DRY = SURFACES.indexOf("dry");
const WET = SURFACES.indexOf("wet");
const GRAVEL = SURFACES.indexOf("gravel");
const GRASS = SURFACES.indexOf("grass");
const SLUSH = SURFACES.indexOf("slush");
const SNOW = SURFACES.indexOf("snow");
const ICE = SURFACES.indexOf("ice");
const MUD = SURFACES.indexOf("mud");

export function groundAt(x: number, z: number): { ground: Ground; road: boolean } {
  const kind = inOldCity(x, z) ? surfaceAt(x, z) : surfaceKindAt(x, z);
  // Paving stones and concrete count as asphalt: their friction differs less than two samples of either.
  if (kind === "road" || kind === "walk") return kind === "road" ? ROAD : WALK;
  return kind === "path" ? PATH : LAWN;
}
const ROAD = { ground: "asphalt", road: true } as const;
const WALK = { ground: "asphalt", road: false } as const;
const PATH = { ground: "gravel", road: false } as const;
const LAWN = { ground: "grass", road: false } as const;

/** Depth of a puddle at a place, 0 to 1, as drawn. */
export function puddleAt(x: number, z: number, wet: number): number {
  if (wet <= 0.001) return 0;
  const low = outdoorNoise(x * 0.55, z * 0.55) * 0.75 + outdoorNoise(x * 2.1, z * 2.1) * 0.25;
  return smoothstep(0.72 - 0.4 * wet, 0.86 - 0.3 * wet, low) * wet;
}

/** Traffic clears part of the snow from a road: as in the shader. */
export const CLEARED = 0.62;

/** Share of the ground under a tyre that is covered with snow, as drawn (its finest grain left out). */
export function snowAt(x: number, z: number, cover: number, road: boolean): number {
  if (cover <= 0.001) return 0;
  const amount = road ? cover * CLEARED : cover;
  const height = outdoorNoise(x * 0.13, z * 0.13) * 0.36 + outdoorNoise(x * 0.62 + 3.7, z * 0.62 + 3.7) * 0.32 + outdoorNoise(x * 2.7, z * 2.7) * 0.2 + 0.06;
  return smoothstep(0, 0.1, height - 0.76 + amount * 0.72);
}

/** Share of it that is ice, as drawn. */
export function iceAt(x: number, z: number, ice: number): number {
  if (ice <= 0.001) return 0;
  return smoothstep(0.7 - 0.62 * ice, 0.8 - 0.52 * ice, outdoorNoise(x * 0.4 + 11.3, z * 0.4 + 11.3)) * Math.min(1, ice * 2.5);
}

/** Writes the ground at a place into a tyre's contact. */
export function readGround(x: number, z: number, now: Climate, factors: readonly number[], out: RoadContact): void {
  const { ground, road } = groundAt(x, z);
  const { shares } = out;
  shares.fill(0);
  const ice = ground === "asphalt" ? iceAt(x, z, now.ice) : 0;
  const snow = (1 - ice) * snowAt(x, z, now.snowCover, road);
  const rest = 1 - ice - snow;
  shares[ICE] = ice;
  shares[SLUSH] = snow * now.slush;
  shares[SNOW] = snow * (1 - now.slush);
  out.water = 0;
  if (ground === "asphalt") {
    const wet = Math.min(1, now.wetness * 2);
    shares[WET] = rest * wet;
    shares[DRY] = rest * (1 - wet);
    // Between the puddles a thin film; in them, ruts and hollows, several times as much.
    if (now.water > 0) out.water = now.water * (0.4 + 2 * puddleAt(x, z, now.wetness)) * rest;
  } else if (ground === "gravel") shares[GRAVEL] = rest;
  else {
    // Rain softens the earth between the blades.
    shares[MUD] = rest * 0.6 * now.wetness;
    shares[GRASS] = rest - shares[MUD]!;
  }
  out.factors = factors;
  settleContact(out);
}

/** Winter tyres from December to February, as careful drivers in Tashkent fit them. An assumption: no rule was found. */
export const tyresOf = (season: string): readonly number[] => (season === "winter" ? WINTER_TYRE : SUMMER_TYRE);

/** The road under a tyre now, for stepVehicle. */
export function roadUnder(x: number, z: number, out: RoadContact): void {
  readGround(x, z, climate, tyresOf(useCalendar.getState().season), out);
}

/** The road in one word, for the dashboard: what most of the tyres stand on. */
export type RoadWord = Surface | "flooded";
export function wordOf(contacts: readonly RoadContact[]): RoadWord {
  let [best, most, water, ice] = [0, 0, 0, 0];
  for (let i = 0; i < SURFACES.length; i += 1) {
    let share = 0;
    for (const contact of contacts) share += contact.shares[i]! / contacts.length;
    if (share > most) [best, most] = [i, share];
    if (i === ICE) ice = share;
  }
  for (const contact of contacts) water = Math.max(water, contact.water);
  if (ice > 0.25) return "ice"; // a quarter is enough to be warned
  return SURFACES[best] === "wet" && water > 1.5 ? "flooded" : SURFACES[best]!;
}

/** How far one sees on the streets, metres: the inverse of what climateState makes of the measured visibility. Rain: an estimate. */
export function sightIn(now: Climate): number {
  const fog = now.fog > 0.45 ? Math.max(60, (1.05 - now.fog) * 2500) : now.fog > 0.02 ? Math.max(1000, 5000 * (1 - now.fog / 0.4)) : Infinity;
  const falling = Math.max(now.rain, now.snowfall);
  return Math.min(fog, falling > 0.3 ? 1200 - 1000 * Math.min(1, falling) : Infinity);
}

/** Peak friction a careful driver reckons with on the streets at present: the mean of the city, not of one place. */
export function streetGrip(now: Climate, season: string): number {
  const f = tyresOf(season);
  const ice = Math.min(0.9, now.ice * 0.8);
  const snow = (1 - ice) * smoothstep(0.1, 0.9, now.snowCover * CLEARED + 0.1);
  const wet = Math.min(1, now.wetness * 2);
  const rest = 1 - ice - snow;
  return ice * 0.1 * f[ICE]! + snow * (now.slush * 0.24 * f[SLUSH]! + (1 - now.slush) * 0.3 * f[SNOW]!) + rest * (wet * 0.82 * f[WET]! + (1 - wet) * f[DRY]!);
}
