import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../src/common/http/api-error.js";
import { AssessmentsService } from "../../src/modules/assessments/assessments.service.js";
import type { CodeRunner, RunOutcome } from "../../src/modules/assessments/runner/code-runner.js";

/**
 * The practical-submission claim (R2, R4): a request releases only the claim it
 * took, and releases it when either the run or the recording of the score fails.
 */
const ATTEMPT_ID = "6f1f2b0e-4a52-4f61-9a43-1c1e2a7b9d10";

function setup(options: { claimCount?: number; run?: RunOutcome; recordError?: Error }) {
  const updateMany = vi.fn().mockResolvedValueOnce({ count: options.claimCount ?? 1 }).mockResolvedValue({ count: 1 });
  const prisma = {
    assessmentAttempt: {
      findFirst: vi.fn().mockResolvedValue({
        id: ATTEMPT_ID,
        userId: "user-1",
        status: "IN_PROGRESS",
        expiresAt: null,
        assessment: {
          id: 7, code: "js-practical", kind: "PRACTICAL_CODE", purpose: "SKILL_LEVEL", title: "Practical", passingScore: 50,
          level: "BEGINNER", skill: { id: 1, code: "js", name: "JavaScript" }, targetRank: null, questions: [],
          practical: { functionName: "f", maxSourceLength: 1000, tests: [{ input: [1], expected: 1, hidden: false }] },
        },
      }),
      updateMany,
    },
    $transaction: vi.fn().mockImplementation(() => (options.recordError ? Promise.reject(options.recordError) : Promise.resolve({ verified: null }))),
  };
  const runner = { available: true, run: vi.fn().mockResolvedValue(options.run ?? { kind: "busy", reason: "owner-busy" }) } as unknown as CodeRunner;
  const service = new AssessmentsService(prisma as never, {} as never, {} as never, {} as never, runner);
  vi.spyOn(service, "view").mockResolvedValue({} as never);
  return { service, updateMany, runner };
}

const submit = (service: AssessmentsService) => service.submit("user-1", ATTEMPT_ID, { code: "function f(x) { return x; }" }, null);

describe("practical submission claim", () => {
  it("releases exactly its own claim when the runner is busy", async () => {
    const { service, updateMany } = setup({ run: { kind: "busy", reason: "owner-busy" } });
    await expect(submit(service)).rejects.toMatchObject({ code: "RUNNER_BUSY" });

    const [claim, release] = updateMany.mock.calls.map(([arg]) => arg);
    const claimedAt = claim.data.scoringStartedAt as Date;
    expect(claimedAt).toBeInstanceOf(Date);
    expect(release).toEqual({
      where: { id: ATTEMPT_ID, status: "IN_PROGRESS", scoringStartedAt: claimedAt },
      data: { scoringStartedAt: null },
    });
  });

  it("releases its own claim when recording the score fails, and reports the failure", async () => {
    const failure = new Error("database unavailable");
    const { service, updateMany } = setup({ run: { kind: "ok", results: [{ ok: true, actual: "1" }] }, recordError: failure });
    await expect(submit(service)).rejects.toBe(failure);

    expect(updateMany).toHaveBeenCalledTimes(2);
    const [claim, release] = updateMany.mock.calls.map(([arg]) => arg);
    expect(release.where.scoringStartedAt).toBe(claim.data.scoringStartedAt);
  });

  it("keeps the claim once the score is recorded", async () => {
    const { service, updateMany } = setup({ run: { kind: "ok", results: [{ ok: true, actual: "1" }] } });
    await submit(service);
    expect(updateMany).toHaveBeenCalledTimes(1);
  });

  it("refuses without running or releasing anything when another request holds the claim", async () => {
    const { service, updateMany, runner } = setup({ claimCount: 0 });
    const error = await submit(service).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "SUBMISSION_IN_PROGRESS" });
    expect(runner.run).not.toHaveBeenCalled();
    expect(updateMany).toHaveBeenCalledTimes(1);
  });
});
