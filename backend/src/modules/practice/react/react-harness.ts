import { LIBRARY_LOADER_SOURCE } from "../javascript/library-pack.js";

/**
 * The React practice harness, executed INSIDE the sandbox container (never in the API
 * process). Input on stdin: { code, html, cases: [{ before?, run }], timeoutMs, libraries }.
 *
 * App.jsx is compiled once with the TypeScript compiler. Every case then gets a fresh jsdom
 * page with its own copy of React, renders the learner's app into #root the way main.jsx
 * would, and runs the case's "run" snippet, which uses the app through the page: clicks,
 * typing, waiting. Expected values are never sent here: the API compares. The container is
 * the security boundary, not vm or jsdom.
 *
 * It is a separate program from the JavaScript harness (javascript/js-harness.ts), although
 * the clock and the report format are the same, so that neither can break the other.
 */
export const REACT_HARNESS_SOURCE = LIBRARY_LOADER_SOURCE + String.raw`
import { readFileSync } from "node:fs";
import { createRequire, SourceMap } from "node:module";
import path from "node:path";
import vm from "node:vm";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const job = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const jsdom = libraryRequire(job.libraries.jsdom)("jsdom");
const ts = createRequire(job.libraries.react.typescript + "/")(job.libraries.react.typescript);

const FILE = "App.jsx";
const MAX_TEXT = 300;
const MAX_ACTUAL = 4000;
const MAX_LOGS = 2000;
const MAX_STEPS = 20000;
/** Timers that may run one after another without the clock moving: more is an endless re-render. */
const MAX_STEPS_AT_ONCE = 1000;
const MAX_VIRTUAL_MS = 2000000;
const API_DELAY_MS = 300;

const canonical = (v, depth = 0) => {
  if (depth > 12) return '"[too deep]"';
  if (Array.isArray(v)) return "[" + Array.from(v, (x) => canonical(x, depth + 1)).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k], depth + 1)).join(",") + "}";
  if (typeof v === "bigint") return JSON.stringify(String(v) + "n");
  const text = JSON.stringify(v);
  return text === undefined ? "undefined" : text;
};
const format = (v) => {
  if (typeof v === "string") return v;
  if (typeof v === "function") return "[Function]";
  if (v && typeof v === "object") {
    if (typeof v.message === "string" && typeof v.stack === "string") return v.name + ": " + v.message;
    try { return JSON.stringify(v); } catch { return "[Object]"; }
  }
  return String(v);
};
/** Console arguments as one line, with the %s placeholders React's warnings use. */
const printed = (args) => {
  const rest = [...args];
  const first = typeof rest[0] === "string" ? rest.shift().replace(/%[sdo]/g, (mark) => (rest.length ? format(rest.shift()) : mark)) : null;
  return (first === null ? rest : [first, ...rest]).map(format).join(" ");
};

let sourceMap = null;
/** The learner's own line for a position in the compiled code. */
const originalLine = (stack) => {
  const at = /App\.jsx:(\d+):(\d+)/.exec(String(stack));
  if (!at || !sourceMap) return null;
  const entry = sourceMap.findEntry(Number(at[1]) - 1, Number(at[2]) - 1);
  return Number.isInteger(entry.originalLine) ? entry.originalLine + 1 : null;
};
const isTimeout = (error) => error && error.code === "ERR_SCRIPT_EXECUTION_TIMEOUT";
const describe = (error) => {
  if (isTimeout(error)) return { kind: "timeout" };
  if (error && error.syntax) return { kind: "syntax", message: error.message, line: error.line };
  if (error && error.checkError) return { kind: "check", message: String(error.message).slice(0, MAX_TEXT) };
  const isError = error && typeof error === "object" && typeof error.message === "string";
  const name = isError ? String(error.name) : "Error";
  const message = (name + ": " + (isError ? error.message : format(error))).replace(/\s+/g, " ").slice(0, MAX_TEXT);
  const line = isError ? originalLine(error.stack) : null;
  return { kind: "runtime", message, ...(line ? { line } : {}) };
};
const checkError = (message) => Object.assign(new Error(message), { checkError: true });
const timeoutError = () => Object.assign(new Error("Too many timers"), { code: "ERR_SCRIPT_EXECUTION_TIMEOUT" });
const drain = () => new Promise((resolve) => setImmediate(resolve));

let reportAsync = () => {};
process.on("unhandledRejection", (error) => reportAsync(error));
process.on("uncaughtException", (error) => reportAsync(error));

/** Compiles App.jsx to a CommonJS module. TypeScript syntax is accepted too. */
function compile(code) {
  const result = ts.transpileModule(code, {
    fileName: "App.tsx",
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, sourceMap: true },
  });
  const problem = (result.diagnostics ?? []).find((d) => d.category === ts.DiagnosticCategory.Error);
  if (problem) {
    const line = problem.file && problem.start !== undefined ? problem.file.getLineAndCharacterOfPosition(problem.start).line + 1 : 1;
    throw { syntax: true, message: ts.flattenDiagnosticMessageText(problem.messageText, " ").slice(0, MAX_TEXT), line };
  }
  sourceMap = new SourceMap(JSON.parse(result.sourceMapText));
  const body = result.outputText.replace(/^\/\/# sourceMappingURL=.*$/m, "");
  // "local" lets a check use a component of the file that is not exported.
  return new vm.Script("(function (exports, require, module) {" + body + "\n;module.local = (name) => eval(name);\n})", { filename: FILE });
}

// ─── Libraries: the development builds, for their readable errors and warnings ───

const { react, "react-dom": reactDom, scheduler, "react-router": reactRouter } = job.libraries.react;
const ENTRIES = {
  react: react + "/cjs/react.development.js",
  "react/jsx-runtime": react + "/cjs/react-jsx-runtime.development.js",
  "react/jsx-dev-runtime": react + "/cjs/react-jsx-dev-runtime.development.js",
  "react-dom": reactDom + "/cjs/react-dom.development.js",
  "react-dom/client": reactDom + "/cjs/react-dom-client.development.js",
  scheduler: scheduler + "/cjs/scheduler.development.js",
  "react-router": reactRouter + "/dist/development/index.js",
  "react-router-dom": reactRouter + "/dist/development/index.js",
};
/** Used by the router on a server only. */
const SERVER_ONLY = new Set(["cookie", "set-cookie-parser"]);
const compiledFiles = new Map();
const compileFile = (file) => {
  if (!compiledFiles.has(file)) compiledFiles.set(file, new vm.Script("(function (exports, require, module, process) {" + readFileSync(file, "utf8") + "\n})", { filename: file }));
  return compiledFiles.get(file);
};

/** A small module system inside the page: each page has its own React. */
function createModules(context, world) {
  const loaded = new Map();
  const loadFile = (file) => {
    if (loaded.has(file)) return loaded.get(file).exports;
    const module = { exports: {} };
    loaded.set(file, module);
    const requireFrom = (name) => {
      if (name.startsWith("./")) return loadFile(path.join(path.dirname(file), name));
      if (SERVER_ONLY.has(name)) return {};
      return loadFile(ENTRIES[name]);
    };
    compileFile(file).runInContext(context)(module.exports, requireFrom, module, { env: { NODE_ENV: "development" } });
    return module.exports;
  };
  const requireLibrary = (name) => loadFile(ENTRIES[name]);
  const requireFromApp = (name) => {
    // Styles come with the page, so importing them is allowed and does nothing.
    if (/\.css$/.test(name)) return {};
    if (!Object.hasOwn(ENTRIES, name) || name === "scheduler") throw new Error('Cannot import "' + name + '" here: only react, react-dom and react-router are available');
    const exported = requireLibrary(name);
    if (name !== "react-dom/client") return exported;
    return {
      ...exported,
      createRoot: (...args) => {
        world.roots++;
        return exported.createRoot(...args);
      },
    };
  };
  return { requireLibrary, requireFromApp };
}

function createClock(guard, onError) {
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
    /** Runs the next timer due at or before "limit"; false when there is none. */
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
        if (typeof next.fn === "function") guard(() => next.fn(...next.args));
      } catch (error) {
        if (isTimeout(error)) throw error;
        onError(error);
      }
      return true;
    },
    moveTo(time) { now = Math.max(now, time); },
  };
}

/** fetch() for the page: answers with the JSON of <script id="api">, like a small server. */
function createApi(global, clock) {
  const element = global.document.querySelector('script[type="application/json"]#api');
  const routes = element ? JSON.parse(element.textContent) : {};
  const requests = [];
  const fetch = (input, options = {}) =>
    new global.Promise((resolve, reject) => {
      const address = new URL(String(input && input.url ? input.url : input), "https://practice.codearena.test/");
      const url = address.host === "practice.codearena.test" ? address.pathname + address.search : address.href;
      const method = String(options.method ?? "GET").toUpperCase();
      requests.push({ method, url, ...(typeof options.body === "string" ? { body: options.body } : {}) });
      const signal = options.signal;
      const abort = () => reject(new global.DOMException("The operation was aborted.", "AbortError"));
      if (signal?.aborted) return abort();
      signal?.addEventListener("abort", abort);
      const route = routes[method + " " + url] ?? (method === "GET" ? routes[url] : undefined);
      // { $delay, $body } answers later than usual.
      const slow = Boolean(route && route.$delay);
      clock.setTimeout(() => {
        const found = slow ? route.$body : route;
        if (found && found.$offline) return reject(new global.TypeError("Failed to fetch"));
        const status = found === undefined ? 404 : (found && found.$status) || 200;
        const body = JSON.stringify(status >= 400 ? { message: String(status) } : found);
        resolve({ ok: status < 400, status, url, json: async () => global.JSON.parse(body), text: async () => body });
      }, slow ? route.$delay : API_DELAY_MS);
    });
  return { routes, requests, fetch };
}

async function createWorld(script, before) {
  const world = { logs: [], warnings: [], error: null, ticking: false, steps: 0, roots: 0 };
  const onError = (error) => { world.error ??= describe(error); };
  reportAsync = onError;
  const virtualConsole = new jsdom.VirtualConsole();
  const dom = new jsdom.JSDOM(job.html, { runScripts: "outside-only", pretendToBeVisual: false, url: "https://practice.codearena.test/", virtualConsole });
  const context = dom.getInternalVMContext();
  const global = dom.window;
  const { document } = global;
  world.close = () => dom.window.close();
  // Errors of event handlers, effects and renders that no error boundary caught.
  global.addEventListener("error", (event) => { event.preventDefault(); onError(event.error); });

  const call = new vm.Script("globalThis.__codearenaCall()");
  /** Runs page code with the time limit: an endless loop inside it ends the case. */
  const guard = (fn) => {
    const previous = global.__codearenaCall;
    global.__codearenaCall = fn;
    try { return call.runInContext(context, { timeout: job.timeoutMs }); } finally { global.__codearenaCall = previous; }
  };
  const clock = createClock(guard, onError);
  const api = createApi(global, clock);

  const provide = (name, value) => Object.defineProperty(global, name, { value, configurable: true, writable: true, enumerable: false });
  const keep = (list) => (...args) => { if (list.length < MAX_LOGS) list.push(printed(args)); };
  provide("console", Object.fromEntries(
    ["log", "info", "debug", "table", "dir"].map((name) => [name, keep(world.logs)])
      .concat(["warn", "error"].map((name) => [name, keep(world.warnings)]))
      .concat(["clear", "group", "groupCollapsed", "groupEnd", "time", "timeEnd", "assert", "trace"].map((name) => [name, () => {}])),
  ));
  provide("setTimeout", clock.setTimeout);
  provide("setInterval", clock.setInterval);
  provide("clearTimeout", clock.clear);
  provide("clearInterval", clock.clear);
  provide("requestAnimationFrame", (fn) => clock.setTimeout(() => fn(clock.now()), 16));
  provide("cancelAnimationFrame", clock.clear);
  // React's scheduler must use the virtual clock too.
  provide("setImmediate", undefined);
  provide("MessageChannel", undefined);
  provide("structuredClone", (value) => global.JSON.parse(JSON.stringify(value)));
  provide("TextEncoder", TextEncoder);
  provide("scrollTo", () => {});
  provide("alert", () => {});
  provide("confirm", () => true);
  provide("prompt", () => null);
  provide("fetch", api.fetch);
  provide("apiRoutes", api.routes);

  const step = () => { if (++world.steps > MAX_STEPS) throw timeoutError(); };
  const runUntil = async (end) => {
    world.ticking = true;
    await drain();
    let time = clock.now();
    let atOnce = 0;
    while (clock.runNext(end)) {
      step();
      atOnce = clock.now() === time ? atOnce + 1 : 0;
      time = clock.now();
      if (atOnce > MAX_STEPS_AT_ONCE) throw timeoutError();
      await drain();
    }
    clock.moveTo(end);
    await drain();
    world.ticking = false;
  };
  /** Lets React finish rendering, without moving the clock. */
  const settle = () => runUntil(clock.now());

  if (before) vm.runInContext(before, context, { timeout: job.timeoutMs });
  const modules = createModules(context, world);
  const app = { exports: {} };
  guard(() => script.runInContext(context)(app.exports, modules.requireFromApp, app));
  const createElement = (...args) => modules.requireLibrary("react").createElement(...args);
  const container = () => document.getElementById("root");
  let root = null;
  const mount = async (element) => {
    root ??= modules.requireLibrary("react-dom/client").createRoot(container());
    root.render(element);
    await settle();
  };
  world.selfMounted = world.roots > 0;
  if (world.selfMounted) await settle();
  else if (typeof app.exports.default === "function") await mount(createElement(app.exports.default));
  else throw new Error("Export your component: export default function App() { … }");

  const lookup = (name) => {
    if (!/^[\w$]+$/.test(name)) throw new Error("Invalid name");
    let found = app.exports[name];
    if (found === undefined) {
      try { found = app.local(name); } catch { found = undefined; }
    }
    if (found === undefined) throw new Error("App.jsx has no component or function named " + name);
    return found;
  };
  const find = (target) => {
    if (typeof target !== "string") return target;
    const element = document.querySelector(target);
    if (!element) throw checkError(target);
    return element;
  };
  const all = (selector) => Array.from(document.querySelectorAll(selector));
  const clean = (element) => (element.textContent ?? "").replace(/\s+/g, " ").trim();
  const act = async (fn) => {
    const result = guard(fn);
    await settle();
    return result;
  };
  const fire = (target, type, init = {}, Type = "Event") => {
    const event = new global[Type](type, { bubbles: true, cancelable: true, ...init });
    find(target).dispatchEvent(event);
    return event;
  };
  /** Sets a field the way a user does: React ignores a plain "element.value = …". */
  const setValue = (element, value) => {
    const proto = { INPUT: "HTMLInputElement", TEXTAREA: "HTMLTextAreaElement", SELECT: "HTMLSelectElement" }[element.tagName];
    if (!proto) throw checkError("input, textarea, select");
    Object.getOwnPropertyDescriptor(global[proto].prototype, "value").set.call(element, value);
  };
  const byText = (text, selector = "button, a") => {
    const element = all(selector).find((item) => clean(item) === text);
    if (!element) throw checkError(selector.split(",")[0] + ' "' + text + '"');
    return element;
  };

  // What a case's snippet may use, as "t". Everything that can change the page is awaited.
  world.t = {
    output: () => [...world.logs],
    /** console.warn and console.error lines: React's own warnings arrive here. */
    warnings: () => [...world.warnings],
    requests: () => api.requests.map((request) => ({ ...request })),
    clear: () => { world.logs.length = 0; world.warnings.length = 0; api.requests.length = 0; },
    tick: (ms = 0) => runUntil(clock.now() + ms),
    selfMounted: () => world.selfMounted,
    path: () => global.location.pathname + global.location.search,
    title: () => document.title,
    stored: (key) => JSON.parse(global.localStorage.getItem(key) ?? "null"),
    $: find,
    byText,
    /** The closest matching ancestor of the first element whose own text is exactly the given one. */
    around: (text, selector) => {
      const inner = all("#root *").find((item) => item.children.length === 0 && clean(item) === text) ?? all("#root *").find((item) => clean(item) === text);
      const found = inner?.closest(selector);
      if (!found) throw checkError(selector + ' "' + text + '"');
      return found;
    },
    inside: (parent, selector) => {
      const found = find(parent).querySelector(selector);
      if (!found) throw checkError(selector);
      return found;
    },
    count: (selector) => all(selector).length,
    text: (target) => clean(find(target)),
    texts: (selector) => all(selector).map(clean),
    has: (target, name) => find(target).classList.contains(name),
    attr: (target, name) => find(target).getAttribute(name),
    attrs: (selector, name) => all(selector).map((element) => element.getAttribute(name)),
    value: (target) => find(target).value,
    checked: (target) => find(target).checked,
    disabled: (target) => Boolean(find(target).disabled),
    click: (target) => act(() => { find(target).click(); }),
    press: (text, selector) => act(() => { byText(text, selector).click(); }),
    type: (target, value) => act(() => { const element = find(target); setValue(element, value); fire(element, "input"); }),
    choose: (target, value) => act(() => { const element = find(target); setValue(element, value); fire(element, "change"); }),
    key: (target, key, type = "keydown") => act(() => { fire(target, type, { key }, "KeyboardEvent"); }),
    submit: (target) => act(() => fire(target, "submit").defaultPrevented),
    /** Shows one component of the file (or an updated version of it) instead of the app. */
    async render(name, props = {}) {
      const component = lookup(name);
      await act(() => {
        if (world.selfMounted || !world.showing) {
          root?.unmount();
          root = null;
          if (!world.selfMounted) container().textContent = "";
        }
      });
      if (world.selfMounted) { container().replaceWith(Object.assign(document.createElement("div"), { id: "root" })); world.selfMounted = false; }
      world.showing = true;
      await mount(createElement(component, props));
    },
    unmount: () => act(() => { root?.unmount(); root = null; }),
    /** Runs a custom hook in an empty component; "current" is what it returned last. */
    async hook(name, ...args) {
      const useHook = lookup(name);
      const result = { current: undefined };
      const Probe = (props) => { result.current = useHook(...props.args); return null; };
      await act(() => { root?.unmount(); root = null; });
      await mount(createElement(Probe, { args }));
      result.rerender = (...next) => mount(createElement(Probe, { args: next }));
      result.run = (fn) => act(() => { fn(result.current); });
      return result;
    },
    /** A plain function or value of the file. */
    use: lookup,
  };
  world.context = context;
  world.global = global;
  world.clock = clock;
  return world;
}

async function runCase(script, { before, run }) {
  const world = await createWorld(script, before);
  if (world.error) return { ok: false, ...world.error };
  world.global.__codearena = world.t;
  const started = vm.runInContext("(async (t) => {" + run + "\n})(globalThis.__codearena)", world.context, { timeout: job.timeoutMs, filename: "check.js" });
  let settled = null;
  started.then((value) => { settled = { value }; }, (error) => { settled = { error }; });
  for (;;) {
    await drain();
    if (settled) break;
    if (world.ticking) continue;
    // Nothing but a timer can settle the promise now: move the virtual clock to the next one.
    if (++world.steps > MAX_STEPS || !world.clock.runNext(MAX_VIRTUAL_MS)) return { ok: false, ...(world.error ?? { kind: "pending" }) };
  }
  // A crashed app leaves an empty page: the crash explains more than the element missing after it.
  const result = "error" in settled
    ? { ok: false, ...(isTimeout(settled.error) ? describe(settled.error) : world.error ?? describe(settled.error)) }
    : { ok: true, actual: canonical(settled.value).slice(0, MAX_ACTUAL), ...(world.error ? { error: world.error } : {}) };
  world.close();
  return result;
}

const output = { load: { ok: true }, cases: [] };
let script = null;
try {
  script = compile(job.code);
  const world = await createWorld(script);
  if (world.error) output.load = { ok: false, ...world.error };
  world.close();
} catch (error) {
  output.load = { ok: false, ...describe(error) };
}
if (output.load.ok) {
  for (const item of job.cases) {
    let result;
    try {
      result = await runCase(script, item);
    } catch (error) {
      result = { ok: false, ...describe(error) };
    }
    output.cases.push(result);
    // One endless loop is enough to fail: do not spend the whole time limit on the rest.
    if (!result.ok && result.kind === "timeout") break;
  }
}
process.stdout.write(JSON.stringify(output) + "\n", () => process.exit(0));
`;
