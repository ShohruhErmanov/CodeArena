import type { ContractState } from "../../../generated/prisma/enums.js";

/** Every legal move of a contract. An offer (before it) has its own row; ACTIVE is reached through completed tickets (modules/work). */
export const TRANSITIONS: Readonly<Record<ContractState, readonly ContractState[]>> = {
  PROBATION: ["ACTIVE", "ENDED"],
  ACTIVE: ["ENDED"],
  ENDED: [],
};
export const canMove = (from: ContractState, to: ContractState): boolean => TRANSITIONS[from].includes(to);
/** Contracts that are not over. The database allows one per user. */
export const RUNNING = (Object.keys(TRANSITIONS) as ContractState[]).filter((state) => TRANSITIONS[state].length > 0);
