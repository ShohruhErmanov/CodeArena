import { describe, it } from "vitest";
import type { Check, JsonValue } from "../../src/modules/practice/domain/checks.js";
import { gradeNodeLocally } from "./node-local-runner.js";

const check = (run: string, expected: JsonValue, before?: string): Check => ({ id: "c", label: "c", hint: "hint", type: "run", cases: [{ run, expect: expected, ...(before === undefined ? {} : { before }) }] });
const passes = async (code: string, run: string, expected: JsonValue, before?: string) => {
  const results = await gradeNodeLocally([check(run, expected, before)], code);
  return results.find((r) => r.id === "c")!;
};

describe.concurrent("Node.js practice harness", () => {
  it("captures console output and exposes module.exports and top-level names", async ({ expect }) => {
    const code = 'const add = (a, b) => a + b;\nmodule.exports = { add };\nconsole.log("ready", 2);';
    expect(await passes(code, "return [t.output(), module.exports.add(2, 3), add(1, 1)];", [["ready 2"], 5, 2])).toMatchObject({ passed: true });
  });

  it("offers a virtual file system with sync, callback, promise and stream APIs", async ({ expect }) => {
    const code = `const fs = require("node:fs");
const path = require("path");
fs.mkdirSync("data/logs", { recursive: true });
fs.writeFileSync(path.join(__dirname, "data", "a.txt"), "hello");
fs.appendFileSync("data/a.txt", " world");
async function run() {
  const text = await fs.promises.readFile("data/a.txt", "utf8");
  await require("fs/promises").writeFile("data/b.txt", text.toUpperCase());
  return new Promise((resolve) => {
    let all = "";
    fs.createReadStream("data/b.txt", { encoding: "utf8", highWaterMark: 4 }).on("data", (c) => (all += c)).on("end", () => resolve(all));
  });
}`;
    const r = await passes(code, 'const streamed = await run(); return [streamed, t.list("data"), t.read("/app/data/a.txt")];', ["HELLO WORLD", ["a.txt", "b.txt", "logs"], "hello world"]); expect(r.message ?? "").toBe(""); expect(r).toMatchObject({ passed: true });
  });

  it("raises Node-like errors", async ({ expect }) => {
    const code = 'const fs = require("fs");\nfunction tryRead() { try { fs.readFileSync("missing.txt", "utf8"); } catch (e) { return [e.code, e.message, e instanceof Error]; } }';
    expect(await passes(code, "return tryRead();", ["ENOENT", "ENOENT: no such file or directory, open '/app/missing.txt'", true])).toMatchObject({ passed: true });
  });

  it("answers requests to an http server without sockets", async ({ expect }) => {
    const code = `const http = require("http");
const server = http.createServer((req, res) => {
  if (req.url === "/api" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => { res.writeHead(201, { "Content-Type": "application/json" }); res.end(JSON.stringify({ got: JSON.parse(body) })); });
    return;
  }
  res.statusCode = 404;
  res.end("Not found");
});
server.listen(3000, () => console.log("Server running on port 3000"));`;
    const run = 'const a = await t.request("POST", "/api", { body: { x: 1 } }); const b = await t.get("/nope"); return [t.output(), a.status, a.headers["content-type"], JSON.parse(a.body), b.status, b.body];';
    expect(await passes(code, run, [["Server running on port 3000"], 201, "application/json", { got: { x: 1 } }, 404, "Not found"])).toMatchObject({ passed: true });
  });

  it("sets argv before the code runs and stops at process.exit", async ({ expect }) => {
    const code = 'const [, , name] = process.argv;\nif (!name) { console.error("Usage: node index.js <name>"); process.exit(1); }\nconsole.log(`Hello, ${name}!`);';
    expect(await passes(code, "return [t.output(), t.exitCode()];", [["Hello, Ali!"], null], 'process.argv.push("Ali");')).toMatchObject({ passed: true });
    expect(await passes(code, "return [t.output(), t.errors(), t.exitCode()];", [[], ["Usage: node index.js <name>"], 1])).toMatchObject({ passed: true });
  });

  it("runs events and virtual timers in order", async ({ expect }) => {
    const code = 'const EventEmitter = require("events");\nconst bus = new EventEmitter();\nbus.on("tick", (n) => console.log("tick", n));\nlet n = 0;\nconst id = setInterval(() => { bus.emit("tick", ++n); if (n === 3) clearInterval(id); }, 1000);';
    expect(await passes(code, "await t.tick(5000); return t.output();", ["tick 1", "tick 2", "tick 3"])).toMatchObject({ passed: true });
  });

  it("reports syntax errors with the line, and blocks modules the sandbox does not offer", async ({ expect }) => {
    const broken = await gradeNodeLocally([check("return 1;", 1)], "const a = 1;\nconst = 2;");
    expect(broken.find((r) => r.id === "std-js-runs")).toMatchObject({ passed: false });
    expect(broken.find((r) => r.id === "std-js-runs")?.message).toMatch(/syntax error \(line 2\)/);
    const blocked = await gradeNodeLocally([check("return 1;", 1)], 'require("child_process");');
    expect(blocked.find((r) => r.id === "std-js-runs")?.message).toMatch(/does not offer node:child_process/);
  });

  it("stops an endless loop at the time limit", async ({ expect }) => {
    const results = await gradeNodeLocally([check("return 1;", 1)], "while (true) {}");
    expect(results.find((r) => r.id === "std-js-runs")).toMatchObject({ passed: false });
  });
});
