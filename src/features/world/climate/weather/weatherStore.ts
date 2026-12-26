import { create } from "zustand";
import { preferenceStorage } from "@/lib/storage";
import { openMeteo } from "./openMeteo";
import { scenarioReport, type Scenario } from "./scenarios";
import { isWeatherReport, type WeatherReport } from "./weather";

const MINUTE = 60_000;
/** Between two updates while the city is looked at. The provider has new values every 15 minutes. */
export const REFRESH_EVERY = 12 * MINUTE;
/** Returning to the tab asks again at once, unless the answer is younger than this. */
export const FRESH = MINUTE;
/** Tries again after a failure, waiting longer each time. */
const RETRY = [30_000, MINUTE, 2 * MINUTE, 5 * MINUTE, 10 * MINUTE];
/** An answer kept from an earlier visit says nothing about the sky after this long. */
const KEEP = 3 * 60 * MINUTE;
/** From then on the indicator says how old the weather is. */
export const STALE = 45 * MINUTE;
const TIMEOUT = 10_000;
const CACHE = "codearena.weather";

interface WeatherState {
  /** The last real answer. It stays when an update fails; null means the weather is not known. */
  report: WeatherReport | null;
  fetchedAt: number;
  /** Weather the player chose to try instead of the measured one, with its invented report. Not kept after the visit. */
  scenario: Scenario | null;
  tried: WeatherReport | null;
  choose: (scenario: Scenario | null) => void;
  /** Failures in a row. */
  failures: number;
  lastTry: number;
  /** Asks the provider when it is time to; returns the milliseconds until it is worth calling again. */
  refresh: (now: number, returning?: boolean) => Promise<number>;
}

interface Cached {
  report: WeatherReport;
  fetchedAt: number;
}

function readCache(now: number): Cached | null {
  const stored = preferenceStorage?.getItem(CACHE) as { state?: Partial<Cached> } | null | undefined;
  const { report, fetchedAt } = stored?.state ?? {};
  if (typeof fetchedAt !== "number" || fetchedAt > now || now - fetchedAt > KEEP || !isWeatherReport(report)) return null;
  return { report, fetchedAt };
}

/** What the city shows: the chosen weather, otherwise the measured one. */
export const reportInUse = ({ report, tried }: Pick<WeatherState, "report" | "tried">): WeatherReport | null => tried ?? report;

let running: Promise<void> | null = null;

export const useWeather = create<WeatherState>((set, get) => {
  const ask = async (now: number) => {
    set({ lastTry: now });
    try {
      const report = await openMeteo.fetchCurrent(AbortSignal.timeout(TIMEOUT));
      set({ report, fetchedAt: now, failures: 0 });
      preferenceStorage?.setItem(CACHE, { state: { report, fetchedAt: now } });
    } catch {
      // Offline, blocked or an odd answer: the last weather stays as it is and `refresh` says when to try again.
      set(({ failures }) => ({ failures: failures + 1 }));
    }
  };
  const due = () => {
    const { failures, fetchedAt, lastTry } = get();
    return failures > 0 ? lastTry + RETRY[Math.min(failures, RETRY.length) - 1]! : fetchedAt + REFRESH_EVERY;
  };
  return {
    report: null,
    fetchedAt: 0,
    scenario: null,
    tried: null,
    choose: (scenario) => set({ scenario, tried: scenario && scenarioReport(scenario, Date.now()) }),
    failures: 0,
    lastTry: 0,
    refresh: async (now, returning = false) => {
      // Another tab may have asked in the meantime.
      const cached = readCache(now);
      if (cached && cached.fetchedAt > get().fetchedAt) set({ ...cached, failures: 0 });
      const { fetchedAt, lastTry } = get();
      const isDue = returning ? now - Math.max(fetchedAt, lastTry) >= FRESH : now >= due();
      if (isDue || running) {
        running ??= ask(now).finally(() => {
          running = null;
        });
        await running;
      }
      return Math.max(1000, due() - now);
    },
  };
});
