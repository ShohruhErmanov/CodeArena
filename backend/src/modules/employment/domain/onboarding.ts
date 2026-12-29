import { ONBOARDING_STEPS, type OnboardingStepCode } from "../../../config/employment.js";

/** The step that is on now; null when the first day is over. The order is fixed, so gaps cannot be. */
export const currentStep = (done: ReadonlySet<string>): OnboardingStepCode | null => ONBOARDING_STEPS.find((step) => !done.has(step)) ?? null;
