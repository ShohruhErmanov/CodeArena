import { TooManyRequestsException } from "@aws-sdk/client-lambda";
import { describe, expect, it } from "vitest";
import type { JudgeRequest } from "../../src/modules/assessments/runner/judge-function.js";
import { LambdaCodeRunner, readReply, type InvokeReply } from "../../src/modules/assessments/runner/lambda-runner.js";

const answer = (value: unknown, failed = false): InvokeReply => ({ payload: JSON.stringify(value), failed });

/** The real runner with Lambda replaced by a function of the test. */
class TestRunner extends LambdaCodeRunner {
  readonly calls: Array<{ request: JudgeRequest; tenantId: string }> = [];
  constructor(private readonly reply: () => Promise<InvokeReply>) {
    super({ region: "eu-central-1", name: "judge" });
  }
  protected override invoke(request: JudgeRequest, tenantId: string): Promise<InvokeReply> {
    this.calls.push({ request, tenantId });
    return this.reply();
  }
}
const job = (owner: string) => ({ harness: "1", input: { code: "x" }, owner });
const done = { kind: "exited", code: 0, stdout: "ok" };

describe("the answer of the judge function", () => {
  it("is passed on when it is well formed", () => {
    expect(readReply(answer(done))).toEqual(done);
    expect(readReply(answer({ kind: "timeout" }))).toEqual({ kind: "timeout" });
  });

  it("is refused when it is not: the submitted code may have written it", () => {
    for (const forged of [null, [], "ok", {}, { kind: "busy" }, { kind: "exited", code: "0", stdout: "" }, { kind: "exited", code: 0 }]) expect(readReply(answer(forged))).toBeNull();
    expect(readReply({ payload: "not json", failed: false })).toBeNull();
    expect(readReply(answer({ ...done, stdout: "x".repeat(70_000) }))).toEqual({ kind: "output-limit" });
  });

  it("tells code that brought the function down from a broken deployment", () => {
    expect(readReply(answer({ errorType: "Runtime.ExitError" }, true))).toEqual({ kind: "exited", code: 137, stdout: "" });
    expect(readReply(answer({ errorType: "Sandbox.Timedout" }, true))).toEqual({ kind: "timeout" });
    expect(readReply(answer({ errorType: "Runtime.ImportModuleError" }, true))).toBeNull();
  });
});

describe("LambdaCodeRunner", () => {
  it("gives every player a tenant of their own, without naming them", async () => {
    const runner = new TestRunner(() => Promise.resolve(answer(done)));
    for (const owner of ["user-a", "user-b", "user-a"]) expect(await runner.runProgram(job(owner))).toEqual(done);
    const [a, b, again] = runner.calls.map((call) => call.tenantId);
    expect(a).toBe(again);
    expect(a).not.toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(runner.calls)).not.toContain("user-a");
  });

  it("runs one submission of a player at a time and frees the place afterwards", async () => {
    let finish!: (reply: InvokeReply) => void;
    const runner = new TestRunner(() => new Promise((resolve) => (finish = resolve)));
    const first = runner.runProgram(job("a"));
    expect(await runner.runProgram(job("a"))).toEqual({ kind: "busy", reason: "owner-busy" });
    finish(answer(done));
    await first;
    const next = runner.runProgram(job("a"));
    await Promise.resolve();
    finish(answer(done));
    expect(await next).toEqual(done);
  });

  it("says so when nothing was run", async () => {
    const full = new TestRunner(() => Promise.reject(new TooManyRequestsException({ message: "Rate exceeded", $metadata: {} })));
    expect(await full.runProgram(job("a"))).toEqual({ kind: "busy", reason: "queue-full" });
    const away = new TestRunner(() => Promise.reject(new Error("connect ETIMEDOUT")));
    expect(await away.runProgram(job("a"))).toEqual({ kind: "unavailable" });
    expect(await away.runProgram(job("a"))).toEqual({ kind: "unavailable" });
  });
});
