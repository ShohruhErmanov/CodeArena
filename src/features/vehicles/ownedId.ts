import type { OwnedCarCode } from "@/three/loaders/assetRegistry";

const OWNED = "owned:";
/** A player owns at most one car of each model, so the model names it among the cars of the world. */
export const ownedId = (code: OwnedCarCode) => `${OWNED}${code}`;
export const isOwnedId = (id: string) => id.startsWith(OWNED);
