/**
 * Project lifecycle rules (Slice 3.1). Pure functions: the service loads the rows,
 * these decide, and the service performs the change in a transaction with a row lock.
 *
 * Project status:      DRAFT ──publish──► PUBLISHED
 *                      DRAFT | PUBLISHED ──archive──► ARCHIVED ──restore──► the status it had
 * Submission status:   PENDING_REVIEW ──mentor──► APPROVED | CHANGES_REQUESTED | REJECTED
 *                      PENDING_REVIEW ──owner withdraws or archives──► WITHDRAWN
 * A decided or withdrawn submission never changes again (database trigger).
 */

export type ProjectStatusCode = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type SubmissionStatusCode = "PENDING_REVIEW" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "WITHDRAWN";

export interface SubmissionFacts {
  number: number;
  revision: number;
  status: SubmissionStatusCode;
  submittedAt: Date;
  decidedAt: Date | null;
}

export interface Verdict {
  allowed: boolean;
  /** API error code when not allowed. */
  code?: "NOT_ELIGIBLE" | "PROJECT_UNDER_REVIEW" | "SUBMISSION_PENDING" | "ALREADY_VERIFIED";
  message?: string;
}

const ok: Verdict = { allowed: true };
const no = (code: NonNullable<Verdict["code"]>, message: string): Verdict => ({ allowed: false, code, message });

function hasPending(submissions: readonly SubmissionFacts[]): boolean {
  return submissions.some((s) => s.status === "PENDING_REVIEW");
}

/** Content edits: not while archived, and not while a mentor is reviewing a snapshot. */
export function canEdit(status: ProjectStatusCode, submissions: readonly SubmissionFacts[]): Verdict {
  if (status === "ARCHIVED") return no("NOT_ELIGIBLE", "Restore the project before editing it");
  if (hasPending(submissions)) return no("PROJECT_UNDER_REVIEW", "This project is waiting for mentor review. Withdraw the submission to edit it.");
  return ok;
}

export function canPublish(status: ProjectStatusCode): Verdict {
  if (status === "DRAFT") return ok;
  if (status === "PUBLISHED") return no("NOT_ELIGIBLE", "This project is already published");
  return no("NOT_ELIGIBLE", "Restore the archived project instead of publishing it");
}

export function canArchive(status: ProjectStatusCode): Verdict {
  return status === "ARCHIVED" ? no("NOT_ELIGIBLE", "This project is already archived") : ok;
}

export function canRestore(status: ProjectStatusCode): Verdict {
  return status === "ARCHIVED" ? ok : no("NOT_ELIGIBLE", "Only an archived project can be restored");
}

/** The status an archived project returns to: PUBLISHED if it was ever published, otherwise DRAFT. */
export function restoredStatus(publishedAt: Date | null): Exclude<ProjectStatusCode, "ARCHIVED"> {
  return publishedAt ? "PUBLISHED" : "DRAFT";
}

/**
 * Whether the project, at its current revision, may be sent for mentor review.
 * - It must be published (drafts and archived projects cannot).
 * - One submission at a time.
 * - A rejection is final for the project.
 * - An approval of the current revision needs no second review.
 * - After "changes requested", the project must change before resubmitting.
 * - A withdrawn submission can be resubmitted as it is.
 */
export function canSubmit(status: ProjectStatusCode, revision: number, submissions: readonly SubmissionFacts[], maxSubmissions: number): Verdict {
  if (status !== "PUBLISHED") return no("NOT_ELIGIBLE", "Publish the project before submitting it for verification");
  if (hasPending(submissions)) return no("SUBMISSION_PENDING", "This project is already waiting for mentor review");
  if (submissions.some((s) => s.status === "REJECTED")) return no("NOT_ELIGIBLE", "A mentor rejected this project as verification evidence. That decision is final for this project.");
  if (submissions.some((s) => s.status === "APPROVED" && s.revision === revision)) return no("ALREADY_VERIFIED", "This version of the project is already verified");
  const latest = latestSubmission(submissions);
  if (latest?.status === "CHANGES_REQUESTED" && latest.revision === revision) {
    return no("NOT_ELIGIBLE", "Update the project with the requested changes before resubmitting");
  }
  if (submissions.length >= maxSubmissions) return no("NOT_ELIGIBLE", "This project has reached the submission limit");
  return ok;
}

export function latestSubmission<T extends SubmissionFacts>(submissions: readonly T[]): T | null {
  return submissions.reduce<T | null>((latest, s) => (latest === null || s.number > latest.number ? s : latest), null);
}

/**
 * What a project's verification means right now.
 * - VERIFIED: a mentor approved exactly the current revision.
 * - OUTDATED: an earlier revision was approved, and the project changed since.
 * The public portfolio shows a verified mark only for VERIFIED.
 */
export type VerificationState = "NOT_SUBMITTED" | "PENDING_REVIEW" | "VERIFIED" | "OUTDATED" | "CHANGES_REQUESTED" | "REJECTED" | "WITHDRAWN";

export function verificationState(revision: number, submissions: readonly SubmissionFacts[]): VerificationState {
  if (hasPending(submissions)) return "PENDING_REVIEW";
  if (submissions.some((s) => s.status === "REJECTED")) return "REJECTED";
  if (submissions.some((s) => s.status === "APPROVED" && s.revision === revision)) return "VERIFIED";
  const latest = latestSubmission(submissions);
  if (!latest) return "NOT_SUBMITTED";
  if (latest.status === "CHANGES_REQUESTED") return "CHANGES_REQUESTED";
  if (submissions.some((s) => s.status === "APPROVED")) return "OUTDATED";
  return latest.status === "WITHDRAWN" ? "WITHDRAWN" : "NOT_SUBMITTED";
}

/** When the current revision was verified, or null. */
export function verifiedAt(revision: number, submissions: readonly SubmissionFacts[]): Date | null {
  const approved = submissions.filter((s) => s.status === "APPROVED" && s.revision === revision);
  return latestSubmission(approved)?.decidedAt ?? null;
}
