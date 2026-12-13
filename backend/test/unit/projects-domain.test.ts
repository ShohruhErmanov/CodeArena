import { BadRequestException, ValidationPipe } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { TECHNOLOGIES } from "../../prisma/seed-data/technologies.js";
import { canArchive, canEdit, canPublish, canRestore, canSubmit, restoredStatus, verificationState, verifiedAt, type SubmissionFacts } from "../../src/modules/projects/domain/lifecycle.js";
import { checkCriteria, checkFeedback, CRITERION_CODES, type CriterionResult } from "../../src/modules/projects/domain/review.js";
import { checkExternalUrl, cleanText, hasControlCharacters, normalizeTechnologyCode } from "../../src/modules/projects/domain/validation.js";
import { CreateProjectDto, ProjectReviewDto, UpdateProjectDto } from "../../src/modules/projects/dto/projects.dto.js";
import { buildSnapshot, readSnapshot, toOwnerView, toPublicView, type ProjectRow } from "../../src/modules/projects/project-views.js";

/** The same pipe configuration as main.ts. */
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, stopAtFirstError: false });

async function validate<T>(metatype: new () => T, body: unknown): Promise<{ ok: true; value: T } | { ok: false; messages: string[] }> {
  try {
    return { ok: true, value: (await pipe.transform(body, { type: "body", metatype })) as T };
  } catch (error) {
    if (!(error instanceof BadRequestException)) throw error;
    const response = error.getResponse() as { message: string[] };
    return { ok: false, messages: response.message };
  }
}

const validProject = {
  title: "  Arena Tracker  ",
  shortDescription: "Tracks coding practice sessions.",
  description: "A web app that records practice sessions, with charts.\r\nBuilt with React.",
  technologies: ["TypeScript", "Node.js", "react"],
  skills: ["JavaScript"],
  repositoryUrl: "https://github.com/example/arena-tracker",
};

const at = (iso: string) => new Date(iso);
const sub = (number: number, revision: number, status: SubmissionFacts["status"], decided = status !== "PENDING_REVIEW"): SubmissionFacts => ({
  number,
  revision,
  status,
  submittedAt: at(`2026-12-0${number}T10:00:00Z`),
  decidedAt: decided ? at(`2026-12-0${number}T12:00:00Z`) : null,
});

