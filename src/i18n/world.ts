import type { DistrictId } from "@/features/world/config/districts";
import type { AreaId } from "@/features/world/openworld/areas";
import type { LocationId } from "@/features/world/config/locations";
import type { TFunction, TKey } from "./index";

/**
 * World text by id. The 3D config keeps geometry and stable ids; every name the player
 * reads comes from the `world` catalogue so it follows the interface language.
 */
export const districtName = (t: TFunction, id: DistrictId) => t(`world.districts.${id}.name`);
export const districtShort = (t: TFunction, id: DistrictId) => t(`world.districts.${id}.short`);
export const districtDescription = (t: TFunction, id: DistrictId) => t(`world.districts.${id}.description`);

export const areaName = (t: TFunction, id: AreaId) => t(`world.areas.${id}.name`);
export const areaDescription = (t: TFunction, id: AreaId) => t(`world.areas.${id}.description`);

export const stopText = (t: TFunction, id: LocationId, field: "label" | "shortLabel" | "title" | "description") => t(`world.stops.${id}.${field}`);

/** Label/value pairs shown for a camera stop, in display order. */
export function stopFacts(t: TFunction, id: LocationId): Array<{ label: string; value: string }> {
  const keys: Record<LocationId, ReadonlyArray<[string, string]>> = {
    overview: [["district", "districtValue"], ["status", "statusValue"]],
    tower: [["height", "heightValue"], ["asset", "assetValue"]],
    plaza: [["radius", "radiusValue"], ["navigation", "navigationValue"]],
  };
  return keys[id].map(([label, value]) => ({
    label: t(`world.stops.${id}.facts.${label}` as TKey),
    value: t(`world.stops.${id}.facts.${value}` as TKey),
  }));
}

/** Interactive locations and buildings share ids (developer-tower, innovation-hub, …). */
export function placeText(t: TFunction, id: string, field: "name" | "summary" | "description", fallback: string): string {
  const key = `world.places.${id}.${field}`;
  const value = t(key as TKey);
  return value === key ? fallback : value;
}

export function placeFeatures(t: TFunction, id: string, fallback: readonly string[]): string[] {
  return fallback.map((feature, index) => {
    const key = `world.places.${id}.features.f${index + 1}`;
    const value = t(key as TKey);
    return value === key ? feature : value;
  });
}
