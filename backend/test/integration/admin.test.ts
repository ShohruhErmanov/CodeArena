import { execFileSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { PrismaClient } from "../../src/generated/prisma/client.js";
import { ensureDevAdmin } from "../../src/modules/admin/dev-admin.js";
import { ApiClient, registeredClient, uniqueUser } from "./client.js";
import { grantRole, sql } from "./db.js";
import { BACKEND_ROOT, testDatabaseUrl } from "./server.js";

const baseUrl = inject("baseUrl");
let prisma: PrismaClient;
beforeAll(() => void (prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: testDatabaseUrl() }) })));
afterAll(() => prisma.$disconnect());

interface Overview {
  users: { total: number; admins: number; suspended: number };
  practice: Array<{ track: string; lessons: number; challenges: number; submissions: number; completions: number }>;
}

async function signedIn(user: { email: string; password: string }) {
  const client = new ApiClient(baseUrl);
  const response = await client.post<{ role: string }>("/auth/login", { email: user.email, password: user.password });
  return { client, response };
}
const account = async (email: string) => (await sql<{ id: string; role: string; password_hash: string; token_version: number }>("select * from users where email = $1", [email]))[0]!;
const audits = (id: string) => sql<{ action: string; metadata: Record<string, unknown> }>("select action, metadata from audit_logs where entity_id = $1 and metadata ->> 'via' = 'admin:ensure CLI' order by id", [id]);

describe("admin overview", () => {
  it("is for administrators only", async () => {
    expect((await new ApiClient(baseUrl).get("/admin/overview")).status).toBe(401);
    for (const role of [null, "MENTOR", "COMPANY_OWNER"]) {
      const { client, user } = await registeredClient(baseUrl, "adm-no");
      if (role) {
        grantRole(user.email, role);
        await client.post("/auth/login", { email: user.email, password: user.password });
      }
      expect((await client.get("/admin/overview")).status, String(role)).toBe(403);
    }
  });

  it.each(["ADMIN", "SUPER_ADMIN"])("gives %s the totals per topic", async (role) => {
    const { user } = await registeredClient(baseUrl, "adm-yes");
    grantRole(user.email, role);
    const { client } = await signedIn(user);
    const response = await client.get<Overview>("/admin/overview");
    expect(response.status).toBe(200);
    const { users, practice } = response.body.data!;
    expect(users.admins).toBeGreaterThanOrEqual(1);
    expect(users.total).toBeGreaterThanOrEqual(users.admins);
    expect(practice.map(({ track, lessons, challenges }) => [track, lessons, challenges])).toEqual([
      ["HTML", 5, 13],
      ["CSS", 14, 37],
      ["JAVASCRIPT", 18, 49],
      ["REACT", 20, 49],
      ["BACKEND", 12, 39],
      ["EXPRESS", 12, 37],
    ]);
    // The overview counts the activity of active challenges; a retired one (lesson 62's old quiz) keeps its rows but drops out.
    const active = "join practice_challenges c on c.id = x.challenge_id and c.is_active";
    const [row] = await sql<{ s: number; c: number }>(`select (select count(*)::int from practice_submissions x ${active}) s, (select count(*)::int from practice_completions x ${active}) c`);
    expect(practice.reduce((n, t) => n + t.submissions, 0)).toBe(row!.s);
    expect(practice.reduce((n, t) => n + t.completions, 0)).toBe(row!.c);
    expect(JSON.stringify(response.body)).not.toMatch(/email|password/i);
  });
});

describe("development administrator", () => {
  it("is created with a hashed password and can sign in; a second run changes nothing", async () => {
    const { email, password } = uniqueUser("adm-new");
    expect(await ensureDevAdmin(prisma, { email, password })).toBe("created");
    const created = await account(email);
    expect(created.role).toBe("ADMIN");
    expect(created.password_hash).toMatch(/^scrypt\$/);
    expect(created.password_hash).not.toContain(password);
    expect((await audits(created.id)).map((a) => a.action)).toEqual(["USER_REGISTERED", "ROLE_CHANGED"]);

    const { client, response } = await signedIn({ email, password });
    expect(response.body.data?.role).toBe("ADMIN");
    expect((await client.get("/developer/profile")).status).toBe(200);

    expect(await ensureDevAdmin(prisma, { email, password })).toBe("unchanged");
    expect(await account(email)).toMatchObject({ password_hash: created.password_hash, token_version: created.token_version });
    expect(await audits(created.id)).toHaveLength(2);
    expect((await client.get("/admin/overview")).status).toBe(200);
  });

  it("restores an existing account: new password, ADMIN role, old sessions ended", async () => {
    const { client, user } = await registeredClient(baseUrl, "adm-old");
    expect(await ensureDevAdmin(prisma, { email: user.email, password: "another long passphrase" })).toBe("updated");
    expect((await client.get("/auth/me")).status).toBe(401);
    expect((await signedIn(user)).response.status).toBe(401);
    expect((await signedIn({ email: user.email, password: "another long passphrase" })).response.body.data?.role).toBe("ADMIN");
    const [audit] = await audits((await account(user.email)).id);
    expect(audit).toMatchObject({ action: "ROLE_CHANGED", metadata: { from: "STUDENT", to: "ADMIN", passwordReset: true } });
    expect(JSON.stringify(audit)).not.toContain("passphrase");
  });

  it("keeps SUPER_ADMIN and leaves a suspended account alone", async () => {
    const { user } = await registeredClient(baseUrl, "adm-super");
    grantRole(user.email, "SUPER_ADMIN");
    expect(await ensureDevAdmin(prisma, { email: user.email, password: "another long passphrase" })).toBe("updated");
    const before = await account(user.email);
    expect(before.role).toBe("SUPER_ADMIN");
    await sql("update users set status = 'SUSPENDED' where id = $1", [before.id]);
    await expect(ensureDevAdmin(prisma, { email: user.email, password: "yet another passphrase" })).rejects.toThrow(/suspended/);
    expect((await account(user.email)).password_hash).toBe(before.password_hash);
  });

  it("refuses, as a command, any database but the development one", () => {
    const { email, password } = uniqueUser("adm-cli");
    const run = () =>
      execFileSync(process.execPath, ["dist/scripts/ensure-dev-admin.js"], {
        cwd: BACKEND_ROOT,
        env: { PATH: process.env.PATH, NODE_ENV: "development", DATABASE_URL: testDatabaseUrl(), DEV_ADMIN_EMAIL: email, DEV_ADMIN_PASSWORD: password },
        stdio: "pipe",
      });
    expect(run).toThrow(/DATABASE_URL must be the local development database/);
  });
});
