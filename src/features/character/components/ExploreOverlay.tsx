import { useCallback } from "react";
import { ComputerScreen } from "@/features/interiors/computers/ComputerScreen";
import { useComputerStore } from "@/features/interiors/computers/computerStore";
import { InteriorTransition } from "@/features/interiors/InteriorTransition";
import { InteractionPrompt } from "@/features/locations/components/InteractionPrompt";
import { LocationPanel } from "@/features/locations/components/LocationPanel";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { TouchControls } from "../input/TouchControls";
import { useIsTouchDevice } from "../input/useIsTouchDevice";
import { useKeyboardInput } from "../input/useKeyboardInput";
import { TrafficHud } from "@/features/traffic/components/TrafficHud";
import { VehicleOverlay } from "@/features/vehicles/components/VehicleOverlay";
import { useVehicleStore } from "@/features/vehicles/store";
import { ScooterOverlay } from "@/features/scooter/components/ScooterOverlay";
import { useScooterStore } from "@/features/scooter/store";
import { InteriorOverlay } from "@/features/company-interiors/components/InteriorOverlay";
import { useInteriorStore } from "@/features/company-interiors/store";

/**
 * DOM layer for explore mode: keyboard wiring, the proximity prompt, the
 * location dialog and, on touch devices, the on-screen controls.
 */
export function ExploreOverlay() {
  const touch = useIsTouchDevice();
  const close = useInteractionStore((s) => s.close);
  const onEscape = useCallback(() => {
    if (useComputerStore.getState().phase !== "idle") useComputerStore.getState().leave();
    else close();
  }, [close]);
  useKeyboardInput({ onEscape });
  const onFoot = useVehicleStore((s) => s.phase === "onFoot");
  const atEntrance = useInteriorStore((s) => s.phase === "entering" || s.phase === "leaving");
  const atCar = useVehicleStore((s) => s.nearby !== null);

  const atScooter = useScooterStore((s) => s.nearby || s.phase !== "parked");

  const walking = useComputerStore((s) => s.phase === "idle");

  return (
    <>
      {onFoot && walking && !atCar && !atScooter && !atEntrance && <InteractionPrompt touch={touch} />}
      {touch && onFoot && walking && !atEntrance && <TouchControls />}
      <VehicleOverlay touch={touch} />
      {walking && !atEntrance && <ScooterOverlay touch={touch} />}
      <TrafficHud touch={touch} />
      <InteriorTransition />
      <InteriorOverlay touch={touch} />
      <LocationPanel />
      <ComputerScreen />
    </>
  );
}
