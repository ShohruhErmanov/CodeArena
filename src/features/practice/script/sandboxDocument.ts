import { PREVIEW_CSP, withHead } from "../model";
import { guardLoops, LOOP_GUARD } from "./loopGuard";

/**
 * Runs the learner's JavaScript for the live preview, isolated from CodeArena.
 *
 * The document is shown in an iframe with sandbox="allow-scripts" and nothing else: it
 * has an opaque origin, so it cannot read CodeArena's cookies, storage or page, and its
 * Content-Security-Policy forbids every network request. Console challenges run in a Web
 * Worker inside that iframe, which is stopped when it no longer answers; page challenges
 * need the DOM, so their loops are guarded instead (loopGuard.ts).
 *
 * This is feedback while typing only. Grading happens on the server.
 */
export type ScriptEnvironment = "JS_CONSOLE" | "JS_DOM";
export type ConsoleLevel = "log" | "info" | "warn" | "error" | "uncaught" | "timeout" | "truncated";

export interface ConsoleEntry {
  level: ConsoleLevel;
  text: string;
  line: number | null;
}

export type PreviewMessage = { kind: "entry"; entry: ConsoleEntry } | { kind: "clear" } | { kind: "done" } | { kind: "storage"; items: Record<string, string> };

/** Mirrors the limits inside the preview, because its messages are not trusted. */
const MAX_ENTRIES = 300;
const MAX_TEXT = 2000;
const MAX_STORAGE = 100_000;
/** How long one uninterrupted piece of learner code may run. */
export const MAX_BUSY_MS = 2000;

/**
 * Shared by the page and the worker: console capture, localStorage (unavailable to an
 * opaque origin, so an in-memory copy stands in) and error reporting. Must stay on one line
 * when placed before learner code, so it uses no line comments.
 */
export const RUNTIME = String.raw`
const post = (message) => send(Object.assign({ codearena: RUN }, message));
const show = (v, depth) => {
  if (typeof v === "string") return depth ? JSON.stringify(v) : v;
  if (typeof v === "function") return "[Function" + (v.name ? " " + v.name : "") + "]";
  if (typeof v === "bigint") return v + "n";
  if (typeof v !== "object" || v === null) return Object.is(v, -0) ? "-0" : String(v);
  if (v instanceof Error) return v.name + ": " + v.message;
  if (typeof v.outerHTML === "string") return v.outerHTML.slice(0, 200);
  if (depth > 4) return Array.isArray(v) ? "[…]" : "{…}";
  const some = (list, total) => list.slice(0, 100).join(", ") + (total > 100 ? ", …" : "");
  if (Array.isArray(v)) return "[" + some(v.slice(0, 100).map((x) => show(x, depth + 1)), v.length) + "]";
  if (v instanceof Map) return "Map(" + v.size + ") {" + some([...v].slice(0, 100).map(([k, x]) => show(k, depth + 1) + " => " + show(x, depth + 1)), v.size) + "}";
  if (v instanceof Set) return "Set(" + v.size + ") {" + some([...v].slice(0, 100).map((x) => show(x, depth + 1)), v.size) + "}";
  if (v instanceof Promise) return "Promise";
  if (v instanceof Date) return String(v);
  const keys = Object.keys(v);
  const name = v.constructor && v.constructor !== Object && v.constructor.name ? v.constructor.name + " " : "";
  return name + "{" + (keys.length ? " " + some(keys.slice(0, 100).map((k) => k + ": " + show(v[k], depth + 1)), keys.length) + " " : "") + "}";
};
const text = (values) => values.map((v) => { try { return show(v, 0); } catch { return "[Object]"; } }).join(" ").slice(0, ${MAX_TEXT});
let entries = 0;
const entry = (level, value, line) => {
  entries++;
  if (entries <= ${MAX_ENTRIES}) post({ kind: "entry", level, text: value, line: line || null });
  else if (entries === ${MAX_ENTRIES} + 1) post({ kind: "entry", level: "truncated", text: "", line: null });
};
for (const [method, level] of [["log", "log"], ["debug", "log"], ["dir", "log"], ["table", "log"], ["info", "info"], ["warn", "warn"], ["error", "error"]]) console[method] = (...values) => entry(level, text(values));
console.clear = () => { entries = 0; post({ kind: "clear" }); };
const items = new Map(Object.entries(STORAGE));
const changed = () => post({ kind: "storage", items: Object.fromEntries(items) });
const storage = {
  getItem: (key) => items.has(String(key)) ? items.get(String(key)) : null,
  setItem: (key, value) => { items.set(String(key), String(value)); changed(); },
  removeItem: (key) => { items.delete(String(key)); changed(); },
  clear: () => { items.clear(); changed(); },
  key: (index) => [...items.keys()][index] ?? null,
  get length() { return items.size; },
};
Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
const failed = (error, fallback, line) => {
  if (error && error.codearenaTimeout) entry("timeout", "", null);
  else entry("uncaught", (error instanceof Error ? show(error, 0) : String(fallback).replace(/^Uncaught /, "")).replace(/^SyntaxError: Failed to execute 'append' on 'Element': /, "SyntaxError: "), line);
};
addEventListener("unhandledrejection", (event) => { event.preventDefault(); failed(event.reason, text([event.reason]), null); });
`;

