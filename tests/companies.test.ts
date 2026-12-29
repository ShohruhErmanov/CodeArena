import { describe, expect, it } from "vitest";
import { COMPANIES } from "../backend/prisma/seed-data/companies";
import { DAYS } from "../backend/src/modules/employment/content";
import { NEGOTIATION, ONBOARDING_STEPS } from "../backend/src/config/employment";
import { employment } from "@/i18n/messages/employment";
import { companyInterior } from "@/features/company-interiors/data/companies";
import { companies } from "@/i18n/messages/companies";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";

/** The seed's companies against the client's city, rooms and words. */
describe("the seeded companies", () => {
  it("have rooms in a building one can enter, with their people among its staff", () => {
    for (const c of COMPANIES) {
      expect(LOCATIONS_BY_ID.has(c.buildingId), c.code).toBe(true);
      const layout = companyInterior(c.buildingId)!.layout;
      const staff = new Map(layout.staff.map((s) => [s.id, s]));
      for (const p of c.people) if (p.staffId) expect(staff.has(p.staffId), `${c.code}/${p.code}`).toBe(true);
      expect(staff.get("recruiter")?.role, c.code).toBe("recruiter");
      // Somebody with vacancies must be somebody one can talk to.
      expect(layout.interactions.some((i) => i.staff === "recruiter"), c.code).toBe(true);
    }
  });

  it("have a first working day whose people can be talked to in the building", () => {
    for (const c of COMPANIES) {
      const { layout } = companyInterior(c.buildingId)!;
      const talks = (person: string) => {
        const { staffId } = c.people.find((p) => p.code === person)!;
        return staffId !== undefined && layout.interactions.some((i) => i.staff === staffId);
      };
      const { mentor, colleagues } = DAYS[c.code]!;
      expect(layout.interactions.some((i) => i.staff === "team-lead"), c.code).toBe(true);
      expect(talks(mentor), `${c.code}: ${mentor}`).toBe(true);
      expect(colleagues.some((p) => talks(p.person)), c.code).toBe(true);
    }
  });

  it("use only codes the client has words for", () => {
    expect(Object.keys(employment.en.day.steps)).toEqual([...ONBOARDING_STEPS]);
    expect(Object.keys(employment.en.offer.ask.arguments)).toEqual([...NEGOTIATION.arguments]);
    for (const c of COMPANIES) {
      expect(companies.en.industry).toHaveProperty(c.industry);
      for (const stage of c.hiringStages) expect(companies.en.stage).toHaveProperty(stage);
      for (const v of c.vacancies) {
        expect(companies.en.role).toHaveProperty(v.role);
        expect(companies.en.format).toHaveProperty(v.format);
        expect(companies.en.kind).toHaveProperty(v.kind);
      }
    }
  });
});
