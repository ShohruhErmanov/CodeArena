import { PREVIEW_CSP, withHead } from "../model";
import { guardLoops } from "../script/loopGuard";
import { constants, FORMS, json, LOOP_LIMIT, RUNTIME } from "../script/sandboxDocument";
import type { LineMap } from "./compileJsx";
import type { LibraryFiles } from "./libraries";

/**
 * The live preview of a React challenge: the given page, React itself and the learner's
 * compiled App.jsx in one document, shown in an iframe with sandbox="allow-scripts" and
 * nothing else. Like the JavaScript preview it has an opaque origin and a policy that
 * forbids every request, so "fetch" answers from the page's own <script id="api"> data.
 * The rules (what can be imported, when App is shown, what the API answers) are those of
 * the server's grader in backend/src/modules/practice/react/react-harness.ts.
 *
 * This is feedback while typing only. Grading happens on the server.
 */
const API_DELAY_MS = 300;

const PAGE = String.raw`
const lineAt = (line, column) => {
  const segments = LINES[line - 1] || [];
  let found = null;
  for (const [start, source] of segments) if (start <= column || found === null) found = source;
  return found;
};
const lineOf = (error) => {
  const at = /App\.jsx:(\d+):(\d+)/.exec(error && error.stack);
  return at ? lineAt(Number(at[1]), Number(at[2])) : null;
};
addEventListener("error", (event) => {
  event.preventDefault();
  const own = /App\.jsx$/.test(event.filename) ? lineAt(event.lineno, event.colno) : null;
  failed(event.error, event.message, lineOf(event.error) || own);
});
for (const [method, level] of [["warn", "warn"], ["error", "error"]]) console[method] = (...values) => {
  const rest = [...values];
  const first = typeof rest[0] === "string" ? rest.shift().replace(/%[sdo]/g, (mark) => rest.length ? text([rest.shift()]) : mark) : null;
  entry(level, text(first === null ? rest : [first, ...rest]).trim());
};
if (!crypto.randomUUID) crypto.randomUUID = () => "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

/* A real link would leave the preview. Only links inside the page work. */
addEventListener("click", (event) => {
  const link = event.target instanceof Element && event.target.closest("a[href]");
  if (link && !event.defaultPrevented && !link.getAttribute("href").startsWith("#")) event.preventDefault();
});

const answer = (input, options = {}) => new Promise((resolve, reject) => {
  const element = document.querySelector('script[type="application/json"]#api');
  const routes = element ? JSON.parse(element.textContent) : {};
  const address = new URL(String(input && input.url ? input.url : input), "https://practice.codearena.test/");
  const url = address.host === "practice.codearena.test" ? address.pathname + address.search : address.href;
  const method = String(options.method || "GET").toUpperCase();
  const signal = options.signal;
  const abort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
  if (signal && signal.aborted) return abort();
  if (signal) signal.addEventListener("abort", abort);
  const route = routes[method + " " + url] ?? (method === "GET" ? routes[url] : undefined);
  const slow = Boolean(route && route.$delay);
  setTimeout(() => {
    const found = slow ? route.$body : route;
    if (found && found.$offline) return reject(new TypeError("Failed to fetch"));
    const status = found === undefined ? 404 : (found && found.$status) || 200;
    const body = JSON.stringify(status >= 400 ? { message: String(status) } : found);
    resolve({ ok: status < 400, status, url, json: async () => JSON.parse(body), text: async () => body });
  }, slow ? route.$delay : ${API_DELAY_MS});
});
Object.defineProperty(window, "fetch", { value: answer, configurable: true, writable: true });

const files = new Map();
const loaded = new Map();
const environment = { env: { NODE_ENV: "development" } };
const load = (name) => {
  if (name === "cookie" || name === "set-cookie-parser") return {};
  if (loaded.has(name)) return loaded.get(name).exports;
  const module = { exports: {} };
  loaded.set(name, module);
  files.get(name)(module.exports, load, module, environment);
  return module.exports;
};
let roots = 0;
const importable = {
  react: () => load("react"),
  "react/jsx-runtime": () => load("react/jsx-runtime"),
  "react-dom": () => load("react-dom"),
  "react-dom/client": () => ({ ...load("react-dom/client"), createRoot: (...args) => { roots++; return load("react-dom/client").createRoot(...args); } }),
  /* The preview has no address of its own, so the routers keep theirs in memory. */
  "react-router": () => {
    const router = load("react-router");
    const InMemory = ({ children, basename }) => load("react").createElement(router.MemoryRouter, { basename }, children);
    return { ...router, BrowserRouter: InMemory, HashRouter: InMemory, createBrowserRouter: router.createMemoryRouter, createHashRouter: router.createMemoryRouter };
  },
};
importable["react-router-dom"] = importable["react-router"];
const appRequire = (name) => {
  if (/\.css$/.test(name)) return {};
  if (!Object.hasOwn(importable, name)) throw new Error('Cannot import "' + name + '" here: only react, react-dom and react-router are available');
  return importable[name]();
};
const showTitle = () => post({ kind: "title", title: document.title.slice(0, 200) });
Object.defineProperty(window, "__codearenaReact", { value: {
  add: (name, file) => files.set(name, file),
  run: (app) => {
    showTitle();
    new MutationObserver(showTitle).observe(document.head, { childList: true, subtree: true, characterData: true });
    const module = { exports: {} };
    app(module.exports, appRequire, module);
    if (roots > 0) return;
    if (typeof module.exports.default !== "function") throw new Error("Export your component: export default function App() { … }");
    load("react-dom/client").createRoot(document.getElementById("root")).render(load("react").createElement(module.exports.default));
  },
} });
`;

