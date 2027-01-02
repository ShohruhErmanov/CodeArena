import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import type { AppConfig } from "../../src/config/env.js";
import { AuditService } from "../../src/modules/audit/audit.service.js";
import { WalletService } from "../../src/modules/economy/wallet.service.js";
import { ItemOwnershipService, type SoldItem } from "../../src/modules/ownership/item-ownership.service.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { testDatabaseUrl } from "./server.js";
import { ok, send } from "./work-client.js";

/** What a player owns and has paid for: read over the API; the purchase of items, which nothing sells yet, on the real database. */
const baseUrl = inject("baseUrl");

interface Thing { id: string; kind: string; code: string; name: string; price: number; currency: string; source: string; active: boolean | null; plate: string | null }
interface Purchase { id: string; source: string; code: string; description: string; amount: number; currency: string; at: string }
const things = (client: ApiClient) => ok<Thing[]>(client, "GET", "/ownership");
const purchases = async (client: ApiClient, query = "") => {
  const { status, body } = await client.get<Purchase[]>(`/ownership/purchases${query}`);
  expect(status).toBe(200);
  return { items: body.data!, meta: body.meta as { page: number; pageSize: number; total: number } };
};
const balanceOf = async (userId: string) => (await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]))[0]!.balance;
const rowsOf = (userId: string) => sql<{ id: string; item_code: string; copy: number; price_paid: number; currency: string; status: string }>("SELECT * FROM item_ownerships WHERE user_id = $1 ORDER BY acquired_at, copy", [userId]);

/** Coins and XP as if earned: each with its ledger. */
async function gift(userId: string, amount: number) {
  await sql("UPDATE wallets SET balance = balance + $2, total_earned = total_earned + $2 WHERE user_id = $1", [userId, amount]);
  await sql("INSERT INTO coin_transactions (user_id, type, amount, balance_after, description, source, code, idempotency_key) SELECT $1, 'OTHER_REWARD', $2, balance, 'Test', 'JOB', 'test', $3 FROM wallets WHERE user_id = $1", [userId, amount, `test:${randomUUID()}`]);
}
async function expectBalanced(userId: string) {
  let sum = 0;
  for (const row of await sql<{ amount: number; balance_after: number }>("SELECT amount, balance_after FROM coin_transactions WHERE user_id = $1 ORDER BY id", [userId])) expect(row.balance_after).toBe((sum += row.amount));
  expect(await balanceOf(userId)).toBe(sum);
}

