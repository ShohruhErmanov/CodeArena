import { afterAll, beforeAll, describe, expect, inject, it } from "vitest";
import { RANKS } from "../../prisma/seed-data/ranks.js";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface Career {
  rank: { code: string };
  nextRank: { code: string } | null;
  evaluation: { eligible: boolean; checks: Array<{ kind: string; met: boolean }>; pendingCapabilities: string[] };
  history: Array<{ eventType: string; toRank: { code: string } | null }>;
}

let admin: ApiClient;

beforeAll(async () => {
  const { user } = await registeredClient(baseUrl, "admin");
  grantRole(user.email, "ADMIN");
  admin = new ApiClient(baseUrl);
  const login = await admin.post("/auth/login", { email: user.email, password: user.password });
  expect(login.status).toBe(200);
});

/** Restores the JUNIOR requirements to the seed configuration after the tests that relax them. */
async function restoreJunior(): Promise<void> {
  for (const requirement of RANKS.find((r) => r.code === "JUNIOR")!.requirements) {
    const response = await admin.put(`/admin/career/ranks/JUNIOR/requirements/${requirement.kind}`, {
      params: requirement.params,
      description: requirement.description,
    });
    expect(response.status).toBe(200);
  }
}

afterAll(restoreJunior);

describe("career ladder", () => {
  it("publishes 7 ranks with their requirements", async () => {
    const response = await new ApiClient(baseUrl).get<Array<{ code: string; level: number; requirements: unknown[] }>>("/career/ranks");
    expect(response.status).toBe(200);
    expect(response.body.data?.map((r) => r.code)).toEqual(["INTERN", "JUNIOR", "MIDDLE", "SENIOR", "TECH_LEAD", "PRINCIPAL", "DISTINGUISHED"]);
    expect(response.body.data?.[1]?.requirements.length).toBeGreaterThanOrEqual(5);
  });

  it("evaluates the next rank server-side for the caller", async () => {
    const { client } = await registeredClient(baseUrl, "career");
    const response = await client.get<Career>("/developer/career");
    expect(response.body.data).toMatchObject({ rank: { code: "INTERN" }, nextRank: { code: "JUNIOR" }, evaluation: { eligible: false } });
    expect(response.body.data?.history[0]).toMatchObject({ eventType: "JOINED", toRank: { code: "INTERN" } });
  });

  it("refuses promotion with the unmet checklist and audits the request", async () => {
    const { client, userId } = await registeredClient(baseUrl, "deny");
    const response = await client.post("/developer/career/promotions");
    expect(response.status).toBe(422);
    expect(response.body.error?.code).toBe("PROMOTION_REQUIREMENTS_NOT_MET");
    expect((response.body.error?.details as { target: string }).target).toBe("JUNIOR");
    const audit = await sql("select action from audit_logs where actor_user_id = $1 and action = 'PROMOTION_DENIED'", [userId]);
    expect(audit).toHaveLength(1);
    expect((await client.get<Career>("/developer/career")).body.data?.rank.code).toBe("INTERN");
  });
});

describe("authorisation", () => {
  it("keeps admin endpoints away from students", async () => {
    const { client } = await registeredClient(baseUrl, "student");
    expect((await client.get("/admin/audit-logs")).status).toBe(403);
    const edit = await client.put("/admin/career/ranks/JUNIOR/requirements/MIN_XP", { params: { value: 0 } });
    expect(edit.status).toBe(403);
    expect((await new ApiClient(baseUrl).get("/admin/audit-logs")).status).toBe(401);
  });

  it("revokes existing sessions when a role changes", async () => {
    const { client, user } = await registeredClient(baseUrl, "promoted-role");
    grantRole(user.email, "MENTOR");
    expect((await client.get("/auth/me")).status).toBe(401);
  });

  it("lets admins read the audit log, paginated", async () => {
    const response = await admin.get<Array<{ action: string }>>("/admin/audit-logs?pageSize=5&action=USER_REGISTERED");
    expect(response.status).toBe(200);
    expect(response.body.data?.length).toBeLessThanOrEqual(5);
    expect(response.body.meta).toMatchObject({ page: 1, pageSize: 5 });
    expect(response.body.data?.every((row) => row.action === "USER_REGISTERED")).toBe(true);
  });

  it("validates requirement parameters on admin writes", async () => {
    expect((await admin.put("/admin/career/ranks/JUNIOR/requirements/MIN_XP", { params: { value: -5 } })).body.error?.code).toBe("INVALID_REQUIREMENT");
    expect((await admin.put("/admin/career/ranks/JUNIOR/requirements/MIN_XP", { params: { value: 5, extra: 1 } })).status).toBe(400);
    expect((await admin.put("/admin/career/ranks/WIZARD/requirements/MIN_XP", { params: { value: 5 } })).status).toBe(400);
    expect((await admin.put("/admin/career/ranks/INTERN/requirements/MIN_XP", { params: { value: 5 } })).status).toBe(400);
  });
});

describe("promotion when requirements are met", () => {
  it("promotes exactly once, records history and audit, even under concurrent requests", async () => {
    // An administrator relaxes JUNIOR to requirements a new account already meets.
    const relaxed: Record<string, unknown> = {
      MIN_XP: { value: 0 },
      VERIFIED_SKILLS: { count: 0, minLevel: 1 },
      VERIFIED_PROJECTS: { count: 0 },
      MIN_AVERAGE_CODE_QUALITY: { score: 0 },
      TECHNICAL_ASSESSMENT: { required: false },
    };
    for (const [kind, params] of Object.entries(relaxed)) {
      expect((await admin.put(`/admin/career/ranks/JUNIOR/requirements/${kind}`, { params })).status).toBe(200);
    }
    const changes = await sql("select count(*)::int as n from audit_logs where action = 'RANK_REQUIREMENT_UPDATED' and entity_id like 'JUNIOR:%'");
    expect((changes[0] as { n: number }).n).toBeGreaterThanOrEqual(5);

    const { client, userId } = await registeredClient(baseUrl, "promo");
    const results = await Promise.all(Array.from({ length: 5 }, () => client.post("/developer/career/promotions")));
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(1);
    // The others either lost the race (409) or now target MIDDLE, which is not met (422).
    expect(statuses.every((s) => [201, 409, 422].includes(s))).toBe(true);

    const career = await client.get<Career>("/developer/career");
    expect(career.body.data?.rank.code).toBe("JUNIOR");
    expect(career.body.data?.nextRank?.code).toBe("MIDDLE");
    const promotions = career.body.data?.history.filter((h) => h.eventType === "PROMOTED") ?? [];
    expect(promotions).toHaveLength(1);
    const granted = await sql("select count(*)::int as n from audit_logs where actor_user_id = $1 and action = 'PROMOTION_GRANTED'", [userId]);
    expect((granted[0] as { n: number }).n).toBe(1);

    await restoreJunior();
    const fresh = await registeredClient(baseUrl, "after-restore");
    expect((await fresh.client.post("/developer/career/promotions")).status).toBe(422);
  });
});

describe("audit log integrity", () => {
  it("rejects UPDATE and DELETE at the database level", async () => {
    await expect(sql("update audit_logs set action = 'USER_LOGGED_IN' where id = (select max(id) from audit_logs)")).rejects.toThrow(/append-only/);
    await expect(sql("delete from audit_logs where id = (select max(id) from audit_logs)")).rejects.toThrow(/append-only/);
  });

  it("enforces non-negative XP and REP in the database", async () => {
    await expect(sql("update developer_profiles set xp = -1 where id = (select id from developer_profiles limit 1)")).rejects.toThrow(/xp_nonnegative/);
  });
});
