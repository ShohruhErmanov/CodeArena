import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { EDUCATION_REWARDS, JOBS, PRODUCTS, REPAINT, SIDE_JOBS_PER_DAY, VENUES, type DeskJob } from "../../src/config/economy.js";
import { SOLUTIONS } from "../unit/practice-solutions.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");
const START = 5000;

interface Transaction { id: string; type: string; amount: number; balanceAfter: number; description: string; source: string; code: string; createdAt: string }
interface Wallet { balance: number; openingBalance: number; totalEarned: number; totalSpent: number; recent: Transaction[]; effects: { productCode: string; activeUntil: string | null; speedPercent: number }[] }
interface Shift { id: string; jobCode: string; status: string; step: number; steps: number; mistakes: number; reward: number; paid: number | null; stops: { id: string; x: number; z: number }[] | null; task: unknown; readyAt: string | null }
interface Garage { purchasedId?: string; xpBalance: number; vehicles: { id: string; paidWith: string; paint: string | null; purchasePrice: number }[] }

const wallet = async (client: ApiClient) => (await client.get<Wallet>("/economy/wallet")).body.data!;
const buy = (client: ApiClient, productCode: string, requestId: string = randomUUID()) => client.post<Wallet>("/economy/purchases", { productCode, requestId });
const priceOf = (code: string) => PRODUCTS.find((p) => p.code === code)!.price;
const ledger = (userId: string) => sql<{ type: string; amount: number; balance_after: number }>("SELECT type, amount, balance_after FROM coin_transactions WHERE user_id = $1 ORDER BY id", [userId]);

/** Coins as if earned: wallet and ledger together, as the server writes them. */
async function gift(userId: string, amount: number) {
  await sql("UPDATE wallets SET balance = balance + $2, total_earned = total_earned + $2 WHERE user_id = $1", [userId, amount]);
  await sql("INSERT INTO coin_transactions (user_id, type, amount, balance_after, description, source, code, idempotency_key) SELECT $1, 'OTHER_REWARD', $2, balance, 'Test', 'JOB', 'test', $3 FROM wallets WHERE user_id = $1", [userId, amount, `test:${randomUUID()}`]);
}
/** The books of a wallet: every row continues the last one, and the wallet is their sum. */
async function expectBalanced(userId: string) {
  const rows = await ledger(userId);
  let balance = 0;
  for (const row of rows) {
    balance += row.amount;
    expect(row.balance_after).toBe(balance);
  }
  const [w] = await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]);
  expect(w!.balance).toBe(balance);
  return balance;
}

