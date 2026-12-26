import type { Interactable } from "@/features/locations/interactions/proximity";
import type { VehicleBrand } from "@/features/garage/api";
import type { StaffRole } from "@/features/garage/store";
import { dealershipSites, type CarPiece } from "./site";

/** Where E does something inside a showroom: at somebody of the staff, or at a car on show. */
export type DealerSpot = Interactable & { brand: VehicleBrand } & ({ kind: "staff"; role: StaffRole } | { kind: "car"; model: CarPiece });

export const DEALER_SPOTS: readonly DealerSpot[] = dealershipSites().flatMap((site): DealerSpot[] => {
  const { brand } = site.lot;
  return [
    ...site.inside.staff.map(({ id, role, talk }) => ({ id, kind: "staff" as const, role, brand, point: site.inWorld(...talk), radius: 1.5 }) as const),
    ...site.inside.cars.map(({ piece, x, z }) => ({ id: `show-${piece}`, kind: "car" as const, model: piece, brand, point: site.inWorld(x, z), radius: 3 }) as const),
  ];
});

const BY_ID = new Map(DEALER_SPOTS.map((spot) => [spot.id, spot]));
export const dealerSpot = (id: string): DealerSpot | undefined => BY_ID.get(id);
