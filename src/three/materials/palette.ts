/**
 * CodeArena world palette. Shared by scene code and (by value) by the Blender
 * tower script, so the GLB and the procedural environment read as one world.
 */
export const palette = {
  void: "#05070d",
  navy: "#0a1020",
  navyHorizon: "#121a33",
  charcoal: "#11151d",
  charcoalLight: "#1b2130",
  metal: "#2a3140",
  ground: "#0b0f17",
  electricBlue: "#3d8bff",
  electricBlueSoft: "#2a5bb8",
  violet: "#8b5cf6",
  violetSoft: "#5b3fa8",
  moonlight: "#cfd9ff",
} as const;

export type PaletteColor = (typeof palette)[keyof typeof palette];
