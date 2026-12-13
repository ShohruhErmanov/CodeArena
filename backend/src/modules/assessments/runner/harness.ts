/**
 * The judge harness, executed INSIDE the sandbox container (never in the API process).
 *
 * It receives { code, functionName, inputs, timeoutMs } on stdin, runs the
 * submission in a fresh vm context, calls the function once per input and prints
 * one JSON line: { results: [{ ok, actual } | { ok: false, error }] }.
 *
 * It never receives expected outputs. The container is the security boundary
 * (no network, read-only filesystem, no capabilities, memory/CPU/pid limits). Even
 * a submission that escapes the vm and rewrites this output can only report
 * outputs, which the API compares with expectations it never shared. Forging a
 * hidden test's expected value means actually solving the task.
 */
export const HARNESS_SOURCE = String.raw`
import vm from "node:vm";
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const job = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const canonical = (v) => {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
  const text = JSON.stringify(v);
  return text === undefined ? "undefined" : text;
};
const print = (value) => process.stdout.write(JSON.stringify(value) + "\n");
const context = vm.createContext({});
try {
  new vm.Script(job.code, { filename: "solution.js" }).runInContext(context, { timeout: job.timeoutMs });
  const kind = vm.runInContext("typeof " + job.functionName, context, { timeout: job.timeoutMs });
  if (kind !== "function") {
    print({ compileError: "Define a function named " + job.functionName });
    process.exit(0);
  }
} catch (error) {
  print({ compileError: String((error && error.message) || error).slice(0, 500) });
  process.exit(0);
}
const results = [];
for (const input of job.inputs) {
  try {
    vm.runInContext("globalThis.__args = JSON.parse(" + JSON.stringify(JSON.stringify(input)) + ")", context);
    const json = vm.runInContext("JSON.stringify(" + job.functionName + "(...globalThis.__args))", context, { timeout: job.timeoutMs });
    const actual = json === undefined ? undefined : JSON.parse(json);
    results.push({ ok: true, actual: canonical(actual).slice(0, 10000) });
  } catch (error) {
    results.push({ ok: false, error: String((error && error.message) || error).slice(0, 300) });
  }
}
print({ results });
`;

/** Same canonical form as the harness: key-sorted JSON, "undefined" for undefined. */
export function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  const text = JSON.stringify(value);
  return text === undefined ? "undefined" : text;
}