describe("technology normalisation", () => {
  it("maps common spellings onto catalogue codes", () => {
    expect(normalizeTechnologyCode(" Node.js ")).toBe("nodejs");
    expect(normalizeTechnologyCode("C#")).toBe("csharp");
    expect(normalizeTechnologyCode("C++")).toBe("cpp");
    expect(normalizeTechnologyCode("TS")).toBe("typescript");
    expect(normalizeTechnologyCode("Golang")).toBe("go");
    expect(normalizeTechnologyCode(".NET")).toBe("dotnet");
    expect(normalizeTechnologyCode("Tailwind CSS")).toBe("tailwindcss");
    expect(normalizeTechnologyCode("GitHub-Actions")).toBe("githubactions");
  });

  it("keeps every seeded code stable and unique", () => {
    const codes = TECHNOLOGIES.map((t) => t.code);
    for (const code of codes) expect(normalizeTechnologyCode(code)).toBe(code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(new Set(TECHNOLOGIES.map((t) => normalizeTechnologyCode(t.name))).size).toBe(codes.length);
  });
});

describe("external links", () => {
  it.each([
    ["https://github.com/you/project", null],
    ["https://you.github.io/demo/?tab=1#top", null],
    ["https://xn--80ak6aa92e.com/", null],
    ["javascript:alert(1)", "protocol"],
    ["JaVaScRiPt:alert(1)", "protocol"],
    ["data:text/html,<script>alert(1)</script>", "protocol"],
    ["file:///etc/passwd", "protocol"],
    ["http://github.com/you/project", "protocol"],
    ["ftp://example.com/x", "protocol"],
    ["https://user:secret@github.com/x", "credentials"],
    ["https://127.0.0.1/admin", "host"],
    ["https://[::1]/", "host"],
    ["https://localhost:3000/", "host"],
    ["https://intranet/", "host"],
    ["https://printer.local/", "host"],
    ["https://example.123/", "format"],
    ["https://example.c0m/", "host"],
    ["https://github.com/a b", "whitespace"],
    ["github.com/you/project", "format"],
    [`https://github.com/${"a".repeat(500)}`, "length"],
  ])("%s → %s", (url, problem) => {
    expect(checkExternalUrl(url)).toBe(problem);
  });
});

describe("text cleaning", () => {
  it("trims, normalises line endings and spots control characters", () => {
    expect(cleanText("  a\r\nb\rc  ")).toBe("a\nb\nc");
    expect(hasControlCharacters("tab\tand\nnewline")).toBe(false);
    expect(hasControlCharacters("nul\u0000")).toBe(true);
    expect(hasControlCharacters("bell\u0007")).toBe(true);
    expect(hasControlCharacters("c1\u0085")).toBe(true);
  });
});

describe("project DTO validation (global ValidationPipe settings)", () => {
  it("accepts a valid project, trims text and normalises technologies and skills", async () => {
    const result = await validate(CreateProjectDto, validProject);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.title).toBe("Arena Tracker");
    expect(result.value.description).toBe("A web app that records practice sessions, with charts.\nBuilt with React.");
    expect(result.value.technologies).toEqual(["typescript", "nodejs", "react"]);
    expect(result.value.skills).toEqual(["javascript"]);
  });

  it("rejects server-controlled fields instead of ignoring them (mass assignment)", async () => {
    for (const field of ["ownerId", "status", "revision", "verified", "xp", "rep", "rank", "publishedAt", "submissions"]) {
      const result = await validate(CreateProjectDto, { ...validProject, [field]: field === "revision" ? 9 : "x" });
      expect(result.ok, field).toBe(false);
    }
    const update = await validate(UpdateProjectDto, { status: "PUBLISHED" });
    expect(update.ok).toBe(false);
  });

  it.each([
    ["javascript: link", { repositoryUrl: "javascript:alert(document.cookie)" }],
    ["data: link", { demoUrl: "data:text/html;base64,PHNjcmlwdD4=" }],
    ["http link", { demoUrl: "http://example.com" }],
    ["empty title", { title: "   " }],
    ["multi-line title", { title: "Two\nlines" }],
    ["NUL in description", { description: `${"x".repeat(40)}\u0000` }],
    ["long description", { description: "x".repeat(5001) }],
    ["no technologies", { technologies: [] }],
    ["13 technologies", { technologies: Array.from({ length: 13 }, (_, i) => `tech${i}`) }],
    ["duplicate after normalising", { technologies: ["Node.js", "nodejs"] }],
    ["no skills", { skills: [] }],
    ["duplicate skills", { skills: ["javascript", "JavaScript"] }],
    ["non-string technology", { technologies: [{ code: "x" }] }],
    ["unknown category", { category: "SPACESHIP" }],
    ["unknown visibility", { visibility: "FRIENDS" }],
  ])("rejects %s", async (_label, patch) => {
    expect((await validate(CreateProjectDto, { ...validProject, ...patch })).ok).toBe(false);
  });

  it("treats an empty link as clearing it on update", async () => {
    const result = await validate(UpdateProjectDto, { demoUrl: "  ", repositoryUrl: null });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.demoUrl).toBeNull();
      expect(result.value.repositoryUrl).toBeNull();
    }
  });

  it("validates review criteria shape", async () => {
    const criteria = CRITERION_CODES.map((criterion) => ({ criterion, rating: "MEETS" }));
    expect((await validate(ProjectReviewDto, { decision: "APPROVED", feedback: "", criteria })).ok).toBe(true);
    expect((await validate(ProjectReviewDto, { decision: "MAYBE", feedback: "", criteria })).ok).toBe(false);
    expect((await validate(ProjectReviewDto, { decision: "APPROVED", feedback: "", criteria: criteria.slice(1) })).ok).toBe(false);
    expect((await validate(ProjectReviewDto, { decision: "APPROVED", feedback: "", criteria: [...criteria.slice(1), { criterion: "VIBES", rating: "MEETS" }] })).ok).toBe(false);
    expect((await validate(ProjectReviewDto, { decision: "APPROVED", feedback: "", criteria, reviewerId: "someone" })).ok).toBe(false);
  });
});

