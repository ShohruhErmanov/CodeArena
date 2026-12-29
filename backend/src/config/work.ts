/**
 * Daily work at a fictional company: tickets, simulated pull requests and sprints. How many tickets make a sprint and how long
 * probation lasts stands in config/employment.ts, what a sprint will pay in config/economy.ts. No imports, so that the web
 * client's tests can compare the codes with its texts.
 */

/** Hints of the mentor for each ticket, from a question to a pointer. They are recorded and cost nothing. */
export const HINTS = 3;

/** Longest file, pull request title and description, in characters. */
export const WORK_LIMITS = { code: 20_000, title: 120, description: 2000 } as const;

/** Shorter than this, a description cannot say why the change was needed; the reviewer then asks for the reason. It never blocks. */
export const DESCRIPTION_WORDS = 5;

/** What the reviewer notes without asking for changes. Only lines the player wrote are looked at. */
export const NOTE_RULES = ["VAR", "LOOSE_EQUALITY", "CONSOLE_LOG", "DEBUGGER", "INNER_HTML", "EMPTY_CATCH", "TODO", "PR_TITLE", "PR_DESCRIPTION"] as const;
export type NoteRule = (typeof NOTE_RULES)[number];

/** Submissions shown with a ticket; older ones stay stored. */
export const SUBMISSIONS_SHOWN = 10;
