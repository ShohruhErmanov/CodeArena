import type { JobLevel } from "../../../config/progression.js";
import type { VacancyRole } from "../../../generated/prisma/enums.js";
import type { Text } from "../../companies/text.js";
import type { RunCase } from "../../practice/domain/checks.js";
import { run, type TaskCheck, type TaskPart } from "../../recruitment/content/types.js";

export { exchange, gives, page, refused, same, statuses, steps, tr } from "../../recruitment/content/types.js";

/** A hidden check and what a colleague writes when it fails: what happens, why it matters, where to look. Never the solution. */
export type WorkCheck = TaskCheck & { comment: Text };
export const must = (id: string, label: Text, comment: Text, ...cases: RunCase[]): WorkCheck => ({ ...run(id, label, ...cases), comment });

/** One file to change. Page and styles of a DOM file are given and read-only. */
export interface WorkFile extends Pick<TaskPart, "environment" | "page" | "css" | "starter"> {
  /** As it is called in the project, e.g. shop/basket.js. */
  file: string;
  /** What is there already and what the file has to offer. */
  about: Text;
  /** Acceptance criteria: each label is shown before the work begins. */
  review: WorkCheck[];
  /** Odd cases QA tries once the criteria are met. Label and report are shown after that. */
  qa: WorkCheck[];
}

export interface Ticket {
  code: string;
  /** Lowest level of the position that gets it. */
  level: JobLevel;
  roles: readonly VacancyRole[];
  difficulty: 1 | 2 | 3;
  /** Catalogue skills it exercises. */
  skills: readonly string[];
  /** Tickets that must be completed first. Whoever gets this ticket gets them too. */
  needs: readonly string[];
  title: Text;
  /** Who needs it, and why. */
  why: Text;
  files: readonly WorkFile[];
  hints: readonly [Text, Text, Text];
}

/** The project of one company with its pool of tickets, in the order they are suggested. People are codes of the companies seed. */
export interface Project {
  name: Text;
  about: Text;
  reviewer: string;
  qa: string;
  tickets: readonly Ticket[];
}
