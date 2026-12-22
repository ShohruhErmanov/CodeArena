import { existsSync, readFileSync, realpathSync, lstatSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Licence slugs that can ever be allowed. Everything else (NC, ND, store licences) is rejected outright. */
export const PERMISSIBLE_LICENSES = ["cc0", "by", "by-sa"] as const;
export type PermissibleLicense = (typeof PERMISSIBLE_LICENSES)[number];

export interface Config {
  clientId: string | null;
  clientSecret: string | null;
  redirectPort: number;
  apiToken: string | null;
  tokenFile: string;
  clientFile?: string;
  allowedLicenses: readonly PermissibleLicense[];
  repoRoot: string;
}

/** Reads `KEY=value` lines from a .env file next to the package, without overriding real environment variables. */
function loadDotEnv(file: string, env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  if (!existsSync(file)) return env;
  const merged = { ...env };
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match || line.trimStart().startsWith("#")) continue;
    const [, key, value] = match;
    if (key && merged[key] === undefined) merged[key] = value?.replace(/^["']|["']$/g, "");
  }
  return merged;
}

const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const merged = loadDotEnv(path.join(PACKAGE_ROOT, ".env"), env);
  const blank = (v: string | undefined) => (v && v.trim() ? v.trim() : null);
  const requested = (blank(merged.SKETCHFAB_ALLOWED_LICENSES) ?? "cc0,by").split(",").map((s) => s.trim().toLowerCase());
  const allowedLicenses = requested.filter((s): s is PermissibleLicense => (PERMISSIBLE_LICENSES as readonly string[]).includes(s));
  const port = Number(blank(merged.SKETCHFAB_REDIRECT_PORT) ?? 53682);
  const repoRoot = path.resolve(blank(merged.CODEARENA_ROOT) ?? path.join(PACKAGE_ROOT, ".."));
  const tokenFile = blank(merged.SKETCHFAB_TOKEN_FILE) ?? path.join(homedir(), ".codearena", "sketchfab-oauth.json");
  const clientFile = process.platform === "win32" ? path.join(homedir(), ".codearena", "sketchfab-client.dpapi") : undefined;
  for (const file of [tokenFile, clientFile]) {
    if (!file) continue;
    if (!path.isAbsolute(file)) throw new Error("Use an absolute storage path outside CodeArena.");
    let parent = path.dirname(file);
    while (!existsSync(parent)) {
      if (parent === path.dirname(parent)) throw new Error("Invalid credentials directory.");
      parent = path.dirname(parent);
    }
    const target = path.resolve(realpathSync(parent), path.relative(parent, file));
    for (const root of [repoRoot, path.resolve(PACKAGE_ROOT, "..")]) {
      const relative = path.relative(existsSync(root) ? realpathSync(root) : root, target);
      if (!relative.startsWith(".." + path.sep) && !path.isAbsolute(relative)) throw new Error("Credential storage must be outside CodeArena.");
    }
    const info = lstatSync(file, { throwIfNoEntry: false });
    if (info && (!info.isFile() || info.nlink !== 1)) throw new Error("Unsafe credentials path.");
  }
  if (clientFile && path.resolve(tokenFile).toLowerCase() === clientFile.toLowerCase()) {
    throw new Error("Separate the OAuth token and client files.");
  }
  return {
    clientId: blank(merged.SKETCHFAB_CLIENT_ID),
    clientSecret: blank(merged.SKETCHFAB_CLIENT_SECRET),
    redirectPort: Number.isInteger(port) && port > 1023 && port < 65536 ? port : 53682,
    apiToken: blank(merged.SKETCHFAB_API_TOKEN),
    tokenFile,
    clientFile,
    allowedLicenses: allowedLicenses.length > 0 ? allowedLicenses : ["cc0", "by"],
    repoRoot,
  };
}
