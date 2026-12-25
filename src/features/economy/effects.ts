import type { Effect } from "./api";

/** Read every frame by the player's movement, so it lives outside React. Cosmetic for the server: speed decides no pay. */
let active: { percent: number; until: number }[] = [];

export function setEffects(effects: readonly Effect[], serverAhead: number): void {
  active = effects.map((e) => ({ percent: e.speedPercent, until: e.activeUntil === null ? Infinity : Date.parse(e.activeUntil) - serverAhead }));
}

/** 1 = as always. What is kept adds to the best of what was eaten or drunk; two drinks do not add up. */
export function speedFactor(now = Date.now()): number {
  let kept = 0;
  let best = 0;
  for (const { percent, until } of active) {
    if (until === Infinity) kept += percent;
    else if (until > now && percent > best) best = percent;
  }
  return 1 + (kept + best) / 100;
}
