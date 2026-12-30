import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { HOMES, STARTER_HOME } from "../../src/config/homes.js";
import { CAREER_QUIZ, TUTORIAL } from "../../src/config/tutorial.js";
import { ApiClient, registeredClient, uniqueUser } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");
const START = 5000;
const RIGHT = CAREER_QUIZ.map((q) => q.answer);

interface Identity { level: string; status: string; home: { code: string; equipment: string[] } }
interface Tutorial { missions: { code: string; steps: string[]; step: number; state: string; completedAt: string | null }[]; current: string | null; ready: boolean; quiz: unknown; paid?: number; wrong?: string[] }
interface Messages { items: { id: string; type: string; params: Record<string, unknown>; readAt: string | null }[]; total: number; unread: number }

const step = (client: ApiClient, mission: string, name: string, answers?: string[]) => client.post<Tutorial>(`/tutorial/missions/${mission}/steps`, { step: name, ...(answers ? { answers } : {}) });
const tutorial = async (client: ApiClient) => (await client.get<Tutorial>("/tutorial")).body.data!;
const mission = async (client: ApiClient, code: string) => (await tutorial(client)).missions.find((m) => m.code === code)!;
const messages = async (client: ApiClient) => (await client.get<Messages>("/notifications")).body.data!;
const balance = async (client: ApiClient) => (await client.get<{ balance: number }>("/economy/wallet")).body.data!.balance;
const count = async (table: string, userId: string) => Number((await sql<{ n: string }>(`SELECT count(*) AS n FROM ${table} WHERE user_id = $1`, [userId]))[0]!.n);

async function play(client: ApiClient, code: string) {
  for (const name of TUTORIAL.find((m) => m.code === code)!.steps) {
    const response = await step(client, code, name, name === "quiz" ? RIGHT : undefined);
    expect(response.status, `${code}/${name}: ${JSON.stringify(response.body)}`).toBe(200);
  }
}
/** An account as they were before this phase: without identity, home, wallet or messages. */
async function olderAccount() {
  const { userId, user } = await registeredClient(baseUrl, "life");
  const [id, email, name] = [randomUUID(), `old-${randomUUID().slice(0, 8)}@test.codearena.local`, `old ${randomUUID().slice(0, 8)}`];
  await sql("INSERT INTO users (id, email, password_hash, updated_at) SELECT $2, $3, password_hash, now() FROM users WHERE id = $1", [userId, id, email]);
  await sql("INSERT INTO developer_profiles (id, user_id, display_name, display_name_key, avatar, rank_id, xp, updated_at) SELECT $2, $3, $4, $4, avatar, rank_id, 777, now() FROM developer_profiles WHERE user_id = $1", [userId, randomUUID(), id, name]);
  const client = new ApiClient(baseUrl);
  expect((await client.post("/auth/login", { email, password: user.password })).status).toBe(200);
  return { client, userId: id };
}

describe("a new player", () => {
  it("is a junior looking for a job, with the starter home, one balance and one message", async () => {
    const { client, userId } = await registeredClient(baseUrl, "life");
    // Written at registration, before anything was looked at.
    for (const table of ["career_identities", "home_ownerships", "wallets", "notifications"]) expect(await count(table, userId), table).toBe(1);
    expect((await client.get<Identity>("/career-identity")).body.data).toMatchObject({ level: "JUNIOR", status: "UNEMPLOYED", home: { code: STARTER_HOME, equipment: HOMES[0]!.equipment } });
    expect(await balance(client)).toBe(START);
    // The CodeArena rank is another thing and still starts at the bottom.
    expect((await client.get<{ profile: { rank: { code: string } } }>("/auth/me")).body.data!.profile.rank.code).toBe("INTERN");
  });

  it("is created once when the same registration arrives many times at once", async () => {
    const user = uniqueUser("life");
    const statuses = await Promise.all(Array.from({ length: 5 }, async () => (await new ApiClient(baseUrl).post("/auth/register", user)).status));
    expect(statuses.sort()).toEqual([201, 409, 409, 409, 409]);
    const [{ id }] = (await sql<{ id: string }>("SELECT id FROM users WHERE email = $1", [user.email])) as [{ id: string }];
    for (const table of ["career_identities", "home_ownerships", "coin_transactions"]) expect(await count(table, id), table).toBe(1);
  });

  it("gets the same when the account is older, once, without extra coins and with its progress untouched", async () => {
    const { client, userId } = await olderAccount();
    const seen = await Promise.all(Array.from({ length: 6 }, () => client.get<Identity>("/career-identity")));
    expect(seen.map((r) => r.status)).toEqual(Array(6).fill(200));
    for (const table of ["career_identities", "home_ownerships", "notifications"]) expect(await count(table, userId), table).toBe(1);
    expect(await count("coin_transactions", userId)).toBe(0);
    expect((await client.get<{ xp: number }>("/developer/profile")).body.data!.xp).toBe(777);
  });

  it("cannot live in two homes, whatever is written", async () => {
    const { userId } = await registeredClient(baseUrl, "life");
    await expect(sql("INSERT INTO home_ownerships (id, user_id, home_code, price_paid, is_current) VALUES ($1, $2, 'other', 0, true)", [randomUUID(), userId])).rejects.toThrow(/home_ownerships_one_current/);
  });
});

