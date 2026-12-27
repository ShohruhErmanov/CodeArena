import type { OnboardingDirection, OnboardingStatus } from "../../../generated/prisma/client.js";

export const DIRECTIONS = ["FRONTEND", "BACKEND"] as const satisfies readonly OnboardingDirection[];

/** What the player did, as the client reports it. */
export const ONBOARDING_EVENTS = ["INTRO_SHOWN", "DETAILS_VIEWED", "DISMISSED", "DESTINATION_ACCEPTED", "NAVIGATION_PAUSED", "ARRIVED"] as const;
export type OnboardingEvent = (typeof ONBOARDING_EVENTS)[number];
/** Events that are about one of the destinations. */
export const DIRECTED_EVENTS: ReadonlySet<OnboardingEvent> = new Set(["DESTINATION_ACCEPTED", "ARRIVED"]);

export interface Progress {
  status: OnboardingStatus;
  direction: OnboardingDirection | null;
}

const BEFORE_CHOICE: ReadonlySet<OnboardingStatus> = new Set(["NOT_STARTED", "INTRO_SHOWN", "DETAILS_VIEWED"]);
const CHOSEN: ReadonlySet<OnboardingStatus> = new Set(["DESTINATION_SELECTED", "NAVIGATION_ACTIVE"]);

/**
 * Where an event leads. Progress never goes back: an event that is late, repeated or from another tab returns the very
 * same object, which the caller need not store.
 */
export function advance(now: Progress, event: OnboardingEvent, direction: OnboardingDirection | null = null): Progress {
  switch (event) {
    case "INTRO_SHOWN":
      return now.status === "NOT_STARTED" ? { ...now, status: "INTRO_SHOWN" } : now;
    case "DETAILS_VIEWED":
      return now.status === "NOT_STARTED" || now.status === "INTRO_SHOWN" ? { ...now, status: "DETAILS_VIEWED" } : now;
    case "DISMISSED":
      return BEFORE_CHOICE.has(now.status) ? { ...now, status: "SKIPPED" } : now;
    case "DESTINATION_ACCEPTED":
      // Once completed it stays so; the player may still be shown the way to the other place.
      if (now.status === "COMPLETED" || !direction || (now.status === "NAVIGATION_ACTIVE" && now.direction === direction)) return now;
      return { status: "NAVIGATION_ACTIVE", direction };
    case "NAVIGATION_PAUSED":
      return now.status === "NAVIGATION_ACTIVE" ? { ...now, status: "DESTINATION_SELECTED" } : now;
    case "ARRIVED":
      return CHOSEN.has(now.status) && direction ? { status: "COMPLETED", direction } : now;
  }
}