describe("wallet: opening", () => {
  it("gives a new player exactly the starting balance, with its transaction", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    expect(await wallet(client)).toMatchObject({ balance: START, openingBalance: START, totalEarned: 0, totalSpent: 0, effects: [] });
    expect(await ledger(userId)).toEqual([{ type: "INITIAL_BALANCE", amount: START, balance_after: START }]);
  });

  it("never gives it again: not on sign-in, sign-out or by looking", async () => {
    const { client, user, userId } = await registeredClient(baseUrl, "coin");
    await buy(client, "coffee");
    for (let i = 0; i < 2; i += 1) {
      await client.post("/auth/logout");
      expect((await client.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
      expect((await wallet(client)).balance).toBe(START - priceOf("coffee"));
    }
    expect((await ledger(userId)).filter((t) => t.type === "INITIAL_BALANCE")).toHaveLength(1);
  });

  it("opens the wallet of an account older than the economy once, also when it is asked for many times at once", async () => {
    const { userId, user } = await registeredClient(baseUrl, "coin");
    const [id, email, name] = [randomUUID(), `old-${randomUUID().slice(0, 8)}@test.codearena.local`, `old ${randomUUID().slice(0, 8)}`];
    await sql("INSERT INTO users (id, email, password_hash, updated_at) SELECT $2, $3, password_hash, now() FROM users WHERE id = $1", [userId, id, email]);
    await sql("INSERT INTO developer_profiles (id, user_id, display_name, display_name_key, avatar, rank_id, xp, updated_at) SELECT $2, $3, $4, $4, avatar, rank_id, 777, now() FROM developer_profiles WHERE user_id = $1", [userId, randomUUID(), id, name]);
    const old = new ApiClient(baseUrl);
    expect((await old.post("/auth/login", { email, password: user.password })).status).toBe(200);
    const seen = await Promise.all(Array.from({ length: 6 }, () => wallet(old)));
    expect(seen.map((w) => w.balance)).toEqual(Array(6).fill(START));
    expect(await ledger(id)).toHaveLength(1);
    expect((await old.get<{ xp: number }>("/developer/profile")).body.data!.xp).toBe(777);
  });

  it("belongs to the session's player and needs one", async () => {
    const anonymous = new ApiClient(baseUrl);
    for (const path of ["/economy/wallet", "/economy/transactions", "/jobs"]) expect((await anonymous.get(path)).status).toBe(401);
    expect((await buy(anonymous, "coffee")).status).toBe(401);
    expect((await anonymous.get("/economy/catalog")).status).toBe(200);
    const [a, b] = [await registeredClient(baseUrl, "coin"), await registeredClient(baseUrl, "coin")];
    await buy(a.client, "lunch");
    expect((await wallet(b.client)).recent).toHaveLength(1);
    expect((await a.client.post("/economy/purchases", { productCode: "coffee", requestId: randomUUID() }, { csrf: false })).body.error?.code).toBe("CSRF_HEADER_MISSING");
  });
});

describe("shop", () => {
  it("takes the price, records the purchase and what it does", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const after = (await buy(client, "coffee")).body.data!;
    expect(after).toMatchObject({ balance: START - priceOf("coffee"), totalSpent: priceOf("coffee"), effects: [{ productCode: "coffee", speedPercent: 15 }] });
    expect(after.recent[0]).toMatchObject({ type: "PURCHASE", amount: -priceOf("coffee"), balanceAfter: after.balance, source: "PRODUCT", code: "coffee" });
    await expectBalanced(userId);
  });

  it("charges a repeated request once, however many arrive at once", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const requestId = randomUUID();
    const responses = await Promise.all(Array.from({ length: 8 }, () => buy(client, "energy-drink", requestId)));
    expect(responses.map((r) => r.status)).toEqual(Array(8).fill(200));
    expect((await wallet(client)).balance).toBe(START - priceOf("energy-drink"));
    expect(await ledger(userId)).toHaveLength(2);
  });

  it("keeps the balance right under many different payments at once, and never below zero", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const responses = await Promise.all(Array.from({ length: 30 }, () => buy(client, "lunch")));
    const paid = responses.filter((r) => r.status === 200).length;
    expect(paid).toBe(Math.floor(START / priceOf("lunch")));
    for (const r of responses) if (r.status !== 200) expect(r.body.error?.code).toBe("INSUFFICIENT_FUNDS");
    expect(await expectBalanced(userId)).toBe(START - paid * priceOf("lunch"));
  });

  it("sells what is kept once, and says what is missing without charging", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const both = await Promise.all([buy(client, "running-shoes"), buy(client, "running-shoes")]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(both.find((r) => r.status === 409)!.body.error?.code).toBe("PRODUCT_ALREADY_OWNED");
    for (let i = 0; i < 2; i += 1) expect((await buy(client, "lunch")).status).toBe(200);
    client.language = "uz";
    const refused = await buy(client, "lunch");
    expect(refused.body.error).toMatchObject({ code: "INSUFFICIENT_FUNDS", message: "CA Coins yetarli emas", details: { missing: 3 * priceOf("lunch") + priceOf("running-shoes") - START } });
    expect(await expectBalanced(userId)).toBe(START - priceOf("running-shoes") - 2 * priceOf("lunch"));
  });

  it("takes no price, amount or balance from the client, and has no way to add coins", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    for (const extra of [{ price: 1 }, { amount: -500 }, { balance: 9_999_999 }, { userId: randomUUID() }]) {
      expect((await client.post("/economy/purchases", { productCode: "coffee", requestId: randomUUID(), ...extra })).status).toBe(400);
    }
    for (const [method, path] of [["POST", "/economy/wallet"], ["PUT", "/economy/wallet"], ["PATCH", "/economy/wallet"], ["POST", "/economy/transactions"]] as const) {
      expect((await client.request(method, path, { balance: 1_000_000, amount: 1000 })).status).toBe(404);
    }
    expect((await client.patch("/developer/profile", { balance: 1_000_000 })).status).toBe(400);
    expect((await buy(client, "no-such-thing")).status).toBe(404);
    expect(await expectBalanced(userId)).toBe(START);
  });
});

