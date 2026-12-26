import { beforeAll, describe, expect, inject, it } from "vitest";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";
import { startServer } from "./server.js";

const baseUrl = inject("baseUrl");
const PLACE = { x: 12.5, y: 0.02, z: -30.25, yaw: 1.5 };
const ELSEWHERE = { x: 40, y: 1.25, z: 383, yaw: -0.5 };

interface Vehicle { id: string; plate: string; purchasePrice: number; status: string; updatedAt: string; place: typeof PLACE | null; model: { code: string; priceXp: number } }
interface Garage { xpBalance: number; vehicles: Vehicle[]; purchasedId?: string }
interface Model { code: string; brand: string; name: string; category: string; priceXp: number }

let models: Model[];
const priceOf = (code: string) => models.find((m) => m.code === code)!.priceXp;
beforeAll(async () => {
  models = (await new ApiClient(baseUrl).get<Model[]>("/vehicles/catalog")).body.data!;
});

/** A driver with earned XP. Practice grants it in real life; here it is written with its ledger row. */
async function driver(xp: number) {
  const account = await registeredClient(baseUrl, "car");
  if (xp > 0) {
    await sql("INSERT INTO xp_ledger (user_id, amount, source, source_id, idempotency_key) VALUES ($1, $2, 'PRACTICE_CHALLENGE', 'vehicle-test', $3)", [account.userId, xp, `vehicle-test:${account.userId}`]);
    await sql("UPDATE developer_profiles SET xp = $2 WHERE user_id = $1", [account.userId, xp]);
  }
  return account;
}
const buy = (client: ApiClient, modelCode: string) => client.post<Garage>("/vehicles/purchases", { modelCode });
const mine = async (client: ApiClient) => (await client.get<Garage>("/vehicles/mine")).body.data!;
async function books(userId: string) {
  const [profile] = await sql<{ xp: number; xp_spent: number }>("SELECT xp, xp_spent FROM developer_profiles WHERE user_id = $1", [userId]);
  const spendings = await sql<{ amount: number; source_id: string }>("SELECT amount, source_id FROM xp_spendings WHERE user_id = $1", [userId]);
  const [owned] = await sql<{ n: number }>("SELECT count(*)::int AS n FROM owned_vehicles WHERE owner_id = $1", [userId]);
  return { xp: profile!.xp, spent: profile!.xp_spent, payments: spendings.map((s) => s.amount), vehicles: owned!.n };
}

describe("vehicles: catalogue and access", () => {
  it("shows every brand with positive prices to everybody", () => {
    expect(new Set(models.map((m) => m.brand))).toEqual(new Set(["MERCEDES_BENZ", "BMW", "CHEVROLET"]));
    for (const m of models) expect(m.priceXp).toBeGreaterThan(0);
  });

  it("needs a session for everything else, and the CSRF header for purchases", async () => {
    const anonymous = new ApiClient(baseUrl);
    expect((await anonymous.get("/vehicles/mine")).status).toBe(401);
    expect((await buy(anonymous, "bmw-x5")).status).toBe(401);
    const { client } = await driver(0);
    expect((await client.post("/vehicles/purchases", { modelCode: "bmw-x5" }, { csrf: false })).body.error?.code).toBe("CSRF_HEADER_MISSING");
  });
});

