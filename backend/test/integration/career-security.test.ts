import { randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, inject, it } from "vitest";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { at, complete, count, employee, offered, ok, plan, submit } from "./work-client.js";

/** Attacks on the whole API at once: every route of every controller, foreign ids, and payments racing each other. */
const baseUrl = inject("baseUrl");
const NOBODY = "00000000-0000-4000-8000-000000000000";

interface Route { method: string; path: string; open: boolean; roles: boolean }
/** Read from the controllers themselves, so that a new endpoint is tried without anybody thinking of it. */
function routes(): Route[] {
  const root = path.resolve(import.meta.dirname, "../../src/modules");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".controller.ts"));
  return files.flatMap((file) => {
    const text = readFileSync(path.join(root, file), "utf8");
    const [head, body] = [text.slice(0, text.indexOf("export class")), text.slice(text.indexOf("export class"))];
    const base = /@Controller\((?:"([^"]*)")?\)/.exec(head)?.[1] ?? "";
    // One member: its decorators up to the name of the method.
    return [...body.matchAll(/((?:^ {2}@[^\n]*\n(?:^ {4,}[^\n]*\n|^ {2}\}\)\n)*)+)/gm)].flatMap(([decorators]) => {
      const verb = /@(Get|Post|Put|Patch|Delete)\((?:"([^"]*)")?\)/.exec(decorators);
      if (!verb) return [];
      const full = `/${[base, verb[2]].filter(Boolean).join("/")}`.replace(/:code\b|:vacancyCode\b/g, "nothing").replace(/:(\w+)/g, NOBODY);
      return [{ method: verb[1]!.toUpperCase(), path: full, open: /@Public\(\)/.test(decorators + head), roles: /@Roles\(/.test(decorators + head) }];
    });
  });
}
const ROUTES = routes();

/** Coins as if earned: wallet and ledger together. */
async function gift(userId: string, amount: number) {
  await sql("UPDATE wallets SET balance = balance + $2, total_earned = total_earned + $2 WHERE user_id = $1", [userId, amount]);
  await sql(
    "INSERT INTO coin_transactions (user_id, type, amount, balance_after, description, source, code, idempotency_key) SELECT $1, 'OTHER_REWARD', $2, balance, 'Test', 'JOB', 'test', $3 FROM wallets WHERE user_id = $1",
    [userId, amount, randomUUID()],
  );
}
async function expectBalanced(userId: string) {
  let sum = 0;
  for (const row of await sql<{ amount: number; balance_after: number }>("SELECT amount, balance_after FROM coin_transactions WHERE user_id = $1 ORDER BY id", [userId])) {
    expect(row.balance_after).toBe((sum += row.amount));
    expect(sum).toBeGreaterThanOrEqual(0);
  }
  expect((await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]))[0]!.balance).toBe(sum);
}

