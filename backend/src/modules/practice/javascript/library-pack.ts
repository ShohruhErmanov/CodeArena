import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Files a program can load. Types, source maps and documentation stay out. */
const PACKED = /(?<!\.d)\.(?:js|cjs|mjs|json|css)$/;

function filesOf(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules") return []; // nested packages are listed on their own
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return filesOf(file);
    return PACKED.test(entry.name) ? [file] : [];
  });
}

/**
 * Writes the files of installed packages into one file, unchanged. Opening a file in a folder that is mounted from
 * Windows costs about 35 ms in the sandbox, and jsdom opens over 900: half a minute. One big file costs 0.1 s.
 *
 * Format: the length of the index (4 bytes), the index as JSON (path below `root` → [offset, length]), the contents.
 */
export function writeLibraryPack(target: string, root: string, packages: readonly string[]): void {
  if (existsSync(target)) return;
  const index: Record<string, [number, number]> = {};
  const contents: Buffer[] = [];
  let offset = 0;
  for (const file of packages.flatMap(filesOf).sort()) {
    const content = readFileSync(file);
    index[path.relative(root, file).split(path.sep).join("/")] = [offset, content.length];
    contents.push(content);
    offset += content.length;
  }
  const head = Buffer.from(JSON.stringify(index));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(head.length);
  mkdirSync(path.dirname(target), { recursive: true });
  // Renamed when complete, so that nobody ever mounts half a pack.
  const partial = `${target}.${process.pid}`;
  writeFileSync(partial, Buffer.concat([length, head, ...contents]));
  renameSync(partial, target);
}

/**
 * Harness code that defines `libraryRequire(root)`: a `require` for the packages below `root`. If there is a pack
 * (`root/libraries.pack`), modules come from it as if its files lay in `root`; Node's own rules for finding a module
 * are repeated here, because Node would look for the files on the disk. Without a pack it is Node's plain `require`.
 */
