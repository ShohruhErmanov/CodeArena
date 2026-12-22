import { HttpException, HttpStatus } from "@nestjs/common";

/** Machine-readable error codes returned in { error: { code } }. */
export type ApiErrorCode =
  | "VALIDATION_FAILED"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "CSRF_HEADER_MISSING"
  | "NOT_FOUND"
  | "CONFLICT"
  | "EMAIL_TAKEN"
  | "DISPLAY_NAME_TAKEN"
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_SUSPENDED"
  | "RATE_LIMITED"
  | "PROMOTION_REQUIREMENTS_NOT_MET"
  | "ALREADY_TOP_RANK"
  | "CONCURRENT_UPDATE"
  | "INVALID_REQUIREMENT"
  | "NOT_ELIGIBLE"
  | "RUNNER_UNAVAILABLE"
  | "RUNNER_BUSY"
  | "SUBMISSION_IN_PROGRESS"
  | "ATTEMPT_CLOSED"
  | "ATTEMPT_EXPIRED"
  | "ALREADY_PASSED"
  | "ALREADY_DECIDED"
  | "SELF_REVIEW_FORBIDDEN"
  | "VERIFICATION_NOT_REQUIRED"
  | "EVIDENCE_REQUIRED"
  | "PROJECT_UNDER_REVIEW"
  | "SUBMISSION_PENDING"
  | "ALREADY_VERIFIED"
  | "PROJECT_LIMIT_REACHED"
  | "CHALLENGE_LOCKED"
  | "LESSON_LOCKED"
  | "INTERNAL_ERROR";

export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super({ code, message, details }, status);
  }
}
