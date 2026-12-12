import { useSyncExternalStore } from "react";

const QUERY = "(pointer: coarse)";

function subscribe(onChange: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return (window.matchMedia?.(QUERY).matches ?? false) || navigator.maxTouchPoints > 0 && !window.matchMedia?.("(pointer: fine)").matches;
}

/**
 * True when the primary pointer is a finger (phones, tablets). Hybrid laptops
 * with a mouse report `pointer: fine` and keep the keyboard UI.
 */
export function useIsTouchDevice(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
