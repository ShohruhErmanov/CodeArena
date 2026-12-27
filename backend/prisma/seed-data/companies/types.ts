import type { SPRINT_PAY } from "../../../src/config/economy.js";
import type { CompanyIndustry, HiringStage, SkillLevel, VacancyKind, VacancyRole, WorkFormat } from "../../../src/generated/prisma/enums.js";
import type { Text } from "../../../src/modules/companies/text.js";

export type { Text };

export interface SeedPerson {
  code: string;
  department: string;
  /** Only a first name: the people are invented, and a full name could be somebody's. */
  name: Text;
  title: Text;
  /** What they say when the player talks to them. */
  says: Text;
  /** Who this is in the rooms of the company's building (id in the client's layout file), if anybody. */
  staffId?: string;
}

export interface SeedVacancy {
  code: string;
  department: string;
  role: VacancyRole;
  kind: VacancyKind;
  level: Exclude<keyof typeof SPRINT_PAY, "bandPercent" | "INTERNSHIP">;
  format: WorkFormat;
  /** CA Coins for a sprint, inside the band of SPRINT_PAY. */
  pay: readonly [min: number, max: number];
  title: Text;
  summary: Text;
  duties: Text[];
  expectations: Text[];
  /** Codes of the skills catalogue; each level must have an assessment that can verify it. */
  skills: { code: string; level: SkillLevel; required: boolean }[];
}

/** A company of the simulation: invented, without a real company's name, logo or salary. */
export interface SeedCompany {
  code: string;
  name: string;
  industry: CompanyIndustry;
  buildingId: string;
  /** Codes of the technologies list. */
  technologies: string[];
  hiringStages: HiringStage[];
  tagline: Text;
  about: Text;
  product: Text;
  culture: Text[];
  /** What the company says about AI assistants in its selection and its work. */
  aiRule: Text;
  departments: { code: string; name: Text; about: Text }[];
  people: SeedPerson[];
  vacancies: SeedVacancy[];
}
