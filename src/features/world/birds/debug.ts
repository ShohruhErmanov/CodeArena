import type { PerchingFlock } from "./perching";

/** QA hook: with ?debug in the URL the birds can be read by browser automation. Returns what takes it away again. */
export function showFlock(flock: PerchingFlock): () => void {
  if (!new URLSearchParams(window.location.search).has("debug")) return () => {};
  const target = window as unknown as { __codearenaBirds?: PerchingFlock };
  target.__codearenaBirds = flock;
  return () => {
    delete target.__codearenaBirds;
  };
}
