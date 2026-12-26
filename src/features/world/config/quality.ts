import type { AvatarDetail } from "@/features/avatar/assets";
import type { SurfaceDetail } from "@/three/materials/materialLibrary";
import type { PostQuality } from "@/three/postprocessing/ScenePost";
import { autoStep } from "./adaptiveQuality";

export type QualityTier = "low" | "medium" | "high";
/** Ultra is High with a finer picture: never chosen by Auto, and for everything that asks for the tier it is High. */
export type QualityChoice = QualityTier | "ultra";
export type QualitySetting = QualityChoice | "auto";

export interface QualityProfile {
  tier: QualityTier;
  /** Upper device-pixel-ratio clamp; the lower bound is always 1. */
  maxDpr: number;
  shadows: boolean;
  shadowMapSize: number;
  /** While walking, half-size of the area around the player that has shadows, metres. */
  shadowReach: number;
  /** Ambient occlusion, glow and sharpening on the finished picture; null draws straight to the screen. */
  post: PostQuality | null;
  /** Fine leaves and other relief worked out in the shaders. */
  fineSurfaces: boolean;
  starCount: number;
  environmentResolution: number;
  /** Which tiling surface maps the material library loads. */
  surfaceDetail: SurfaceDetail;
  /** Placeholder city blocks rendered (instanced, one draw call either way). */
  cityBlockCount: number;
  /** Which avatar files are loaded. */
  avatarDetail: AvatarDetail;
  /** While walking, districts farther than this are not loaded, metres. The tour shows the whole city and ignores it. */
  streamReach: number;
  /** Storks in the sky while walking (instanced, one draw call either way). */
  birdCount: number;
  /** Pigeons, crows and gulls in the whole world, most of them around the player (instanced; far ones are simulated coarsely). */
  perchingBirdCount: number;
  /** Pedestrians around the player while walking (batched, one draw call either way). */
  peopleCount: number;
  /** Up to this distance from the camera they are drawn in detail, metres. */
  peopleDetailReach: number;
  /** Cars of the city's traffic around the player at normal density. */
  trafficCount: number;
  /** Up to this distance they are drawn with cabin and driver, metres. */
  trafficDetailReach: number;
  /** Traffic lights and signs farther away are not drawn, metres. */
  signalReach: number;
  /** Inside a building, furniture farther from the camera than this is drawn in its simpler far version, metres. */
  furnitureDetailReach: number;
  /** Inside a building the sun shadows keep moving (true) or stay as they were at the door (false, no shadow pass). */
  liveIndoorShadows: boolean;
  /** Most tyre marks on the ground at once, each about 30 cm long, and most puffs of smoke, spray, snow and dust in the air. */
  tyreMarks: number;
  tyrePuffs: number;
  /** A parked car farther from the camera than this is drawn as one simplified mesh per material, metres. */
  carDetailReach: number;
}

const PROFILES: Record<QualityTier, QualityProfile> = {
  low: {
    tier: "low",
    maxDpr: 1,
    shadows: false,
    shadowMapSize: 0,
    shadowReach: 38,
    post: null,
    fineSurfaces: false,
    starCount: 600,
    environmentResolution: 64,
    surfaceDetail: "color",
    cityBlockCount: 36,
    avatarDetail: "lite",
    streamReach: 110,
    birdCount: 8,
    perchingBirdCount: 34,
    peopleCount: 22,
    peopleDetailReach: 12,
    trafficCount: 16,
    trafficDetailReach: 16,
    signalReach: 130,
    furnitureDetailReach: 4,
    liveIndoorShadows: false,
    tyreMarks: 500,
    tyrePuffs: 60,
    carDetailReach: 12,
  },
  medium: {
    tier: "medium",
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    shadowReach: 38,
    post: null,
    fineSurfaces: true,
    starCount: 1500,
    environmentResolution: 128,
    surfaceDetail: "full",
    cityBlockCount: 64,
    avatarDetail: "full",
    streamReach: 115,
    birdCount: 14,
    perchingBirdCount: 60,
    peopleCount: 32,
    peopleDetailReach: 22,
    trafficCount: 28,
    trafficDetailReach: 28,
    signalReach: 190,
    furnitureDetailReach: 12,
    liveIndoorShadows: false,
    tyreMarks: 1200,
    tyrePuffs: 160,
    carDetailReach: 25,
  },
  high: {
    tier: "high",
    maxDpr: 2,
    shadows: true,
    shadowMapSize: 2048,
    shadowReach: 48,
    post: { occlusionSamples: 8, glowLevels: 3, sharpen: 0.35 },
    fineSurfaces: true,
    starCount: 3000,
    environmentResolution: 256,
    surfaceDetail: "full",
    cityBlockCount: 96,
    avatarDetail: "full",
    streamReach: Infinity,
    birdCount: 20,
    perchingBirdCount: 90,
    peopleCount: 44,
    peopleDetailReach: 32,
    trafficCount: 44,
    trafficDetailReach: 42,
    signalReach: 260,
    furnitureDetailReach: Infinity,
    liveIndoorShadows: true,
    tyreMarks: 2048,
    tyrePuffs: 320,
    carDetailReach: 35,
  },
};

export const QUALITY_PROFILES: Record<QualityChoice, QualityProfile> = {
  ...PROFILES,
  ultra: {
    ...PROFILES.high,
    shadowMapSize: 4096,
    shadowReach: 85,
    post: { occlusionSamples: 16, glowLevels: 4, sharpen: 0.35 },
    environmentResolution: 512,
    peopleDetailReach: 48,
    trafficDetailReach: 65,
    signalReach: 320,
    carDetailReach: 60,
  },
};

export interface DeviceHints {
  hardwareConcurrency?: number | undefined;
  /** navigator.deviceMemory in GB (Chromium only). */
  deviceMemory?: number | undefined;
  coarsePointer?: boolean | undefined;
  viewportWidth?: number | undefined;
}

/**
 * Picks a starting tier from cheap device hints. Deliberately conservative:
 * touch devices and small viewports start at "low", weak CPUs/RAM at "medium".
 * Users can always override from the quality menu.
 */
export function resolveAutoTier(hints: DeviceHints): QualityTier {
  const cores = hints.hardwareConcurrency ?? 4;
  const memory = hints.deviceMemory ?? 8;
  if (hints.coarsePointer || (hints.viewportWidth !== undefined && hints.viewportWidth < 768)) return "low";
  if (cores <= 4 || memory <= 4) return "medium";
  return "high";
}

export function readDeviceHints(): DeviceHints {
  if (typeof window === "undefined") return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    coarsePointer: window.matchMedia?.("(pointer: coarse)").matches ?? false,
    viewportWidth: window.innerWidth,
  };
}

/** What to draw with. `autoDrop`: how many steps the measured frame rate has lowered Auto by. */
export function resolveQuality(setting: QualitySetting, hints: DeviceHints, autoDrop = 0): { profile: QualityProfile; resolutionScale: number } {
  if (setting !== "auto") return { profile: QUALITY_PROFILES[setting], resolutionScale: 1 };
  const { tier, scale } = autoStep(resolveAutoTier(hints), autoDrop);
  return { profile: QUALITY_PROFILES[tier], resolutionScale: scale };
}