describe("what a player owns", () => {
  it("starts with the home that was given, and is nobody else's business", async () => {
    const visitor = new ApiClient(baseUrl);
    expect([(await visitor.get("/ownership")).status, (await visitor.get("/ownership/purchases")).status]).toEqual([401, 401]);
    const { client } = await registeredClient(baseUrl, "own");
    expect(await things(client)).toMatchObject([{ kind: "HOME", code: "starter-home", price: 0, source: "GRANTED", active: true }]);
    expect(await purchases(client)).toEqual({ items: [], meta: { page: 1, pageSize: 20, total: 0 } });
  });

  it("gathers homes, cars, furniture and kept products, with the price and currency of each", async () => {
    const { client, userId } = await registeredClient(baseUrl, "own");
    await gift(userId, 100_000);
    await sql("UPDATE developer_profiles SET xp = xp + 1000 WHERE user_id = $1", [userId]);
    await ok(client, "POST", "/housing/homes", { code: "improved-apartment" });
    await ok(client, "POST", "/housing/furniture", { code: "monstera" });
    await ok(client, "PUT", "/housing/furniture/monstera", { inUse: false });
    expect((await client.post("/vehicles/purchases", { modelCode: "chevrolet-damas", payWith: "COINS" })).status).toBe(201);
    expect((await client.post("/vehicles/purchases", { modelCode: "bmw-m3-e36", payWith: "XP" })).status).toBe(201);
    await ok(client, "POST", "/economy/purchases", { productCode: "running-shoes", requestId: randomUUID() });
    await ok(client, "POST", "/economy/purchases", { productCode: "coffee", requestId: randomUUID() });

    const mine = await things(client);
    expect(mine.map((x) => [x.kind, x.code, x.price, x.currency, x.source, x.active])).toEqual([
      ["HOME", "starter-home", 0, "COINS", "GRANTED", false],
      ["HOME", "improved-apartment", 60_000, "COINS", "PURCHASED", true],
      ["VEHICLE", "chevrolet-damas", 7500, "COINS", "PURCHASED", false],
      ["VEHICLE", "bmw-m3-e36", 400, "XP", "PURCHASED", false],
      ["FURNITURE", "monstera", 700, "COINS", "PURCHASED", false],
      ["PRODUCT", "running-shoes", 4500, "COINS", "PURCHASED", null],
    ]);
    expect(new Set(mine.map((x) => x.id)).size).toBe(mine.length);
    expect(mine.filter((x) => x.plate).map((x) => x.kind)).toEqual(["VEHICLE", "VEHICLE"]);
    // No owner, place or account data in it.
    expect(Object.keys(mine[0]!).sort()).toEqual(["acquiredAt", "active", "code", "currency", "id", "kind", "name", "plate", "price", "source"]);

    // Payments in both currencies stand in one list, newest first, the coffee that is long gone too.
    const all = await purchases(client);
    expect(all.meta.total).toBe(6);
    expect(all.items.map((p) => [p.source, p.code, p.amount, p.currency])).toEqual([
      ["PRODUCT", "coffee", 60, "COINS"], ["PRODUCT", "running-shoes", 4500, "COINS"], ["VEHICLE", "bmw-m3-e36", 400, "XP"],
      ["VEHICLE", "chevrolet-damas", 7500, "COINS"], ["FURNITURE", "monstera", 700, "COINS"], ["HOME", "improved-apartment", 60_000, "COINS"],
    ]);
    expect(all.items[2]!.description).toBe("BMW M3 (E36)");
    const pages = [await purchases(client, "?page=1&pageSize=4"), await purchases(client, "?page=2&pageSize=4")];
    expect(pages.flatMap((p) => p.items)).toEqual(all.items);

    const other = await registeredClient(baseUrl, "own");
    expect(await things(other.client)).toHaveLength(1);
    expect((await purchases(other.client)).items).toEqual([]);
  });

  it("refuses strange pages and unknown fields", async () => {
    const { client } = await registeredClient(baseUrl, "own");
    for (const query of ["page=0", "pageSize=51", "page=x", "userId=someone"]) expect((await send(client, "GET", `/ownership/purchases?${query}`)).error?.code, query).toBe("VALIDATION_FAILED");
  });
});

