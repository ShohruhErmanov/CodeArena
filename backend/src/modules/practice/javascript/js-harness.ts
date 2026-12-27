import { LIBRARY_LOADER_SOURCE } from "./library-pack.js";

/**
 * The JavaScript practice harness, executed INSIDE the sandbox container (never in the
 * API process). Input on stdin: { code, html, cases: [{ before?, run }], timeoutMs, libraries }.
 *
 * For every case it builds a fresh world (a jsdom page when `html` is given, a bare vm
 * context otherwise), runs the learner's code and then the case's `run` snippet, and
 * reports the canonical JSON of what the snippet returned. Expected values are never
 * sent here: the API compares. The container is the security boundary, not vm or jsdom.
 *
 * Timers are virtual: setTimeout and setInterval run on a simulated clock, so a
 * 3-second autoplay is checked in milliseconds and always in the same order.
 */
export const JS_HARNESS_SOURCE = LIBRARY_LOADER_SOURCE + String.raw`
import vm from "node:vm";

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const job = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const jsdom = job.html === null ? null : libraryRequire(job.libraries)("jsdom");

const FILE = "app.js";
const MAX_TEXT = 300;
const MAX_ACTUAL = 4000;
const MAX_LOGS = 2000;
const MAX_STEPS = 20000;
const MAX_VIRTUAL_MS = 600000;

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
const describe = (error) => {
  if (error && error.code === "ERR_SCRIPT_EXECUTION_TIMEOUT") return { kind: "timeout" };
  if (error && error.checkError) return { kind: "check", message: String(error.message).slice(0, MAX_TEXT) };
  const isError = error && typeof error === "object" && typeof error.message === "string";
  const name = isError ? String(error.name) : "Error";
  const message = (name + ": " + (isError ? error.message : format(error))).replace(/\s+/g, " ").slice(0, MAX_TEXT);
  const line = isError ? /app\.js:(\d+)/.exec(String(error.stack)) : null;
  return { kind: name === "SyntaxError" && !/\n\s+at .*app\.js:/.test(String(error.stack)) ? "syntax" : "runtime", message, ...(line ? { line: Number(line[1]) } : {}) };
};
const checkError = (message) => Object.assign(new Error(message), { checkError: true });
const drain = () => new Promise((resolve) => setImmediate(resolve));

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
        if (typeof next.fn === "function") next.fn(...next.args);
      } catch (error) {
        onError(error);
      }
      return true;
    },
    moveTo(time) { now = Math.max(now, time); },
  };
}

async function createWorld(before) {
  const world = { logs: [], error: null, ticking: false, steps: 0 };
  const onError = (error) => { world.error ??= describe(error); };
  reportAsync = onError;
  const clock = createClock(onError);
  let context;
  let global;
  if (jsdom) {
    const virtualConsole = new jsdom.VirtualConsole();
    virtualConsole.on("jsdomError", (error) => {
      const cause = error.cause ?? error.detail;
      if (cause !== undefined) onError(cause);
    });
    const dom = new jsdom.JSDOM(job.html, { runScripts: "outside-only", url: "https://practice.codearena.test/", virtualConsole });
    context = dom.getInternalVMContext();
    global = dom.window;
    world.close = () => dom.window.close();
  } else {
    context = vm.createContext({});
    global = vm.runInContext("globalThis", context);
    global.window = global;
    world.close = () => {};
  }
  const log = (...args) => {
    if (world.logs.length < MAX_LOGS) world.logs.push(args.map(format).join(" "));
  };
  const provide = (name, value) => Object.defineProperty(global, name, { value, configurable: true, writable: true, enumerable: false });
  provide("console", Object.fromEntries(["log", "info", "warn", "error", "debug", "table", "dir"].map((name) => [name, log]).concat(["clear", "group", "groupEnd", "time", "timeEnd", "assert", "trace"].map((name) => [name, () => {}]))));
  provide("setTimeout", clock.setTimeout);
  provide("setInterval", clock.setInterval);
  provide("clearTimeout", clock.clear);
  provide("clearInterval", clock.clear);
  provide("requestAnimationFrame", (fn) => clock.setTimeout(() => fn(clock.now()), 16));
  provide("cancelAnimationFrame", clock.clear);
  provide("queueMicrotask", (fn) => void Promise.resolve().then(fn).catch(onError));
  provide("structuredClone", (value) => vm.runInContext("JSON.parse", context)(JSON.stringify(value)));
  provide("alert", () => {});
  provide("confirm", () => false);
  provide("prompt", () => null);

  const find = (target) => {
    if (typeof target !== "string") return target;
    const element = global.document.querySelector(target);
    if (!element) throw checkError(target);
    return element;
  };
  const clean = (element) => (element.textContent ?? "").replace(/\s+/g, " ").trim();
  const fire = (target, type, init = {}, Type = "Event") => {
    const event = new global[Type](type, { bubbles: true, cancelable: true, ...init });
    find(target).dispatchEvent(event);
    return event;
  };
  // What a case's snippet may use, as "t".
  world.t = {
    output: () => [...world.logs],
    clear: () => { world.logs.length = 0; },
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
    $: find,
    count: (selector) => global.document.querySelectorAll(selector).length,
    text: (target) => clean(find(target)),
    texts: (selector) => Array.from(global.document.querySelectorAll(selector), clean),
    has: (target, name) => find(target).classList.contains(name),
    attr: (target, name) => find(target).getAttribute(name),
    attrs: (selector, name) => Array.from(global.document.querySelectorAll(selector), (element) => element.getAttribute(name)),
    click: (target) => { find(target).click(); },
    type: (target, value) => { find(target).value = value; fire(target, "input"); },
    change: (target, value) => { find(target).value = value; fire(target, "change"); },
    key: (target, key, type = "keydown") => { fire(target, type, { key }, "KeyboardEvent"); },
    submit: (target) => fire(target, "submit").defaultPrevented,
    hover: (target) => { fire(target, "mouseover", {}, "MouseEvent"); fire(target, "mouseenter", { bubbles: false }, "MouseEvent"); },
    leave: (target) => { fire(target, "mouseout", {}, "MouseEvent"); fire(target, "mouseleave", { bubbles: false }, "MouseEvent"); },
  };
  world.context = context;
  world.global = global;
  world.clock = clock;
  if (before) vm.runInContext(before, context, { timeout: job.timeoutMs });
  new vm.Script(job.code, { filename: FILE }).runInContext(context, { timeout: job.timeoutMs });
  if (jsdom && global.document.readyState !== "complete") await new Promise((resolve) => global.addEventListener("load", resolve, { once: true }));
  await drain();
  return world;
}

async function runCase({ before, run }) {
  const world = await createWorld(before);
  // An error while the page starts (for example in a DOMContentLoaded handler) stops the case.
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
  const result = "error" in settled
    ? { ok: false, ...describe(settled.error) }
    : { ok: true, actual: canonical(settled.value).slice(0, MAX_ACTUAL), ...(world.error ? { error: world.error } : {}) };
  world.close();
  return result;
}

const output = { load: { ok: true }, cases: [] };
try {
  const world = await createWorld();
  if (world.error) output.load = { ok: false, ...world.error };
  world.close();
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
    // One endless loop is enough to fail: do not spend the whole time limit on the rest.
    if (!result.ok && result.kind === "timeout") break;
  }
}
process.stdout.write(JSON.stringify(output) + "\n", () => process.exit(0));
`;
