import { describe, expect, it } from "vitest";
import { COMPANIES } from "../backend/prisma/seed-data/companies";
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

  it("use only codes the client has words for", () => {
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