/** Keeps library code from ending its <script> element. Both only occur inside strings. */
const inScript = (code: string) => code.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");

export interface ReactSource {
  html: string;
  css: string;
  compiled: { code: string; lines: LineMap };
  libraries: LibraryFiles;
  run: number;
  storage: Record<string, string>;
}

export function buildReactDocument({ html, css, compiled, libraries, run, storage }: ReactSource): string {
  const setup = `<script>(() => {
const send = (message) => parent.postMessage(message, "*");
const LINES = ${json(compiled.lines)};
${constants(run, storage)}
${RUNTIME}
${LOOP_LIMIT}
${FORMS}
${PAGE}
})();</script>`;
  const scripts = Object.entries(libraries)
    .map(([name, code]) => `<script>__codearenaReact.add(${json(name)}, function (exports, require, module, process) {\n${inScript(code)}\n});</script>`)
    .join("\n");
  // The learner's code starts on line 1 of its own script, named App.jsx in error stacks.
  const app = `__codearenaReact.run(function (exports, require, module) {${guardLoops(compiled.code)}\n});\n//# sourceURL=App.jsx`;
  const start = `<script>(() => { const script = document.createElement("script"); script.textContent = ${json(app)}; document.currentScript.remove(); document.body.append(script); script.remove(); parent.postMessage({ codearena: ${run}, kind: "done" }, "*"); })();</script>`;
  const page = html.replace(/[ \t]*<script\b[^>]*\bsrc\s*=[^>]*>\s*<\/script>[ \t]*\n?/gi, "");
  const prepared = withHead(page, css, `${PREVIEW_CSP}; script-src 'unsafe-inline'`, setup);
  const end = prepared.toLowerCase().lastIndexOf("</body>");
  const body = `${scripts}\n${start}`;
  return end === -1 ? `${prepared}${body}` : `${prepared.slice(0, end)}${body}${prepared.slice(end)}`;
}

/** The document title the app set, or null for any other message. The frame is not trusted. */
export function readTitle(data: unknown, run: number): string | null {
  if (typeof data !== "object" || data === null) return null;
  const message = data as Record<string, unknown>;
  return message.codearena === run && message.kind === "title" && typeof message.title === "string" ? message.title.slice(0, 200) : null;
}
