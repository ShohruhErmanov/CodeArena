import type { VacancyRole } from "../../../generated/prisma/enums.js";
import type { CheckSpec, JsonValue, RunCase } from "../../practice/domain/checks.js";
import type { Text } from "../../companies/text.js";

export const tr = (en: string, uz: string, ru: string): Text => ({ en, uz, ru });
/** Code and names read the same in every language. */
export const same = (text: string): Text => ({ en: text, uz: text, ru: text });

/** How a question is answered. Everything called `answer` or `points` is the key and never leaves the server (see content/public.ts). */
export type Ask =
  /** One right option. With `code`: read it first. */
  | { type: "choose"; code?: string; options: Text[]; answer: number }
  /** A reply in a talk; 2 is good, 1 acceptable, 0 poor. */
  | { type: "say"; options: { text: Text; points: 0 | 1 | 2 }[] }
  /** Put the items in order; `answer` lists the shown positions in their right order. */
  | { type: "order"; items: Text[]; answer: number[] }
  /** Point to a line of `code`, counted from 0. Several can be right. */
  | { type: "line"; code: string; answer: number[] };

export interface Question {
  code: string;
  /** Code of the catalogue skill it asks about; null for questions about working together. */
  skill: string | null;
  text: Text;
  ask: Ask;
}

/** A question of the technical talk and the roles it is asked. */
export interface TechnicalQuestion extends Question { roles: readonly VacancyRole[]; skill: string }

export type TaskCheck = CheckSpec & { id: string; label: Text };

/** One piece of code to write. */
export interface TaskPart {
  title: Text;
  /** Lines beginning with "- " are a list. */
  instructions: Text;
  /** DOM: app.js on a given page; EXPRESS: a server; JS: functions without a page. */
  environment: "DOM" | "JS" | "EXPRESS";
  page?: string;
  css?: string;
  starter: string;
  checks: TaskCheck[];
  /** Pairing only: what the colleague says when asked. */
  hint?: Text;
}

export interface Task {
  code: string;
  role: VacancyRole;
  kind: "ASSESSMENT" | "PAIRING";
  /** Skill that a low result points to. */
  skill: string;
  title: Text;
  intro: Text;
  /** One after another. In a pairing session each goes on with the code of the one before. */
  parts: TaskPart[];
  /** Assessments: asked about the player's own code in the technical talk. */
  explain: Question[];
}

const quote = JSON.stringify;
export const run = (id: string, label: Text, ...cases: RunCase[]): TaskCheck => ({ id, label, type: "run", cases });
export const steps = (body: string, expect: JsonValue, before?: string): RunCase => ({ run: body, expect, ...(before === undefined ? {} : { before }) });
export const gives = (expression: string, expect: JsonValue): RunCase => steps(`return (${expression});`, expect);

/** Sends requests like ["POST /rooms", body] in order to the server and compares [status, body] of each. */
export const exchange = (requests: (string | [string, JsonValue])[], expect: [number, JsonValue][]): RunCase =>
  steps(
    `const answers = [];
for (const [line, body] of ${quote(requests.map((r) => (typeof r === "string" ? [r, null] : r)))}) {
  const [method, path] = line.split(" ");
  const r = await t.request(method, path, { ...(body === null ? {} : { body }), headers: {} });
  answers.push([r.status, /json/.test(r.headers["content-type"] ?? "") ? JSON.parse(r.body) : r.body]);
}
return answers;`,
    expect,
  );
/** The same, but only the statuses matter. */
export const statuses = (requests: (string | [string, JsonValue])[], expect: number[]): RunCase => {
  const all = exchange(requests, []);
  return { run: all.run.replace(/return answers;$/, "return answers.map(([status]) => status);"), expect };
};

/** Requests that must all be refused with a status and a text in `error`. */
export const refused = (status: number, requests: [string, JsonValue][]) =>
  steps(
    `const seen = [];
for (const [line, body] of ${quote(requests)}) {
  const [method, path] = line.split(" ");
  const r = await t.request(method, path, { body, headers: {} });
  let error = null;
  try { error = JSON.parse(r.body).error; } catch {}
  seen.push(r.status === ${status} && typeof error === "string" && error.length > 0);
}
return seen;`,
    requests.map(() => true),
  );

export const page = (title: string, body: string): string => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
  <script src="app.js" defer></script>
</head>
<body>
${body}
</body>
</html>
`;
