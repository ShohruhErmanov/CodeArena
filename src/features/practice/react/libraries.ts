/**
 * The source text of the libraries the preview offers, as CommonJS files: module name →
 * code. They are put into the preview document itself, because it may not load anything.
 * The development builds are used for their readable errors and warnings.
 */
export type LibraryFiles = Record<string, string>;

type RawFile = () => Promise<string>;
const text = (load: Promise<{ default: string }>) => load.then((module) => module.default);

const REACT: Record<string, RawFile> = {
  react: () => text(import("../../../../node_modules/react/cjs/react.development.js?raw")),
  "react/jsx-runtime": () => text(import("../../../../node_modules/react/cjs/react-jsx-runtime.development.js?raw")),
  scheduler: () => text(import("../../../../node_modules/scheduler/cjs/scheduler.development.js?raw")),
  "react-dom": () => text(import("../../../../node_modules/react-dom/cjs/react-dom.development.js?raw")),
  "react-dom/client": () => text(import("../../../../node_modules/react-dom/cjs/react-dom-client.development.js?raw")),
};

/** The router is split into files with generated names, which index.js requires as "./chunk-….js". */
const ROUTER = import.meta.glob<string>("/node_modules/react-router/dist/development/{index,chunk-*}.js", { query: "?raw", import: "default" });

async function load(files: Record<string, RawFile>): Promise<LibraryFiles> {
  return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([name, read]) => [name, await read()] as const)));
}

const routerName = (path: string) => (path.endsWith("/index.js") ? "react-router" : `./${path.slice(path.lastIndexOf("/") + 1)}`);

let react: Promise<LibraryFiles> | null = null;
let router: Promise<LibraryFiles> | null = null;

/** Loads React once, and the router when the code first imports it. A failed load is tried again. */
export async function loadLibraries(withRouter: boolean): Promise<LibraryFiles> {
  react ??= load(REACT).catch((error: unknown) => {
    react = null;
    throw error;
  });
  if (!withRouter) return react;
  router ??= load(Object.fromEntries(Object.entries(ROUTER).map(([path, read]) => [routerName(path), read]))).catch((error: unknown) => {
    router = null;
    throw error;
  });
  return { ...(await react), ...(await router) };
}

export const usesRouter = (code: string) => /["']react-router(-dom)?["']/.test(code);
