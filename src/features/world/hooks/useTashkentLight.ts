import { useEffect } from "react";
import { useCityLight } from "@/three/lighting/lightingConfig";

/** Keeps the city's light on Tashkent time while the 3D world is open. Causes no renders except at dawn and dusk. */
export function useTashkentLight(): void {
  useEffect(() => {
    let timer: number | undefined;
    const tick = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(tick, useCityLight.getState().follow(Date.now()));
    };
    tick();
    // Timers of a hidden tab are slowed down: catch up as soon as it is looked at again.
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
}
