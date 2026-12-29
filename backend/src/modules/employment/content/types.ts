import type { VacancyRole } from "../../../generated/prisma/enums.js";
import type { Text } from "../../companies/text.js";
import type { Question } from "../../recruitment/content/types.js";

export { same, tr } from "../../recruitment/content/types.js";

export interface Section { title: Text; items: Text[] }

/** The ticket shown at the end of the first day. The same ticket opens the pool of the position in modules/work/content. */
export interface FirstTask {
  title: Text;
  /** Who needs it, and why. */
  why: Text;
  done: Text[];
}

/** What one company adds to the first day. People are named by their codes in the companies seed. */
export interface CompanyDay {
  mentor: string;
  /** Two colleagues at the round of introductions, each with what they say. */
  colleagues: readonly { person: string; says: Text }[];
  benefits: Text[];
  hr: Text[];
  lead: Text[];
  mentorSays: Text[];
  /** About the culture and the rule for AI assistants, which come from the company's own record. */
  rules: Question[];
  documentation: Section[];
  documentationQuestions: Question[];
  tasks: Partial<Record<VacancyRole, FirstTask>>;
  /** The mentor's advice for the first task: where to begin, not how it is solved. */
  begin: Text;
}