describe("the purchase of an item", () => {
  const config = { databaseUrl: testDatabaseUrl(), startingBalance: 5000 } as AppConfig;
  const prisma = new PrismaService(config);
  const items = new ItemOwnershipService(new WalletService(config), new AuditService(prisma));
  const lamp: SoldItem = { code: "test-lamp", kind: "ROOM_ITEM", name: "Test lamp", price: 1000, limit: 3 };
  const frame: SoldItem = { code: "test-frame", kind: "PROFILE_COSMETIC", name: "Test frame", price: 1000, limit: 1 };
  const buy = (userId: string, item: SoldItem, requestId: string = randomUUID()) => prisma.$transaction((tx) => items.buy(tx, { userId, item, requestId, ip: null }), { maxWait: 20_000, timeout: 20_000 });
  const codes = (results: PromiseSettledResult<unknown>[]) => results.map((r) => (r.status === "fulfilled" ? "bought" : ((r.reason as { code?: string }).code ?? String(r.reason)))).sort();

  beforeAll(() => prisma.$connect());
  afterAll(() => prisma.$disconnect());

  it("takes the money, keeps the record and writes the audit log together", async () => {
    const { client, userId } = await registeredClient(baseUrl, "own");
    const { id, bought } = await buy(userId, lamp);
    expect(bought).toBe(true);
    expect(await rowsOf(userId)).toMatchObject([{ id, item_code: "test-lamp", copy: 1, price_paid: 1000, currency: "COINS", status: "OWNED" }]);
    expect(await balanceOf(userId)).toBe(4000);
    expect(await sql("SELECT entity_id FROM audit_logs WHERE actor_user_id = $1 AND action = 'ITEM_PURCHASED'", [userId])).toEqual([{ entity_id: id }]);
    expect((await things(client)).at(-1)).toMatchObject({ id, kind: "ROOM_ITEM", code: "test-lamp", price: 1000, currency: "COINS", active: null });
    expect((await purchases(client)).items).toMatchObject([{ source: "ITEM", code: "test-lamp", description: "Test lamp", amount: 1000, currency: "COINS" }]);
    await expectBalanced(userId);
  });

  it("happens once for one wish, however often and however fast it is sent", async () => {
    const { userId } = await registeredClient(baseUrl, "own");
    const requestId = randomUUID();
    const results = await Promise.all(Array.from({ length: 6 }, () => buy(userId, lamp, requestId)));
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
    expect(results.filter((r) => r.bought)).toHaveLength(1);
    expect(await balanceOf(userId)).toBe(4000);
    await expect(buy(userId, frame, requestId)).rejects.toMatchObject({ code: "REQUEST_ALREADY_USED" });
    expect(await rowsOf(userId)).toHaveLength(1);
    await expectBalanced(userId);
  });

  it("stops at the limit, also when wishes race each other", async () => {
    const { userId } = await registeredClient(baseUrl, "own");
    expect(codes(await Promise.allSettled(Array.from({ length: 5 }, () => buy(userId, lamp))))).toEqual(["ITEM_LIMIT_REACHED", "ITEM_LIMIT_REACHED", "bought", "bought", "bought"]);
    expect((await rowsOf(userId)).map((r) => r.copy).sort()).toEqual([1, 2, 3]);
    expect(codes(await Promise.allSettled([buy(userId, frame), buy(userId, frame)]))).toEqual(["PRODUCT_ALREADY_OWNED", "bought"]);
    expect(await balanceOf(userId)).toBe(1000);
    await expectBalanced(userId);
  });

  it("never spends what is not there, and leaves nothing behind when it fails", async () => {
    const { userId } = await registeredClient(baseUrl, "own");
    const dear: SoldItem = { ...lamp, code: "test-dear", price: 3000 };
    // Two at once, coins for one.
    expect(codes(await Promise.allSettled([buy(userId, dear), buy(userId, dear)]))).toEqual(["INSUFFICIENT_FUNDS", "bought"]);
    expect([await balanceOf(userId), (await rowsOf(userId)).length]).toEqual([2000, 1]);
    // The caller's own step fails after the payment: the payment goes back too.
    await expect(prisma.$transaction(async (tx) => {
      await items.buy(tx, { userId, item: lamp, requestId: randomUUID(), ip: null });
      throw new Error("later step");
    })).rejects.toThrow("later step");
    expect([await balanceOf(userId), (await rowsOf(userId)).length]).toEqual([2000, 1]);
    expect(await sql("SELECT 1 FROM audit_logs WHERE actor_user_id = $1 AND action = 'ITEM_PURCHASED'", [userId])).toHaveLength(1);
    await expectBalanced(userId);
  });

  it("cannot be rewritten or removed in the database; a revoked copy makes room", async () => {
    const { client, userId } = await registeredClient(baseUrl, "own");
    const { userId: thief } = await registeredClient(baseUrl, "own");
    const { id } = await buy(userId, frame);
    for (const change of ["price_paid = 1", "item_code = 'other'", "copy = 2", `user_id = '${thief}'`]) await expect(sql(`UPDATE item_ownerships SET ${change} WHERE id = $1`, [id])).rejects.toThrow("cannot be changed");
    await expect(sql("DELETE FROM item_ownerships WHERE id = $1", [id])).rejects.toThrow("cannot be deleted");
    await expect(sql("INSERT INTO item_ownerships (id, user_id, item_code, kind, copy, price_paid, request_id) VALUES ($1, $2, 'test-frame', 'PROFILE_COSMETIC', 1, 0, $3)", [randomUUID(), userId, randomUUID()])).rejects.toThrow("one_of_each_copy");
    await sql("UPDATE item_ownerships SET status = 'REVOKED' WHERE id = $1", [id]);
    expect((await things(client)).map((x) => x.kind)).toEqual(["HOME"]);
    await buy(userId, frame);
    expect((await rowsOf(userId)).map((r) => [r.copy, r.status])).toEqual([[1, "REVOKED"], [1, "OWNED"]]);
  });
});
