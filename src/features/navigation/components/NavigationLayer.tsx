import { useEffect } from "react";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { useVehicleStore } from "@/features/vehicles/store";
import { currentSpot } from "@/features/world/map/currentSpot";
import { cn } from "@/lib/utils";
import type { Transport } from "../graph/graph";
import { useMiniMapShown, useOutdoors } from "../miniMapShown";
import { Navigator } from "../navigator";
import { getNetwork } from "../route/planner";
import { Guidance } from "./Guidance";
import { MiniMap } from "./MiniMap";

const LOOK_MS = 200;

/** Follows the player while the city is open. The road network is prepared in a quiet moment, before it is needed. */
function useNavigator(ready: boolean): void {
  useEffect(() => {
    const navigator = new Navigator();
    let transport: Transport = "walk";
    const timer = setInterval(() => {
      const { phase } = useVehicleStore.getState();
      // Getting in and out takes a moment, in which nothing changes yet.
      if (phase === "seated") transport = "car";
      else if (phase === "onFoot") transport = "walk";
      // In a company's rooms the route waits at the door.
      if (useCompanyStore.getState().floorId === null) navigator.look(performance.now(), currentSpot(), transport);
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!ready || typeof requestIdleCallback !== "function") return;
    const idle = requestIdleCallback(() => void getNetwork(), { timeout: 10_000 });
    return () => cancelIdleCallback(idle);
  }, [ready]);
}

/** The mini-map and the directions above it, in the bottom-left corner; on touch devices above the joystick. */
export default function NavigationLayer() {
  const outdoors = useOutdoors();
  const shown = useMiniMapShown();
  const touch = useIsTouchDevice();
  useNavigator(outdoors);
  return (
    <div
      className={cn(
        "pointer-events-none fixed left-[max(1rem,env(safe-area-inset-left))] z-20 flex flex-col justify-end gap-2",
        // Without the mini-map the map button stands here.
        !shown && "ml-14",
        touch ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+10rem)] w-52 [@media(max-height:32rem)]:bottom-[max(1rem,env(safe-area-inset-bottom))] [@media(max-height:32rem)]:left-[calc(max(1rem,env(safe-area-inset-left))+10rem)]" : "bottom-[max(1rem,env(safe-area-inset-bottom))] w-60",
      )}
    >
      {outdoors && (
        // On a phone held sideways it would stand before the player: there it goes to the top, on the side the city's own panel leaves free.
        <Guidance className={cn("pointer-events-auto", touch && "[@media(max-height:32rem)]:fixed [@media(max-height:32rem)]:top-1.5 [@media(max-height:32rem)]:right-[max(0.75rem,env(safe-area-inset-right))] md:[@media(max-height:32rem)]:right-auto md:[@media(max-height:32rem)]:left-[max(0.75rem,env(safe-area-inset-left))] [@media(max-height:32rem)]:w-52")} />
      )}
      {shown && <MiniMap />}
    </div>
  );
}
