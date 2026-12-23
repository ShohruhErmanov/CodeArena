import { HARNESS_EXTENSION_POINT, NODE_HARNESS_SOURCE } from "../node/node-harness.js";

/**
 * What an Express lesson adds to the Node.js practice harness, still inside the sandbox
 * container: the real express package, `fetch` for the learner's own servers,
 * `node:test` and process.loadEnvFile. Everything else (virtual files, clock, reports) is
 * the Node.js harness unchanged, and there is still no socket and no network.
 *
 * Express is evaluated inside each case's vm context, from the read-only mount, so its
 * errors and regular expressions are of the learner's own realm (`err instanceof SyntaxError`
 * works) and no case can change it for the next one. Its `http` hands requests over in
 * memory, with Node's own IncomingMessage and ServerResponse on a pretended socket.
 *
 * The job also carries `express` (the package's folder) and `files` (the project's files).
 */
const EXPRESS_EXTENSION = String.raw`
const { IncomingMessage, ServerResponse } = hostRequire("node:http");
const { readFileSync } = hostRequire("node:fs");
const { isBuiltin } = hostRequire("node:module");
/** How long, on the virtual clock, a request may wait for its answer. */
const ANSWER_LIMIT_MS = 30000;

const libraryScripts = new Map();
const libraryJson = new Map();
const libraryPaths = new Map();
const resolveFrom = (file, name) => {
  const key = file + "\0" + name;
  if (!libraryPaths.has(key)) libraryPaths.set(key, createRequire(file).resolve(name));
  return libraryPaths.get(key);
};
const libraryScript = (file) => {
  if (!libraryScripts.has(file)) {
    // Named without ".js": a stack line in index.js must always mean the learner's file.
    const filename = "library/" + file.split("/node_modules/").pop().replace(/\.c?js$/, "");
    libraryScripts.set(file, new vm.Script("(function (exports, require, module, __filename, __dirname, setImmediate) {" + readFileSync(file, "utf8") + "\n})", { filename }));
  }
  return libraryScripts.get(file);
};

/** Express and its dependencies for one world, with that world's files and http. */
function loadExpress({ world, context, vfs, http }) {
  // Relative folders (express.static("public")) start at the virtual project folder.
  const projectPath = { ...path, resolve: (...parts) => path.resolve(vfs.cwd, ...parts) };
  const own = { fs: vfs.fs, path: projectPath, http: { ...http.module, IncomingMessage, ServerResponse } };
  const later = (fn, ...args) => hostImmediate(() => world.guard(() => fn(...args)));
  const loaded = new Map();
  const load = (file) => {
    if (loaded.has(file)) return loaded.get(file).exports;
    if (file.endsWith(".json")) {
      if (!libraryJson.has(file)) libraryJson.set(file, JSON.parse(readFileSync(file, "utf8")));
      return libraryJson.get(file);
    }
    const module = { exports: {}, id: file, filename: file, loaded: false, children: [], paths: [] };
    loaded.set(file, module);
    const require = (name) => {
      if (!isBuiltin(name)) return load(resolveFrom(file, name));
      const bare = name.replace(/^node:/, "");
      return Object.hasOwn(own, bare) ? own[bare] : hostRequire(name);
    };
    libraryScript(file).runInContext(context).call(module.exports, module.exports, require, module, file, path.dirname(file), later);
    module.loaded = true;
    return module.exports;
  };
  return load(resolveFrom(job.express + "/package.json", job.express));
}

/** One request and its answer with Node's own classes, on a socket that only collects bytes. */
const exchangeIn = (world) => (server, { method, url: target, headers, body }, resolve, reject) => {
  const written = [];
  const socket = new stream.Duplex({ read() {}, write(chunk, encoding, callback) { written.push(Buffer.from(chunk)); callback(); } });
  socket.remoteAddress = "127.0.0.1";
  const req = new IncomingMessage(socket);
  Object.assign(req, { method, url: target, httpVersion: "1.1", httpVersionMajor: 1, httpVersionMinor: 1, headers, rawHeaders: Object.entries(headers).flat() });
  const res = new ServerResponse(req);
  // Without keep-alive and chunks, the body is simply everything after the headers.
  res.shouldKeepAlive = false;
  res.useChunkedEncodingByDefault = false;
  res.assignSocket(socket);
  const limit = world.clock.setTimeout(
    () => reject(checkError("No answer to " + method + " " + target + ". Send one with res.send(), res.json() or res.end(), or call next().")),
    ANSWER_LIMIT_MS,
  );
  res.on("finish", () => {
    world.clock.clear(limit);
    const raw = Buffer.concat(written);
    const end = raw.indexOf("\r\n\r\n");
    const received = {};
    for (const line of raw.subarray(0, end).toString("latin1").split("\r\n").slice(1)) {
      const at = line.indexOf(":");
      const name = line.slice(0, at).toLowerCase();
      const value = line.slice(at + 1).trim();
      if (name === "date" || name === "connection") continue;
      if (name === "set-cookie") (received[name] ??= []).push(value);
      else received[name] = name in received ? received[name] + ", " + value : value;
    }
    resolve({ status: res.statusCode, headers: received, body: raw.subarray(end + 4).toString("utf8") });
    hostImmediate(() => world.guard(() => res.emit("close")));
  });
  world.guard(() => server.emit("request", req, res));
  hostImmediate(() => {
    if (body !== undefined) req.push(Buffer.from(body));
    req.complete = true;
    req.push(null);
  });
};

/** fetch for the servers of this program only. Made in the context, so its results compare as the learner's own objects. */
const FETCH_SOURCE = "(" + ((send) => async (input, init = {}) => {
  const target = new URL(String(input));
  const failed = (reason) => Object.assign(new TypeError("fetch failed"), { cause: new Error(reason) });
  if (!["localhost", "127.0.0.1"].includes(target.hostname)) throw failed("The practice sandbox has no network: only your own server can be reached");
  const headers = {};
  for (const [name, value] of Object.entries(init.headers ?? {})) headers[name.toLowerCase()] = String(value);
  const body = init.body === undefined || init.body === null ? undefined : String(init.body);
  if (body !== undefined) headers["content-type"] ??= "text/plain;charset=UTF-8";
  let answer;
  try {
    answer = await send(init.method ?? "GET", target.pathname + target.search, { headers, body, port: Number(target.port || 80) });
  } catch (error) {
    throw failed(error.message);
  }
  return {
    url: target.href,
    status: answer.status,
    ok: answer.status >= 200 && answer.status < 300,
    headers: { get: (name) => answer.headers[String(name).toLowerCase()] ?? null, has: (name) => String(name).toLowerCase() in answer.headers },
    text: async () => answer.body,
    json: async () => JSON.parse(answer.body),
  };
}).toString() + ")";

/** A small node:test: tests are collected, and run one after another when the checker asks for their results. */
function createTestRunner() {
  const makeSuite = (parent) => ({ parent, opened: false, before: [], after: [], beforeEach: [], afterEach: [] });
  let suite = makeSuite(null);
  const tests = [];
  const chain = (inner) => (inner ? [...chain(inner.parent), inner] : []);
  const test = (name, ...rest) => {
    const fn = rest.find((arg) => typeof arg === "function");
    tests.push({ name: typeof name === "string" ? name : (name?.name ?? ""), fn: fn ?? (typeof name === "function" ? name : () => {}), suite });
  };
  const describe = (name, ...rest) => {
    const outer = suite;
    suite = makeSuite(outer);
    try { rest.find((arg) => typeof arg === "function")?.(); } finally { suite = outer; }
  };
  const hook = (kind) => (fn) => void suite[kind].push(fn);
  const runAll = async (hooks) => { for (const fn of hooks) await fn(); };
  const run = async () => {
    const results = [];
    for (const [index, item] of tests.entries()) {
      const suites = chain(item.suite);
      try {
        for (const s of suites) if (!s.opened) { s.opened = true; await runAll(s.before); }
        await runAll(suites.flatMap((s) => s.beforeEach));
        await item.fn({ name: item.name });
        results.push({ name: item.name, passed: true });
      } catch (error) {
        results.push({ name: item.name, passed: false, message: String(error?.message ?? error).slice(0, MAX_TEXT) });
      }
      await runAll([...suites].reverse().flatMap((s) => s.afterEach));
      const later = new Set(tests.slice(index + 1).flatMap((other) => chain(other.suite)));
      await runAll([...suites].reverse().filter((s) => !later.has(s)).flatMap((s) => s.after));
    }
    return results;
  };
  let results;
  const module = Object.assign(test, { test, it: test, describe, suite: describe, before: hook("before"), after: hook("after"), beforeEach: hook("beforeEach"), afterEach: hook("afterEach") });
  return { module, results: () => (results ??= run()) };
}

extendWorld = (parts) => {
  const { world, context, vfs, http, proc, builtins, provide } = parts;
  for (const [name, text] of Object.entries(job.files)) {
    vfs.fs.mkdirSync(path.dirname(path.resolve("/app", name)), { recursive: true });
    vfs.fs.writeFileSync(name, text);
  }
  proc.loadEnvFile = (file = ".env") => {
    for (const [name, value] of Object.entries(util.parseEnv(vfs.fs.readFileSync(file, "utf8")))) proc.env[name] ??= value;
  };
  world.exchange = exchangeIn(world);
  provide("fetch", vm.runInContext(FETCH_SOURCE, context)(http.request));
  const runner = createTestRunner();
  builtins.test = runner.module;
  builtins.express = loadExpress(parts);
  world.helpers = { tests: runner.results };
};
`;

/** The Node.js harness with the Express additions at its extension point. */
export const EXPRESS_HARNESS_SOURCE = NODE_HARNESS_SOURCE.replace(HARNESS_EXTENSION_POINT, () => EXPRESS_EXTENSION);
