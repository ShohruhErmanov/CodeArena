import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import type { CollisionWorld } from "@/features/character/physics/collision";
import { useGarageStore } from "../store";
import { bridgeTo, keepPlaces, savePlaces, syncCars } from "../ownedCar";

/** The player's own cars in the 3D world: put where the server says, and their new places reported back. Draws nothing. */
export function OwnedCars({ world }: { world: CollisionWorld }) {
  const garage = useGarageStore((s) => s.garage);
  const deliveries = useGarageStore((s) => s.deliveries);
  const setBridge = useGarageStore((s) => s.setBridge);

  useEffect(() => {
    setBridge(bridgeTo(world));
    return () => setBridge(null);
  }, [world, setBridge]);
  useEffect(() => syncCars(world), [world, garage, deliveries]);
  // The last word before the page goes; everything until then has been saved on the way.
  useEffect(() => {
    const onLeave = () => savePlaces({ leaving: true });
    const onHide = () => document.visibilityState === "hidden" && onLeave();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      onLeave();
    };
  }, []);
  useFrame((_, delta) => keepPlaces(delta));
  return null;
}
