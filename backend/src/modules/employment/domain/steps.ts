import type { OnboardingStepCode } from "../../../config/employment.js";
import type { Locale } from "../../../common/i18n/locale.js";
import type { CompanyPerson } from "../../../generated/prisma/client.js";
import { inLocale, type Text } from "../../companies/text.js";
import { publicQuestion } from "../../recruitment/content/index.js";
import { TOOLS, WORKFLOW } from "../content/common.js";
import { dayOf, questionsOf } from "../content/index.js";
import { tr, type Section } from "../content/types.js";
import { personOf, type Terms } from "./terms.js";

const HOW_WE_WORK = tr("How we work", "Qanday ishlaymiz", "Как мы работаем");
const AI = tr("AI assistants", "Sunʼiy intellekt yordamchilari", "ИИ-помощники");

export interface Workplace { code: string; content: unknown; people: readonly CompanyPerson[] }

/** What a step of the first day shows: who speaks, what there is to read, and the task at its end. Questions come only with the present step. */
export function stepView(step: OnboardingStepCode, company: Workplace, terms: Terms, locale: Locale) {
  const day = dayOf(company.code);
  const { culture, aiRule } = company.content as { culture: Text[]; aiRule: Text };
  const says = (person: string, lines: readonly Text[]) => lines.map((text) => ({ person: personOf(company.people, person, locale), text: inLocale(text, locale) }));
  const read = (sections: readonly Section[]) => sections.map((s) => inLocale(s, locale));
  const task = day.tasks[terms.role];
  return {
    talk:
      step === "meet-hr" ? says(terms.hr, day.hr)
      : step === "meet-lead" ? says(terms.lead, day.lead)
      : step === "meet-mentor" ? says(terms.mentor, day.mentorSays)
      : step === "meet-team" ? day.colleagues.flatMap((c) => says(c.person, [c.says]))
      : step === "first-task" ? says(terms.mentor, [day.begin])
      : [],
    sections:
      step === "company-rules" ? read([{ title: HOW_WE_WORK, items: culture }, { title: AI, items: [aiRule] }])
      : step === "tools" ? read(TOOLS)
      : step === "documentation" ? read(day.documentation)
      : step === "workflow" ? read(WORKFLOW)
      : [],
    task: step === "first-task" && task ? inLocale(task, locale) : null,
  };
}

export const publicQuestions = (step: OnboardingStepCode, companyCode: string, locale: Locale) => questionsOf(step, dayOf(companyCode)).map((q) => publicQuestion(q, locale));
