import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Where the harness finds jsdom inside the container. */
export const SANDBOX_LIBRARIES = "/opt/judge";

export function packageDir(name: string, from: string): string | null {
  for (let dir = from; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, "node_modules", name);
    if (existsSync(path.join(candidate, "package.json"))) return candidate;
    if (path.dirname(dir) === dir) return null;
  }
}

/** The folder whose node_modules holds jsdom (the backend package). */
export function librariesRoot(): string {
  const jsdom = packageDir("jsdom", path.dirname(fileURLToPath(import.meta.url)));
  if (!jsdom) throw new Error("jsdom is not installed");
  return path.dirname(path.dirname(jsdom));
}

export type Mount = { source: string; target: string };

const cached = new Map<string, Mount[]>();

/** Read-only mounts of jsdom and its dependencies. */
export const jsdomMounts = (): Mount[] => packageMounts("jsdom");

/**
 * Read-only mounts of one installed package and its dependencies, and nothing else: the
 * sandbox image has no packages of its own, and it must not see the rest of the server's files.
 */
export function packageMounts(packageName: string): Mount[] {
  const known = cached.get(packageName);
  if (known) return known;
  const root = librariesRoot();
  const found = new Set<string>();
  const visit = (name: string, from: string) => {
    const dir = packageDir(name, from);
    if (!dir || found.has(dir)) return;
    found.add(dir);
    const manifest = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    for (const dependency of Object.keys(manifest.dependencies ?? {})) visit(dependency, dir);
  };
  visit(packageName, root);
  if (found.size === 0) throw new Error(`${packageName} is not installed`);
  const mounts = [...found].map((dir) => ({ source: dir, target: path.posix.join(SANDBOX_LIBRARIES, path.relative(root, dir).split(path.sep).join("/")) }));
  cached.set(packageName, mounts);
  return mounts;
}