describe("vehicles: purchase", () => {
  it("takes the price from the balance, records payment, ownership and audit, and leaves earned XP alone", async () => {
    const { client, userId } = await driver(1000);
    const response = await buy(client, "bmw-x5");
    expect(response.status).toBe(201);
    const price = priceOf("bmw-x5");
    const garage = response.body.data!;
    expect(garage.xpBalance).toBe(1000 - price);
    expect(garage.vehicles).toEqual([expect.objectContaining({ id: garage.purchasedId, status: "GARAGED", place: null, purchasePrice: price, plate: expect.stringMatching(/^CA \d{3} [A-Z]{3}$/) })]);
    expect(await books(userId)).toEqual({ xp: 1000, spent: price, payments: [price], vehicles: 1 });
    expect((await client.get<{ xp: number; xpBalance: number }>("/developer/profile")).body.data).toMatchObject({ xp: 1000, xpBalance: 1000 - price });
    const [audit] = await sql<{ n: number }>("SELECT count(*)::int AS n FROM audit_logs WHERE actor_user_id = $1 AND action = 'VEHICLE_PURCHASED'", [userId]);
    expect(audit!.n).toBe(1);
  });

  it("refuses without enough XP and changes nothing, at one XP too few as well", async () => {
    const { client, userId } = await driver(priceOf("bmw-m3-e36") - 1);
    const response = await buy(client, "bmw-m3-e36");
    expect(response.status).toBe(409);
    expect(response.body.error?.code).toBe("INSUFFICIENT_XP");
    expect(await books(userId)).toMatchObject({ spent: 0, payments: [], vehicles: 0 });
  });

  it("can be paid with exactly the price", async () => {
    const { client } = await driver(priceOf("bmw-m3-e36"));
    expect((await buy(client, "bmw-m3-e36")).body.data!.xpBalance).toBe(0);
  });

  it("charges once however many identical requests arrive at once", async () => {
    const { client, userId } = await driver(5000);
    const responses = await Promise.all(Array.from({ length: 8 }, () => buy(client, "bmw-x5")));
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    for (const r of responses) if (r.status !== 201) expect(r.body.error?.code).toBe("VEHICLE_ALREADY_OWNED");
    expect(await books(userId)).toEqual({ xp: 5000, spent: priceOf("bmw-x5"), payments: [priceOf("bmw-x5")], vehicles: 1 });
  });

  it("never spends the same XP on two different cars bought at once", async () => {
    const { client, userId } = await driver(priceOf("bmw-m2"));
    const responses = await Promise.all(["bmw-m2", "bmw-x5"].map((code) => buy(client, code)));
    expect(responses.filter((r) => r.status === 201)).toHaveLength(1);
    const after = await books(userId);
    expect(after.vehicles).toBe(1);
    expect(after.spent).toBeLessThanOrEqual(after.xp);
  });

  it("takes neither a price, an owner nor XP from the client", async () => {
    const { client, userId } = await driver(0);
    for (const extra of [{ priceXp: 1 }, { ownerId: userId }, { xp: 99999 }]) expect((await client.post("/vehicles/purchases", { modelCode: "bmw-x5", ...extra })).status).toBe(400);
    expect(await books(userId)).toMatchObject({ vehicles: 0 });
  });

  it("answers 404 for unknown cars and refuses cars that are no longer sold", async () => {
    const { client } = await driver(5000);
    expect((await buy(client, "no-such-car")).status).toBe(404);
    await sql("INSERT INTO vehicle_models (code, brand, name, category, price_xp, price_coins, is_available) VALUES ('test-retired', 'BMW', 'Retired', 'SEDAN', 10, 100, false) ON CONFLICT DO NOTHING");
    expect((await buy(client, "test-retired")).body.error?.code).toBe("VEHICLE_UNAVAILABLE");
  });
});

