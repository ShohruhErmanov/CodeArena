import { useCallback } from "react";
import { InteractionPrompt } from "@/features/locations/components/InteractionPrompt";
import { LocationPanel } from "@/features/locations/components/LocationPanel";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { TouchControls } from "../input/TouchControls";
import { useIsTouchDevice } from "../input/useIsTouchDevice";
import { useKeyboardInput } from "../input/useKeyboardInput";
import { VehicleOverlay } from "@/features/vehicles/components/VehicleOverlay";
import { useVehicleStore } from "@/features/vehicles/store";

/**
 * DOM layer for explore mode: keyboard wiring, the proximity prompt, the
 * location dialog and, on touch devices, the on-screen controls.
 */
export function ExploreOverlay() {
  const touch = useIsTouchDevice();
  const close = useInteractionStore((s) => s.close);
  const onEscape = useCallback(() => close(), [close]);
  useKeyboardInput({ onEscape });
  const onFoot = useVehicleStore((s) => s.phase === "onFoot");
  const atCar = useVehicleStore((s) => s.nearby !== null);

  return (
    <>
      {onFoot && !atCar && <InteractionPrompt touch={touch} />}
      {touch && onFoot && <TouchControls />}
      <VehicleOverlay touch={touch} />
      <LocationPanel />
    </>
  );
}
