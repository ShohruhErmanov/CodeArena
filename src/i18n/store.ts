import { create } from "zustand";
import { DEFAULT_LOCALE, isLocale, matchLocale, type Locale } from "./core";

/**
 * The interface language. Stored in this browser only (localStorage), so it survives
 * reloads and sign-out/sign-in and works before signing in; it needs no account data.
 */
const STORAGE_KEY = "codearena.locale";

function readStored(): Locale | null {
  try {
    const value = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

/** Saved choice, else the browser's preferred language when supported, else English. */
export function initialLocale(): Locale {
  const stored = readStored();
  if (stored) return stored;
  const languages = typeof navigator === "undefined" ? [] : navigator.languages?.length ? navigator.languages : [navigator.language];
  return languages.length ? matchLocale(languages.filter(Boolean)) : DEFAULT_LOCALE;
}

function applyToDocument(locale: Locale) {
  if (typeof document !== "undefined") document.documentElement.lang = locale;
}

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const useLocaleStore = create<LocaleState>((set) => ({
  locale: initialLocale(),
  setLocale: (locale) => {
    try {
      globalThis.localStorage?.setItem(STORAGE_KEY, locale);
    } catch {
      // Private mode or blocked storage: the choice still applies for this visit.
    }
    applyToDocument(locale);
    set({ locale });
  },
}));

applyToDocument(useLocaleStore.getState().locale);

/** For code outside React (the API client): the language in use right now. */
export const getLocale = (): Locale => useLocaleStore.getState().locale;
