import { randomUUID } from "node:crypto";
import { expect, inject } from "vitest";
import { ONBOARDING_STEPS } from "../../src/config/employment.js";
import { WORK_SOLUTIONS } from "../unit/work-solutions.js";
import { type ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

/** A player at work, over the real API: hiring, sprints and tickets. */
const baseUrl = inject("baseUrl");

export interface TicketRow { code: string; title: string; state: string | null; begun: boolean; waitsFor: { code: string }[] }
export interface Board {
  job: null | {
    state: string; onboarded: boolean; probation: { completed: number; needed: number };
    sprint: { number: number; tickets: TicketRow[] } | null; next: { number: number; size: number; suggested: string[] };
    pool: TicketRow[]; past: { number: number; planned: number; completed: number }[];
  };
}
export interface Answer { passed: boolean; remarks: { kind: string; file: string | null; label?: string; passed?: boolean; text: string | null; line?: number | null }[] }
export interface Ticket {
  state: string | null; inSprint: boolean; branch: string; files: { file: string; starter: string }[]; latest: { file: string; code: string }[] | null;
  criteria: { file: string; criteria: { id: string; label: string }[] }[]; hints: { given: string[]; left: number }; needs: { code: string; done: boolean }[];
  submissions: { number: number; title: string; durationMs: number; review: Answer; qa: Answer | null }[]; completedAt: string | null;
}
/** Nothing of a check may leave the server: what it runs, what it expects, or that it exists before it spoke. */
const KEYS = /"(cases|expect|run|before|checks|comment|solution|answer)"/;

export async function send<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const response = await client.request<T>(method, path, body);
  expect(JSON.stringify(response.body), `${method} ${path}`).not.toMatch(KEYS);
  return { status: response.status, data: response.body.data!, error: response.body.error as { code: string; message: string } | undefined };
}
export async function ok<T>(client: ApiClient, method: string, path: string, body?: unknown) {
  const { status, data, error } = await send<T>(client, method, path, body);
  expect(status, `${method} ${path}: ${JSON.stringify(error)}`).toBe(200);
  return data;
}
export const count = async (query: string, ...params: unknown[]) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM ${query}`, params))[0]!.n);

/** Hired through the offer; the first day is written as finished unless said otherwise (employment.test.ts walks it). */
export async function hire(client: ApiClient, userId: string, vacancy: string, attempt = 1) {
  const id = await offered(userId, vacancy, attempt);
  await ok(client, "POST", `/applications/${id}/offer/accept`);
  return settle(id);
}
/** An application that has come to its offer. */
export async function offered(userId: string, vacancy: string, attempt = 1) {
  const id = randomUUID();
  const outcome = { ruleVersion: 1, result: "JOB", total: 90, parts: [], weak: [], weakSkills: [], offered: vacancy };
  await sql("INSERT INTO job_applications (id, user_id, vacancy_code, state, attempt, resume, outcome, submitted_at, decided_at, updated_at) VALUES ($1, $2, $3, 'OFFER_PENDING', $4, '{}', $5, now(), now(), now())", [id, userId, vacancy, attempt, JSON.stringify(outcome)]);
  return id;
}
/** Writes the first day of the contract as finished. */
export async function settle(id: string) {
  const [contract] = await sql<{ id: string }>("SELECT id FROM employment_contracts WHERE application_id = $1", [id]);
  for (const step of ONBOARDING_STEPS) await sql("INSERT INTO onboarding_progress (contract_id, step) VALUES ($1, $2)", [contract!.id, step]);
  await sql("UPDATE employment_contracts SET onboarded_at = now() WHERE id = $1", [contract!.id]);
  return contract!.id;
}
export async function employee(vacancy: string) {
  const registered = await registeredClient(baseUrl, "daily");
  return { ...registered, contract: await hire(registered.client, registered.userId, vacancy) };
}
export const board = async (client: ApiClient) => (await ok<Board>(client, "GET", "/work")).job!;
export const plan = (client: ApiClient, tickets: string[]) => ok<Board>(client, "POST", "/work/sprints", { tickets });
export const at = (code: string) => `/work/tickets/${code}`;
export const pull = (code: string, files = WORK_SOLUTIONS[code]!.files) => ({ title: "Do what the ticket asks for", description: "It was wrong before; I tried the odd cases by hand.", files });
export const submit = (client: ApiClient, code: string, files?: string[]) => send<Ticket>(client, "POST", `${at(code)}/pull-requests`, pull(code, files));
export async function complete(client: ApiClient, code: string) {
  await ok(client, "POST", `${at(code)}/start`);
  const { data, error } = await submit(client, code);
  expect(data?.state, `${code}: ${JSON.stringify(error ?? data.submissions[0])}`).toBe("APPROVED");
  return ok<Ticket>(client, "POST", `${at(code)}/merge`);
}
