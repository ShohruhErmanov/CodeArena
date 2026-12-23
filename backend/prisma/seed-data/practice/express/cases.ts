import type { JsonValue, RunCase } from "../../../../src/modules/practice/domain/checks.js";
import type { L } from "../backend/types.js";

/** A text in the three languages, in one line. */
export const tr = (en: string, uz: string, ru: string): L => ({ en, uz, ru });

/** The same text in every language: code. */
export const same = (code: string): L => ({ en: code, uz: code, ru: code });

/** A request of a test case: "GET /tasks", or with a body (sent as JSON) and headers. */
export type TestRequest = string | [line: string, body: JsonValue] | [line: string, body: JsonValue | undefined, headers: Record<string, string>];

const SEND = `const send = async (line, body, headers) => {
  const [method, path] = line.split(" ");
  const r = await t.request(method, path, { ...(body === null ? {} : { body }), headers: headers ?? {} });
  return { ...r, data: /json/.test(r.headers["content-type"] ?? "") ? JSON.parse(r.body) : r.body };
};
`;

/**
 * Sends the requests in order to the learner's server and returns [status, body] of each.
 * JSON answers are parsed, so res.json and res.send of an object are equally right.
 */
const exchange = (requests: readonly TestRequest[]): string => {
  const list = requests.map((r) => (typeof r === "string" ? [r, null] : [r[0], r[1] ?? null, ...(r[2] ? [r[2]] : [])]));
  return `${SEND}const answers = [];\nfor (const [line, body, headers] of ${JSON.stringify(list)}) { const r = await send(line, body, headers); answers.push([r.status, r.data]); }\n`;
};

/** One request the learner may see, with the expected and the actual [status, body] in the failure message. */
export const call = (request: TestRequest, status: number, body: JsonValue, before?: string): RunCase => ({
  run: `${exchange([request])}return answers[0];`,
  expect: [status, body],
  show: typeof request === "string" ? request : request[1] === undefined ? request[0] : `${request[0]} ${JSON.stringify(request[1])}`,
  ...(before === undefined ? {} : { before }),
});

/** Several requests in a row; on failure only the check's hint is shown. */
export const calls = (requests: readonly TestRequest[], expect: Array<[number, JsonValue]>, before?: string): RunCase => ({
  run: `${exchange(requests)}return answers;`,
  expect,
  ...(before === undefined ? {} : { before }),
});

/** Several requests of which only the status matters. */
export const statuses = (requests: readonly TestRequest[], expect: number[], before?: string): RunCase => ({
  run: `${exchange(requests)}return answers.map((a) => a[0]);`,
  expect,
  ...(before === undefined ? {} : { before }),
});

/** Free-form steps after which `send(line, body, headers)` is available. */
export const steps = (body: string, expect: JsonValue, before?: string): RunCase => ({ run: `${SEND}${body}`, expect, ...(before === undefined ? {} : { before }) });
