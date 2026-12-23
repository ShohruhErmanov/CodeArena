import { useEffect } from "react";
import { create } from "zustand";
import { calendarAt, untilTomorrow, type Calendar } from "./season";

const same = (a: Calendar, b: Calendar) => a.season === b.season && a.turn === b.turn && a.newYear === b.newYear;

export const useCalendar = create<Calendar & { follow: (now: number) => void }>((set, get) => ({
  ...calendarAt(Date.now()),
  follow: (now) => {
    const next = calendarAt(now);
    if (!same(next, get())) set(next);
  },
}));

/** Timers stop while a computer sleeps, so the date is read again at least this often. */
const RECHECK = 10 * 60_000;

/** Turns the city's calendar at midnight in Tashkent. */
export function useTashkentCalendar(): void {
  useEffect(() => {
    let timer: number | undefined;
    const tick = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      useCalendar.getState().follow(now);
      timer = window.setTimeout(tick, Math.min(RECHECK, untilTomorrow(now) + 50));
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
}