describe("history", () => {
  it("lists income and payments apart, newest first, in pages", async () => {
    const { client } = await registeredClient(baseUrl, "coin");
    for (const code of ["coffee", "lunch", "energy-drink"]) await buy(client, code);
    const get = async (query: string) => (await client.get<Transaction[]>(`/economy/transactions${query}`)).body;
    expect((await get("?direction=OUT")).data!.map((t) => t.code)).toEqual(["energy-drink", "lunch", "coffee"]);
    expect((await get("?direction=IN")).data!.map((t) => t.type)).toEqual(["INITIAL_BALANCE"]);
    const second = await get("?page=2&pageSize=3");
    expect(second.data).toHaveLength(1);
    expect(second.meta).toEqual({ page: 2, pageSize: 3, total: 4 });
    expect((await client.get("/economy/transactions?direction=ALL")).status).toBe(400);
  });

  it("cannot be changed or falsified even in the database", async () => {
    const { userId } = await registeredClient(baseUrl, "coin");
    await expect(sql("UPDATE coin_transactions SET amount = 1 WHERE user_id = $1", [userId])).rejects.toThrow(/append-only/);
    await expect(sql("DELETE FROM coin_transactions WHERE user_id = $1", [userId])).rejects.toThrow(/append-only/);
    await expect(sql("UPDATE wallets SET balance = -1 WHERE user_id = $1", [userId])).rejects.toThrow(/wallets_/);
    await expect(sql("UPDATE wallets SET balance = balance + 1 WHERE user_id = $1", [userId])).rejects.toThrow(/adds_up/);
  });
});

describe("education", () => {
  const FIRST = "html-first-document";
  const reward = 10 * EDUCATION_REWARDS.coinsPerXp;
  const bonus = (reward * EDUCATION_REWARDS.firstTryPercent) / 100;
  const submit = (client: ApiClient, body = SOLUTIONS[FIRST]!) => client.post<{ passed: boolean; xpAwarded: number; coinsAwarded: number }>(`/practice/challenges/${FIRST}/submissions`, body);

  it("pays a solved challenge once, with a bonus for the first try, and leaves XP as it was", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const responses = await Promise.all(Array.from({ length: 5 }, () => submit(client)));
    const paid = responses.map((r) => r.body.data!.coinsAwarded).filter((c) => c > 0);
    expect(paid).toHaveLength(1);
    // The bonus depends on whether other submissions of the same moment were already written.
    expect([reward, reward + bonus]).toContain(paid[0]);
    expect(await expectBalanced(userId)).toBe(START + paid[0]!);
    const [profile] = await sql<{ xp: number; xp_spent: number }>("SELECT xp, xp_spent FROM developer_profiles WHERE user_id = $1", [userId]);
    expect(profile).toEqual({ xp: 10, xp_spent: 0 });
    expect((await submit(client)).body.data!.coinsAwarded).toBe(0);
  });

  it("pays the bonus for the first try only, and nothing for a failed one", async () => {
    const [quick, slow] = [await registeredClient(baseUrl, "coin"), await registeredClient(baseUrl, "coin")];
    expect((await submit(quick.client)).body.data!.coinsAwarded).toBe(reward + bonus);
    expect((await submit(slow.client, { html: "", css: "" })).body.data).toMatchObject({ passed: false, coinsAwarded: 0 });
    expect((await submit(slow.client)).body.data!.coinsAwarded).toBe(reward);
    expect((await wallet(slow.client)).totalEarned).toBe(reward);
  });

  it("pays the finished lesson once", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const lessons = (await client.get<{ lessons: { number: number; challenges: { code: string }[] }[] }>("/practice/lessons")).body.data!.lessons;
    const lesson = lessons.find((l) => l.challenges.some((c) => c.code === FIRST))!;
    for (const { code } of lesson.challenges) expect((await client.post<{ passed: boolean }>(`/practice/challenges/${code}/submissions`, SOLUTIONS[code])).body.data!.passed).toBe(true);
    const rows = await sql<{ amount: number; code: string }>("SELECT amount, code FROM coin_transactions WHERE user_id = $1 AND source = 'PRACTICE_LESSON'", [userId]);
    expect(rows).toEqual([{ amount: EDUCATION_REWARDS.lessonCompleted, code: String(lesson.number) }]);
    await expectBalanced(userId);
  });
});

