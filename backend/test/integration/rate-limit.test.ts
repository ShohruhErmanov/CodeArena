import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiClient } from "./client.js";
import { startServer, type RunningServer } from "./server.js";

let server: RunningServer;

beforeAll(async () => {
  server = await startServer(3902, { AUTH_RATE_LIMIT: "3" });
});
afterAll(() => server.stop());

describe("rate limiting", () => {
  it("throttles repeated login attempts with 429", async () => {
    const client = new ApiClient(server.baseUrl);
    const attempt = () => client.post("/auth/login", { email: "brute@test.codearena.local", password: "guess-guess-guess" });
    const statuses: number[] = [];
    for (let i = 0; i < 5; i += 1) statuses.push((await attempt()).status);
    expect(statuses.slice(0, 3)).toEqual([401, 401, 401]);
    expect(statuses.slice(3)).toEqual([429, 429]);
    const limited = await attempt();
    expect(limited.body.error?.code).toBe("RATE_LIMITED");
  });
});
