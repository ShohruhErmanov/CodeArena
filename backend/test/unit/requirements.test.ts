import { describe, expect, it } from "vitest";
import { isRequirementKind, parseRequirementParams, RequirementParamsError, REQUIREMENT_KINDS } from "../../src/modules/career/domain/requirements.js";
import { RANKS } from "../../prisma/seed-data/ranks.js";

describe("parseRequirementParams", () => {
  it("accepts valid parameters for every kind", () => {
    expect(parseRequirementParams("MIN_XP", { value: 1000 })).toEqual({ value: 1000 });
    expect(parseRequirementParams("VERIFIED_SKILLS", { count: 3, minLevel: 2 })).toEqual({ count: 3, minLevel: 2 });
    expect(parseRequirementParams("MENTOR_APPROVAL", { required: true })).toEqual({ required: true });
  });

  it.each([
    ["MIN_XP", { value: -1 }],
    ["MIN_XP", { value: 1.5 }],
    ["MIN_XP", { value: "1000" }],
    ["VERIFIED_SKILLS", { count: 3, minLevel: 9 }],
    ["VERIFIED_SKILLS", { count: 3, minLevel: 5 }],
    ["MIN_AVERAGE_CODE_QUALITY", { score: 101 }],
    ["MENTOR_APPROVAL", { required: "yes" }],
    ["ACTIVE_WEEKS", {}],
  ] as const)("rejects %s %j", (kind, params) => {
    expect(() => parseRequirementParams(kind, params)).toThrow(RequirementParamsError);
  });

  it("rejects unknown parameter keys (no silent extras)", () => {
    expect(() => parseRequirementParams("MIN_XP", { value: 1, bonus: 5 })).toThrow(/unknown parameter/);
  });

  it("rejects non-object parameters", () => {
    expect(() => parseRequirementParams("MIN_REP", null)).toThrow(RequirementParamsError);
    expect(() => parseRequirementParams("MIN_REP", [1])).toThrow(RequirementParamsError);
  });

  it("knows exactly the kinds in the database enum", () => {
    expect(REQUIREMENT_KINDS).toHaveLength(8);
    expect(isRequirementKind("MIN_XP")).toBe(true);
    expect(isRequirementKind("FREE_PROMOTION")).toBe(false);
  });
});

describe("seed rank ladder", () => {
  it("defines 7 consecutive levels with valid requirements", () => {
    expect(RANKS.map((r) => r.level)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const rank of RANKS) {
      for (const requirement of rank.requirements) {
        expect(() => parseRequirementParams(requirement.kind, requirement.params)).not.toThrow();
      }
    }
  });

  it("never lets XP alone promote: every rank above Intern needs skills, projects and an assessment", () => {
    for (const rank of RANKS.slice(1)) {
      const kinds = rank.requirements.map((r) => r.kind);
      expect(kinds, rank.code).toEqual(expect.arrayContaining(["MIN_XP", "VERIFIED_SKILLS", "VERIFIED_PROJECTS", "TECHNICAL_ASSESSMENT"]));
    }
  });

  it("requires mentor approval from Senior upwards", () => {
    for (const rank of RANKS.filter((r) => r.level >= 4)) {
      expect(rank.requirements.some((r) => r.kind === "MENTOR_APPROVAL"), rank.code).toBe(true);
    }
  });
});
