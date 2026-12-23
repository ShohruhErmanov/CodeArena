import { describe, it } from "vitest";
import type { Check, JsonValue } from "../../src/modules/practice/domain/checks.js";
import { expressProgram } from "../../src/modules/practice/express/express-grader.js";
import { gradeExpressLocally } from "./express-local-runner.js";

const check = (run: string, expected: JsonValue, before?: string): Check => ({ id: "c", label: "c", hint: "hint", type: "run", cases: [{ run, expect: expected, show: "It", ...(before === undefined ? {} : { before }) }] });
const outcome = async (code: string, run: string, expected: JsonValue, before?: string) => (await gradeExpressLocally([check(run, expected, before)], code)).find((r) => r.id === "c")!;
const PASSED = { id: "c", label: "c", passed: true };
const HEAD = 'const express = require("express");\nconst app = express();\n';

describe.concurrent("Express practice harness", () => {
  it("runs a real Express app: params, query, status, headers and the default 404", async ({ expect }) => {
    const code = `${HEAD}app.get("/users/:id", (req, res) => res.status(201).set("X-Test", "yes").json({ id: req.params.id, q: req.query.q, ip: req.ip }));
app.listen(3000, () => console.log("ready"));`;
    const run = 'const a = await t.get("/users/7?q=ali"); const b = await t.get("/nope"); return [a.status, a.headers["x-test"], a.headers["content-type"], JSON.parse(a.body), b.status, b.body.includes("Cannot GET /nope"), t.output()];';
    expect(await outcome(code, run, [201, "yes", "application/json; charset=utf-8", { id: "7", q: "ali", ip: "127.0.0.1" }, 404, true, ["ready"]])).toEqual(PASSED);
  });

  it("parses JSON and form bodies, and reports bad JSON as the learner's own SyntaxError", async ({ expect }) => {
    const code = `${HEAD}app.use(express.json(), express.urlencoded({ extended: true }));
app.post("/", (req, res) => res.json(req.body));
app.use((err, req, res, next) => res.status(err.status).json({ syntax: err instanceof SyntaxError, type: err.type }));
app.listen(3000);`;
    const run = `const a = await t.request("POST", "/", { body: { a: [1] } });
const b = await t.request("POST", "/", { body: "x=1&y[z]=2", headers: { "Content-Type": "application/x-www-form-urlencoded" } });
const c = await t.request("POST", "/", { body: "{oops", headers: { "Content-Type": "application/json" } });
return [a, b, c].map((r) => [r.status, JSON.parse(r.body)]);`;
    expect(await outcome(code, run, [[200, { a: [1] }], [200, { x: "1", y: { z: "2" } }], [400, { syntax: true, type: "entity.parse.failed" }]])).toEqual(PASSED);
  });

  it("supports routers, regular expression paths, async errors, cookies, 204 and the finish event", async ({ expect }) => {
    const code = `${HEAD}const router = express.Router({ mergeParams: true });
router.get("/", async (req, res) => { await new Promise((r) => setTimeout(r, 500)); throw new Error("late " + req.params.team); });
app.use((req, res, next) => { res.on("finish", () => console.log(req.method, req.originalUrl, res.statusCode)); next(); });
app.use("/teams/:team", router);
app.get(/^\\/re(\\d+)$/, (req, res) => { res.cookie("a", "1").cookie("b", "2").send(req.params[0]); });
app.delete("/x", (req, res) => res.status(204).end());
app.use((err, req, res, next) => res.status(500).json({ error: err.message }));
app.listen(3000);`;
    const run = 'const a = await t.get("/teams/red"); const b = await t.get("/re42"); const c = await t.request("DELETE", "/x"); return [a.status, a.body, b.body, b.headers["set-cookie"].length, c.status, c.body, t.output()];';
    expect(await outcome(code, run, [500, '{"error":"late red"}', "42", 2, 204, "", ["GET /teams/red 500", "GET /re42 200", "DELETE /x 204"]])).toEqual(PASSED);
  });

  it("serves the project's files and reads .env from the virtual folder", async ({ expect }) => {
    const code = `process.loadEnvFile();\n${HEAD}app.use(express.static("public"));\napp.listen(process.env.PORT);`;
    expect(await outcome(code, 'const r = await t.get("/about.txt"); return [r.status, r.body, process.env.PORT, (await t.get("/.env")).status];', [200, "About CodeArena\n", "5000", 404], 'process.env.PORT = "5000";')).toEqual(PASSED);
  });

  it("runs node:test tests that use fetch and assert on the program's own server, and nothing else", async ({ expect }) => {
    const code = `const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./notes-app");
let server, base;
before(() => { server = createApp().listen(0); base = "http://localhost:" + server.address().port; });
after(() => server.close());
test("lists", async () => { const r = await fetch(base + "/notes"); assert.deepEqual(await r.json(), [{ id: 1, text: "Learn Express" }]); });
test("fails", async () => { assert.equal((await fetch(base + "/health")).status, 500); });
test("offline", async () => { await assert.rejects(fetch("https://example.com"), /fetch failed/); });`;
    expect(await outcome(code, "return (await t.tests()).map((r) => r.name + r.passed);", ["liststrue", "failsfalse", "offlinetrue"])).toEqual(PASSED);
  });

  it("explains a request that never gets an answer, and points errors at the learner's line", async ({ expect }) => {
    const silent = await outcome(`${HEAD}app.get("/", () => {});\napp.listen(3000);`, 'return (await t.get("/")).status;', 200);
    expect(silent.message).toContain("No answer to GET /");
    const broken = await outcome(`${HEAD}app.get("/");\napp.get("/a", undefined);`, "return 1;", 1);
    expect(broken.passed).toBe(false);
  });

  it("sends the test snippets but never the expected values, and mounts only express read-only", ({ expect }) => {
    const program = expressProgram([check("return 1;", "secret-value")], "code", "u");
    expect(JSON.stringify(program.input)).not.toContain("secret-value");
    expect(program.mounts!.some((m) => m.target === "/opt/judge/node_modules/express")).toBe(true);
    expect(program.mounts!.some((m) => /nestjs|prisma|jsdom/.test(m.target))).toBe(false);
  });
});
