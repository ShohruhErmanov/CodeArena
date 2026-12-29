import type { JobLevel } from "../../../config/progression.js";
import type { VacancyRole } from "../../../generated/prisma/enums.js";
import type { Text } from "../../companies/text.js";
import { tr } from "./types.js";

const LEVEL: Record<JobLevel, string> = { JUNIOR: "Junior", JUNIOR_PLUS: "Junior+", MIDDLE: "Middle" };
const ROLE: Record<VacancyRole, Text> = {
  FRONTEND: tr("frontend developer", "frontend dasturchi", "фронтенд-разработчик"),
  BACKEND: tr("backend developer", "backend dasturchi", "бэкенд-разработчик"),
  FULLSTACK: tr("full-stack developer", "full-stack dasturchi", "full-stack-разработчик"),
};

/** What a position is called after a promotion. Before it, the title of the vacancy stands. */
export function positionTitle(role: VacancyRole, level: JobLevel): Text {
  const { en, uz, ru } = ROLE[role];
  const name = LEVEL[level];
  return tr(`${name} ${en}`, `${name} ${uz}`, `${name} ${ru}`);
}
