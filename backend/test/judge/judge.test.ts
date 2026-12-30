import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PRACTICE_CHALLENGES } from "../../prisma/seed-data/practice/index.js";
import type { PracticeTrack } from "../../src/generated/prisma/client.js";
import { LambdaCodeRunner } from "../../src/modules/assessments/runner/lambda-runner.js";
import type { Check } from "../../src/modules/practice/domain/checks.js";
import { CodeGrader } from "../../src/modules/practice/grading/code-grader.js";
import { EXPRESS_SOLUTIONS } from "../unit/practice-express-solutions.js";
import { JS_SOLUTIONS } from "../unit/practice-js-solutions.js";
import { NODE_SOLUTIONS } from "../unit/practice-node-solutions.js";
import { REACT_SOLUTIONS } from "../unit/practice-react-solutions.js";
import { CANARY, LocalLambda } from "./local-lambda.js";

/**
 * The production sandbox against our own reference solutions and against hostile programs. With JUDGE_FUNCTION and
 * AWS_REGION set it calls the function in AWS, otherwise a container laid out like Lambda. JUDGE_ALL=1 takes every solution.
 */
const { JUDGE_FUNCTION, AWS_REGION, JUDGE_ALL } = process.env;
const inAws = JUDGE_FUNCTION !== undefined && AWS_REGION !== undefined;
const PER_TRACK = JUDGE_ALL ? Infinity : 8;

let runner: LambdaCodeRunner;
beforeAll(() => {
  runner = inAws ? new LambdaCodeRunner({ region: AWS_REGION, name: JUDGE_FUNCTION }) : new LocalLambda();
});
afterAll(() => {
  if (runner instanceof LocalLambda) runner.close();
});

const challenges = new Map(PRACTICE_CHALLENGES.map((c) => [c.code, c]));
const cases = Object.entries({ JAVASCRIPT: JS_SOLUTIONS, REACT: REACT_SOLUTIONS, BACKEND: NODE_SOLUTIONS, EXPRESS: EXPRESS_SOLUTIONS }).flatMap(([track, solutions]) => {
  const codes = Object.keys(solutions);
  const step = Math.max(1, Math.ceil(codes.length / PER_TRACK));
  return codes.filter((_, i) => i % step === 0).map((code) => ({ track: track as PracticeTrack, code, js: solutions[code]! }));
});

describe("reference solutions", () => {
  it.concurrent.each(cases)("$track $code", async ({ track, code, js }) => {
    const challenge = challenges.get(code)!;
    const starterHtml = challenge.starterHtml ?? "";
    const outcomes = await new CodeGrader(runner).grade(`player-${code}`, { checks: challenge.checks as Check[], starterHtml, track }, { html: starterHtml, css: "", js });
    expect(outcomes.filter((o) => !o.passed)).toEqual([]);
  });

  it("a wrong answer fails its checks", async () => {
    const { track, code } = cases[0]!;
    const challenge = challenges.get(code)!;
    const outcomes = await new CodeGrader(runner).grade("careless", { checks: challenge.checks as Check[], starterHtml: challenge.starterHtml ?? "", track }, { html: "", css: "", js: "// nothing yet" });
    expect(outcomes.some((o) => !o.passed)).toBe(true);
  });

  it("runs an assessment's function", async () => {
    const job = { code: "function add(a, b) { return a + b; }", functionName: "add", inputs: [[1, 2]], timeoutMs: 1_000, owner: "assessed" };
    expect(await runner.run(job)).toEqual({ kind: "ok", results: [{ ok: true, actual: "3" }] });
  });
});

/** Programs in the harness's own place: as if somebody had already broken out of it. */
const hostile = (owner: string, harness: string) => runner.runProgram({ harness, input: {}, owner });
const tries = (body: string) => `
const tried = {};
const attempt = async (name, run) => { try { tried[name] = "ALLOWED " + String(await run()).slice(0, 80); } catch (error) { tried[name] = error.cause?.code ?? error.code ?? error.name; } };
${body}
process.stdout.write(JSON.stringify(tried) + "\\n", () => process.exit(0));`;

async function report(owner: string, body: string): Promise<Record<string, string>> {
  const outcome = await hostile(owner, tries(body));
  if (outcome.kind !== "exited") throw new Error(`The program did not finish: ${outcome.kind}`);
  return JSON.parse(outcome.stdout) as Record<string, string>;
}

describe("hostile programs", () => {
  it.concurrent("are stopped when they never end", async () => {
    expect(await hostile("looper", "for (;;);")).toEqual({ kind: "timeout" });
  });

  it.concurrent("are stopped when they take all memory", async () => {
    const outcome = await hostile("hoarder", "const all = []; for (;;) all.push(new Array(1e5).fill(Math.random()));");
    expect(outcome).toMatchObject({ kind: "exited", stdout: "" });
    expect([134, 137]).toContain(outcome.kind === "exited" && outcome.code);
  });

  it.concurrent("are stopped when they flood the output", async () => {
    expect(await hostile("flooder", `const write = () => process.stdout.write("x".repeat(65536), write); write();`)).toEqual({ kind: "output-limit" });
  });

  it.concurrent("read no secrets, no other files and write nothing", async () => {
    const tried = await report("snoop", `
const { readFileSync, readdirSync, writeFileSync } = await import("node:fs");
const { spawnSync } = await import("node:child_process");
const { Worker } = await import("node:worker_threads");
tried.environment = JSON.stringify(process.env);
await attempt("parent", () => readFileSync("/proc/" + process.ppid + "/environ", "utf8"));
await attempt("function", () => readFileSync("/var/task/index.mjs", "utf8"));
await attempt("root", () => readdirSync("/"));
await attempt("temporary", () => writeFileSync("/tmp/left-behind", "1"));
await attempt("library", () => writeFileSync("/opt/judge/libraries.pack", "1"));
await attempt("process", () => spawnSync("ls").error ?? "ran");
await attempt("thread", () => new Worker("1", { eval: true }));`);
    expect(JSON.stringify(tried)).not.toContain(CANARY);
    expect(JSON.stringify(tried)).not.toMatch(/AWS_|SECRET/);
    const { environment, ...attempts } = tried;
    expect(environment).toBe("{}");
    expect(new Set(Object.values(attempts))).toEqual(new Set(["ERR_ACCESS_DENIED"]));
  });

  it.concurrent("reach no network", async () => {
    const tried = await report("caller", `
const { lookup } = await import("node:dns/promises");
const { connect } = await import("node:net");
const dial = (host, port) => new Promise((resolve, reject) => { const s = connect({ host, port, timeout: 3000 }); s.on("connect", () => resolve("connected")); s.on("error", reject); s.on("timeout", () => { s.destroy(); reject(Object.assign(new Error(), { code: "NO_ANSWER" })); }); });
await Promise.all([
  attempt("name", () => Promise.race([lookup("example.com").then((a) => a.address), new Promise((_, no) => setTimeout(no, 4000, { code: "NO_ANSWER" }))])),
  attempt("address", () => dial("1.1.1.1", 443)),
  attempt("metadata", () => dial("169.254.169.254", 80)),
]);`);
    expect(Object.values(tried).filter((result) => result.startsWith("ALLOWED"))).toEqual([]);
  });

  it("leave nothing running for the player's next submission", async () => {
    await hostile("returning", "setInterval(() => {}, 1); setTimeout(() => process.exit(0), 200);");
    expect(await hostile("returning", `process.stdout.write("clean", () => process.exit(0))`)).toEqual({ kind: "exited", code: 0, stdout: "clean" });
  });
});
