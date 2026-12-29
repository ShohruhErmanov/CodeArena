import { describe, expect, it, vi } from "vitest";
import { Prisma } from "../../src/generated/prisma/client.js";
import type { RequestUser } from "../../src/common/auth/request-user.js";
import { CRITERION_CODES } from "../../src/modules/projects/domain/review.js";
import { PortfolioService } from "../../src/modules/projects/portfolio.service.js";
import { ProjectReviewsService } from "../../src/modules/projects/project-reviews.service.js";
import type { ProjectRow } from "../../src/modules/projects/project-views.js";
import { ProjectsService } from "../../src/modules/projects/projects.service.js";

const OWNER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const PROJECT = "6f1f2b0e-4a52-4f61-9a43-1c1e2a7b9d10";
const SUBMISSION = "7a1f2b0e-4a52-4f61-9a43-1c1e2a7b9d11";

function row(overrides: Partial<ProjectRow> = {}): ProjectRow {
  return {
    id: PROJECT,
    title: "Arena Tracker",
    shortDescription: "Tracks practice",
    description: "A long enough description of the project.",
    category: null,
    status: "PUBLISHED",
    visibility: "PRIVATE",
    repositoryUrl: null,
    demoUrl: null,
    revision: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    publishedAt: new Date(),
    archivedAt: null,
    technologies: [{ technology: { code: "react", name: "React" } }],
    skills: [{ skill: { code: "javascript", name: "JavaScript" } }],
    submissions: [],
    ...overrides,
  };
}