describe("tutorial", () => {
  it("needs a session and the CSRF header", async () => {
    const anonymous = new ApiClient(baseUrl);
    for (const path of ["/tutorial", "/career-identity", "/notifications"]) expect((await anonymous.get(path)).status, path).toBe(401);
    expect((await step(anonymous, "welcome", "move")).status).toBe(401);
    const { client } = await registeredClient(baseUrl, "life");
    expect((await client.post("/tutorial/skip", undefined, { csrf: false })).body.error?.code).toBe("CSRF_HEADER_MISSING");
  });

  it("counts steps in their order, once each, and keeps them for the next visit", async () => {
    const { client, user } = await registeredClient(baseUrl, "life");
    expect((await step(client, "welcome", "look")).body.error?.code).toBe("TUTORIAL_STEP_ORDER");
    const sent = await Promise.all(Array.from({ length: 5 }, () => step(client, "welcome", "move")));
    expect(sent.map((r) => r.status)).toEqual(Array(5).fill(200));
    const elsewhere = new ApiClient(baseUrl);
    await elsewhere.post("/auth/login", { email: user.email, password: user.password });
    expect(await mission(elsewhere, "welcome")).toMatchObject({ step: 1, state: "IN_PROGRESS" });
  });

  it("keeps later missions shut", async () => {
    const { client } = await registeredClient(baseUrl, "life");
    expect((await step(client, "visit-home", "use-computer")).body.error?.code).toBe("TUTORIAL_MISSION_CLOSED");
    for (const m of ["welcome", "visit-home", "understand-career", "into-the-city"]) await play(client, m);
    // Nobody has learnt anything yet, whatever the client says.
    await step(client, "first-lesson", "visit-frontend-campus");
    expect((await step(client, "first-lesson", "solve-challenge")).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    await client.post("/tutorial/missions/first-lesson/skip");
    for (const m of ["city-life", "explore-companies"]) await play(client, m);
    expect((await step(client, "prove-skills", "prove-skill")).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    await client.post("/tutorial/missions/prove-skills/skip");
    // Steps of the job search count when the records show them, not when the client says so.
    expect(await tutorial(client)).toMatchObject({ current: "prepare-application", ready: false });
    expect((await step(client, "prepare-application", "write-cv")).body.error?.code).toBe("TUTORIAL_NOT_PROVEN");
    expect(await balance(client)).toBe(START + 250);
    expect((await step(client, "first-offer", "answer-offer")).body.error?.code).toBe("TUTORIAL_MISSION_CLOSED");
    expect((await client.post("/tutorial/missions/first-offer/skip")).body.error?.code).toBe("TUTORIAL_MISSION_CLOSED");
    expect((await step(client, "nonsense", "move")).status).toBe(404);
    expect((await step(client, "welcome", "nonsense")).status).toBe(404);
  });

  it("pays for the quiz only when every answer is right, once, however often it is sent or replayed", async () => {
    const { client, userId } = await registeredClient(baseUrl, "life");
    await play(client, "welcome");
    await play(client, "visit-home");
    await step(client, "understand-career", "read-path");
    expect(await balance(client)).toBe(START);
    expect((await step(client, "understand-career", "quiz")).body.error?.code).toBe("QUIZ_INCOMPLETE");
    const wrong = await step(client, "understand-career", "quiz", [RIGHT[0]!, "coins", RIGHT[2]!]);
    expect(wrong.body.data!.wrong).toEqual(["promotion"]);
    expect(await balance(client)).toBe(START);
    const paid = await Promise.all(Array.from({ length: 6 }, () => step(client, "understand-career", "quiz", RIGHT)));
    expect(paid.map((r) => r.body.data!.paid ?? 0).sort()).toEqual([0, 0, 0, 0, 0, 250]);
    expect((await client.post("/tutorial/missions/understand-career/replay")).status).toBe(200);
    expect(await mission(client, "understand-career")).toMatchObject({ state: "IN_PROGRESS", step: 0 });
    await play(client, "understand-career");
    expect(await balance(client)).toBe(START + 250);
    const rows = await sql<{ amount: number; source: string; code: string }>("SELECT amount, source, code FROM coin_transactions WHERE user_id = $1 AND type <> 'INITIAL_BALANCE'", [userId]);
    expect(rows).toEqual([{ amount: 250, source: "TUTORIAL", code: "understand-career" }]);
    expect((await messages(client)).items.filter((n) => n.type === "TUTORIAL_REWARD")).toHaveLength(1);
  });

  it("never sends the answers", async () => {
    const { client } = await registeredClient(baseUrl, "life");
    expect(JSON.stringify((await client.get("/tutorial")).body)).not.toMatch(/"answers?"/);
  });

  it("can be skipped, in part or as a whole, pays nothing for that, and can be played later", async () => {
    const { client } = await registeredClient(baseUrl, "life");
    await client.post("/tutorial/missions/welcome/skip");
    expect((await tutorial(client)).current).toBe("visit-home");
    expect((await client.post<Tutorial>("/tutorial/skip")).body.data!.current).toBeNull();
    expect(await balance(client)).toBe(START);
    // Every mission can be played by now, so ending the tutorial skips them all.
    expect((await tutorial(client)).missions.map((m) => m.state)).toEqual(TUTORIAL.map(() => "SKIPPED"));
    await client.post("/tutorial/missions/understand-career/replay");
    await play(client, "understand-career");
    expect(await balance(client)).toBe(START + 250);
  });

  it("leaves a completed mission completed when its replay is skipped, and refuses to replay an unfinished one", async () => {
    const { client } = await registeredClient(baseUrl, "life");
    expect((await client.post("/tutorial/missions/welcome/replay")).body.error?.code).toBe("TUTORIAL_NOT_FINISHED");
    await play(client, "welcome");
    await client.post("/tutorial/missions/welcome/replay");
    await client.post("/tutorial/missions/welcome/skip");
    expect((await mission(client, "welcome")).state).toBe("COMPLETED");
  });

  it("accepts no reward, player or state from the client, and answers in the reader's language", async () => {
    const { client } = await registeredClient(baseUrl, "life");
    for (const extra of [{ reward: 9999 }, { userId: randomUUID() }, { state: "COMPLETED" }]) {
      expect((await client.post("/tutorial/missions/welcome/steps", { step: "move", ...extra })).body.error?.code).toBe("VALIDATION_FAILED");
    }
    client.language = "uz";
    expect((await step(client, "welcome", "look")).body.error?.message).toBe("Avval oldingi qadamlarni bajaring");
  });
});

describe("notifications", () => {
  it("are read by their owner only", async () => {
    const [a, b] = [await registeredClient(baseUrl, "life"), await registeredClient(baseUrl, "life")];
    const first = await messages(a.client);
    expect(first).toMatchObject({ total: 1, unread: 1, items: [{ type: "WELCOME", readAt: null }] });
    const id = first.items[0]!.id;
    expect((await b.client.post(`/notifications/${id}/read`)).status).toBe(404);
    expect((await a.client.post<{ unread: number }>(`/notifications/${id}/read`)).body.data).toEqual({ unread: 0 });
    const { readAt } = (await messages(a.client)).items[0]!;
    await a.client.post(`/notifications/${id}/read`);
    expect((await messages(a.client)).items[0]!.readAt).toBe(readAt);
    expect((await b.client.post<{ unread: number }>("/notifications/read-all")).body.data).toEqual({ unread: 0 });
  });
});
