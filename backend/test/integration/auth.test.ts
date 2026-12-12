import { describe, expect, inject, it } from "vitest";
import { ApiClient, registeredClient, uniqueUser } from "./client.js";
import { sql } from "./db.js";

const baseUrl = inject("baseUrl");

describe("registration", () => {
  it("creates an account, an Intern profile and an httpOnly session cookie", async () => {
    const client = new ApiClient(baseUrl);
    const user = uniqueUser("reg");
    const response = await client.post<{ email: string; role: string; profile: { rank: { code: string } } }>("/auth/register", {
      ...user,
      email: user.email.toUpperCase(),
    });
    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({ email: user.email, role: "STUDENT", profile: { rank: { code: "INTERN" } } });
    expect(response.setCookie).toMatch(/ca_session=/);
    expect(response.setCookie).toMatch(/HttpOnly/i);
    expect(response.setCookie).toMatch(/SameSite=Lax/i);
    expect(response.setCookie).toMatch(/Path=\/api/);

    const history = await sql("select event_type from career_history ch join developer_profiles p on p.id = ch.profile_id join users u on u.id = p.user_id where u.email = $1", [user.email]);
    expect(history).toEqual([{ event_type: "JOINED" }]);
    const stored = await sql<{ password_hash: string }>("select password_hash from users where email = $1", [user.email]);
    expect(stored[0]?.password_hash).toMatch(/^scrypt\$/);
    expect(stored[0]?.password_hash).not.toContain(user.password);
  });

  it("never accepts a role from the client", async () => {
    const response = await new ApiClient(baseUrl).post("/auth/register", { ...uniqueUser("role"), role: "ADMIN" });
    expect(response.status).toBe(400);
    expect(response.body.error?.details).toContain("property role should not exist");
  });

  it("rejects duplicate emails (case-insensitively) and duplicate display names", async () => {
    const { user } = await registeredClient(baseUrl, "dup");
    const sameEmail = await new ApiClient(baseUrl).post("/auth/register", { ...uniqueUser("x"), email: user.email.toUpperCase() });
    expect(sameEmail.status).toBe(409);
    expect(sameEmail.body.error?.code).toBe("EMAIL_TAKEN");
    const sameName = await new ApiClient(baseUrl).post("/auth/register", { ...uniqueUser("y"), displayName: user.displayName.toUpperCase() });
    expect(sameName.status).toBe(409);
    expect(sameName.body.error?.code).toBe("DISPLAY_NAME_TAKEN");
  });

  it("validates input", async () => {
    const response = await new ApiClient(baseUrl).post("/auth/register", { email: "not-an-email", password: "short", displayName: "<b>" });
    expect(response.status).toBe(400);
    expect(response.body.error?.code).toBe("VALIDATION_FAILED");
    expect((response.body.error?.details as string[]).length).toBeGreaterThanOrEqual(3);
  });
});

describe("sessions", () => {
  it("logs in, reads /me and logs out", async () => {
    const { user } = await registeredClient(baseUrl, "login");
    const client = new ApiClient(baseUrl);
    expect((await client.get("/auth/me")).status).toBe(401);
    const login = await client.post<{ email: string }>("/auth/login", { email: ` ${user.email.toUpperCase()} `, password: user.password });
    expect(login.status).toBe(200);
    expect((await client.get<{ email: string }>("/auth/me")).body.data?.email).toBe(user.email);
    expect((await client.post("/auth/logout")).status).toBe(200);
    expect((await client.get("/auth/me")).status).toBe(401);
  });

  it("gives the same answer for a wrong password and an unknown email", async () => {
    const { user } = await registeredClient(baseUrl, "enum");
    const wrong = await new ApiClient(baseUrl).post("/auth/login", { email: user.email, password: "wrong password!!" });
    const unknown = await new ApiClient(baseUrl).post("/auth/login", { email: "nobody-here@test.codearena.local", password: "wrong password!!" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("revokes every session on logout, including copies of the old cookie", async () => {
    const { client } = await registeredClient(baseUrl, "revoke");
    const stolenCopy = new ApiClient(baseUrl).useCookie(client.sessionCookie);
    expect((await stolenCopy.get("/auth/me")).status).toBe(200);
    await client.post("/auth/logout");
    expect((await stolenCopy.get("/auth/me")).status).toBe(401);
  });

  it("rejects forged or tampered tokens", async () => {
    const { client } = await registeredClient(baseUrl, "forge");
    const [name, value] = client.sessionCookie!.split("=") as [string, string];
    const [header, payload] = value.split(".");
    const forged = new ApiClient(baseUrl).useCookie(`${name}=${header}.${payload}.invalidsignature`);
    expect((await forged.get("/auth/me")).status).toBe(401);
    expect((await new ApiClient(baseUrl).useCookie(`${name}=garbage`).get("/auth/me")).status).toBe(401);
  });

  it("requires the CSRF header on state-changing requests", async () => {
    const { client } = await registeredClient(baseUrl, "csrf");
    const response = await client.post("/auth/logout", undefined, { csrf: false });
    expect(response.status).toBe(403);
    expect(response.body.error?.code).toBe("CSRF_HEADER_MISSING");
    expect((await client.get("/auth/me")).status).toBe(200); // session untouched
  });

  it("blocks suspended accounts immediately", async () => {
    const { client, user } = await registeredClient(baseUrl, "suspend");
    await sql("update users set status = 'SUSPENDED' where email = $1", [user.email]);
    const response = await client.get("/auth/me");
    expect(response.status).toBe(403);
    expect(response.body.error?.code).toBe("ACCOUNT_SUSPENDED");
  });
});

describe("session probe", () => {
  it("answers 200 with null for visitors and the user when signed in", async () => {
    const visitor = await new ApiClient(baseUrl).get("/auth/session");
    expect(visitor.status).toBe(200);
    expect(visitor.body.data).toBeNull();
    const { client, user } = await registeredClient(baseUrl, "probe");
    expect((await client.get<{ email: string }>("/auth/session")).body.data?.email).toBe(user.email);
    await client.post("/auth/logout");
    expect((await new ApiClient(baseUrl).useCookie(client.sessionCookie).get("/auth/session")).body.data).toBeNull();
  });
});
