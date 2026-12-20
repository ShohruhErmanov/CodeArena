import path from "node:path";
import { fileURLToPath } from "node:url";
import { packageDir, SANDBOX_LIBRARIES } from "../javascript/sandbox-libraries.js";

/** The packages a React run needs besides jsdom: the compiler for JSX and the libraries learners import. */
const PACKAGES = ["typescript", "react", "react-dom", "scheduler", "react-router"] as const;

/** Package name → folder, as the harness sees it. */
export type ReactLibraries = Record<(typeof PACKAGES)[number], string>;

let cached: ReactLibraries | undefined;

/** Where the packages are on this machine: the backend's node_modules or the repository's. */
export function localReactLibraries(): ReactLibraries {
  if (cached) return cached;
  const from = path.dirname(fileURLToPath(import.meta.url));
  const entries = PACKAGES.map((name) => {
    const dir = packageDir(name, from);
    if (!dir) throw new Error(`${name} is not installed`);
    return [name, dir] as const;
  });
  return (cached = Object.fromEntries(entries) as ReactLibraries);
}

const target = (name: string) => path.posix.join(SANDBOX_LIBRARIES, "react", name);

export const SANDBOX_REACT_LIBRARIES = Object.fromEntries(PACKAGES.map((name) => [name, target(name)])) as ReactLibraries;

/** Read-only mounts of exactly these packages. */
export function reactMounts(): Array<{ source: string; target: string }> {
  return Object.entries(localReactLibraries()).map(([name, source]) => ({ source, target: target(name) }));
}
