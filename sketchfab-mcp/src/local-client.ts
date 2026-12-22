import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { Config } from "./config.js";
import { childEnv } from "./job.js";

const field = z.string().trim().min(1).max(2048).regex(/^\S+$/);
const client = z.object({ clientId: field, clientSecret: field }).strict();
type Client = z.infer<typeof client>;

// DPAPI under the signed-in Windows account. Only a fixed program goes on the command line.
// Data travels through private pipes. Never include the process result in errors.
function transform(operation: "Protect" | "Unprotect", input: Buffer): Buffer {
  if (process.platform !== "win32" || !process.env.SystemRoot) throw new Error("Windows required.");
  const executable = path.join(process.env.SystemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe");
  const script = [
    "$ErrorActionPreference='Stop'",
    "Add-Type -AssemblyName System.Security",
    "$data=[Convert]::FromBase64String([Console]::In.ReadToEnd())",
    "$out=[System.Security.Cryptography.ProtectedData]::" + operation +
      "($data,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)",
    "[Console]::Out.Write([Convert]::ToBase64String($out))",
  ].join(";");
  const result = spawnSync(executable, ["-NoLogo","-NoProfile","-NonInteractive","-Command",script], {
    input: input.toString("base64"), env: childEnv(), windowsHide: true, timeout: 15000, maxBuffer: 65536,
  });
  if (result.status !== 0 || !result.stdout?.length) throw new Error("Windows credential protection failed.");
  return Buffer.from(result.stdout.toString("ascii"), "base64");
}

export function hasLocalClient(config: Config): boolean {
  return !!config.clientFile && existsSync(config.clientFile);
}

export function saveClient(config: Config, credentials: Client): void {
  if (!config.clientFile || config.clientId || config.clientSecret || hasLocalClient(config)) {
    throw new Error("Refusing to replace an OAuth application.");
  }
  const parsed = client.safeParse(credentials);
  if (!parsed.success) throw new Error("Invalid OAuth application fields.");
  const encrypted = transform("Protect", Buffer.from(JSON.stringify(parsed.data)));
  mkdirSync(path.dirname(config.clientFile), { recursive: true });
  writeFileSync(config.clientFile, encrypted, { flag: "wx", mode: 0o600 });
}

export function resolveClient(config: Config): Config {
  if (config.clientId || config.clientSecret || !config.clientFile || !hasLocalClient(config)) return config;
  const info = lstatSync(config.clientFile);
  if (!info.isFile() || info.nlink !== 1 || info.size > 32768) throw new Error("Invalid credentials file.");
  const decrypted = transform("Unprotect", readFileSync(config.clientFile));
  try {
    const parsed = client.parse(JSON.parse(decrypted.toString("utf8")));
    return { ...config, ...parsed };
  } catch {
    throw new Error("Unreadable OAuth application.");
  } finally {
    decrypted.fill(0);
  }
}
