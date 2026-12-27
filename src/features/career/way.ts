import { navigateToPoint } from "@/features/navigation/destination";
import type { Objective } from "./objective";

/** The GPS of the city leads there. */
export function showTheWay({ id, x, z }: Objective): void {
  navigateToPoint(x, z, id ? { kind: "location", id } : { kind: "point" });
}
