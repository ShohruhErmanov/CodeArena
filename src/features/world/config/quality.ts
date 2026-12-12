export type QualityTier = "low" | "medium" | "high";
export type QualitySetting = QualityTier | "auto";

export interface QualityProfile {
  tier: QualityTier;
  /** Upper device-pixel-ratio clamp; the lower bound is always 1. */
  maxDpr: number;
  shadows: boolean;
  shadowMapSize: number;
  starCount: number;
  environmentResolution: number;
  /** Placeholder city blocks rendered (instanced, one draw call either way). */
  cityBlockCount: number;
}

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  low: {
    tier: "low",
    maxDpr: 1,
    shadows: false,
    shadowMapSize: 0,
    starCount: 600,
    environmentResolution: 64,
    cityBlockCount: 36,
  },
  medium: {
    tier: "medium",
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    starCount: 1500,
    environmentResolution: 128,
    cityBlockCount: 64,
  },
  high: {
    tier: "high",
    maxDpr: 2,
    shadows: true,
    shadowMapSize: 2048,
    starCount: 3000,
    environmentResolution: 256,
    cityBlockCount: 96,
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

export function resolveQualityProfile(setting: QualitySetting, hints: DeviceHints): QualityProfile {
  const tier = setting === "auto" ? resolveAutoTier(hints) : setting;
  return QUALITY_PROFILES[tier];
}