describe("every endpoint", () => {
  it("is found by this test", () => {
    const written = readdirSync(path.resolve(import.meta.dirname, "../../src/modules"), { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".controller.ts"))
      .reduce((n, f) => n + (readFileSync(path.resolve(import.meta.dirname, "../../src/modules", f), "utf8").match(/^ {2}@(Get|Post|Put|Patch|Delete)\(/gm)?.length ?? 0), 0);
    expect(ROUTES.length).toBe(written);
    expect(ROUTES.length).toBeGreaterThan(100);
  });

  it("wants a session, unless it is one of the few public ones", async () => {
    const visitor = new ApiClient(baseUrl);
    for (const { method, path: url } of ROUTES.filter((r) => !r.open)) {
      expect((await visitor.request(method, url, method === "GET" ? undefined : {})).status, `${method} ${url}`).toBe(401);
    }
    expect(ROUTES.filter((r) => r.open).map((r) => `${r.method} ${r.path}`).sort()).toEqual([
      "GET /auth/session", "GET /career/ranks", "GET /companies", "GET /companies/nothing", "GET /economy/catalog", "GET /health",
      `GET /portfolio/${NOBODY}`, `GET /portfolio/${NOBODY}/projects`, `GET /portfolio/${NOBODY}/projects/${NOBODY}`, "GET /skills/categories", "GET /skills/nothing", "GET /skills/tree",
      "GET /projects/technologies", "GET /vacancies", "GET /vacancies/nothing", "GET /vehicles/catalog", "POST /auth/login", "POST /auth/register",
    ].sort());
  });

  it("refuses a write without the CSRF header", async () => {
    const { client } = await registeredClient(baseUrl, "sweep");
    for (const { method, path: url } of ROUTES.filter((r) => r.method !== "GET")) {
      expect((await client.request(method, url, {}, { csrf: false })).body.error?.code, `${method} ${url}`).toBe("CSRF_HEADER_MISSING");
    }
  });

  it("of administrators and mentors refuses a player", async () => {
    const { client } = await registeredClient(baseUrl, "sweep");
    const limited = ROUTES.filter((r) => r.roles);
    expect(limited.length).toBeGreaterThan(15);
    for (const { method, path: url } of limited) {
      expect((await client.request(method, url, method === "GET" ? undefined : {})).status, `${method} ${url}`).toBe(403);
    }
  });

  it("never breaks on nonsense", async () => {
    const { client } = await registeredClient(baseUrl, "sweep");
    const nonsense = [{}, [], { code: { $ne: null } }, { code: "' OR 1=1 --", balance: 1e9, price: 0, userId: NOBODY, role: "ADMIN" }];
    for (const { method, path: url } of ROUTES.filter((r) => r.method !== "GET" && !r.open && !r.path.startsWith("/auth"))) {
      for (const body of nonsense) expect((await client.request(method, url, body)).status, `${method} ${url} ${JSON.stringify(body)}`).toBeLessThan(500);
    }
  });
});

describe("somebody else's career", () => {
  it("cannot be read, moved or ended, whichever id one knows", async () => {
    const victim = await employee("karvonsoy-frontend-junior");
    const thief = await registeredClient(baseUrl, "thief");
    const waiting = await offered(victim.userId, "ishnavis-backend-junior");
    await gift(victim.userId, 60_000);
    expect((await victim.client.post("/housing/homes", { code: "improved-apartment" })).status).toBe(200);
    const [letter] = await sql<{ id: string }>("SELECT id FROM notifications WHERE user_id = $1 LIMIT 1", [victim.userId]);

    const tries: [string, string, unknown?][] = [
      ["GET", `/applications/${waiting}`], ["PUT", `/applications/${waiting}/letter`, { letter: "Mine now" }], ["POST", `/applications/${waiting}/submit`],
      ["POST", `/applications/${waiting}/withdraw`], ["POST", `/applications/${waiting}/stage/start`], ["POST", `/applications/${waiting}/stage/answers`, { answers: [{ code: "x", value: 0 }] }],
      ["POST", `/applications/${waiting}/stage/submissions`, { part: 0, code: "1" }], ["POST", `/applications/${waiting}/stage/hint`, { part: 0 }], ["POST", `/applications/${waiting}/stage/next`, { part: 0 }],
      ["GET", `/applications/${waiting}/offer`], ["POST", `/applications/${waiting}/offer/negotiate`, { pay: 10_000 }], ["POST", `/applications/${waiting}/offer/accept`],
      ["POST", `/applications/${waiting}/offer/transfer`], ["POST", `/applications/${waiting}/offer/decline`], ["POST", `/notifications/${letter!.id}/read`],
    ];
    for (const [method, url, body] of tries) expect((await thief.client.request(method, url, body)).status, `${method} ${url}`).toBe(404);
    // What has no id belongs to the session: the thief has no job, no payslip and only the free home.
    expect((await ok<{ job: unknown }>(thief.client, "GET", "/work")).job).toBeNull();
    expect((await thief.client.put("/housing/current", { code: "improved-apartment" })).body.error?.code).toBe("HOME_NOT_OWNED");
    expect((await thief.client.post("/employment/resign")).status).toBeGreaterThanOrEqual(400);

    expect((await sql<{ state: string }>("SELECT state FROM job_applications WHERE id = $1", [waiting]))[0]!.state).toBe("OFFER_PENDING");
    expect(await count("employment_contracts WHERE user_id = $1 AND ended_at IS NULL", victim.userId)).toBe(1);
  });
});

describe("payments racing each other", () => {
  it("from four shops at the same moment never spend a coin twice", async () => {
    const { client, userId } = await registeredClient(baseUrl, "race");
    await gift(userId, 60_000);
    const answers = await Promise.all([
      client.post("/housing/homes", { code: "improved-apartment" }), client.post("/housing/furniture", { code: "workstation" }), client.post("/housing/furniture", { code: "second-monitor" }),
      client.post("/vehicles/purchases", { modelCode: "bmw-x5", payWith: "COINS" }),
      ...Array.from({ length: 6 }, () => client.post("/economy/purchases", { productCode: "coffee", requestId: randomUUID() })),
      ...Array.from({ length: 3 }, () => client.post("/housing/homes", { code: "premium-apartment" })),
    ]);
    expect(answers.some((a) => a.status < 300)).toBe(true);
    for (const a of answers) expect(a.status, JSON.stringify(a.body.error)).toBeLessThan(500);
    await expectBalanced(userId);
  });

  it("pay the last ticket of a sprint once, however it is closed and looked at", async () => {
    const { client, userId } = await employee("karvonsoy-frontend-junior");
    const codes = ["karvonsoy-empty-basket", "karvonsoy-readable-price", "karvonsoy-apostrophe-search"];
    await plan(client, codes);
    for (const code of codes.slice(0, 2)) await complete(client, code);
    await ok(client, "POST", `${at(codes[2]!)}/start`);
    expect((await submit(client, codes[2]!)).data.state).toBe("APPROVED");
    const answers = await Promise.all([
      ...Array.from({ length: 5 }, () => client.post(`${at(codes[2]!)}/merge`)), ...Array.from({ length: 3 }, () => client.post("/work/sprints/close")),
      ...Array.from({ length: 4 }, () => client.get("/payroll")), ...Array.from({ length: 2 }, () => client.post("/employment/resign")),
    ]);
    for (const a of answers) expect(a.status, JSON.stringify(a.body.error)).toBeLessThan(500);
    expect(await count("coin_transactions WHERE user_id = $1 AND type = 'SALARY'", userId)).toBe(1);
    await expectBalanced(userId);
  });
});