/** The page side of loopGuard.ts: throws once the current piece of work has run too long. */
export const LOOP_LIMIT = `const later = setTimeout, now = performance.now.bind(performance);
let started = null;
Object.defineProperty(window, "${LOOP_GUARD}", { value: () => {
  if (started === null) { started = now(); later(() => { started = null; }, 0); }
  if (now() - started > ${MAX_BUSY_MS}) throw Object.assign(new Error("Endless loop"), { codearenaTimeout: true });
  return true;
} });`;

/**
 * Without allow-forms the browser drops a submission before the page hears of it. The frame stays that strict; this only tells the
 * page's own code, as a real page would: a click on a submit button (or Enter, which clicks it) sends `submit` once the fields are valid.
 */
export const FORMS = `(() => {
  const submit = (form, submitter) => {
    if (!form.noValidate && !(submitter && submitter.formNoValidate) && !form.reportValidity()) return;
    form.dispatchEvent(new SubmitEvent("submit", { bubbles: true, cancelable: true, submitter }));
  };
  addEventListener("click", (event) => {
    const button = event.target instanceof Element && event.target.closest("button, input");
    if (event.defaultPrevented || !button || !button.form || button.disabled || (button.type !== "submit" && button.type !== "image")) return;
    event.preventDefault();
    submit(button.form, button);
  });
  HTMLFormElement.prototype.requestSubmit = function (submitter) { submit(this, submitter ?? null); };
})();`;

/** JSON that is safe inside a <script> element. */
export const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export const constants = (run: number, storage: Record<string, string>) => `const RUN = ${run}; const STORAGE = ${json(storage)};`;

function consoleDocument(js: string, run: number, storage: Record<string, string>): string {
  const prelude = `(() => { const send = (message) => postMessage(message); ${constants(run, storage)} ${RUNTIME} addEventListener("message", (event) => { event.stopImmediatePropagation(); postMessage("alive"); }); })();`;
  const worker = `${prelude.replace(/\n/g, " ")}\n${js}`;
  return `<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:"><script>
(() => {
  const send = (message) => parent.postMessage(Object.assign({ codearena: ${run} }, message), "*");
  const url = URL.createObjectURL(new Blob([${json(worker)}], { type: "text/javascript" }));
  const worker = new Worker(url);
  let timer;
  let first = true;
  const ping = () => {
    timer = setTimeout(() => { worker.terminate(); send({ kind: "entry", level: "timeout", text: "", line: null }); send({ kind: "done" }); }, ${MAX_BUSY_MS});
    worker.postMessage("ping");
  };
  worker.onmessage = (event) => {
    if (event.data !== "alive") return parent.postMessage(event.data, "*");
    clearTimeout(timer);
    if (first) { first = false; send({ kind: "done" }); }
    setTimeout(ping, 500);
  };
  worker.onerror = (event) => { event.preventDefault(); send({ kind: "entry", level: "uncaught", text: String(event.message).replace(/^Uncaught /, ""), line: event.lineno > 1 ? event.lineno - 1 : null }); };
  ping();
})();
</script>`;
}