describe("project lifecycle", () => {
  it("allows publish only from DRAFT, archive from DRAFT or PUBLISHED, restore only from ARCHIVED", () => {
    expect(canPublish("DRAFT").allowed).toBe(true);
    expect(canPublish("PUBLISHED").allowed).toBe(false);
    expect(canPublish("ARCHIVED").allowed).toBe(false);
    expect(canArchive("DRAFT").allowed).toBe(true);
    expect(canArchive("PUBLISHED").allowed).toBe(true);
    expect(canArchive("ARCHIVED").allowed).toBe(false);
    expect(canRestore("ARCHIVED").allowed).toBe(true);
    expect(canRestore("DRAFT").allowed).toBe(false);
    expect(restoredStatus(null)).toBe("DRAFT");
    expect(restoredStatus(at("2026-12-01T00:00:00Z"))).toBe("PUBLISHED");
  });

  it("refuses content edits while archived or under review", () => {
    expect(canEdit("DRAFT", []).allowed).toBe(true);
    expect(canEdit("PUBLISHED", [sub(1, 1, "CHANGES_REQUESTED")]).allowed).toBe(true);
    expect(canEdit("ARCHIVED", []).code).toBe("NOT_ELIGIBLE");
    expect(canEdit("PUBLISHED", [sub(1, 1, "PENDING_REVIEW")]).code).toBe("PROJECT_UNDER_REVIEW");
  });

  it("decides submission eligibility", () => {
    expect(canSubmit("DRAFT", 1, [], 50).code).toBe("NOT_ELIGIBLE");
    expect(canSubmit("ARCHIVED", 1, [], 50).code).toBe("NOT_ELIGIBLE");
    expect(canSubmit("PUBLISHED", 1, [], 50).allowed).toBe(true);
    expect(canSubmit("PUBLISHED", 1, [sub(1, 1, "PENDING_REVIEW")], 50).code).toBe("SUBMISSION_PENDING");
    expect(canSubmit("PUBLISHED", 2, [sub(1, 1, "REJECTED")], 50).code).toBe("NOT_ELIGIBLE");
    expect(canSubmit("PUBLISHED", 1, [sub(1, 1, "APPROVED")], 50).code).toBe("ALREADY_VERIFIED");
    expect(canSubmit("PUBLISHED", 2, [sub(1, 1, "APPROVED")], 50).allowed).toBe(true);
    expect(canSubmit("PUBLISHED", 1, [sub(1, 1, "CHANGES_REQUESTED")], 50).code).toBe("NOT_ELIGIBLE");
    expect(canSubmit("PUBLISHED", 2, [sub(1, 1, "CHANGES_REQUESTED")], 50).allowed).toBe(true);
    expect(canSubmit("PUBLISHED", 1, [sub(1, 1, "WITHDRAWN")], 50).allowed).toBe(true);
    expect(canSubmit("PUBLISHED", 9, [sub(1, 1, "WITHDRAWN"), sub(2, 2, "WITHDRAWN")], 2).code).toBe("NOT_ELIGIBLE");
  });

  it("derives the verification state, and shows VERIFIED only for the current revision", () => {
    expect(verificationState(1, [])).toBe("NOT_SUBMITTED");
    expect(verificationState(1, [sub(1, 1, "PENDING_REVIEW")])).toBe("PENDING_REVIEW");
    expect(verificationState(1, [sub(1, 1, "APPROVED")])).toBe("VERIFIED");
    expect(verificationState(2, [sub(1, 1, "APPROVED")])).toBe("OUTDATED");
    expect(verificationState(2, [sub(1, 1, "APPROVED"), sub(2, 2, "PENDING_REVIEW")])).toBe("PENDING_REVIEW");
    expect(verificationState(1, [sub(1, 1, "CHANGES_REQUESTED")])).toBe("CHANGES_REQUESTED");
    expect(verificationState(3, [sub(1, 1, "CHANGES_REQUESTED"), sub(2, 2, "APPROVED")])).toBe("OUTDATED");
    expect(verificationState(1, [sub(1, 1, "REJECTED")])).toBe("REJECTED");
    expect(verificationState(1, [sub(1, 1, "WITHDRAWN")])).toBe("WITHDRAWN");
    expect(verifiedAt(1, [sub(1, 1, "APPROVED")])).toEqual(at("2026-12-01T12:00:00Z"));
    expect(verifiedAt(2, [sub(1, 1, "APPROVED")])).toBeNull();
  });
});

