import { describe, expect, it } from "vitest";
import { evaluatePromotion, requiresMentorApproval, type CareerMetrics } from "../../src/modules/career/domain/promotion.js";
import type { RankRequirementConfig } from "../../src/modules/career/domain/requirements.js";
import { RANKS } from "../../prisma/seed-data/ranks.js";

const empty: CareerMetrics = {
  xp: 0,
  rep: 0,
  verifiedSkillLevels: [],
  verifiedProjects: 0,
  averageCodeQuality: null,
  passedTechnicalAssessment: false,
  activeWeeks: 0,
  mentorApproved: false,
};

const junior = RANKS.find((r) => r.code === "JUNIOR")!.requirements;
const senior = RANKS.find((r) => r.code === "SENIOR")!.requirements;

const juniorReady: CareerMetrics = {
  ...empty,
  xp: 1000,
  verifiedSkillLevels: [2, 3, 2],
  verifiedProjects: 2,
  averageCodeQuality: 60,
  passedTechnicalAssessment: true,
};

describe("evaluatePromotion", () => {
  it("is eligible only when every requirement is met", () => {
    const result = evaluatePromotion(junior, juniorReady);
    expect(result.eligible).toBe(true);
    expect(result.checks.every((c) => c.met)).toBe(true);
  });

  it("does not promote on XP alone", () => {
    const result = evaluatePromotion(junior, { ...empty, xp: 1_000_000 });
    expect(result.eligible).toBe(false);
    expect(result.checks.find((c) => c.kind === "MIN_XP")?.met).toBe(true);
  });

  it.each([
    ["one skill below level", { verifiedSkillLevels: [2, 2, 1] }],
    ["one project short", { verifiedProjects: 1 }],
    ["quality below the bar", { averageCodeQuality: 59 }],
    ["no reviews yet", { averageCodeQuality: null }],
    ["assessment not passed", { passedTechnicalAssessment: false }],
    ["one XP short", { xp: 999 }],
  ])("blocks promotion when %s", (_label, change) => {
    expect(evaluatePromotion(junior, { ...juniorReady, ...change }).eligible).toBe(false);
  });

  it("reports progress per check", () => {
    const skills = evaluatePromotion(junior, { ...empty, verifiedSkillLevels: [5, 1, 2] }).checks.find((c) => c.kind === "VERIFIED_SKILLS");
    expect(skills).toMatchObject({ current: 2, required: 3, met: false });
  });

  it("requires mentor approval where configured", () => {
    expect(requiresMentorApproval(senior)).toBe(true);
    expect(requiresMentorApproval(junior)).toBe(false);
    const everythingButMentor: CareerMetrics = {
      xp: 10_000,
      rep: 400,
      verifiedSkillLevels: Array(8).fill(4),
      verifiedProjects: 12,
      averageCodeQuality: 80,
      passedTechnicalAssessment: true,
      activeWeeks: 20,
      mentorApproved: false,
    };
    expect(evaluatePromotion(senior, everythingButMentor).eligible).toBe(false);
    expect(evaluatePromotion(senior, { ...everythingButMentor, mentorApproved: true }).eligible).toBe(true);
  });

  it("treats a 0 quality minimum and disabled flags as no requirement", () => {
    const relaxed: RankRequirementConfig[] = [
      { kind: "MIN_AVERAGE_CODE_QUALITY", params: { score: 0 }, description: "" },
      { kind: "TECHNICAL_ASSESSMENT", params: { required: false }, description: "" },
      { kind: "MENTOR_APPROVAL", params: { required: false }, description: "" },
    ];
    expect(evaluatePromotion(relaxed, empty).eligible).toBe(true);
  });

  it("lists unmet requirements whose data sources arrive in later slices", () => {
    const result = evaluatePromotion(junior, empty);
    expect(result.pendingCapabilities).toEqual([]);
    expect(evaluatePromotion(senior, empty).pendingCapabilities).toEqual(["MENTOR_APPROVAL"]);
    // Since Slice 2, verified skills and technical assessments have real data sources.
    expect(result.pendingCapabilities).not.toContain("VERIFIED_SKILLS");
    expect(result.pendingCapabilities).not.toContain("TECHNICAL_ASSESSMENT");
    expect(result.pendingCapabilities).not.toContain("MIN_XP");
  });

  it("counts skills by the 4-level scale (Beginner 1 … Expert 4)", () => {
    const expert = evaluatePromotion([{ kind: "VERIFIED_SKILLS", params: { count: 2, minLevel: 4 }, description: "" }], { ...empty, verifiedSkillLevels: [4, 4, 3] });
    expect(expert.checks[0]).toMatchObject({ met: true, current: 2 });
  });

  it("is eligible for a rank with no requirements", () => {
    expect(evaluatePromotion([], empty)).toEqual({ eligible: true, checks: [], pendingCapabilities: [] });
  });
});