/** A fake database whose transaction runs the callback against the same fake. */
function fakeDb(project: ProjectRow | null, options: { lockRows?: number; owned?: number; submissionUpdate?: number } = {}) {
  const db = {
    $queryRaw: vi.fn().mockResolvedValue(Array.from({ length: options.lockRows ?? (project ? 1 : 0) }, () => ({ id: PROJECT }))),
    project: {
      findFirst: vi.fn().mockResolvedValue(project),
      count: vi.fn().mockResolvedValue(options.owned ?? 0),
      update: vi.fn().mockResolvedValue({}),
      create: vi.fn().mockResolvedValue({ id: PROJECT }),
    },
    projectSubmission: {
      create: vi.fn().mockResolvedValue({ id: SUBMISSION, number: 1, status: "PENDING_REVIEW", submittedAt: new Date() }),
      updateMany: vi.fn().mockResolvedValue({ count: options.submissionUpdate ?? 1 }),
      findUnique: vi.fn(),
      findFirst: vi.fn().mockResolvedValue({ id: SUBMISSION }),
    },
    projectReview: { create: vi.fn().mockResolvedValue({}) },
    projectEvent: { create: vi.fn().mockResolvedValue({}) },
    technology: { findMany: vi.fn().mockResolvedValue([{ id: 1, code: "react" }]) },
    skill: { findMany: vi.fn().mockResolvedValue([{ id: 2, code: "javascript" }]) },
    developerProfile: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation((callback: unknown) => (typeof callback === "function" ? callback(db) : Promise.all(callback as unknown[])));
  const audit = { record: vi.fn().mockResolvedValue(undefined) };
  return { db, audit };
}

const ownerService = (db: unknown, audit: unknown) => new ProjectsService(db as never, audit as never);

describe("ProjectsService ownership and lifecycle", () => {
  it("answers 404 for a project the caller does not own (no IDOR, no existence leak)", async () => {
    const { db, audit } = fakeDb(null, { lockRows: 0 });
    const service = ownerService(db, audit);
    await expect(service.get(OTHER, PROJECT)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.update(OTHER, PROJECT, { title: "Mine now" }, null)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.publish(OTHER, PROJECT, null)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(service.submit(OTHER, PROJECT, null)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(db.project.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: PROJECT, ownerId: OTHER } }));
    expect(db.project.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("scopes the row lock by owner", async () => {
    const { db, audit } = fakeDb(row());
    await ownerService(db, audit).publish(OWNER, PROJECT, null).catch(() => undefined);
    const [sqlParts, ...values] = db.$queryRaw.mock.calls[0]! as [TemplateStringsArray, ...unknown[]];
    expect(sqlParts.join("?")).toContain("owner_id = ?::uuid FOR UPDATE");
    expect(values).toEqual([PROJECT, OWNER]);
  });

  it("creates a draft, records a history event and an audit entry", async () => {
    const { db, audit } = fakeDb(row({ status: "DRAFT", publishedAt: null }));
    const view = await ownerService(db, audit).create(OWNER, { title: "Arena Tracker", shortDescription: "Tracks practice", description: "x".repeat(40), technologies: ["react"], skills: ["javascript"] }, "10.0.0.1");
    expect(db.project.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ ownerId: OWNER, visibility: "PRIVATE" }) }));
    expect(db.projectEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ eventType: "CREATED", actorUserId: OWNER }) });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: "PROJECT_CREATED", actorUserId: OWNER, ipAddress: "10.0.0.1" }), db);
    expect(view.status).toBe("DRAFT");
  });

  it("refuses unknown technologies and inactive skills without creating anything", async () => {
    const { db, audit } = fakeDb(null);
    db.skill.findMany.mockResolvedValue([]);
    await expect(ownerService(db, audit).create(OWNER, { title: "Arena", shortDescription: "Tracks practice", description: "x".repeat(40), technologies: ["react", "cobolx"], skills: ["javascript"] }, null)).rejects.toMatchObject({
      code: "VALIDATION_FAILED",
    });
    expect(db.project.create).not.toHaveBeenCalled();
  });

  it("enforces the per-developer project limit", async () => {
    const { db, audit } = fakeDb(null, { owned: 100 });
    await expect(ownerService(db, audit).create(OWNER, { title: "One more", shortDescription: "Tracks practice", description: "x".repeat(40), technologies: ["react"], skills: ["javascript"] }, null)).rejects.toMatchObject({
      code: "PROJECT_LIMIT_REACHED",
    });
  });

  it("refuses content edits while a submission waits for review, but allows a visibility change", async () => {
    const pending = row({ submissions: [{ id: SUBMISSION, number: 1, revision: 1, status: "PENDING_REVIEW", submittedAt: new Date(), decidedAt: null }] });
    const { db, audit } = fakeDb(pending);
    const service = ownerService(db, audit);
    await expect(service.update(OWNER, PROJECT, { title: "Renamed while pending" }, null)).rejects.toMatchObject({ code: "PROJECT_UNDER_REVIEW" });
    expect(db.project.update).not.toHaveBeenCalled();
    await service.update(OWNER, PROJECT, { visibility: "PUBLIC" }, null);
    expect(db.project.update).toHaveBeenCalledWith({ where: { id: PROJECT }, data: { visibility: "PUBLIC" } });
  });

  it("bumps the revision only for content changes and rejects a stale revision", async () => {
    const { db, audit } = fakeDb(row({ revision: 3 }));
    const service = ownerService(db, audit);
    await expect(service.update(OWNER, PROJECT, { revision: 2, title: "Stale edit" }, null)).rejects.toMatchObject({ code: "CONCURRENT_UPDATE" });
    await service.update(OWNER, PROJECT, { revision: 3, title: "Fresh edit", technologies: ["react"] }, null);
    expect(db.project.update).toHaveBeenCalledWith({ where: { id: PROJECT }, data: { title: "Fresh edit", revision: { increment: 1 } } });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: "PROJECT_UPDATED", metadata: { fields: ["title"], revision: 4 } }), db);
  });

  it("does nothing for an edit that changes nothing", async () => {
    const { db, audit } = fakeDb(row());
    await ownerService(db, audit).update(OWNER, PROJECT, { title: "Arena Tracker" }, null);
    expect(db.project.update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("archiving withdraws the pending submission in the same transaction", async () => {
    const pending = row({ submissions: [{ id: SUBMISSION, number: 1, revision: 1, status: "PENDING_REVIEW", submittedAt: new Date(), decidedAt: null }] });
    const { db, audit } = fakeDb(pending);
    await ownerService(db, audit).archive(OWNER, PROJECT, null);
    expect(db.projectSubmission.updateMany).toHaveBeenCalledWith({ where: { id: SUBMISSION, projectId: PROJECT, status: "PENDING_REVIEW" }, data: { status: "WITHDRAWN", decidedAt: expect.any(Date) } });
    expect(audit.record.mock.calls.map(([entry]) => entry.action)).toEqual(["PROJECT_SUBMISSION_WITHDRAWN", "PROJECT_ARCHIVED"]);
    expect(db.project.update).toHaveBeenCalledWith({ where: { id: PROJECT }, data: { status: "ARCHIVED", archivedAt: expect.any(Date) } });
  });

  it("submits a frozen snapshot of the current revision", async () => {
    const { db, audit } = fakeDb(row({ revision: 4, submissions: [{ id: "old", number: 2, revision: 3, status: "CHANGES_REQUESTED", submittedAt: new Date(), decidedAt: new Date() }] }));
    await ownerService(db, audit).submit(OWNER, PROJECT, null);
    expect(db.projectSubmission.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ number: 3, revision: 4, submittedById: OWNER, snapshot: expect.objectContaining({ title: "Arena Tracker", technologies: [{ code: "react", name: "React" }] }) }) }),
    );
  });

  it("maps a lost race on the one-pending index to SUBMISSION_PENDING", async () => {
    const { db, audit } = fakeDb(row());
    db.projectSubmission.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError("Unique constraint failed", { code: "P2002", clientVersion: "7" }));
    await expect(ownerService(db, audit).submit(OWNER, PROJECT, null)).rejects.toMatchObject({ code: "SUBMISSION_PENDING" });
  });

  it("refuses to submit a draft", async () => {
    const { db, audit } = fakeDb(row({ status: "DRAFT", publishedAt: null }));
    await expect(ownerService(db, audit).submit(OWNER, PROJECT, null)).rejects.toMatchObject({ code: "NOT_ELIGIBLE" });
    expect(db.projectSubmission.create).not.toHaveBeenCalled();
  });
});

