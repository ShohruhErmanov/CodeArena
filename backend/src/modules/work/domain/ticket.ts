import type { TicketState } from "../../../generated/prisma/enums.js";

const AFTER_REVIEW = ["CHANGES_REQUESTED", "QA_FAILED", "APPROVED"] as const;

/** Every legal move of a ticket. Whatever is not here is refused, whoever asks. */
export const TRANSITIONS: Readonly<Record<TicketState, readonly TicketState[]>> = {
  ASSIGNED: ["IN_PROGRESS", "BACKLOG", "CANCELLED"],
  IN_PROGRESS: [...AFTER_REVIEW, "BACKLOG", "CANCELLED"],
  CHANGES_REQUESTED: [...AFTER_REVIEW, "BACKLOG", "CANCELLED"],
  QA_FAILED: [...AFTER_REVIEW, "BACKLOG", "CANCELLED"],
  // An approved pull request is merged before the sprint can close.
  APPROVED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  // A sprint was closed, or a job left, before the ticket was done. Code and hints stay with it.
  BACKLOG: ["ASSIGNED"],
  CANCELLED: ["ASSIGNED"],
};
const STATES = Object.keys(TRANSITIONS) as TicketState[];
export const canMove = (from: TicketState, to: TicketState): boolean => TRANSITIONS[from].includes(to);
export const canSubmit = (state: TicketState): boolean => canMove(state, "APPROVED");
/** Part of the open sprint and not done yet. */
export const OPEN_STATES = STATES.filter((s) => canMove(s, "CANCELLED"));
/** What goes back to the pool when a sprint is closed early. */
export const UNFINISHED_STATES = STATES.filter((s) => canMove(s, "BACKLOG"));

/** What came out of the two reviews. QA looks only at what the reviewer accepted. */
export const stateAfter = (review: boolean, qa: boolean): TicketState => (!review ? "CHANGES_REQUESTED" : !qa ? "QA_FAILED" : "APPROVED");
