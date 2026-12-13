import { HttpStatus } from "@nestjs/common";
import type { Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { canSubmit, latestSubmission, verificationState, verifiedAt, type SubmissionFacts } from "./domain/lifecycle.js";
import { PROJECT_LIMITS } from "./domain/validation.js";

/** Everything a project view needs, in one query (relations load in batched queries, not per row). */
export const PROJECT_SELECT = {
  id: true,
  title: true,
  shortDescription: true,
  description: true,
  category: true,
  status: true,
  visibility: true,
  repositoryUrl: true,
  demoUrl: true,
  revision: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
  archivedAt: true,
  technologies: { orderBy: { sortOrder: "asc" }, select: { technology: { select: { code: true, name: true } } } },
  skills: { orderBy: { skill: { name: "asc" } }, select: { skill: { select: { code: true, name: true } } } },
  submissions: { orderBy: { number: "desc" }, select: { id: true, number: true, revision: true, status: true, submittedAt: true, decidedAt: true } },
} satisfies Prisma.ProjectSelect;

export type ProjectRow = Prisma.ProjectGetPayload<{ select: typeof PROJECT_SELECT }>;

export interface ProjectSnapshot {
  title: string;
  shortDescription: string;
  description: string;
  category: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  technologies: Array<{ code: string; name: string }>;
  skills: Array<{ code: string; name: string }>;
}

function tags(row: ProjectRow) {
  return {
    technologies: row.technologies.map((t) => t.technology),
    skills: row.skills.map((s) => s.skill),
  };
}

/** What a mentor reviews: the project content at submission time. */
export function buildSnapshot(row: ProjectRow): ProjectSnapshot {
  return {
    title: row.title,
    shortDescription: row.shortDescription,
    description: row.description,
    category: row.category,
    repositoryUrl: row.repositoryUrl,
    demoUrl: row.demoUrl,
    ...tags(row),
  };
}

/** Reads a stored snapshot defensively (it is JSON in the database). */
export function readSnapshot(raw: unknown): ProjectSnapshot {
  const v = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === "string" ? x : "");
  const list = (x: unknown) =>
    Array.isArray(x) ? x.filter((t): t is { code: string; name: string } => typeof t === "object" && t !== null && typeof t.code === "string" && typeof t.name === "string").map((t) => ({ code: t.code, name: t.name })) : [];
  return {
    title: str(v.title),
    shortDescription: str(v.shortDescription),
    description: str(v.description),
    category: typeof v.category === "string" ? v.category : null,
    repositoryUrl: typeof v.repositoryUrl === "string" ? v.repositoryUrl : null,
    demoUrl: typeof v.demoUrl === "string" ? v.demoUrl : null,
    technologies: list(v.technologies),
    skills: list(v.skills),
  };
}

function facts(row: ProjectRow): SubmissionFacts[] {
  return row.submissions;
}

/** The owner's view: content, lifecycle, verification and what can happen next. */
export function toOwnerView(row: ProjectRow) {
  const submissions = facts(row);
  const submit = canSubmit(row.status, row.revision, submissions, PROJECT_LIMITS.submissionsPerProject);
  const latest = latestSubmission(row.submissions);
  return {
    id: row.id,
    title: row.title,
    shortDescription: row.shortDescription,
    description: row.description,
    category: row.category,
    status: row.status,
    visibility: row.visibility,
    repositoryUrl: row.repositoryUrl,
    demoUrl: row.demoUrl,
    revision: row.revision,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    publishedAt: row.publishedAt,
    archivedAt: row.archivedAt,
    ...tags(row),
    verification: {
      state: verificationState(row.revision, submissions),
      verifiedAt: verifiedAt(row.revision, submissions),
      canSubmit: submit.allowed,
      submitBlockedReason: submit.allowed ? null : (submit.message ?? null),
    },
    latestSubmission: latest ? { id: latest.id, number: latest.number, status: latest.status, submittedAt: latest.submittedAt, decidedAt: latest.decidedAt } : null,
    submissionCount: row.submissions.length,
  };
}

export type OwnerProjectView = ReturnType<typeof toOwnerView>;

/**
 * The public view (portfolio). Only for PUBLIC + PUBLISHED projects; no submission
 * details, feedback, reviewer names, owner ids or revision numbers.
 */
export function toPublicView(row: ProjectRow) {
  const submissions = facts(row);
  const state = verificationState(row.revision, submissions);
  return {
    id: row.id,
    title: row.title,
    shortDescription: row.shortDescription,
    description: row.description,
    category: row.category,
    repositoryUrl: row.repositoryUrl,
    demoUrl: row.demoUrl,
    publishedAt: row.publishedAt,
    ...tags(row),
    verified: state === "VERIFIED",
    verifiedAt: state === "VERIFIED" ? verifiedAt(row.revision, submissions) : null,
  };
}

export function notFound(what = "Project"): ApiError {
  return new ApiError(HttpStatus.NOT_FOUND, "NOT_FOUND", `${what} not found`);
}
