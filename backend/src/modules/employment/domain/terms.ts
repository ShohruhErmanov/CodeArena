import type { Locale } from "../../../common/i18n/locale.js";
import type { CompanyPerson } from "../../../generated/prisma/client.js";
import type { EmploymentLevel, VacancyKind, VacancyRole, WorkFormat } from "../../../generated/prisma/enums.js";
import { inLocale, type Text } from "../../companies/text.js";

/** What stands in `job_offers.terms`: everything one agrees to, apart from the pay, which can still be talked about. */
export interface Terms {
  title: Text;
  department: Text;
  duties: Text[];
  benefits: Text[];
  conditions: Text[];
  role: VacancyRole;
  kind: VacancyKind;
  level: EmploymentLevel;
  format: WorkFormat;
  payMin: number;
  payMax: number;
  sprintTickets: number;
  probationSprints: number;
  /** Codes of people of the company. */
  hr: string;
  lead: string;
  mentor: string;
  colleagues: string[];
}

export function personOf(people: readonly CompanyPerson[], code: string, locale: Locale) {
  const person = people.find((p) => p.code === code)!;
  return { code, staffId: person.staffId, ...inLocale(person.content as unknown as { name: Text; title: Text }, locale) };
}

/** The agreed terms in one language, with the people by name. */
export function termsView(terms: Terms, people: readonly CompanyPerson[], locale: Locale) {
  const { hr, lead, mentor, colleagues, payMin, payMax, ...rest } = terms;
  const at = (code: string) => {
    const { name, title } = personOf(people, code, locale);
    return { name, title };
  };
  return { ...inLocale(rest, locale), band: { min: payMin, max: payMax }, people: { hr: at(hr), lead: at(lead), mentor: at(mentor), colleagues: colleagues.map(at) } };
}
