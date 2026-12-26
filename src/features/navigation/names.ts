import { useGarageStore } from "@/features/garage/store";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import type { DistrictId } from "@/features/world/config/districts";
import type { AreaId } from "@/features/world/openworld/areas";
import type { TFunction } from "@/i18n";
import { areaName, districtName, placeText } from "@/i18n/world";
import type { Waypoint } from "./store";

export function placeName(t: TFunction, place: Waypoint["place"]): string {
  switch (place.kind) {
    case "location":
      return placeText(t, place.id, "name", LOCATIONS_BY_ID.get(place.id)?.name ?? t("navigation.destination"));
    case "district":
      return districtName(t, place.id as DistrictId);
    case "area":
      return areaName(t, place.id as AreaId);
    case "vehicle":
      return useGarageStore.getState().garage?.vehicles.find((v) => v.id === place.id)?.model.name ?? t("navigation.destination");
    case "education":
      return t(`onboarding.places.${place.id}`);
    case "point":
      return t("navigation.point");
  }
}

/** "80 m", "1.4 km": metres that are already rounded. */
export function distanceText(t: TFunction, number: (value: number) => string, metres: number): string {
  return metres < 1000 ? t("navigation.metres", { value: number(metres) }) : t("navigation.kilometres", { value: number(metres / 1000) });
}
