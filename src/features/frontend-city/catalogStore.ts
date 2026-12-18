import { create } from "zustand";
import { practiceApi, type Catalog } from "@/features/practice/api";
import { ApiRequestError } from "@/lib/api/client";
import type { Locale } from "@/i18n";

/**
 * The Practice catalogue as the city sees it. Low-frequency state only: it changes when a
 * request finishes, never per frame. Requests go through the shared practiceApi client
 * (cookie session, CSRF header, Accept-Language); the city never submits anything.
 *
 * - idle: nothing asked yet.
 * - signed-out: no session, so no request is made (the API would answer 401).
 * - offline: the API cannot be reached; the city stays usable without states.
 * - error: the last request failed; a catalogue loaded earlier is kept.
 */
export type CatalogStatus = "idle" | "loading" | "ready" | "signed-out" | "offline" | "error";

export interface CatalogError {
  code: string;
  message: string;
}

/** After a 429 the city waits this long before it asks again on its own. */
export const RATE_LIMIT_PAUSE_MS = 60_000;
/** Focus refreshes are skipped when the catalogue is younger than this. */
export const FOCUS_REFRESH_AFTER_MS = 15_000;

interface CatalogState {
  status: CatalogStatus;
  catalog: Catalog | null;
  /** Language of `catalog` (titles are translated by the server). */
  locale: Locale | null;
  error: CatalogError | null;
  loadedAt: number;
  pausedUntil: number;
  /**
   * Loads the catalogue for `locale`. A request already running for the same language is reused.
   * `force` ignores the freshness check (explicit refresh, returning from a challenge), not a rate-limit pause.
   */
  load: (locale: Locale, options?: { force?: boolean; now?: number }) => Promise<void>;
  /** Signed out or offline: drop user data. */
  reset: (status: "signed-out" | "offline" | "idle") => void;
}

let inflight: { locale: Locale; promise: Promise<void> } | null = null;

export const useCatalogStore = create<CatalogState>()((set, get) => ({
  status: "idle",
  catalog: null,
  locale: null,
  error: null,
  loadedAt: 0,
  pausedUntil: 0,
  load: (locale, { force = false, now = Date.now() } = {}) => {
    if (inflight && inflight.locale === locale) return inflight.promise;
    const state = get();
    if (now < state.pausedUntil) return Promise.resolve();
    const fresh = state.status === "ready" && state.locale === locale && now - state.loadedAt < FOCUS_REFRESH_AFTER_MS;
    if (fresh && !force) return Promise.resolve();
    set({ status: "loading" });
    const promise = practiceApi
      .catalog()
      .then((catalog) => {
        // A language switch while this was running: the newer request wins.
        if (inflight?.locale !== locale) return;
        set({ status: "ready", catalog, locale, error: null, loadedAt: Date.now() });
      })
      .catch((error: unknown) => {
        if (inflight?.locale !== locale) return;
        const code = error instanceof ApiRequestError ? error.code : "INTERNAL_ERROR";
        const message = error instanceof Error ? error.message : String(error);
        if (code === "UNAUTHENTICATED") set({ status: "signed-out", catalog: null, locale: null, error: null });
        else if (code === "NETWORK_ERROR") set({ status: "offline", error: { code, message } });
        else set({ status: "error", error: { code, message }, pausedUntil: code === "RATE_LIMITED" ? Date.now() + RATE_LIMIT_PAUSE_MS : 0 });
      })
      .finally(() => {
        if (inflight?.promise === promise) inflight = null;
      });
    inflight = { locale, promise };
    return promise;
  },
  reset: (status) => {
    inflight = null;
    set({ status, catalog: null, locale: null, error: null, loadedAt: 0 });
  },
}));