function pageDocument(html: string, css: string, js: string, run: number, storage: Record<string, string>): string {
  const csp = `${PREVIEW_CSP}; script-src 'unsafe-inline'`;
  const setup = `<script>(() => {
const send = (message) => parent.postMessage(message, "*");
${constants(run, storage)}
${RUNTIME}
addEventListener("error", (event) => { event.preventDefault(); failed(event.error, event.message, event.lineno); });
${LOOP_LIMIT}
${FORMS}
})();</script>`;
  // A script element at the end of the body runs when a deferred app.js would: after the
  // page is parsed and before DOMContentLoaded. Its line 1 is the learner's line 1.
  const start = `<script>(() => { const script = document.createElement("script"); script.textContent = ${json(guardLoops(js))}; document.currentScript.remove(); document.body.append(script); script.remove(); parent.postMessage({ codearena: ${run}, kind: "done" }, "*"); })();</script>`;
  const page = html.replace(/[ \t]*<script\b[^>]*\bsrc\s*=[^>]*>\s*<\/script>[ \t]*\n?/gi, "");
  const prepared = withHead(page, css, csp, setup);
  const end = prepared.toLowerCase().lastIndexOf("</body>");
  return end === -1 ? `${prepared}${start}` : `${prepared.slice(0, end)}${start}${prepared.slice(end)}`;
}

export function buildScriptDocument(source: { environment: ScriptEnvironment; html: string; css: string; js: string; run: number; storage: Record<string, string> }): string {
  const { environment, html, css, js, run, storage } = source;
  return environment === "JS_DOM" ? pageDocument(html, css, js, run, storage) : consoleDocument(js, run, storage);
}

const LEVELS: readonly string[] = ["log", "info", "warn", "error", "uncaught", "timeout", "truncated"] satisfies ConsoleLevel[];

/** Reads a message of the given run, or null. Learner code can post anything, so nothing is assumed. */
export function readPreviewMessage(data: unknown, run: number): PreviewMessage | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  if (message.codearena !== run) return null;
  if (message.kind === "clear" || message.kind === "done") return { kind: message.kind };
  if (message.kind === "entry" && typeof message.level === "string" && LEVELS.includes(message.level)) {
    const line = typeof message.line === "number" && Number.isInteger(message.line) && message.line > 0 ? message.line : null;
    return { kind: "entry", entry: { level: message.level as ConsoleLevel, text: typeof message.text === "string" ? message.text.slice(0, MAX_TEXT) : "", line } };
  }
  if (message.kind === "storage" && typeof message.items === "object" && message.items !== null) {
    const items = Object.entries(message.items).filter((pair): pair is [string, string] => typeof pair[1] === "string");
    if (items.reduce((sum, [key, value]) => sum + key.length + value.length, 0) > MAX_STORAGE) return null;
    return { kind: "storage", items: Object.fromEntries(items) };
  }
  return null;
}

/** What a run has shown so far in its console. */
export interface Output {
  entries: readonly ConsoleEntry[];
  done: boolean;
}

export const EMPTY_OUTPUT: Output = { entries: [], done: false };

export function reduceOutput(output: Output, message: PreviewMessage): Output {
  if (message.kind === "entry") return { ...output, entries: appendEntry(output.entries, message.entry) };
  if (message.kind === "clear") return { ...output, entries: [] };
  if (message.kind === "done") return { ...output, done: true };
  return output;
}

/** Adds an entry, keeping the list bounded whatever the preview sends. */
export const appendEntry = (entries: readonly ConsoleEntry[], entry: ConsoleEntry): readonly ConsoleEntry[] => (entries.length > MAX_ENTRIES ? entries : [...entries, entry]);
