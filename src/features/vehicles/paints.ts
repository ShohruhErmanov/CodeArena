/** Colours of the auto service (backend/src/config/economy.ts). null: the colour the car was sold in. No three.js here. */
export const PAINTS = {
  factory: null,
  white: "#eef1f4",
  black: "#0b0c0f",
  silver: "#9aa3ad",
  red: "#b3121d",
  blue: "#0f3fa8",
  green: "#0d5a35",
  yellow: "#e8b10a",
  orange: "#d9560b",
} as const satisfies Record<string, string | null>;
export type Paint = keyof typeof PAINTS;
