import { createJSONStorage, type StateStorage } from "zustand/middleware";

const memory = new Map<string, string>();

const memoryStorage: StateStorage = {
  getItem: (name) => memory.get(name) ?? null,
  setItem: (name, value) => void memory.set(name, value),
  removeItem: (name) => void memory.delete(name),
};

/**
 * localStorage when available, otherwise an in-memory fallback (tests, private
 * mode, blocked storage). Only preferences go here: never progress, currency or
 * anything the server will own.
 */
export const preferenceStorage = createJSONStorage(() => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const probe = "__codearena_probe__";
      window.localStorage.setItem(probe, "1");
      window.localStorage.removeItem(probe);
      return window.localStorage;
    }
  } catch {
    // Storage blocked: fall through to memory.
  }
  return memoryStorage;
});
