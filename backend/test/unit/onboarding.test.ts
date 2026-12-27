import { describe, expect, it } from "vitest";
import { advance, ONBOARDING_EVENTS, type Progress } from "../../src/modules/onboarding/domain/progress.js";

const at = (status: Progress["status"], direction: Progress["direction"] = null): Progress => ({ status, direction });

describe("onboarding progress", () => {
  it("goes from the welcome to the destination", () => {
    let now = at("NOT_STARTED");
    now = advance(now, "INTRO_SHOWN");
    expect(now.status).toBe("INTRO_SHOWN");
    now = advance(now, "DETAILS_VIEWED");
    expect(now.status).toBe("DETAILS_VIEWED");
    now = advance(now, "DESTINATION_ACCEPTED", "FRONTEND");
    expect(now).toEqual(at("NAVIGATION_ACTIVE", "FRONTEND"));
    expect(advance(now, "ARRIVED", "FRONTEND")).toEqual(at("COMPLETED", "FRONTEND"));
  });

  it("can be skipped before a choice and taken up later", () => {
    for (const status of ["NOT_STARTED", "INTRO_SHOWN", "DETAILS_VIEWED"] as const) expect(advance(at(status), "DISMISSED").status).toBe("SKIPPED");
    expect(advance(at("SKIPPED"), "DESTINATION_ACCEPTED", "BACKEND")).toEqual(at("NAVIGATION_ACTIVE", "BACKEND"));
    const going = at("NAVIGATION_ACTIVE", "BACKEND");
    expect(advance(going, "DISMISSED")).toBe(going);
  });

  it("remembers a route that was switched off, and a change of mind", () => {
    const paused = advance(at("NAVIGATION_ACTIVE", "FRONTEND"), "NAVIGATION_PAUSED");
    expect(paused).toEqual(at("DESTINATION_SELECTED", "FRONTEND"));
    expect(advance(paused, "DESTINATION_ACCEPTED", "BACKEND")).toEqual(at("NAVIGATION_ACTIVE", "BACKEND"));
    expect(advance(paused, "ARRIVED", "FRONTEND").status).toBe("COMPLETED");
  });

  it("does not go back: what is completed stays, late and repeated events change nothing", () => {
    const done = at("COMPLETED", "FRONTEND");
    for (const event of ONBOARDING_EVENTS) expect(advance(done, event, "BACKEND")).toBe(done);
    const skipped = at("SKIPPED");
    for (const event of ["INTRO_SHOWN", "DETAILS_VIEWED", "DISMISSED", "NAVIGATION_PAUSED", "ARRIVED"] as const) expect(advance(skipped, event, "FRONTEND")).toBe(skipped);
    const going = at("NAVIGATION_ACTIVE", "FRONTEND");
    expect(advance(going, "DESTINATION_ACCEPTED", "FRONTEND")).toBe(going);
  });
});