describe("ProjectReviewsService", () => {
  const mentor: RequestUser = { id: OTHER, role: "MENTOR", profileId: null };
  const criteria = CRITERION_CODES.map((criterion) => ({ criterion, rating: "MEETS" as const }));

  function reviewDb(ownerId: string, submissionUpdate = 1) {
    const { db, audit } = fakeDb(null, { submissionUpdate });
    db.projectSubmission.findUnique.mockResolvedValue({ id: SUBMISSION, number: 1, projectId: PROJECT, project: { ownerId, title: "Arena" } });
    const rep = { grantOnce: vi.fn(async () => 15) };
    return { db, audit, rep, service: new ProjectReviewsService(db as never, audit as never, rep as never) };
  }

  it("rejects an incomplete review before touching the database", async () => {
    const { db, service } = reviewDb(OWNER);
    await expect(service.decide(mentor, SUBMISSION, { decision: "CHANGES_REQUESTED", feedback: "short", criteria }, null)).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    await expect(service.decide(mentor, SUBMISSION, { decision: "APPROVED", feedback: "", criteria: criteria.slice(1) }, null)).rejects.toMatchObject({ code: "VALIDATION_FAILED" });
    expect(db.$transaction).not.toHaveBeenCalled();
  });

  it("forbids reviewing your own project, whatever your role", async () => {
    const { db, service } = reviewDb(OWNER);
    for (const role of ["MENTOR", "ADMIN", "SUPER_ADMIN"] as const) {
      await expect(service.decide({ id: OWNER, role, profileId: null }, SUBMISSION, { decision: "APPROVED", feedback: "", criteria }, null)).rejects.toMatchObject({ code: "SELF_REVIEW_FORBIDDEN" });
    }
    expect(db.projectSubmission.updateMany).not.toHaveBeenCalled();
  });

  it("records a decision once: a second decision gets ALREADY_DECIDED and writes nothing", async () => {
    const { db, audit, service } = reviewDb(OWNER, 0);
    await expect(service.decide(mentor, SUBMISSION, { decision: "APPROVED", feedback: "", criteria }, null)).rejects.toMatchObject({ code: "ALREADY_DECIDED" });
    expect(db.projectReview.create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it("writes the review, a history event, an audit entry and the owner's REP, and nothing about XP, skills or rank", async () => {
    const { db, audit, rep, service } = reviewDb(OWNER);
    const result = await service.decide(mentor, SUBMISSION, { decision: "APPROVED", feedback: "Clear README and demo.", criteria: [...criteria].reverse() }, "10.0.0.2");
    expect(result).toEqual({ id: SUBMISSION, status: "APPROVED", decision: "APPROVED" });
    expect(db.projectSubmission.updateMany).toHaveBeenCalledWith({ where: { id: SUBMISSION, status: "PENDING_REVIEW" }, data: { status: "APPROVED", decidedAt: expect.any(Date) } });
    expect(db.projectReview.create).toHaveBeenCalledWith({ data: expect.objectContaining({ reviewerId: OTHER, criteria: criteria.map((c) => ({ criterion: c.criterion, rating: c.rating })) }) });
    expect(db.projectEvent.create).toHaveBeenCalledWith({ data: expect.objectContaining({ eventType: "REVIEWED", actorUserId: OTHER }) });
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({ action: "PROJECT_REVIEW_DECIDED", actorUserId: OTHER }), db);
    expect(rep.grantOnce).toHaveBeenCalledExactlyOnceWith(db, { userId: OWNER, amount: 15, source: "PROJECT", sourceId: PROJECT });
    const touched = Object.keys(db).filter((key) => key !== "$transaction" && key !== "$queryRaw");
    expect(touched).not.toContain("developerSkill");
    expect(touched).not.toContain("careerHistory");
  });
});

describe("PortfolioService privacy", () => {
  it("answers the same 404 for an invalid name, an unknown name, a suspended account and a developer without public projects", async () => {
    const { db } = fakeDb(null);
    const service = new PortfolioService(db as never);
    await expect(service.profile("../etc/passwd")).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(db.developerProfile.findUnique).not.toHaveBeenCalled();
    db.developerProfile.findUnique.mockResolvedValueOnce(null);
    await expect(service.profile("Nobody Here")).rejects.toMatchObject({ code: "NOT_FOUND" });
    db.developerProfile.findUnique.mockResolvedValueOnce({ userId: OWNER, displayName: "Suspended", headline: null, avatar: {}, rank: {}, user: { status: "SUSPENDED" } });
    await expect(service.profile("Suspended")).rejects.toMatchObject({ code: "NOT_FOUND" });
    db.developerProfile.findUnique.mockResolvedValueOnce({ userId: OWNER, displayName: "Quiet Dev", headline: null, avatar: {}, rank: {}, user: { status: "ACTIVE" } });
    db.project.count.mockResolvedValueOnce(0);
    await expect(service.profile("Quiet Dev")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("only ever queries PUBLIC, PUBLISHED projects and returns no ids, email, XP or REP", async () => {
    const { db } = fakeDb(null);
    db.developerProfile.findUnique.mockResolvedValue({ userId: OWNER, displayName: "Open Dev", headline: "Builds things", avatar: { outfit: "violet" }, rank: { code: "INTERN", level: 1, title: "Intern" }, user: { status: "ACTIVE" } });
    db.project.count.mockResolvedValue(1);
    const service = new PortfolioService(db as never);
    const profile = await service.profile("open dev");
    expect(Object.keys(profile).sort()).toEqual(["avatar", "displayName", "headline", "publicProjects", "rank"]);
    expect(db.developerProfile.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { displayNameKey: "open dev" } }));
    (db.project as unknown as { findMany: ReturnType<typeof vi.fn> }).findMany = vi.fn().mockResolvedValue([]);
    await service.projects("Open Dev", 1, 12);
    expect((db.project as unknown as { findMany: ReturnType<typeof vi.fn> }).findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { ownerId: OWNER, visibility: "PUBLIC", status: "PUBLISHED" } }));
    await expect(service.project("Open Dev", PROJECT)).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(db.project.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: PROJECT, ownerId: OWNER, visibility: "PUBLIC", status: "PUBLISHED" } }));
  });
});
