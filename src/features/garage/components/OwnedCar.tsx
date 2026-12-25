import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { useVehicleStore } from "@/features/vehicles/store";
import { useGarageStore, activeVehicle } from "../store";
import { bridgeTo, bringCar, keepPlace, savePlace } from "../ownedCar";

/** The player's own car in the 3D world: put where the server says, and its new places reported back. Draws nothing. */
export function OwnedCar({ world }: { world: CollisionWorld }) {
  const active = useGarageStore((s) => activeVehicle(s.garage)?.id ?? null);
  const paint = useGarageStore((s) => activeVehicle(s.garage)?.paint ?? null);
  const deliveries = useGarageStore((s) => s.deliveries);
  const setBridge = useGarageStore((s) => s.setBridge);

  useEffect(() => {
    setBridge(bridgeTo(world));
    return () => setBridge(null);
  }, [world, setBridge]);
  useEffect(() => useVehicleStore.getState().set({ ownedPaint: paint }), [paint]);
  useEffect(() => bringCar(world, active, deliveries), [world, active, deliveries]);
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && savePlace();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      savePlace();
    };
  }, []);
  useFrame((_, delta) => keepPlace(delta));
  return null;
}
