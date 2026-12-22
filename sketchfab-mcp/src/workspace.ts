import { randomUUID } from "node:crypto";
import { appendFile, copyFile, lstat, mkdir, readFile, realpath, rename, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";

export const CACHE = ".cache/codearena-mcp";
export const PLACEMENTS = "src/features/world/config/external-placements.json";
export class Problem extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
export function requireSafe(ok: unknown, code: string, message: string): asserts ok {
  if (!ok) throw new Problem(code, message);
}

export async function projectRoot(value: string | undefined) {
  requireSafe(value && path.isAbsolute(value), "ROOT_REQUIRED", "Set CODEARENA_ROOT to the absolute CodeArena checkout.");
  const root = await realpath(value);
  for (const file of ["package.json", "src/three/loaders/external-assets.json", PLACEMENTS, "scripts/blender/import_external.py"]) {
    requireSafe((await lstat(await inside(root, file))).isFile(), "INVALID_ROOT", "Missing CodeArena project files.");
  }
  return root;
}

/** Never accept a filesystem path from a tool. Also check existing parents of new outputs. */
export async function inside(root: string, relative: string) {
  let current = root;
  for (const part of relative.split("/")) {
    requireSafe(/^[a-zA-Z0-9._-]+$/.test(part) && !part.endsWith(".") && !/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(part),
      "UNSAFE_PATH", "Invalid project path.");
    current = path.join(current, part);
    const stat = await lstat(current).catch((e) => {
      if (e.code !== "ENOENT") throw e;
      return null;
    });
    if (stat) requireSafe(!stat.isSymbolicLink() && (stat.isDirectory() || (stat.isFile() && stat.nlink === 1)),
      "UNSAFE_PATH", "Links and special files are not accepted.");
  }
  return current;
}

export async function directory(root: string, relative: string) {
  const dir = await inside(root, relative);
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function audit(root: string, operation: string, outcome: string) {
  await directory(root, CACHE);
  await appendFile(await inside(root, CACHE + "/audit.jsonl"),
    JSON.stringify({ time: new Date().toISOString(), operation, outcome }) + "\n", { mode: 0o600 });
}

/** Single writer across CLI and multiple desktop processes. Retain the lease as the job receipt. */
export async function exclusive<T>(root: string, operation: string, work: () => Promise<T>): Promise<T> {
  const dir = await directory(root, CACHE + "/receipts");
  const lease = await inside(root, CACHE + "/active.json");
  const id = randomUUID();
  try {
    await writeFile(lease, JSON.stringify({ id, operation, pid: process.pid, started: Date.now() }), { flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new Problem("BUSY", "A writer is active. Inspect the local job receipt before retrying.");
    throw e;
  }
  try { return await work(); }
  finally { await rename(lease, path.join(dir, id + ".json")); }
}

/** Recoverable two-file publish. Refuse stale reads and preserve even partially staged changes. */
export async function publish(root: string, changes: { file: string; previous: string; next: unknown }[]) {
  const dir = await directory(root, CACHE + "/backups/" + randomUUID());
  const staged = [];
  for (const change of changes) {
    const file = await inside(root, change.file);
    const backup = path.join(dir, path.basename(file));
    await copyFile(file, backup, constants.COPYFILE_EXCL);
    requireSafe(await readFile(backup, "utf8") === change.previous, "STALE", "The asset manifest changed. Inspect and retry.");
    const temp = backup + ".next";
    await writeFile(temp, JSON.stringify(change.next, null, 2) + "\n", { flag: "wx" });
    staged.push({ file, backup, temp, previous: change.previous });
  }
  const applied = [];
  try {
    for (const item of staged) {
      requireSafe(await readFile(item.file,"utf8") === item.previous, "STALE", "Concurrent manifest edit.");
      await rename(item.temp, item.file);
      applied.push(item);
    }
  } catch (error) {
    for (const item of applied.reverse()) {
      await rename(item.file, item.backup + ".interrupted");
      await copyFile(item.backup, item.file, constants.COPYFILE_EXCL);
    }
    throw error;
  }
}
