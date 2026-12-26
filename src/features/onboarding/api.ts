import { api } from "@/lib/api/client";

/** The introduction for new players. The server decides who is new and keeps how far they are; it grants nothing. */
export type Direction = "FRONTEND" | "BACKEND";
export const DIRECTIONS: readonly Direction[] = ["FRONTEND", "BACKEND"];

/**
 * DESTINATION_SELECTED: a destination was accepted, its route is switched off. NAVIGATION_ACTIVE: the route is on, and
 * comes back on the next visit.
 */
export type OnboardingStatus = "NOT_STARTED" | "INTRO_SHOWN" | "DETAILS_VIEWED" | "DESTINATION_SELECTED" | "NAVIGATION_ACTIVE" | "COMPLETED" | "SKIPPED";
export interface Progress {
  status: OnboardingStatus;
  direction: Direction | null;
  /** This very request moved it on; of two tabs only one is told so. */
  changed: boolean;
}
export type OnboardingEvent =
  | { event: "INTRO_SHOWN" | "DETAILS_VIEWED" | "DISMISSED" | "NAVIGATION_PAUSED" }
  | { event: "DESTINATION_ACCEPTED" | "ARRIVED"; direction: Direction };

export const onboardingApi = {
  /** Null: an account older than the introduction, so not a new player. */
  progress: () => api.get<Progress | null>("/onboarding"),
  record: (event: OnboardingEvent) => api.post<Progress | null>("/onboarding/events", event),
};
