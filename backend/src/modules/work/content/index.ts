import { LEVELS, TICKET_XP } from "../../../config/progression.js";
import type { EmploymentLevel, VacancyRole } from "../../../generated/prisma/enums.js";
import type { Locale } from "../../../common/i18n/locale.js";
import { inLocale } from "../../companies/text.js";
import { reaches } from "../../employment/domain/standing.js";
import type { Check } from "../../practice/domain/checks.js";
import { ISHNAVIS } from "./ishnavis.js";
import { KARVONSOY } from "./karvonsoy.js";
import { TANGACHI } from "./tangachi.js";
import type { Project, Ticket, WorkFile } from "./types.js";

/** By the code of the company in the companies seed. */
export const PROJECTS: Readonly<Record<string, Project>> = { karvonsoy: KARVONSOY, ishnavis: ISHNAVIS, tangachi: TANGACHI };
export const TICKETS: readonly Ticket[] = Object.values(PROJECTS).flatMap((p) => p.tickets);

const byCode = new Map(TICKETS.map((t) => [t.code, t]));
export const findTicket = (code: string): Ticket | undefined => byCode.get(code);

export function projectOf(company: string): Project {
  const project = PROJECTS[company];
  if (!project) throw new Error(`No project is written for ${company}`);
  return project;
}

/** The pool of a position, in the order it is suggested. Whoever is further on begins with their own level and also gets what the levels below get. */
export const ticketsFor = (company: string, role: VacancyRole, level: EmploymentLevel): Ticket[] =>
  projectOf(company).tickets.filter((t) => t.roles.includes(role) && reaches(level, t.level)).sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level));

/** Prefixes that keep the two groups of checks apart in one report. */
export const REVIEW = "review-";
export const QA = "qa-";

/** What the grader needs: the acceptance criteria first, then the odd cases of QA, all in one run. */
export const gradedFile = ({ review, qa, page, environment }: WorkFile) => ({
  checks: [...review.map((c) => ({ ...c, id: REVIEW + c.id })), ...qa.map((c) => ({ ...c, id: QA + c.id }))].map((c) => ({ ...c, label: c.label.en, hint: "" }) as Check),
  starterHtml: page ?? "",
  track: environment === "EXPRESS" ? ("EXPRESS" as const) : ("JAVASCRIPT" as const),
});

/**
 * The scripts of a page do not run in the sandbox, so what the page gives (data, a server to talk to) is put before the
 * submitted code: on its first line, so that the line numbers of errors stay right, and without replacing what a check has set.
 */
export function gradedCode({ page }: WorkFile, code: string): string {
  const given = page?.match(/<script>([\s\S]*?)<\/script>/)?.[1];
  return given ? `{ ${given.replace(/^\s*(window\.\w+) = /gm, "$1 ??= ").replace(/; (window\.\w+) = /g, "; $1 ??= ").replace(/\s*\n\s*/g, " ")} } ${code}` : code;
}

// ─── What leaves the server: each field is named here, so that a check cannot slip out with the rest. ───

export const publicTicket = ({ code, level, title, difficulty, skills }: Ticket, locale: Locale) => ({ code, level, title: inLocale(title, locale), difficulty, skills, xp: TICKET_XP[difficulty] });

export const publicCriteria = ({ files }: Ticket, locale: Locale) =>
  files.map(({ file, review }) => ({ file, criteria: review.map((c) => ({ id: c.id, label: inLocale(c.label, locale) })) }));

/** Shown once the work has begun: the start of a later ticket holds what an earlier one asked for. */
export const publicFile = ({ file, environment, about, page, css, starter }: WorkFile, locale: Locale) => ({ file, environment, about: inLocale(about, locale), page: page ?? "", css: css ?? "", starter });
