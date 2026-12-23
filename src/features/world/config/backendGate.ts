/**
 * The entrance arch of the Backend District. It spans the north avenue where the district begins, between the zebra
 * crossing and the first side street: the only strip where its pillars stand beside the pavements, not on them.
 * Built as one piece from ready-made models (ARCH in scripts/assets/build-backend-district.mjs), metres.
 */
import { PIECE_SIZE, type BackendPlacement, type Solid3 } from "./backendDistrict";

const Z = -36.7;
/** Distance of a pillar's middle from the middle of the avenue, and half its width. */
const PILLAR = { x: 8.8, half: 0.65 } as const;

export const GATE: BackendPlacement = { piece: "entrance-arch", x: 0, z: Z, height: PIECE_SIZE["entrance-arch"][1], solid: "none", accent: "node" };

/** Lowest point of the span over the avenue. */
export const GATE_CLEARANCE = 7.1;

export const GATE_SIGN = { text: "BACKEND", y: 8.36, size: 1.75, letterSpacing: 0.09, /** Just in front of the panel. */ offset: 0.43 } as const;

/** Only the pillars block the way. */
export const GATE_SOLIDS: readonly Solid3[] = [-1, 1].map((side) => ({
  id: `backend-gate-${side < 0 ? "west" : "east"}`,
  minX: side * PILLAR.x - PILLAR.half,
  maxX: side * PILLAR.x + PILLAR.half,
  minZ: Z - PILLAR.half,
  maxZ: Z + PILLAR.half,
  height: GATE.height,
}));