describe("jobs", () => {
  const start = (client: ApiClient, jobCode: string) => client.post<Shift>("/jobs/shifts", { jobCode });
  /** Time passes: the clock of the shift is set back. */
  const later = (id: string) => sql("UPDATE job_shifts SET step_at = step_at - interval '5 minutes' WHERE id = $1", [id]);
  const answers = async (id: string) => (await sql<{ plan: { tasks: { answer: number }[] } }>("SELECT plan FROM job_shifts WHERE id = $1", [id]))[0]!.plan.tasks.map((t) => t.answer);
  const rest = (userId: string) => sql("UPDATE job_shifts SET finished_at = finished_at - interval '10 minutes' WHERE user_id = $1", [userId]);

  async function deliver(client: ApiClient, shift: Shift) {
    let last!: Shift;
    for (const [step, stop] of shift.stops!.entries()) {
      await later(shift.id);
      const response = await client.post<Shift>(`/jobs/shifts/${shift.id}/stops`, { step, x: stop.x + 1, z: stop.z });
      expect(response.status).toBe(200);
      last = response.body.data!;
    }
    return last;
  }

  it("pays a delivery once, after the last stop", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const shift = (await start(client, "courier")).body.data!;
    expect(shift).toMatchObject({ status: "ACTIVE", step: 0, steps: 3, paid: null });
    const done = await deliver(client, shift);
    expect(done).toMatchObject({ status: "COMPLETED", paid: shift.reward });
    const stop = shift.stops!.at(-1)!;
    const again = await Promise.all(Array.from({ length: 5 }, () => client.post<Shift>(`/jobs/shifts/${shift.id}/stops`, { step: 2, x: stop.x, z: stop.z })));
    for (const r of again) expect(r.body.data).toMatchObject({ status: "COMPLETED" });
    expect(await expectBalanced(userId)).toBe(START + shift.reward);
    expect((await wallet(client)).recent[0]).toMatchObject({ type: "JOB_REWARD", source: "JOB", code: "courier", amount: shift.reward });
  });

  it("pays once when the last step arrives many times at the same moment", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const shift = (await start(client, "taxi-driver")).body.data!;
    const [pickUp, drop] = shift.stops!;
    await later(shift.id);
    await client.post(`/jobs/shifts/${shift.id}/stops`, { step: 0, x: pickUp!.x, z: pickUp!.z });
    await later(shift.id);
    await Promise.all(Array.from({ length: 8 }, () => client.post(`/jobs/shifts/${shift.id}/stops`, { step: 1, x: drop!.x, z: drop!.z })));
    expect(await expectBalanced(userId)).toBe(START + shift.reward);
  });

  it("believes no stop that is elsewhere, too soon or out of order", async () => {
    const { client } = await registeredClient(baseUrl, "coin");
    const shift = (await start(client, "taxi-driver")).body.data!;
    const [pickUp, drop] = shift.stops!;
    const reach = (step: number, at: { x: number; z: number }) => client.post<Shift>(`/jobs/shifts/${shift.id}/stops`, { step, x: at.x, z: at.z });
    expect((await reach(0, pickUp!)).body.error?.code).toBe("JOB_TOO_FAST");
    await later(shift.id);
    expect((await reach(0, { x: pickUp!.x + 60, z: pickUp!.z })).body.error?.code).toBe("JOB_NOT_THERE");
    expect((await reach(1, drop!)).body.error?.code).toBe("JOB_WRONG_STEP");
    expect((await reach(0, pickUp!)).body.data).toMatchObject({ step: 1 });
    expect((await reach(1, drop!)).body.error?.code).toBe("JOB_TOO_FAST");
    expect((await client.post(`/jobs/shifts/${shift.id}/answers`, { step: 1, answer: 1 })).body.error?.code).toBe("JOB_TOO_FAST");
    expect((await wallet(client)).balance).toBe(START);
  });

  it("asks at the till without giving the answer away, pays less for mistakes and nothing after too many", async () => {
    const job = JOBS.find((j): j is DeskJob => j.code === "shop-assistant")!;
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const opened = await start(client, job.code);
    expect(JSON.stringify(opened.body)).not.toContain("answer");
    const shift = opened.body.data!;
    const right = await answers(shift.id);
    const say = async (id: string, step: number, answer: number) => {
      await later(id);
      return (await client.post<Shift>(`/jobs/shifts/${id}/answers`, { step, answer })).body.data!;
    };
    expect(await say(shift.id, 0, right[0]! + 1)).toMatchObject({ step: 0, mistakes: 1, status: "ACTIVE" });
    let last!: Shift;
    for (const [step, answer] of right.entries()) last = await say(shift.id, step, answer);
    const pay = Math.round((job.pay * (100 - job.mistakePercent)) / 100);
    expect(last).toMatchObject({ status: "COMPLETED", paid: pay });

    await rest(userId);
    const second = (await start(client, job.code)).body.data!;
    const [first] = await answers(second.id);
    for (let i = 0; i <= job.maxMistakes; i += 1) last = await say(second.id, 0, first! + 1);
    expect(last).toMatchObject({ status: "FAILED", paid: null });
    expect(await say(second.id, 0, first!)).toMatchObject({ status: "FAILED" });
    expect(await expectBalanced(userId)).toBe(START + pay);
  });

  it("allows one shift at a time, a break between two, and so many a day", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const racing = await Promise.all(Array.from({ length: 5 }, () => start(client, "courier")));
    expect(racing.filter((r) => r.status === 201)).toHaveLength(1);
    for (const r of racing) if (r.status !== 201) expect(r.body.error?.code).toBe("JOB_IN_PROGRESS");
    const shift = racing.find((r) => r.status === 201)!.body.data!;
    expect((await client.post<Shift>(`/jobs/shifts/${shift.id}/quit`)).body.data).toMatchObject({ status: "QUIT", paid: null });
    expect((await start(client, "courier")).body.error?.code).toBe("JOB_COOLDOWN");
    const limit = JOBS.find((j) => j.code === "courier")!.dailyLimit;
    // Finished today, but long enough ago (a run right after midnight UTC keeps to the same day).
    await sql("UPDATE job_shifts SET finished_at = finished_at - interval '1 hour' WHERE user_id = $1", [userId]);
    await sql("INSERT INTO job_shifts (id, user_id, job_code, status, plan, reward, paid, expires_at, finished_at) SELECT gen_random_uuid(), $1, 'courier', 'COMPLETED', '{}', 1, 1, now(), date_trunc('day', now() at time zone 'utc') at time zone 'utc' FROM generate_series(1, $2)", [userId, limit]);
    const refused = (await start(client, "courier")).body.error?.code;
    expect(refused).toBe("JOB_DAILY_LIMIT");
  });

  it("pays all side jobs together up to one daily limit, and starts none beyond it", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const today = async () => (await client.get<{ today: { earned: number; limit: number } }>("/jobs")).body.data!.today;
    expect(await today()).toEqual({ earned: 0, limit: SIDE_JOBS_PER_DAY });
    // Earned today at another job, all but 100 coins of it.
    await sql("INSERT INTO job_shifts (id, user_id, job_code, status, plan, reward, paid, expires_at, finished_at) VALUES (gen_random_uuid(), $1, 'office-clerk', 'COMPLETED', '{}', $2, $2, now(), date_trunc('day', now() at time zone 'utc') at time zone 'utc')", [userId, SIDE_JOBS_PER_DAY - 100]);
    const shift = (await start(client, "courier")).body.data!;
    expect(shift.reward).toBeGreaterThan(100);
    expect(await deliver(client, shift)).toMatchObject({ status: "COMPLETED", paid: 100 });
    expect(await today()).toEqual({ earned: SIDE_JOBS_PER_DAY, limit: SIDE_JOBS_PER_DAY });
    // A break later, but still today.
    await sql("UPDATE job_shifts SET finished_at = greatest(date_trunc('day', now() at time zone 'utc') at time zone 'utc', finished_at - interval '10 minutes') WHERE user_id = $1", [userId]);
    for (const job of JOBS) expect((await start(client, job.code)).body.error?.code, job.code).toBe("JOB_INCOME_LIMIT");
    expect(await expectBalanced(userId)).toBe(START + 100);
    // A new day begins at midnight UTC.
    await sql("UPDATE job_shifts SET finished_at = finished_at - interval '1 day' WHERE user_id = $1", [userId]);
    expect((await today()).earned).toBe(0);
    expect((await start(client, "courier")).status).toBe(201);
  });

  it("fails a shift whose time is over, and lets a new one begin", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const shift = (await start(client, "express-courier")).body.data!;
    await sql("UPDATE job_shifts SET expires_at = now() - interval '1 second' WHERE id = $1", [shift.id]);
    const [stop] = shift.stops!;
    expect((await client.post<Shift>(`/jobs/shifts/${shift.id}/stops`, { step: 0, x: stop!.x, z: stop!.z })).body.data).toMatchObject({ status: "FAILED", paid: null });
    expect((await start(client, "courier")).status).toBe(201);
    expect(await expectBalanced(userId)).toBe(START);
  });

  it("hides shifts from everybody else, and takes no pay from the client", async () => {
    const [a, b] = [await registeredClient(baseUrl, "coin"), await registeredClient(baseUrl, "coin")];
    const shift = (await start(a.client, "courier")).body.data!;
    const [stop] = shift.stops!;
    expect((await b.client.post(`/jobs/shifts/${shift.id}/stops`, { step: 0, x: stop!.x, z: stop!.z })).status).toBe(404);
    expect((await b.client.post(`/jobs/shifts/${shift.id}/quit`)).status).toBe(404);
    expect((await a.client.post("/jobs/shifts", { jobCode: "courier", reward: 99999 })).status).toBe(400);
    expect((await start(a.client, "president")).status).toBe(404);
  });
});

