import type { HiringStage, VacancyRole } from "../../../generated/prisma/enums.js";
import type { Locale } from "../../../common/i18n/locale.js";
import { inLocale } from "../../companies/text.js";
import type { Check } from "../../practice/domain/checks.js";
import { TECHNICAL } from "./questions.js";
import { HARD } from "./questions-hard.js";
import { FINAL, SCREENING } from "./talks.js";
import { BACKEND_TASKS } from "./tasks-backend.js";
import { FRONTEND_TASKS } from "./tasks-frontend.js";
import { FULLSTACK_TASKS } from "./tasks-fullstack.js";
import type { Question, Task, TaskPart } from "./types.js";

export const TASKS: readonly Task[] = [...FRONTEND_TASKS, ...BACKEND_TASKS, ...FULLSTACK_TASKS];
export const QUESTIONS: readonly Question[] = [...SCREENING, ...FINAL, ...TECHNICAL, ...HARD, ...TASKS.flatMap((t) => t.explain)];

const taskByCode = new Map(TASKS.map((t) => [t.code, t]));
const questionByCode = new Map(QUESTIONS.map((q) => [q.code, q]));
export const findTask = (code: string): Task | undefined => taskByCode.get(code);
export const findQuestion = (code: string): Question | undefined => questionByCode.get(code);

export const tasksFor = (role: VacancyRole, kind: Task["kind"]) => TASKS.filter((t) => t.role === role && t.kind === kind);
export function questionsFor(kind: HiringStage, role: VacancyRole): readonly Question[] {
  if (kind === "SCREENING") return SCREENING;
  if (kind === "FINAL_INTERVIEW") return FINAL;
  return TECHNICAL.filter((q) => q.roles.includes(role));
}
/** Added to the technical talk above Junior. */
export const hardQuestions = (role: VacancyRole): readonly Question[] => HARD.filter((q) => q.roles.includes(role));

/** What the grader needs. A failed check has nothing to say beyond its label: hints would tell the answer in a test. */
export const gradedPart = ({ checks, page, environment }: TaskPart) => ({
  checks: checks.map((c) => ({ ...c, label: c.label.en, hint: "" }) as Check),
  starterHtml: page ?? "",
  track: environment === "EXPRESS" ? ("EXPRESS" as const) : ("JAVASCRIPT" as const),
});

// ─── What leaves the server: each field is named here, so a key cannot slip out with the rest. ───

export function publicQuestion({ code, text, ask }: Question, locale: Locale) {
  const base = { code, text: inLocale(text, locale), type: ask.type };
  if (ask.type === "line") return { ...base, code: base.code, lines: ask.code.split("\n") };
  if (ask.type === "order") return { ...base, options: inLocale(ask.items, locale) };
  if (ask.type === "say") return { ...base, options: ask.options.map((o) => inLocale(o.text, locale)) };
  return { ...base, options: inLocale(ask.options, locale), ...(ask.code === undefined ? {} : { snippet: ask.code }) };
}

export function publicPart({ title, instructions, environment, page, css, starter, checks }: TaskPart, locale: Locale) {
  return {
    title: inLocale(title, locale),
    instructions: inLocale(instructions, locale),
    environment,
    page: page ?? "",
    css: css ?? "",
    starter,
    requirements: checks.map((c) => ({ id: c.id, label: inLocale(c.label, locale) })),
  };
}