describe("mentor review rules", () => {
  const all = (rating: CriterionResult["rating"]): CriterionResult[] => CRITERION_CODES.map((criterion) => ({ criterion, rating }));

  it("needs every criterion exactly once, in catalogue order", () => {
    const shuffled = [...all("MEETS")].reverse();
    const result = checkCriteria(shuffled, "APPROVED");
    expect(result.ok && result.criteria.map((c) => c.criterion)).toEqual(CRITERION_CODES);
    expect(checkCriteria(all("MEETS").slice(1), "APPROVED").ok).toBe(false);
    const doubled = [...all("MEETS").slice(1), { criterion: "PRESENTATION" as const, rating: "MEETS" as const }];
    expect(checkCriteria(doubled, "APPROVED").ok).toBe(false);
  });

  it("does not let an approval rate a criterion as not met", () => {
    const criteria = all("MEETS").map((c, i) => (i === 0 ? { ...c, rating: "DOES_NOT_MEET" as const } : c));
    expect(checkCriteria(criteria, "APPROVED").ok).toBe(false);
    expect(checkCriteria(criteria, "CHANGES_REQUESTED").ok).toBe(true);
  });

  it("requires feedback unless approving", () => {
    expect(checkFeedback("", "APPROVED")).toBeNull();
    expect(checkFeedback("too short", "CHANGES_REQUESTED")).not.toBeNull();
    expect(checkFeedback("Please add a README with setup steps.", "REJECTED")).toBeNull();
  });
});

describe("project views", () => {
  const row = (overrides: Partial<ProjectRow> = {}): ProjectRow => ({
    id: "6f1f2b0e-4a52-4f61-9a43-1c1e2a7b9d10",
    title: "Arena Tracker",
    shortDescription: "Tracks practice",
    description: "A long enough description of the project.",
    category: "WEB_APP",
    status: "PUBLISHED",
    visibility: "PUBLIC",
    repositoryUrl: "https://github.com/example/arena",
    demoUrl: null,
    revision: 2,
    createdAt: at("2026-12-01T00:00:00Z"),
    updatedAt: at("2026-12-02T00:00:00Z"),
    publishedAt: at("2026-12-01T00:00:00Z"),
    archivedAt: null,
    technologies: [{ technology: { code: "react", name: "React" } }],
    skills: [{ skill: { code: "javascript", name: "JavaScript" } }],
    submissions: [{ id: "s1", ...sub(1, 1, "APPROVED") }],
    ...overrides,
  });

  it("public view hides workflow details and marks verified only for the current revision", () => {
    const outdated = toPublicView(row());
    expect(outdated.verified).toBe(false);
    expect(Object.keys(outdated).sort()).toEqual(["category", "demoUrl", "description", "id", "publishedAt", "repositoryUrl", "shortDescription", "skills", "technologies", "title", "verified", "verifiedAt"]);
    expect(toPublicView(row({ revision: 1 })).verified).toBe(true);
  });

  it("owner view explains what can happen next", () => {
    const view = toOwnerView(row());
    expect(view.verification).toMatchObject({ state: "OUTDATED", canSubmit: true, submitBlockedReason: null });
    expect(toOwnerView(row({ status: "DRAFT" })).verification.canSubmit).toBe(false);
  });

  it("snapshots round-trip and tolerate malformed JSON", () => {
    const snapshot = buildSnapshot(row());
    expect(readSnapshot(JSON.parse(JSON.stringify(snapshot)))).toEqual(snapshot);
    expect(readSnapshot({ title: 5, technologies: [{ code: 1 }, "x", { code: "go", name: "Go" }] })).toMatchObject({ title: "", technologies: [{ code: "go", name: "Go" }] });
    expect(readSnapshot(null).skills).toEqual([]);
  });
});
