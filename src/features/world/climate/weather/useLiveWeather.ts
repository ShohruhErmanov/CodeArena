import { useEffect } from "react";
import { useWeather } from "./weatherStore";

/** Keeps the weather up to date while the page is looked at: a hidden tab asks for nothing. */
export function useLiveWeather(): void {
  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    const tick = async (returning = false) => {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const wait = await useWeather.getState().refresh(Date.now(), returning);
      if (stopped) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void tick(), wait);
    };
    const onReturn = () => void tick(true);
    void tick();
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("online", onReturn);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("online", onReturn);
    };
  }, []);
}