export const LIBRARY_LOADER_SOURCE = String.raw`
const { libraryRequire } = await (async () => {
  const { default: fs } = await import("node:fs");
  const { default: module } = await import("node:module");
  const { posix } = await import("node:path");
  const { fileURLToPath, pathToFileURL } = await import("node:url");

  const usePack = (root) => {
    const pack = fs.openSync(root + "/libraries.pack", "r");
    const readAt = (position, length) => {
      const buffer = Buffer.allocUnsafe(length);
      for (let done = 0; done < length; ) {
        const count = fs.readSync(pack, buffer, done, length - done, position + done);
        if (count === 0) throw new Error("The library pack is cut short");
        done += count;
      }
      return buffer;
    };
    const headLength = readAt(0, 4).readUInt32LE(0);
    const index = new Map(Object.entries(JSON.parse(readAt(4, headLength).toString("utf8"))));
    const inside = (file) => file.startsWith(root + "/");
    const has = (file) => index.has(file.slice(root.length + 1));
    const read = (file) => {
      const [offset, length] = index.get(file.slice(root.length + 1));
      return readAt(4 + headLength + offset, length);
    };
    const manifests = new Map();
    const manifest = (dir) => {
      if (!manifests.has(dir)) manifests.set(dir, has(dir + "/package.json") ? JSON.parse(read(dir + "/package.json").toString("utf8")) : null);
      return manifests.get(dir);
    };
    /** The nearest folder with a package.json. */
    const packageOf = (file) => {
      let dir = posix.dirname(file);
      while (inside(dir) && !manifest(dir)) dir = posix.dirname(dir);
      return dir;
    };
    const asFile = (file) => [file, file + ".js", file + ".json", file + ".cjs"].find(has);
    /** A file, or a folder's main file. A slash at the end ("punycode/") asks for the folder. */
    const asPath = (wanted) => {
      const file = wanted.replace(/\/+$/, "");
      const main = manifest(file)?.main;
      return (file === wanted ? asFile(file) : undefined) ?? (main ? asFile(posix.join(file, main)) ?? asFile(posix.join(file, main, "index")) : undefined) ?? asFile(file + "/index");
    };
    /** The target of an "exports" or "imports" entry under the given conditions. */
    const pick = (entry, conditions, star) => {
      if (typeof entry === "string") return star === undefined ? entry : entry.replaceAll("*", star);
      if (Array.isArray(entry)) return entry.map((e) => pick(e, conditions, star)).find(Boolean);
      for (const [condition, next] of Object.entries(entry ?? {})) {
        const found = condition === "default" || conditions.includes(condition) ? pick(next, conditions, star) : undefined;
        if (found) return found;
      }
      return undefined;
    };
    const mapped = (map, name, conditions) => {
      if (Object.hasOwn(map, name)) return pick(map[name], conditions);
      const patterns = Object.keys(map).filter((key) => key.includes("*")).sort((a, b) => b.indexOf("*") - a.indexOf("*"));
      for (const key of patterns) {
        const [start, end] = key.split("*");
        if (name.length >= key.length && name.startsWith(start) && name.endsWith(end)) return pick(map[key], conditions, name.slice(start.length, name.length - end.length));
      }
      return undefined;
    };
    const find = (specifier, parent, conditions) => {
      if (specifier.startsWith("file:")) return asPath(fileURLToPath(specifier));
      if (specifier.startsWith("/")) return asPath(specifier);
      if (/^\.\.?(\/|$)/.test(specifier)) return asPath(posix.join(posix.dirname(parent), specifier));
      if (specifier.startsWith("#")) {
        const dir = packageOf(parent);
        const target = mapped(manifest(dir)?.imports ?? {}, specifier, conditions);
        return target?.startsWith("./") ? asPath(posix.join(dir, target)) : target && find(target, parent, conditions);
      }
      const [, name, rest] = /^((?:@[^/]+\/)?[^/]+)(.*)$/.exec(specifier);
      for (let dir = posix.dirname(parent); ; dir = posix.dirname(dir)) {
        const home = posix.join(dir, "node_modules", name);
        const about = manifest(home);
        if (about) {
          if (about.exports === undefined || about.exports === null) return asPath(home + rest);
          const map = typeof about.exports === "string" || Array.isArray(about.exports) || !Object.keys(about.exports)[0]?.startsWith(".") ? { ".": about.exports } : about.exports;
          const target = mapped(map, "." + rest, conditions);
          return target && asPath(posix.join(home, target));
        }
        if (!inside(dir)) return undefined;
      }
    };
    const formatOf = (file) => {
      if (file.endsWith(".json")) return "json";
      if (file.endsWith(".mjs")) return "module";
      return !file.endsWith(".cjs") && manifest(packageOf(file))?.type === "module" ? "module" : "commonjs";
    };
    const pathOf = (url) => (url?.startsWith("file:") ? fileURLToPath(url) : url);
    module.registerHooks({
      resolve(specifier, context, next) {
        const parent = pathOf(context.parentURL);
        if (module.isBuiltin(specifier) || !parent || !inside(parent)) return next(specifier, context);
        const file = find(specifier, parent, context.conditions);
        if (!file) return next(specifier, context);
        return { url: pathToFileURL(file).href, format: formatOf(file), shortCircuit: true };
      },
      load(url, context, next) {
        const file = pathOf(url);
        if (!file || !inside(file) || !has(file)) return next(url, context);
        return { format: formatOf(file), source: read(file), shortCircuit: true };
      },
    });
    // Two questions do not reach the hook above: require.resolve(), and a CommonJS file that an ES module imports, which is
    // asked for again by its full path.
    const plainResolve = module._resolveFilename;
    module._resolveFilename = (request, parent, ...rest) => {
      const from = parent?.filename ?? "";
      const ours = !module.isBuiltin(request) && (inside(request) || inside(from));
      return (ours ? find(request, from, ["node", "require", "module-sync"]) : undefined) ?? plainResolve(request, parent, ...rest);
    };
    // Such a file is read with fs, and jsdom reads its default style sheet itself.
    const plainRead = fs.readFileSync;
    fs.readFileSync = (file, options) => {
      if (typeof file !== "string" || !inside(file) || !has(file)) return plainRead(file, options);
      const content = read(file);
      const encoding = typeof options === "string" ? options : options?.encoding;
      return encoding ? content.toString(encoding) : content;
    };
  };
  const libraryRequire = (root) => {
    if (fs.existsSync(root + "/libraries.pack")) usePack(root);
    return module.createRequire(root + "/");
  };
  return { libraryRequire };
})();
`;
