import { isJavaScript, isQuiz, parseChecks } from "../../../src/modules/practice/domain/checks.js";
import { assertSelectorsValid } from "../../../src/modules/practice/domain/validator.js";
import { BACKEND_CHALLENGES, BACKEND_LESSONS, BACKEND_MATERIALS } from "./backend/index.js";
import type { MaterialSource } from "./backend/materials.js";
import { EXPRESS_CHALLENGES, EXPRESS_LESSONS, EXPRESS_MATERIALS } from "./express/index.js";
import { CSS_ADVANCED_CHALLENGES } from "./css-advanced-challenges.js";
import { CSS_CHALLENGES } from "./css-challenges.js";
import { HTML_CHALLENGES } from "./html-challenges.js";
import { JS_ADVANCED_CHALLENGES } from "./js-advanced-challenges.js";
import { JS_BASICS_CHALLENGES } from "./js-basics-challenges.js";
import { JS_DATA_CHALLENGES } from "./js-data-challenges.js";
import { JS_DOM_CHALLENGES } from "./js-dom-challenges.js";
import { PRACTICE_LESSONS as FRONTEND_LESSONS } from "./lessons.js";
import { REACT_BASICS_CHALLENGES } from "./react-basics-challenges.js";
import { REACT_DASHBOARD_CHALLENGES } from "./react-dashboard-challenges.js";
import { REACT_STATE_CHALLENGES } from "./react-state-challenges.js";
import { REACT_TASK_CHALLENGES } from "./react-task-challenges.js";
import type { SeedChallenge, SeedLesson } from "./types.js";

export { BACKEND_MATERIALS, materialContent } from "./backend/index.js";
export { XP_BY_DIFFICULTY } from "./types.js";
export type { SeedChallenge, SeedLesson } from "./types.js";

/** Study materials by track. */
export const PRACTICE_MATERIALS: ReadonlyArray<{ track: "BACKEND" | "EXPRESS"; materials: readonly MaterialSource[] }> = [
  { track: "BACKEND", materials: BACKEND_MATERIALS },
  { track: "EXPRESS", materials: EXPRESS_MATERIALS },
];

/** Every lesson: the frontend curriculum (1–61), then Node.js (62–73) and Express.js (74–85). */
export const PRACTICE_LESSONS: SeedLesson[] = [...FRONTEND_LESSONS, ...BACKEND_LESSONS, ...EXPRESS_LESSONS];

/** Every challenge in curriculum order. Order within a lesson is the display order. */
export const PRACTICE_CHALLENGES: SeedChallenge[] = [
  ...HTML_CHALLENGES,
  ...CSS_CHALLENGES,
  ...CSS_ADVANCED_CHALLENGES,
  ...JS_BASICS_CHALLENGES,
  ...JS_DATA_CHALLENGES,
  ...JS_DOM_CHALLENGES,
  ...JS_ADVANCED_CHALLENGES,
  ...REACT_BASICS_CHALLENGES,
  ...REACT_STATE_CHALLENGES,
  ...REACT_TASK_CHALLENGES,
  ...REACT_DASHBOARD_CHALLENGES,
  ...BACKEND_CHALLENGES,
  ...EXPRESS_CHALLENGES,
];

const LIMITS = { title: 120, description: 500, learningObjective: 500, instructions: 6000, starter: 20_000 };

/**
 * Validates the whole curriculum before anything is written: unique codes, lessons that
 * exist and are active, prerequisites defined earlier (so there are no cycles), valid
 * checks and selectors, and text that fits the database columns. Throws on the first problem.
 */
export function validatePracticeContent(lessons = PRACTICE_LESSONS, challenges = PRACTICE_CHALLENGES): void {
  const lessonNumbers = new Set<number>();
  for (const lesson of lessons) {
    if (lessonNumbers.has(lesson.number)) throw new Error(`Lesson ${lesson.number} is defined twice`);
    lessonNumbers.add(lesson.number);
    if (lesson.status !== "ACTIVE" && !lesson.note) throw new Error(`Lesson ${lesson.number} needs a note explaining why it has no challenges`);
  }
  const seen = new Set<string>();
  for (const c of challenges) {
    const where = `Challenge ${c.code}`;
    if (!/^[a-z0-9-]{3,80}$/.test(c.code)) throw new Error(`${where}: code must be kebab-case, 3–80 characters`);
    if (seen.has(c.code)) throw new Error(`${where}: duplicate code`);
    const lesson = lessons.find((l) => l.number === c.lesson);
    if (!lesson || lesson.status !== "ACTIVE") throw new Error(`${where}: lesson ${c.lesson} is missing or not active`);
    for (const required of c.prerequisites) {
      if (!seen.has(required)) throw new Error(`${where}: prerequisite ${required} must be defined earlier`);
    }
    if (c.title.length > LIMITS.title || c.description.length > LIMITS.description || c.learningObjective.length > LIMITS.learningObjective) {
      throw new Error(`${where}: title, description or objective is too long`);
    }
    if (c.instructions.length > LIMITS.instructions) throw new Error(`${where}: instructions are too long`);
    if (c.starterHtml.length > LIMITS.starter || c.starterCss.length > LIMITS.starter || (c.starterJs ?? "").length > LIMITS.starter) throw new Error(`${where}: starter code is too long`);
    if (!Number.isInteger(c.estimatedMinutes) || c.estimatedMinutes <= 0) throw new Error(`${where}: estimatedMinutes must be a positive integer`);
    try {
      const checks = parseChecks(c.checks);
      assertSelectorsValid(checks);
      // The track, the grading and the starter code must agree: the client builds its editors from them.
      // Node.js challenges are either code (with starterJs) or quizzes (without); Express ones are always code.
      const quiz = isQuiz(checks);
      if (quiz && lesson.track !== "BACKEND") throw new Error("quiz checks belong to BACKEND lessons only");
      const scripted = lesson.track === "JAVASCRIPT" || lesson.track === "REACT" || lesson.track === "EXPRESS" || (lesson.track === "BACKEND" && !quiz);
      if (isJavaScript(checks) !== scripted || (c.starterJs !== undefined) !== scripted) throw new Error("JavaScript checks and starterJs belong to JAVASCRIPT, REACT, BACKEND and EXPRESS code lessons only");
      if ((lesson.track === "BACKEND" || lesson.track === "EXPRESS") && (c.starterHtml !== "" || c.starterCss !== "" || c.translations === undefined)) throw new Error("a backend challenge has no page or stylesheet and needs its translations");
      if (lesson.track === "REACT" && !c.starterHtml.includes('id="root"')) throw new Error("a React challenge needs a page with #root");
    } catch (error) {
      throw new Error(`${where}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
    seen.add(c.code);
  }
}
