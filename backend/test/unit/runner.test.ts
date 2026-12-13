import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { parseRunnerOutput } from "../../src/modules/assessments/runner/code-runner.js";
import { canonical, HARNESS_SOURCE } from "../../src/modules/assessments/runner/harness.js";

/**
 * Runs the judge harness directly with the local Node (trusted test inputs only).
 * In production it runs inside the sandbox container; here we check its logic.
 */
function runHarness(code: string, functionName: string, inputs: unknown[][]) {
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", HARNESS_SOURCE], {
    input: JSON.stringify({ code, functionName, inputs, timeoutMs: 500 }),
    encoding: "utf8",
    timeout: 20_000,
  });
  return parseRunnerOutput(result.stdout, inputs.length);
}

describe("canonical", () => {
  it("is independent of object key order and marks undefined", () => {
    expect(canonical({ b: 1, a: [2, { d: 1, c: 2 }] })).toBe(canonical({ a: [2, { c: 2, d: 1 }], b: 1 }));
    expect(canonical(undefined)).toBe("undefined");
    expect(canonical(null)).toBe("null");
  });
});

describe("judge harness", () => {
  it("returns canonical outputs for each input and never sees expected values", () => {
    const outcome = runHarness("function add(a, b) { return { sum: a + b, inputs: [a, b] }; }", "add", [[1, 2], [5, 5]]);
    expect(outcome).toEqual({
      kind: "ok",
      results: [
        { ok: true, actual: canonical({ sum: 3, inputs: [1, 2] }) },
        { ok: true, actual: canonical({ sum: 10, inputs: [5, 5] }) },
      ],
    });
  });

  it("supports const arrow functions", () => {
    expect(runHarness("const double = (n) => n * 2;", "double", [[4]])).toEqual({ kind: "ok", results: [{ ok: true, actual: "8" }] });
  });

  it("reports syntax errors and a missing function", () => {
    expect(runHarness("function broken( {", "broken", [[1]]).kind).toBe("compile-error");
    expect(runHarness("function other() {}", "wanted", [[1]])).toEqual({ kind: "compile-error", message: "Define a function named wanted" });
  });

  it("stops infinite loops per call and keeps going", () => {
    const outcome = runHarness("function spin(n) { if (n === 1) { while (true) {} } return n; }", "spin", [[1], [2]]);
    expect(outcome.kind).toBe("ok");
    if (outcome.kind !== "ok") return;
    expect(outcome.results[0]).toMatchObject({ ok: false });
    expect(outcome.results[1]).toEqual({ ok: true, actual: "2" });
  });

  it("reports thrown errors per test", () => {
    const outcome = runHarness("function boom() { throw new Error('nope'); }", "boom", [[]]);
    expect(outcome).toEqual({ kind: "ok", results: [{ ok: false, error: "nope" }] });
  });

  it("gives submissions no require, process or fetch in their context", () => {
    const outcome = runHarness("function probe() { return [typeof require, typeof process, typeof fetch]; }", "probe", [[]]);
    expect(outcome).toEqual({ kind: "ok", results: [{ ok: true, actual: '["undefined","undefined","undefined"]' }] });
  });
});

describe("parseRunnerOutput", () => {
  it("rejects malformed or mismatched output instead of trusting it", () => {
    expect(parseRunnerOutput("garbage", 1).kind).toBe("runner-error");
    expect(parseRunnerOutput(JSON.stringify({ results: [] }), 2).kind).toBe("runner-error");
    expect(parseRunnerOutput(JSON.stringify({ results: [{ ok: true, actual: 5 }] }), 1)).toEqual({ kind: "ok", results: [{ ok: false, error: "Failed" }] });
  });
});
