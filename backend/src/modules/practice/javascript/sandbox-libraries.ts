import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { writeLibraryPack } from "./library-pack.js";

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

/** The folders of one installed package and its dependencies, and the versions in them. */
function packageTree(packageName: string, root: string): Map<string, string> {
  const found = new Map<string, string>();
  const visit = (name: string, from: string) => {
    const dir = packageDir(name, from);
    if (!dir || found.has(dir)) return;
    const manifest = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as { version?: string; dependencies?: Record<string, string> };
    found.set(dir, manifest.version ?? "");
    for (const dependency of Object.keys(manifest.dependencies ?? {})) visit(dependency, dir);
  };
  visit(packageName, root);
  if (found.size === 0) throw new Error(`${packageName} is not installed`);
  return found;
}

let jsdomPack: Mount[] | undefined;

/**
 * jsdom and its dependencies as one read-only file (see library-pack.ts), which the harness opens with
 * `libraryRequire`. It is written on first use, and anew when a version changes.
 */
export function jsdomMounts(): Mount[] {
  if (jsdomPack) return jsdomPack;
  const root = librariesRoot();
  const tree = [...packageTree("jsdom", root)].sort(([a], [b]) => (a < b ? -1 : 1));
  const versions = createHash("sha256").update(JSON.stringify(tree.map(([dir, version]) => [path.relative(root, dir), version]))).digest("hex").slice(0, 16);
  const source = path.join(root, "node_modules", ".cache", "codearena-judge", `jsdom-${versions}.pack`);
  writeLibraryPack(source, root, tree.map(([dir]) => dir));
  return (jsdomPack = [{ source, target: `${SANDBOX_LIBRARIES}/libraries.pack` }]);
}

/**
 * Read-only mounts of one installed package and its dependencies, and nothing else: the
 * sandbox image has no packages of its own, and it must not see the rest of the server's files.
 */
export function packageMounts(packageName: string): Mount[] {
  const known = cached.get(packageName);
  if (known) return known;
  const root = librariesRoot();
  const mounts = [...packageTree(packageName, root).keys()].map((dir) => ({ source: dir, target: path.posix.join(SANDBOX_LIBRARIES, path.relative(root, dir).split(path.sep).join("/")) }));
  cached.set(packageName, mounts);
  return mounts;
}
