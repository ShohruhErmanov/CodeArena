import type { Answer, Remark, Submission, TicketState } from "./api";

export type StepState = "passed" | "failed" | "waiting" | "now";
export type StepCode = "build" | "tests" | "review" | "qa" | "release";

const isCheck = (r: Remark) => r.kind === "check";
const met = ({ remarks }: Answer) => remarks.filter((r) => r.kind === "check" && r.passed).length;

/** The way of a pull request, from what the server recorded. Nothing is made up: a step that was not reached waits. */
export function pipeline(submission: Submission | undefined, state: TicketState | null): { code: StepCode; state: StepState; done?: number; of?: number }[] {
  if (!submission) return (["build", "tests", "review", "qa", "release"] as const).map((code) => ({ code, state: "waiting" }));
  const { review, qa } = submission;
  const runs = !review.remarks.some((r) => r.kind === "error");
  const checks = review.remarks.filter(isCheck).length;
  const verdict = (passed: boolean): StepState => (passed ? "passed" : "failed");
  return [
    { code: "build", state: verdict(runs) },
    { code: "tests", state: runs ? verdict(met(review) === checks) : "waiting", ...(runs && { done: met(review), of: checks }) },
    { code: "review", state: verdict(review.passed) },
    { code: "qa", state: qa ? verdict(qa.passed) : "waiting", ...(qa && { done: met(qa), of: qa.remarks.filter(isCheck).length }) },
    { code: "release", state: state === "COMPLETED" ? "passed" : state === "APPROVED" ? "now" : "waiting" },
  ];
}