describe("cars for coins", () => {
  interface Model { code: string; priceXp: number; priceCoins: number }
  const model = async (code: string) => (await new ApiClient(baseUrl).get<Model[]>("/vehicles/catalog")).body.data!.find((m) => m.code === code)!;
  const buyCar = (client: ApiClient, modelCode: string) => client.post<Garage>("/vehicles/purchases", { modelCode, payWith: "COINS" });

  it("sells a car once for coins and leaves XP alone", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    const { priceCoins } = await model("bmw-m3-e36");
    expect((await buyCar(client, "bmw-m3-e36")).body.error?.code).toBe("INSUFFICIENT_FUNDS");
    expect((await client.get<Garage>("/vehicles/mine")).body.data!.vehicles).toEqual([]);
    await gift(userId, priceCoins);
    const responses = await Promise.all(Array.from({ length: 6 }, () => buyCar(client, "bmw-m3-e36")));
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    const garage = (await client.get<Garage>("/vehicles/mine")).body.data!;
    expect(garage).toMatchObject({ xpBalance: 0, vehicles: [{ paidWith: "COINS", purchasePrice: priceCoins, paint: null }] });
    expect(await expectBalanced(userId)).toBe(START);
    expect(await sql("SELECT 1 FROM xp_spendings WHERE user_id = $1", [userId])).toEqual([]);
  });

  it("never spends the same coins on two things bought at once", async () => {
    const { client, userId } = await registeredClient(baseUrl, "coin");
    await gift(userId, (await model("bmw-x5")).priceCoins - START);
    await Promise.all([buyCar(client, "bmw-x5"), buyCar(client, "bmw-m3-e36"), ...Array.from({ length: 10 }, () => buy(client, "lunch"))]);
    expect(await expectBalanced(userId)).toBeGreaterThanOrEqual(0);
  });

  it("repaints the own car at the auto service only, once per colour", async () => {
    const owner = await registeredClient(baseUrl, "coin");
    await gift(owner.userId, 20_000);
    const id = (await buyCar(owner.client, "bmw-m3-e36")).body.data!.purchasedId!;
    const before = (await wallet(owner.client)).balance;
    const paint = (color: string, client = owner.client) => client.post<Garage>(`/vehicles/${id}/paint`, { color });
    expect((await paint("red")).body.error?.code).toBe("VEHICLE_NOT_AT_SERVICE");
    const { x, z } = VENUES["auto-service"];
    await owner.client.post(`/vehicles/${id}/spawn`, { x: x + 100, z, yaw: 0 });
    expect((await paint("red")).body.error?.code).toBe("VEHICLE_NOT_AT_SERVICE");
    await owner.client.put(`/vehicles/${id}/place`, { x: x + 10, z, yaw: 0 });
    const clicks = await Promise.all([paint("red"), paint("red"), paint("red")]);
    expect(clicks.filter((r) => r.status === 200)).toHaveLength(1);
    expect(clicks.filter((r) => r.body.error?.code === "SAME_PAINT")).toHaveLength(2);
    expect((await wallet(owner.client)).balance).toBe(before - REPAINT.price);
    expect((await paint("invisible")).status).toBe(404);
    expect((await paint("blue", (await registeredClient(baseUrl, "coin")).client)).status).toBe(403);
    expect((await owner.client.get<Garage>("/vehicles/mine")).body.data!.vehicles[0]).toMatchObject({ paint: "red" });
    await expectBalanced(owner.userId);
  });
});
