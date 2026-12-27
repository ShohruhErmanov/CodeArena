import { randomUUID } from "node:crypto";
import { describe, expect, inject, it } from "vitest";
import { ApiClient, registeredClient } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface View { status: string; direction: string | null; changed: boolean }
const read = async (client: ApiClient) => (await client.get<View | null>("/onboarding")).body.data;
const send = (client: ApiClient, event: string, direction?: string) => client.post<View | null>("/onboarding/events", { event, ...(direction && { direction }) });
const balance = async (userId: string) => (await sql<{ balance: number }>("SELECT balance FROM wallets WHERE user_id = $1", [userId]))[0]!.balance;

describe("onboarding", () => {
  it("starts with a new account and is remembered on every device", async () => {
    const { client, user, userId } = await registeredClient(baseUrl, "onb");
    const before = await balance(userId);
    expect(await read(client)).toEqual({ status: "NOT_STARTED", direction: null, changed: false });
    expect((await send(client, "INTRO_SHOWN")).body.data).toMatchObject({ status: "INTRO_SHOWN", changed: true });
    await send(client, "DETAILS_VIEWED");
    expect((await send(client, "DESTINATION_ACCEPTED", "BACKEND")).body.data).toMatchObject({ status: "NAVIGATION_ACTIVE", direction: "BACKEND" });

    const phone = new ApiClient(baseUrl);
    await phone.post("/auth/login", { email: user.email, password: user.password });
    expect(await read(phone)).toMatchObject({ status: "NAVIGATION_ACTIVE", direction: "BACKEND" });
    await send(phone, "NAVIGATION_PAUSED");
    expect(await read(client)).toMatchObject({ status: "DESTINATION_SELECTED", direction: "BACKEND" });
    expect((await send(client, "ARRIVED", "BACKEND")).body.data).toMatchObject({ status: "COMPLETED", changed: true });
    expect((await send(phone, "ARRIVED", "BACKEND")).body.data).toMatchObject({ status: "COMPLETED", changed: false });

    const [row] = await sql<Record<string, unknown>>("SELECT intro_shown_at, details_viewed_at, accepted_at, completed_at FROM player_onboarding WHERE user_id = $1", [userId]);
    expect(Object.values(row!).every((value) => value instanceof Date)).toBe(true);
    // Neither coins nor XP for it.
    expect(await balance(userId)).toBe(before);
    expect((await client.get<{ xp: number }>("/developer/profile")).body.data!.xp).toBe(0);
  });

  it("tells only one of many tabs to show the welcome", async () => {
    const { client } = await registeredClient(baseUrl, "onb");
    const answers = await Promise.all(Array.from({ length: 8 }, () => send(client, "INTRO_SHOWN")));
    expect(answers.map((a) => a.status)).toEqual(Array(8).fill(200));
    expect(answers.filter((a) => a.body.data!.changed)).toHaveLength(1);
  });

  it("does not take an older account for a new player", async () => {
    const { userId, user } = await registeredClient(baseUrl, "onb");
    const [id, email, name] = [randomUUID(), `old-${randomUUID().slice(0, 8)}@test.codearena.local`, `old ${randomUUID().slice(0, 8)}`];
    await sql("INSERT INTO users (id, email, password_hash, updated_at) SELECT $2, $3, password_hash, now() FROM users WHERE id = $1", [userId, id, email]);
    await sql("INSERT INTO developer_profiles (id, user_id, display_name, display_name_key, avatar, rank_id, updated_at) SELECT $2, $3, $4, $4, avatar, rank_id, now() FROM developer_profiles WHERE user_id = $1", [userId, randomUUID(), id, name]);
    const old = new ApiClient(baseUrl);
    expect((await old.post("/auth/login", { email, password: user.password })).status).toBe(200);
    expect(await read(old)).toBeNull();
    const answer = await send(old, "INTRO_SHOWN");
    expect([answer.status, answer.body.data]).toEqual([200, null]);
    expect(await sql("SELECT 1 AS one FROM player_onboarding WHERE user_id = $1", [id])).toHaveLength(0);
  });

  it("belongs to the session's player and refuses anything else", async () => {
    const anonymous = new ApiClient(baseUrl);
    expect((await anonymous.get("/onboarding")).status).toBe(401);
    expect((await send(anonymous, "INTRO_SHOWN")).status).toBe(401);
    const { client } = await registeredClient(baseUrl, "onb");
    expect((await send(client, "COMPLETED")).status).toBe(400);
    expect((await send(client, "DESTINATION_ACCEPTED")).status).toBe(400);
    expect((await send(client, "DESTINATION_ACCEPTED", "MOON")).status).toBe(400);
    expect((await client.post("/onboarding/events", { event: "INTRO_SHOWN", status: "COMPLETED", userId: randomUUID() })).status).toBe(400);
    expect((await client.post("/onboarding/events", { event: "INTRO_SHOWN" }, { csrf: false })).status).toBe(403);
    expect(await read(client)).toMatchObject({ status: "NOT_STARTED" });
  });
});
