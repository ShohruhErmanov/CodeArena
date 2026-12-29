import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { FURNITURE, HOMES, STARTER_HOME } from "../../src/config/homes.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { complete, count, employee, ok, plan, send } from "./work-client.js";

/** Homes and furniture end to end, over the real API and database. */
const baseUrl = inject("baseUrl");

interface Housing {
  homes: { code: string; price: number; upkeep: number; equipment: string[]; owned: boolean; current: boolean }[];
  furniture: { code: string; slot: string; price: number; owned: boolean; inUse: boolean }[];
  upkeep: { home: string | null; amount: number; maxPercent: number };
}
const housing = (client: ApiClient) => ok<Housing>(client, "GET", "/housing");
const buyHome = (client: ApiClient, code: string) => send<Housing>(client, "POST", "/housing/homes", { code });
const buyItem = (client: ApiClient, code: string) => send<Housing>(client, "POST", "/housing/furniture", { code });
const balance = async (client: ApiClient) => (await ok<{ balance: number }>(client, "GET", "/economy/wallet")).balance;
const ownedHomes = (h: Housing) => h.homes.filter((x) => x.owned).map((x) => x.code);
const livesIn = (h: Housing) => h.homes.filter((x) => x.current).map((x) => x.code);
const inUse = (h: Housing) => h.furniture.filter((x) => x.inUse).map((x) => x.code);
const priceOf = (code: string) => [...HOMES, ...FURNITURE].find((x) => x.code === code)!.price;

/** Coins as if earned: wallet and ledger together. */
async function gift(userId: string, amount: number) {
  await sql("UPDATE wallets SET balance = balance + $2, total_earned = total_earned + $2 WHERE user_id = $1", [userId, amount]);
  await sql("INSERT INTO coin_transactions (user_id, type, amount, balance_after, description, source, code, idempotency_key) SELECT $1, 'OTHER_REWARD', $2, balance, 'Test', 'JOB', 'test', $3 FROM wallets WHERE user_id = $1", [userId, amount, `test:${randomUUID()}`]);
}
async function rich(amount: number) {
  const registered = await registeredClient(baseUrl, "home");
  await gift(registered.userId, amount);
  return registered;
}
async function expectBalanced(userId: string) {
  const rows = await sql<{ amount: number; balance_after: number }>("SELECT amount, balance_after FROM coin_transactions WHERE user_id = $1 ORDER BY id", [userId]);
  let sum = 0;
  for (const row of rows) expect(row.balance_after).toBe((sum += row.amount));
  expect((await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]))[0]!.balance).toBe(sum);
}

describe("homes", () => {
  it("start with the free one; a beginner sees the others and cannot pay for them", async () => {
    expect((await new ApiClient(baseUrl).get("/housing")).status).toBe(401);
    const { client, userId } = await registeredClient(baseUrl, "home");
    const view = await housing(client);
    expect(view.homes.map((h) => [h.code, h.price, h.upkeep])).toEqual(HOMES.map((h) => [h.code, h.price, h.upkeep]));
    expect([ownedHomes(view), livesIn(view), inUse(view)]).toEqual([[STARTER_HOME], [STARTER_HOME], []]);
    expect(view.upkeep).toMatchObject({ home: null, amount: 0 });
    expect((await buyHome(client, "improved-apartment")).error?.code).toBe("INSUFFICIENT_FUNDS");
    expect((await buyHome(client, STARTER_HOME)).error?.code).toBe("PRODUCT_ALREADY_OWNED");
    expect((await buyHome(client, "castle")).status).toBe(404);
    expect(livesIn(await housing(client))).toEqual([STARTER_HOME]);
    await expectBalanced(userId);
  });

  it("are bought once, however often it is clicked, and moved into at once", async () => {
    const { client, userId } = await rich(200_000);
    const start = await balance(client);
    const clicks = await Promise.all(Array.from({ length: 5 }, () => buyHome(client, "improved-apartment")));
    expect(clicks.map((c) => c.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await balance(client)).toBe(start - 60_000);
    let view = await housing(client);
    expect([ownedHomes(view), livesIn(view)]).toEqual([[STARTER_HOME, "improved-apartment"], ["improved-apartment"]]);
    expect(view.upkeep).toMatchObject({ home: "improved-apartment", amount: 600 });
    // The career's own view of the home follows.
    expect((await ok<{ home: { code: string } }>(client, "GET", "/career-identity")).home.code).toBe("improved-apartment");

    // Moving is free, both ways, and only among one's own; the upkeep stays with what is owned.
    view = await ok<Housing>(client, "PUT", "/housing/current", { code: STARTER_HOME });
    expect([livesIn(view), view.upkeep.home]).toEqual([[STARTER_HOME], "improved-apartment"]);
    await ok(client, "PUT", "/housing/current", { code: STARTER_HOME });
    expect((await send(client, "PUT", "/housing/current", { code: "luxury-home" })).error?.code).toBe("HOME_NOT_OWNED");
    expect(await balance(client)).toBe(start - 60_000);
    expect(await count("home_ownerships WHERE user_id = $1 AND is_current", userId)).toBe(1);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'HOME_PURCHASED'", userId)).toBe(1);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'HOME_CHANGED'", userId)).toBe(1);
    expect(await sql("SELECT type, amount, description FROM coin_transactions WHERE user_id = $1 AND source = 'HOME'", [userId])).toEqual([{ type: "PURCHASE", amount: -60_000, description: "Improved apartment" }]);
    await expectBalanced(userId);
  });

  it("share one wallet: two at once never cost more than there is", async () => {
    const { client, userId } = await rich(180_000);
    const both = await Promise.all([buyHome(client, "improved-apartment"), buyHome(client, "premium-apartment")]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(ownedHomes(await housing(client))).toHaveLength(2);
    expect(await count("home_ownerships WHERE user_id = $1 AND is_current", userId)).toBe(1);
    await expectBalanced(userId);
  });

  it("take no price, owner or place from the client, and speak the reader's language", async () => {
    const { client } = await registeredClient(baseUrl, "home");
    for (const extra of [{ price: 1 }, { userId: randomUUID() }, { isCurrent: true }, { upkeep: 0 }]) {
      expect((await send(client, "POST", "/housing/homes", { code: "luxury-home", ...extra })).error?.code).toBe("VALIDATION_FAILED");
      expect((await send(client, "POST", "/housing/furniture", { code: "monstera", ...extra })).error?.code).toBe("VALIDATION_FAILED");
    }
    client.language = "uz";
    expect((await send(client, "PUT", "/housing/current", { code: "luxury-home" })).error?.message).toBe("Bu uy hali sizniki emas");
    expect((await client.post("/housing/furniture", { code: "monstera" }, { csrf: false })).body.error?.code).toBe("CSRF_HEADER_MISSING");
  });
});

