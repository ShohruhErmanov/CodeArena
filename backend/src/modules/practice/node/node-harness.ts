/**
 * The Node.js (backend) practice harness, executed INSIDE the sandbox container (never in
 * the API process). Input on stdin: { code, cases: [{ before?, run }], timeoutMs }.
 *
 * For every case it builds a fresh world: a vm context with CommonJS `require`, a virtual
 * file system (in memory, starting in /app), a fake `process` (argv, env, exit, stdout), a
 * fake `os` with fixed values and an `http` module whose servers answer requests made by
 * the case through `t.request` (no sockets). Timers run on a virtual clock, as in the
 * JavaScript harness. It runs the learner's index.js, then the case's `run` snippet, and
 * reports the canonical JSON of what the snippet returned. Expected values are never sent
 * here: the API compares. The container is the security boundary, not vm.
 *
 * The report has the same shape as the JavaScript harness's, so javascript/js-grader.ts
 * grades it. The clock and the failure description follow javascript/js-harness.ts.
 */
export const HARNESS_EXTENSION_POINT = "/*EXTENSION*/";

export const NODE_HARNESS_SOURCE = String.raw`
import vm from "node:vm";
import { createRequire } from "node:module";

const hostRequire = createRequire("/sandbox/");
const path = hostRequire("node:path").posix;
const util = hostRequire("node:util");
const events = hostRequire("node:events");
const stream = hostRequire("node:stream");
const { Buffer } = hostRequire("node:buffer");
const url = hostRequire("node:url");
const { STATUS_CODES, METHODS } = hostRequire("node:http");

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const job = JSON.parse(Buffer.concat(chunks).toString("utf8"));

const FILE = "/app/index.js";
const MAX_TEXT = 300;
const MAX_ACTUAL = 4000;
const MAX_OUTPUT = 200000;
const MAX_STEPS = 20000;
const IDLE_TURNS = 20;
const MAX_VIRTUAL_MS = 600000;
const MAX_DISK = 5 * 1024 * 1024;
const START_TIME = Date.UTC(2026, 0, 1, 9, 0, 0);
const EXIT = Symbol("process.exit");
const hostImmediate = setImmediate;
// A harness built on this one (express/express-harness.ts) puts its additions here.
let extendWorld = null;
/*EXTENSION*/

const canonical = (v, depth = 0) => {
  if (depth > 12) return '"[too deep]"';
  if (Array.isArray(v)) return "[" + Array.from(v, (x) => canonical(x, depth + 1)).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k], depth + 1)).join(",") + "}";
  if (typeof v === "bigint") return JSON.stringify(String(v) + "n");
  const text = JSON.stringify(v);
  return text === undefined ? "undefined" : text;
};
const describe = (error) => {
  if (error && error.code === "ERR_SCRIPT_EXECUTION_TIMEOUT") return { kind: "timeout" };
  if (error && error.checkError) return { kind: "runtime", message: String(error.message).slice(0, MAX_TEXT) };
  const isError = error && typeof error === "object" && typeof error.message === "string";
  const name = isError ? String(error.name) : "Error";
  const message = (name + ": " + (isError ? error.message : String(error))).replace(/\s+/g, " ").slice(0, MAX_TEXT);
  const line = isError ? /index\.js:(\d+)/.exec(String(error.stack)) : null;
  return { kind: name === "SyntaxError" && !/\n\s+at .*index\.js:/.test(String(error.stack)) ? "syntax" : "runtime", message, ...(line ? { line: Number(line[1]) } : {}) };
};
const checkError = (message) => Object.assign(new Error(message), { checkError: true });
const drain = () => new Promise((resolve) => hostImmediate(resolve));

let reportAsync = () => {};
process.on("unhandledRejection", (error) => reportAsync(error));
process.on("uncaughtException", (error) => reportAsync(error));

function createClock(onError) {
  let now = 0;
  let lastId = 0;
  const timers = new Map();
  const add = (repeat) => (fn, ms, ...args) => {
    const delay = Math.max(repeat ? 1 : 0, Number(ms) || 0);
    timers.set(++lastId, { id: lastId, at: now + delay, every: repeat ? delay : null, fn, args });
    return lastId;
  };
  return {
    setTimeout: add(false),
    setInterval: add(true),
    clear: (id) => void timers.delete(Number(id)),
    now: () => now,
    runNext(limit) {
      let next = null;
      for (const timer of timers.values()) {
        if (timer.at <= limit && (!next || timer.at < next.at || (timer.at === next.at && timer.id < next.id))) next = timer;
      }
      if (!next) return false;
      now = Math.max(now, next.at);
      if (next.every === null) timers.delete(next.id);
      else next.at = now + next.every;
      try {
        if (typeof next.fn === "function") next.fn(...next.args);
      } catch (error) {
        onError(error);
      }
      return true;
    },
    moveTo(time) { now = Math.max(now, time); },
  };
}

const FS_TEXT = {
  ENOENT: "no such file or directory",
  EEXIST: "file already exists",
  ENOTDIR: "not a directory",
  EISDIR: "illegal operation on a directory",
  ENOTEMPTY: "directory not empty",
  ENOSPC: "no space left on device",
};
const ERRNO = { ENOENT: -2, EEXIST: -17, ENOTDIR: -20, EISDIR: -21, ENOTEMPTY: -39, ENOSPC: -28 };

/** An in-memory file system: files are Buffers by absolute path, directories a set of paths. */
function createVfs(world) {
  const files = new Map();
  const dirs = new Set(["/", "/app", "/tmp", "/home", "/home/student"]);
  const mtimes = new Map();
  let cwd = "/app";
  const fail = (code, syscall, target, dest) => {
    const error = world.makeError(code + ": " + FS_TEXT[code] + ", " + syscall + " '" + target + "'" + (dest ? " -> '" + dest + "'" : ""));
    return Object.assign(error, { code, errno: ERRNO[code], syscall, path: target, ...(dest ? { dest } : {}) });
  };
  const abs = (p) => {
    if (p instanceof URL || (p && typeof p === "object" && typeof p.href === "string")) p = url.fileURLToPath(String(p.href ?? p));
    if (Buffer.isBuffer(p)) p = p.toString("utf8");
    if (typeof p !== "string") throw world.makeTypeError('The "path" argument must be of type string. Received ' + (p === null ? "null" : typeof p));
    return path.resolve(cwd, p);
  };
  const encodingOf = (options) => (typeof options === "string" ? options : options && typeof options === "object" ? options.encoding ?? null : null);
  const toBuffer = (data, options) => {
    if (Buffer.isBuffer(data)) return Buffer.from(data);
    if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    if (typeof data !== "string") throw world.makeTypeError('The "data" argument must be of type string or an instance of Buffer, TypedArray, or DataView.');
    return Buffer.from(data, encodingOf(options) ?? "utf8");
  };
  const used = () => [...files.values()].reduce((sum, b) => sum + b.length, 0);
  const touch = (a) => mtimes.set(a, START_TIME + world.clock.now());
  const parentReady = (a, syscall, original) => {
    const dir = path.dirname(a);
    if (files.has(dir)) throw fail("ENOTDIR", syscall, original);
    if (!dirs.has(dir)) throw fail("ENOENT", syscall, original);
  };
  const children = (a) => [...new Set([...files.keys(), ...dirs].filter((p) => p !== a && path.dirname(p) === a).map((p) => path.basename(p)))].sort();
  const exists = (a) => files.has(a) || dirs.has(a);
  const store = (a, buffer, append, syscall, original) => {
    if (dirs.has(a)) throw fail("EISDIR", syscall, original);
    parentReady(a, syscall, original);
    const next = append && files.has(a) ? Buffer.concat([files.get(a), buffer]) : buffer;
    if (used() - (files.get(a)?.length ?? 0) + next.length > MAX_DISK) throw fail("ENOSPC", syscall, original);
    files.set(a, next);
    touch(a);
  };
  const read = (p, options) => {
    const a = abs(p);
    if (dirs.has(a)) throw fail("EISDIR", "read", a);
    if (!files.has(a)) throw fail("ENOENT", "open", a);
    const buffer = files.get(a);
    const encoding = encodingOf(options);
    return encoding ? buffer.toString(encoding) : Buffer.from(buffer);
  };
  const stats = (a) => {
    const isFile = files.has(a);
    const time = new Date(mtimes.get(a) ?? START_TIME);
    return {
      ino: 0,
      size: isFile ? files.get(a).length : 4096,
      mode: isFile ? 33188 : 16877,
      mtime: time, ctime: time, birthtime: time, atime: time,
      mtimeMs: time.getTime(), birthtimeMs: time.getTime(),
      isFile: () => isFile,
      isDirectory: () => !isFile,
      isSymbolicLink: () => false,
    };
  };
  const dirent = (dir, name) => {
    const a = path.join(dir, name);
    return { name, parentPath: dir, path: dir, isFile: () => files.has(a), isDirectory: () => dirs.has(a), isSymbolicLink: () => false };
  };
  const removeTree = (a) => {
    for (const p of [...files.keys()]) if (p === a || p.startsWith(a + "/")) files.delete(p);
    for (const p of [...dirs]) if (p === a || p.startsWith(a + "/")) dirs.delete(p);
  };

  const sync = {
    existsSync: (p) => { try { return exists(abs(p)); } catch { return false; } },
    readFileSync: read,
    writeFileSync: (p, data, options) => { const a = abs(p); const flag = options && typeof options === "object" ? options.flag : undefined; store(a, toBuffer(data, options), flag === "a", "open", a); },
    appendFileSync: (p, data, options) => { const a = abs(p); store(a, toBuffer(data, options), true, "open", a); },
    mkdirSync: (p, options) => {
      const a = abs(p);
      const recursive = Boolean(options && typeof options === "object" && options.recursive);
      if (exists(a)) {
        if (recursive && dirs.has(a)) return undefined;
        throw fail("EEXIST", "mkdir", a);
      }
      if (!recursive) {
        parentReady(a, "mkdir", a);
        dirs.add(a);
        touch(a);
        return undefined;
      }
      let first;
      const parts = a.split("/").filter(Boolean);
      let current = "";
      for (const part of parts) {
        current += "/" + part;
        if (files.has(current)) throw fail("ENOTDIR", "mkdir", a);
        if (!dirs.has(current)) { dirs.add(current); touch(current); first ??= current; }
      }
      return first;
    },
    readdirSync: (p, options) => {
      const a = abs(p);
      if (files.has(a)) throw fail("ENOTDIR", "scandir", a);
      if (!dirs.has(a)) throw fail("ENOENT", "scandir", a);
      const names = children(a);
      return options && typeof options === "object" && options.withFileTypes ? names.map((name) => dirent(a, name)) : names;
    },
    statSync: (p, options) => {
      const a = abs(p);
      if (!exists(a)) {
        if (options && options.throwIfNoEntry === false) return undefined;
        throw fail("ENOENT", "stat", a);
      }
      return stats(a);
    },
    lstatSync: (p) => { const a = abs(p); if (!exists(a)) throw fail("ENOENT", "lstat", a); return stats(a); },
    accessSync: (p) => { const a = abs(p); if (!exists(a)) throw fail("ENOENT", "access", a); },
    unlinkSync: (p) => {
      const a = abs(p);
      if (dirs.has(a)) throw fail("EISDIR", "unlink", a);
      if (!files.has(a)) throw fail("ENOENT", "unlink", a);
      files.delete(a);
    },
    rmdirSync: (p, options) => {
      const a = abs(p);
      if (files.has(a)) throw fail("ENOTDIR", "rmdir", a);
      if (!dirs.has(a)) throw fail("ENOENT", "rmdir", a);
      if (children(a).length > 0 && !(options && options.recursive)) throw fail("ENOTEMPTY", "rmdir", a);
      removeTree(a);
    },
    rmSync: (p, options = {}) => {
      const a = abs(p);
      if (!exists(a)) {
        if (options.force) return;
        throw fail("ENOENT", "lstat", a);
      }
      if (dirs.has(a) && !options.recursive) throw Object.assign(world.makeError("Path is a directory: rm returned EISDIR (is a directory) " + a), { code: "ERR_FS_EISDIR" });
      removeTree(a);
    },
    renameSync: (from, to) => {
      const a = abs(from);
      const b = abs(to);
      if (!exists(a)) throw fail("ENOENT", "rename", a, b);
      parentReady(b, "rename", a);
      if (files.has(a)) {
        files.set(b, files.get(a));
        files.delete(a);
        touch(b);
        return;
      }
      for (const p of [...dirs]) if (p === a || p.startsWith(a + "/")) { dirs.delete(p); dirs.add(b + p.slice(a.length)); }
      for (const p of [...files.keys()]) if (p.startsWith(a + "/")) { files.set(b + p.slice(a.length), files.get(p)); files.delete(p); }
    },
    copyFileSync: (from, to) => {
      const a = abs(from);
      const b = abs(to);
      if (!files.has(a)) throw fail(dirs.has(a) ? "EISDIR" : "ENOENT", "copyfile", a, b);
      store(b, Buffer.from(files.get(a)), false, "copyfile", b);
    },
  };

  const fs = { ...sync, constants: { F_OK: 0, R_OK: 4, W_OK: 2, X_OK: 1 } };
  const later = (fn) => hostImmediate(() => world.guard(fn));
  for (const name of Object.keys(sync)) {
    if (name === "existsSync") continue;
    const plain = name.slice(0, -4);
    fs[plain] = (...args) => {
      const callback = args.pop();
      if (typeof callback !== "function") throw world.makeTypeError('The "cb" argument must be of type function. Received ' + typeof callback);
      let result;
      let error = null;
      try { result = sync[name](...args); } catch (e) { error = e; }
      later(() => callback(error, result));
    };
  }
  fs.exists = (p, callback) => later(() => callback(sync.existsSync(p)));
  fs.promises = Object.fromEntries(
    Object.keys(sync).filter((name) => name !== "existsSync").map((name) => [
      name.slice(0, -4),
      (...args) => new Promise((resolve, reject) => hostImmediate(() => { try { resolve(sync[name](...args)); } catch (e) { reject(e); } })),
    ]),
  );
  fs.promises.constants = fs.constants;
  fs.createReadStream = (p, options = {}) => {
    const opts = typeof options === "string" ? { encoding: options } : options;
    const size = Math.max(1, Number(opts.highWaterMark) || 64 * 1024);
    const readable = new stream.Readable({ read() {} });
    if (opts.encoding) readable.setEncoding(opts.encoding);
    readable.path = typeof p === "string" ? p : String(p);
    readable.bytesRead = 0;
    hostImmediate(() => {
      let buffer;
      try { buffer = read(p); } catch (error) { readable.destroy(error); return; }
      const start = Number.isInteger(opts.start) ? opts.start : 0;
      const end = Number.isInteger(opts.end) ? opts.end + 1 : buffer.length;
      buffer = buffer.subarray(start, end);
      for (let at = 0; at < buffer.length; at += size) {
        const part = buffer.subarray(at, at + size);
        readable.bytesRead += part.length;
        readable.push(Buffer.from(part));
      }
      readable.push(null);
    });
    return readable;
  };
  fs.createWriteStream = (p, options = {}) => {
    const opts = typeof options === "string" ? { encoding: options } : options;
    const a = abs(p);
    let failed = null;
    try { store(a, Buffer.alloc(0), opts.flags === "a", "open", a); } catch (error) { failed = error; }
    const writable = new stream.Writable({
      write(chunk, encoding, callback) {
        try { store(a, toBuffer(chunk, encoding === "buffer" ? undefined : encoding), true, "write", a); writable.bytesWritten += chunk.length; callback(); } catch (error) { callback(error); }
      },
    });
    writable.path = a;
    writable.bytesWritten = 0;
    if (failed) hostImmediate(() => writable.destroy(failed));
    return writable;
  };

  return {
    fs,
    get cwd() { return cwd; },
    chdir(p) { const a = abs(p); if (!dirs.has(a)) throw fail("ENOENT", "chdir", a); cwd = a; },
    readText: (p) => { const a = abs(p); return files.has(a) ? files.get(a).toString("utf8") : null; },
    list: (p) => { const a = abs(p); return dirs.has(a) ? children(a) : null; },
    isDir: (p) => dirs.has(abs(p)),
    resolve: abs,
    has: (a) => files.has(a),
    raw: (a) => files.get(a),
  };
}

/** os with fixed values, so a lesson's expected output is the same on every machine. */
const fakeOs = {
  EOL: "\n",
  platform: () => "linux",
  type: () => "Linux",
  arch: () => "x64",
  release: () => "6.8.0-codearena",
  hostname: () => "codearena",
  homedir: () => "/home/student",
  tmpdir: () => "/tmp",
  endianness: () => "LE",
  uptime: () => 3600,
  totalmem: () => 8 * 1024 * 1024 * 1024,
  freemem: () => 2 * 1024 * 1024 * 1024,
  loadavg: () => [0.5, 0.4, 0.3],
  availableParallelism: () => 4,
  cpus: () => Array.from({ length: 4 }, () => ({ model: "CodeArena Virtual CPU", speed: 2400, times: { user: 1000, nice: 0, sys: 500, idle: 8000, irq: 0 } })),
  userInfo: () => ({ username: "student", uid: 1000, gid: 1000, shell: "/bin/sh", homedir: "/home/student" }),
  networkInterfaces: () => ({ lo: [{ address: "127.0.0.1", family: "IPv4", internal: true }] }),
};

/** http whose servers never open a socket: t.request() hands them a request and collects the response. */
function createHttp(world) {
  const servers = [];
  class ServerResponse extends events.EventEmitter {
    constructor(done) {
      super();
      this.statusCode = 200;
      this.statusMessage = undefined;
      this.headersSent = false;
      this.writableEnded = false;
      this.finished = false;
      this._headers = {};
      this._chunks = [];
      this._done = done;
    }
    _sent(action) {
      if (!this.headersSent) return;
      throw Object.assign(world.makeError("Cannot " + action + " headers after they are sent to the client"), { code: "ERR_HTTP_HEADERS_SENT" });
    }
    setHeader(name, value) { this._sent("set"); this._headers[String(name).toLowerCase()] = Array.isArray(value) ? value.map(String) : String(value); return this; }
    getHeader(name) { return this._headers[String(name).toLowerCase()]; }
    getHeaders() { return { ...this._headers }; }
    hasHeader(name) { return String(name).toLowerCase() in this._headers; }
    removeHeader(name) { delete this._headers[String(name).toLowerCase()]; }
    writeHead(code, message, headers) {
      if (message && typeof message === "object") { headers = message; message = undefined; }
      this._sent("write");
      this.statusCode = Number(code);
      if (typeof message === "string") this.statusMessage = message;
      if (headers) for (const [key, value] of Object.entries(headers)) this.setHeader(key, value);
      this.headersSent = true;
      return this;
    }
    write(chunk, encoding) {
      if (this.writableEnded) throw world.makeError("write after end");
      if (chunk !== undefined && chunk !== null && typeof chunk !== "string" && !ArrayBuffer.isView(chunk)) {
        throw Object.assign(world.makeTypeError('The "chunk" argument must be of type string or an instance of Buffer or Uint8Array. Received ' + typeof chunk), { code: "ERR_INVALID_ARG_TYPE" });
      }
      this.headersSent = true;
      if (chunk !== undefined && chunk !== null) this._chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encoding === "string" ? encoding : "utf8"));
      return true;
    }
    end(chunk, encoding, callback) {
      if (typeof chunk === "function") { callback = chunk; chunk = undefined; }
      if (typeof encoding === "function") { callback = encoding; encoding = undefined; }
      if (this.writableEnded) return this;
      if (chunk !== undefined && chunk !== null) this.write(chunk, encoding);
      this.writableEnded = true;
      this.finished = true;
      this.headersSent = true;
      this._done(this);
      this.emit("finish");
      if (typeof callback === "function") callback();
      return this;
    }
  }
  const createServer = (options, handler) => {
    if (typeof options === "function") handler = options;
    const server = new events.EventEmitter();
    if (typeof handler === "function") server.on("request", handler);
    server.listening = false;
    server.port = null;
    server.listen = (...args) => {
      const callback = args.find((arg) => typeof arg === "function");
      const first = args[0];
      const port = typeof first === "number" || (typeof first === "string" && /^\d+$/.test(first)) ? Number(first) : first && typeof first === "object" ? Number(first.port) || 0 : 0;
      server.port = port || 3000;
      server.listening = true;
      servers.push(server);
      hostImmediate(() => world.guard(() => { server.emit("listening"); if (callback) callback(); }));
      return server;
    };
    server.close = (callback) => {
      server.listening = false;
      hostImmediate(() => world.guard(() => { server.emit("close"); if (typeof callback === "function") callback(); }));
      return server;
    };
    server.address = () => (server.listening ? { address: "127.0.0.1", family: "IPv4", port: server.port } : null);
    return server;
  };
  const noNetwork = (name) => () => { throw world.makeError(name + " is not available in the practice sandbox: there is no network. Test your server with the requests the checker sends."); };
  const request = (method, target, options = {}) =>
    new Promise((resolve, reject) => {
      const server = servers.filter((s) => s.listening && (options.port === undefined || s.port === options.port)).at(-1);
      if (!server) return reject(checkError("No server is listening. Create one with http.createServer() and call server.listen(port)."));
      let body = options.body;
      const headers = Object.fromEntries(Object.entries(options.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)]));
      if (body !== undefined && typeof body !== "string") {
        body = JSON.stringify(body);
        headers["content-type"] ??= "application/json";
      }
      if (body !== undefined) headers["content-length"] = String(Buffer.byteLength(body));
      if (world.exchange) return world.exchange(server, { method: String(method).toUpperCase(), url: target, headers: { host: "localhost:" + server.port, ...headers }, body }, resolve, reject);
      const req = new stream.Readable({ read() {} });
      Object.assign(req, { method: String(method).toUpperCase(), url: target, headers: { host: "localhost:" + server.port, ...headers }, httpVersion: "1.1", socket: { remoteAddress: "127.0.0.1" } });
      req.connection = req.socket;
      const res = new ServerResponse((r) => resolve({ status: r.statusCode, headers: { ...r._headers }, body: Buffer.concat(r._chunks).toString("utf8") }));
      world.guard(() => server.emit("request", req, res));
      hostImmediate(() => { if (body !== undefined) req.push(Buffer.from(body)); req.push(null); });
    });
  return {
    module: { createServer, Server: createServer, STATUS_CODES, METHODS, request: noNetwork("http.request"), get: noNetwork("http.get") },
    request,
  };
}

const BLOCKED = new Set(["child_process", "cluster", "dgram", "dns", "inspector", "net", "tls", "https", "http2", "vm", "worker_threads", "v8", "repl", "module", "wasi", "trace_events", "perf_hooks", "async_hooks", "diagnostics_channel", "sqlite", "test"]);

async function createWorld(before) {
  const world = { stdout: "", stderr: "", error: null, ticking: false, steps: 0, exitCode: null, cache: new Map() };
  const onError = (error) => {
    if (error === EXIT) return;
    world.error ??= describe(error);
  };
  reportAsync = onError;
  world.guard = (fn) => { try { fn(); } catch (error) { onError(error); } };
  const clock = createClock(onError);
  world.clock = clock;
  const context = vm.createContext({});
  const global = vm.runInContext("globalThis", context);
  world.makeError = vm.runInContext("(message) => new Error(message)", context);
  world.makeTypeError = vm.runInContext("(message) => new TypeError(message)", context);
  const vfs = createVfs(world);
  const http = createHttp(world);

  const write = (key) => (text) => {
    if (world[key].length < MAX_OUTPUT) world[key] += text;
  };
  const out = write("stdout");
  const err = write("stderr");
  const line = (sink) => (...args) => sink(util.format(...args) + "\n");
  const console = {
    log: line(out), info: line(out), debug: line(out), dir: (v) => out(util.inspect(v) + "\n"),
    error: line(err), warn: line(err), trace: line(err),
    table: (v) => out(util.inspect(v) + "\n"),
    clear: () => {}, group: () => {}, groupEnd: () => {}, time: () => {}, timeEnd: (label = "default") => out(label + ": 0ms\n"), assert: () => {}, count: () => {},
  };
  const proc = new events.EventEmitter();
  Object.assign(proc, {
    argv: ["/usr/local/bin/node", FILE],
    argv0: "node",
    execPath: "/usr/local/bin/node",
    env: { NODE_ENV: "development", HOME: "/home/student", USER: "student", PATH: "/usr/local/bin:/usr/bin:/bin", LANG: "en_US.UTF-8" },
    platform: "linux",
    arch: "x64",
    version: process.version,
    versions: { node: process.versions.node, v8: process.versions.v8 },
    release: { name: "node" },
    pid: 4242,
    ppid: 1,
    title: "node",
    exitCode: undefined,
    cwd: () => vfs.cwd,
    chdir: (d) => vfs.chdir(d),
    exit: (code) => {
      world.exitCode = Number(code ?? proc.exitCode ?? 0);
      throw EXIT;
    },
    uptime: () => clock.now() / 1000,
    hrtime: Object.assign((previous) => {
      const ns = clock.now() * 1e6;
      const now = [Math.floor(ns / 1e9), ns % 1e9];
      return Array.isArray(previous) ? [now[0] - previous[0], now[1] - previous[1]] : now;
    }, { bigint: () => BigInt(clock.now()) * 1000000n }),
    memoryUsage: Object.assign(() => ({ rss: 41943040, heapTotal: 8388608, heapUsed: 5242880, external: 1048576, arrayBuffers: 16384 }), { rss: () => 41943040 }),
    nextTick: (fn, ...args) => process.nextTick(() => world.guard(() => fn(...args))),
    stdout: { write: (chunk) => { out(String(chunk)); return true; }, isTTY: false, columns: 80 },
    stderr: { write: (chunk) => { err(String(chunk)); return true; }, isTTY: false },
    stdin: stream.Readable.from([]),
  });

  const timers = {
    setTimeout: clock.setTimeout,
    setInterval: clock.setInterval,
    clearTimeout: clock.clear,
    clearInterval: clock.clear,
    setImmediate: (fn, ...args) => clock.setTimeout(fn, 0, ...args),
    clearImmediate: clock.clear,
  };
  const timersPromises = { setTimeout: (ms, value) => new Promise((resolve) => clock.setTimeout(() => resolve(value), ms)) };
  const builtins = {
    fs: vfs.fs,
    "fs/promises": vfs.fs.promises,
    path,
    os: fakeOs,
    events,
    stream,
    "stream/promises": hostRequire("node:stream/promises"),
    buffer: hostRequire("node:buffer"),
    util,
    url,
    querystring: hostRequire("node:querystring"),
    string_decoder: hostRequire("node:string_decoder"),
    crypto: hostRequire("node:crypto"),
    assert: hostRequire("node:assert"),
    "assert/strict": hostRequire("node:assert/strict"),
    zlib: hostRequire("node:zlib"),
    readline: { createInterface: () => { throw world.makeError("readline needs a keyboard, which the checker does not have. Read your input from process.argv instead."); } },
    http: http.module,
    timers,
    "timers/promises": timersPromises,
    process: proc,
  };

  const loadFile = (file) => {
    if (world.cache.has(file)) return world.cache.get(file).exports;
    const source = vfs.raw(file).toString("utf8");
    if (file.endsWith(".json")) {
      const value = vm.runInContext("JSON.parse", context)(source);
      world.cache.set(file, { exports: value });
      return value;
    }
    const module = { exports: {}, id: file, filename: file, loaded: false };
    world.cache.set(file, module);
    const fn = vm.compileFunction(source, ["exports", "require", "module", "__filename", "__dirname"], { parsingContext: context, filename: file.replace(/^\/app\//, "") });
    fn.call(module.exports, module.exports, makeRequire(path.dirname(file)), module, file, path.dirname(file));
    module.loaded = true;
    return module.exports;
  };
  const makeRequire = (dir) => {
    const require = (name) => {
      if (typeof name !== "string") throw world.makeTypeError('The "id" argument must be of type string');
      const bare = name.startsWith("node:") ? name.slice(5) : name;
      if (Object.hasOwn(builtins, bare)) return builtins[bare];
      if (BLOCKED.has(bare.split("/")[0])) throw world.makeError("The practice sandbox does not offer node:" + bare + ".");
      if (name.startsWith("./") || name.startsWith("../") || name.startsWith("/")) {
        const base = path.resolve(dir, name);
        for (const candidate of [base, base + ".js", base + ".cjs", base + ".json", base + "/index.js"]) {
          if (vfs.has(candidate)) return loadFile(candidate);
        }
      }
      throw Object.assign(world.makeError("Cannot find module '" + name + "'"), { code: "MODULE_NOT_FOUND" });
    };
    require.resolve = (name) => path.resolve(dir, name);
    require.cache = {};
    return require;
  };

  const module = { exports: {}, id: ".", filename: FILE, loaded: false, children: [] };
  const provide = (name, value) => Object.defineProperty(global, name, { value, configurable: true, writable: true, enumerable: false });
  provide("global", global);
  provide("console", console);
  provide("process", proc);
  provide("Buffer", Buffer);
  provide("require", makeRequire("/app"));
  provide("module", module);
  provide("exports", module.exports);
  provide("__filename", FILE);
  provide("__dirname", "/app");
  for (const [name, fn] of Object.entries(timers)) provide(name, fn);
  provide("queueMicrotask", (fn) => void Promise.resolve().then(fn).catch(onError));
  provide("structuredClone", (value) => vm.runInContext("JSON.parse", context)(JSON.stringify(value)));
  for (const name of ["URL", "URLSearchParams", "TextEncoder", "TextDecoder", "AbortController", "AbortSignal"]) provide(name, globalThis[name]);

  if (extendWorld) extendWorld({ world, context, vfs, http, proc, builtins, provide });

  // What a case's snippet may use, as "t".
  world.t = {
    output: () => world.stdout.split("\n").filter((text, index, all) => index < all.length - 1 || text !== ""),
    errors: () => world.stderr.split("\n").filter((text, index, all) => index < all.length - 1 || text !== ""),
    stdout: () => world.stdout,
    clear: () => { world.stdout = ""; world.stderr = ""; },
    // process.exit(code) wins; otherwise the code set with process.exitCode = …, as in Node.js.
    exitCode: () => world.exitCode ?? (proc.exitCode === undefined ? null : Number(proc.exitCode)),
    async tick(ms = 0) {
      world.ticking = true;
      const end = clock.now() + ms;
      await drain();
      while (clock.runNext(end)) {
        if (++world.steps > MAX_STEPS) throw Object.assign(new Error("Too many timers"), { code: "ERR_SCRIPT_EXECUTION_TIMEOUT" });
        await drain();
      }
      clock.moveTo(end);
      await drain();
      world.ticking = false;
    },
    read: (p) => vfs.readText(p),
    write: (p, text) => vfs.fs.writeFileSync(p, String(text)),
    exists: (p) => vfs.fs.existsSync(p),
    list: (p) => vfs.list(p),
    isDir: (p) => vfs.isDir(p),
    request: http.request,
    get: (target) => http.request("GET", target),
    exports: () => module.exports,
    ...world.helpers,
  };
  world.context = context;
  world.global = global;
  const run = (source, filename) => {
    try {
      new vm.Script(source, { filename }).runInContext(context, { timeout: job.timeoutMs });
    } catch (error) {
      if (error !== EXIT) throw error;
    }
  };
  // A block, so the snippet's own const names never clash with the learner's top-level names.
  if (before) run("{\n" + before + "\n}", "before.js");
  run(job.code, "index.js");
  module.loaded = true;
  await drain();
  await drain();
  return world;
}

async function runCase({ before, run }) {
  const world = await createWorld(before);
  if (world.error) return { ok: false, ...world.error };
  world.global.__codearena = world.t;
  const started = vm.runInContext("(async (t) => {" + run + "\n})(globalThis.__codearena)", world.context, { timeout: job.timeoutMs, filename: "check.js" });
  let settled = null;
  started.then((value) => { settled = { value }; }, (error) => { settled = { error }; });
  // File, stream and http work settles over several turns of the event loop: let it run
  // for a while before moving the virtual clock, and call the case stuck only when neither helps.
  let idle = 0;
  for (;;) {
    await drain();
    if (settled) break;
    if (world.ticking || ++idle < IDLE_TURNS) continue;
    idle = 0;
    if (++world.steps > MAX_STEPS || !world.clock.runNext(MAX_VIRTUAL_MS)) return { ok: false, ...(world.error ?? { kind: "pending" }) };
  }
  if ("error" in settled) return settled.error === EXIT ? { ok: true, actual: "undefined" } : { ok: false, ...describe(settled.error) };
  return { ok: true, actual: canonical(settled.value).slice(0, MAX_ACTUAL), ...(world.error ? { error: world.error } : {}) };
}

const output = { load: { ok: true }, cases: [] };
try {
  const world = await createWorld();
  if (world.error) output.load = { ok: false, ...world.error };
} catch (error) {
  output.load = { ok: false, ...describe(error) };
}
if (output.load.ok) {
  for (const item of job.cases) {
    let result;
    try {
      result = await runCase(item);
    } catch (error) {
      result = { ok: false, ...describe(error) };
    }
    output.cases.push(result);
    if (!result.ok && result.kind === "timeout") break;
  }
}
process.stdout.write(JSON.stringify(output) + "\n", () => process.exit(0));
`;