describe("vehicles: use", () => {
  it("spawns, moves, parks and spawns again, as one and the same vehicle", async () => {
    const { client } = await driver(1000);
    const id = (await buy(client, "bmw-x5")).body.data!.purchasedId!;
    expect((await client.post(`/vehicles/${id}/driver`)).body.error?.code).toBe("VEHICLE_NOT_ACTIVE");
    expect((await client.post<Garage>(`/vehicles/${id}/spawn`, PLACE)).body.data!.vehicles[0]).toMatchObject({ id, status: "ACTIVE", place: PLACE });
    expect((await client.post(`/vehicles/${id}/driver`)).status).toBe(200);
    expect((await client.put(`/vehicles/${id}/place`, ELSEWHERE)).status).toBe(200);
    expect((await mine(client)).vehicles[0]!.place).toEqual(ELSEWHERE);
    expect((await client.post<Garage>(`/vehicles/${id}/park`)).body.data!.vehicles[0]).toMatchObject({ status: "GARAGED", place: null });
    expect((await client.put(`/vehicles/${id}/place`, PLACE)).body.error?.code).toBe("VEHICLE_NOT_ACTIVE");
    expect((await client.post<Garage>(`/vehicles/${id}/spawn`, PLACE)).body.data!.vehicles).toHaveLength(1);
  });

  it("keeps every vehicle of an owner in the world at its own place, also under racing requests", async () => {
    const { client } = await driver(3000);
    await buy(client, "bmw-x5");
    const [x5, m2] = (await buy(client, "bmw-m2")).body.data!.vehicles;
    const responses = await Promise.all([[x5!, PLACE], [m2!, ELSEWHERE], [x5!, PLACE]].map(([v, place]) => client.post(`/vehicles/${(v as Vehicle).id}/spawn`, place)));
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
    expect((await mine(client)).vehicles).toEqual([expect.objectContaining({ id: x5!.id, status: "ACTIVE", place: PLACE }), expect.objectContaining({ id: m2!.id, status: "ACTIVE", place: ELSEWHERE })]);
    // Driving or parking one leaves the other alone.
    await client.put(`/vehicles/${m2!.id}/place`, { ...ELSEWHERE, x: 44 });
    await client.post(`/vehicles/${m2!.id}/park`);
    expect((await mine(client)).vehicles).toEqual([expect.objectContaining({ status: "ACTIVE", place: PLACE }), expect.objectContaining({ status: "GARAGED", place: null })]);
  });

  it("tells when a place was last saved, and does without a height", async () => {
    const { client } = await driver(1000);
    const id = (await buy(client, "bmw-x5")).body.data!.purchasedId!;
    const before = (await client.post<Garage>(`/vehicles/${id}/spawn`, PLACE)).body.data!.vehicles[0]!.updatedAt;
    await new Promise((r) => setTimeout(r, 5));
    expect((await client.put(`/vehicles/${id}/place`, { x: 1, z: 2, yaw: 3 })).status).toBe(200);
    const [car] = (await mine(client)).vehicles;
    expect(car!.place).toEqual({ x: 1, y: null, z: 2, yaw: 3 });
    expect(Date.parse(car!.updatedAt)).toBeGreaterThan(Date.parse(before));
  });

  it("refuses places outside the world and malformed ones", async () => {
    const { client } = await driver(1000);
    const id = (await buy(client, "bmw-x5")).body.data!.purchasedId!;
    for (const place of [{ ...PLACE, x: 5000 }, { ...PLACE, yaw: "north" }, { ...PLACE, y: 900 }, { x: 1 }, { ...PLACE, ownerId: id }]) expect((await client.post(`/vehicles/${id}/spawn`, place)).status).toBe(400);
  });

  it("lets nobody else spawn, move, park, drive or see a vehicle", async () => {
    const owner = await driver(1000);
    const other = await driver(5000);
    const id = (await buy(owner.client, "bmw-x5")).body.data!.purchasedId!;
    await owner.client.post(`/vehicles/${id}/spawn`, PLACE);
    const attempts = [
      other.client.post(`/vehicles/${id}/spawn`, ELSEWHERE), other.client.put(`/vehicles/${id}/place`, ELSEWHERE),
      other.client.post(`/vehicles/${id}/park`), other.client.post(`/vehicles/${id}/driver`),
    ];
    for (const r of await Promise.all(attempts)) {
      expect(r.status).toBe(403);
      expect(r.body.error?.code).toBe("NOT_VEHICLE_OWNER");
    }
    expect((await mine(other.client)).vehicles).toEqual([]);
    // Buying the same model gives the other developer a car of their own.
    const own = (await buy(other.client, "bmw-x5")).body.data!;
    expect(own.purchasedId).not.toBe(id);
    expect((await mine(owner.client)).vehicles).toEqual([expect.objectContaining({ id, status: "ACTIVE", place: PLACE })]);
  });

  it("explains a refusal in the player's language", async () => {
    const { client } = await driver(0);
    client.language = "uz";
    expect((await buy(client, "bmw-x5")).body.error?.message).toBe("Bu avtomobil uchun XP yetarli emas");
  });
});

describe("vehicles: permanence", () => {
  it("survives signing out and in, and a restart of the server", async () => {
    const { client, user } = await driver(1000);
    const id = (await buy(client, "bmw-x5")).body.data!.purchasedId!;
    await client.post(`/vehicles/${id}/spawn`, PLACE);
    await client.post("/auth/logout");
    expect((await client.get("/vehicles/mine")).status).toBe(401);
    // A server started afresh: nothing it knows can come from memory.
    const restarted = await startServer(3903);
    try {
      const again = new ApiClient(restarted.baseUrl);
      expect((await again.post("/auth/login", { email: user.email, password: user.password })).status).toBe(200);
      expect(await mine(again)).toMatchObject({ xpBalance: 1000 - priceOf("bmw-x5"), vehicles: [{ id, status: "ACTIVE", place: PLACE }] });
    } finally {
      await restarted.stop();
    }
  });

  it("cannot be given away, deleted or paid back even in the database", async () => {
    const owner = await driver(1000);
    const thief = await driver(0);
    const id = (await buy(owner.client, "bmw-x5")).body.data!.purchasedId!;
    await expect(sql("UPDATE owned_vehicles SET owner_id = $2 WHERE id = $1", [id, thief.userId])).rejects.toThrow(/ownership/);
    await expect(sql("DELETE FROM owned_vehicles WHERE id = $1", [id])).rejects.toThrow(/deleted/);
    await expect(sql("DELETE FROM xp_spendings WHERE user_id = $1", [owner.userId])).rejects.toThrow();
    await expect(sql("UPDATE developer_profiles SET xp_spent = xp + 1 WHERE user_id = $1", [owner.userId])).rejects.toThrow(/xp_spent_covered/);
  });
});