describe("furniture", () => {
  it("takes its place when bought, takes turns there, and can be put away", async () => {
    const { client, userId } = await rich(20_000);
    const start = await balance(client);
    expect((await Promise.all([1, 2, 3].map(() => buyItem(client, "reading-chair")))).map((r) => r.status).sort()).toEqual([200, 409, 409]);
    expect(inUse((await buyItem(client, "monstera")).data)).toEqual(["reading-chair", "monstera"]);
    expect(inUse((await buyItem(client, "loveseat")).data)).toEqual(["loveseat", "monstera"]);
    expect(await balance(client)).toBe(start - priceOf("reading-chair") - priceOf("monstera") - priceOf("loveseat"));

    const place = (code: string, on: boolean) => send<Housing>(client, "PUT", `/housing/furniture/${code}`, { inUse: on });
    expect(inUse((await place("reading-chair", true)).data)).toEqual(["reading-chair", "monstera"]);
    expect(inUse((await place("reading-chair", false)).data)).toEqual(["monstera"]);
    expect(inUse((await place("reading-chair", false)).data)).toEqual(["monstera"]);
    expect((await place("telescope", true)).error?.code).toBe("FURNITURE_NOT_OWNED");
    expect((await place("throne", true)).status).toBe(404);
    expect((await buyItem(client, "throne")).status).toBe(404);
    // Both at once: one of them stands there, never two.
    await Promise.all([place("reading-chair", true), place("loveseat", true)]);
    expect(await count("furniture_ownerships WHERE user_id = $1 AND slot = 'seat' AND in_use", userId)).toBe(1);
    await expect(sql("UPDATE furniture_ownerships SET in_use = true WHERE user_id = $1", [userId])).rejects.toThrow(/furniture_ownerships_one_in_place/);
    expect(await count("audit_logs WHERE actor_user_id = $1 AND action = 'FURNITURE_PURCHASED'", userId)).toBe(3);
    // Nobody else sees or has any of it.
    expect(inUse(await housing((await registeredClient(baseUrl, "home")).client))).toEqual([]);
    await expectBalanced(userId);
  });
});

describe("upkeep", () => {
  interface Payroll { payslips: { amount: number; items: { kind: string; home?: string; amount: number }[] }[] }
  it("comes off the payslip, as a line of it, for the dearest home, and never touches the wallet", async () => {
    const { client, userId, contract } = await employee("karvonsoy-frontend-junior");
    await gift(userId, 510_000);
    await ok(client, "POST", "/housing/homes", { code: "luxury-home" });
    await ok(client, "POST", "/housing/homes", { code: "improved-apartment" });
    const [agreed] = await sql<{ pay: number; ticket_bonus: number }>("SELECT pay, ticket_bonus FROM employment_contracts WHERE id = $1", [contract]);
    const start = await balance(client);

    // One ticket of three: the upkeep of 4,000 would eat more than half of it, and stops there.
    await plan(client, ["karvonsoy-readable-price", "karvonsoy-empty-basket", "karvonsoy-apostrophe-search"]);
    await complete(client, "karvonsoy-readable-price");
    await ok(client, "POST", "/work/sprints/close");
    const earned = Math.round(agreed!.pay / 3) + agreed!.ticket_bonus;
    const kept = Math.min(4000, Math.floor(earned / 2));
    const { payslips } = await ok<Payroll>(client, "GET", "/payroll");
    expect(payslips[0]!.items.at(-1)).toEqual({ kind: "UPKEEP", home: "luxury-home", amount: -kept });
    expect(payslips[0]!.amount).toBe(earned - kept);
    expect(await balance(client)).toBe(start + earned - kept);
    expect(await sql("SELECT type, amount FROM coin_transactions WHERE user_id = $1 AND source = 'PAYROLL'", [userId])).toEqual([{ type: "SALARY", amount: earned - kept }]);

    // No work, no payslip, no upkeep.
    await plan(client, ["karvonsoy-empty-basket", "karvonsoy-apostrophe-search", "karvonsoy-catalogue-prices"]);
    await ok(client, "POST", "/work/sprints/close");
    expect((await ok<Payroll>(client, "GET", "/payroll")).payslips).toHaveLength(1);
    expect(await balance(client)).toBe(start + earned - kept);
    await expectBalanced(userId);
  }, 60_000);
});
