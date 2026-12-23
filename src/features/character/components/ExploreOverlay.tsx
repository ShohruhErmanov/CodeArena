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
import { VehicleOverlay } from "@/features/vehicles/components/VehicleOverlay";
import { useVehicleStore } from "@/features/vehicles/store";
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

  const walking = useComputerStore((s) => s.phase === "idle");

  return (
    <>
<<<<<<< HEAD
      {onFoot && walking && !atCar && <InteractionPrompt touch={touch} />}
      {touch && onFoot && walking && <TouchControls />}
      <VehicleOverlay touch={touch} />
      <InteriorTransition />
=======
      {onFoot && !atCar && !atEntrance && <InteractionPrompt touch={touch} />}
      {touch && onFoot && !atEntrance && <TouchControls />}
      <VehicleOverlay touch={touch} />
      <InteriorOverlay touch={touch} />
>>>>>>> 41dbbd60eda71d35e5d3458c84d02d0b00788018
      <LocationPanel />
      <ComputerScreen />
    </>
  );
}
