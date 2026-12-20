import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import path from "node:path";
import { Problem, requireSafe } from "./workspace.js";

export type Progress = (message: string, progress: number) => Promise<void>;
export type Job = { root: string; signal: AbortSignal; progress: Progress };

// Explicit environment. Do not inherit OAuth credentials, Git overrides, PYTHONPATH or NODE_OPTIONS.
export function childEnv() {
  const env: Record<string,string> = { GIT_TERMINAL_PROMPT: "0", GCM_INTERACTIVE: "Never", GIT_OPTIONAL_LOCKS: "0" };
  for (const k of ["PATH","SystemRoot","USERPROFILE","HOME","TEMP","TMP","APPDATA","LOCALAPPDATA","ProgramFiles","LANG","TMPDIR"]) {
    if (process.env[k]) env[k] = process.env[k];
  }
  return env;
}

export async function run(job: Job, file: string, args: string[], timeout = 15_000) {
  job.signal.throwIfAborted();
  const signal = AbortSignal.any([job.signal, AbortSignal.timeout(timeout)]);
  try {
    const { stdout } = await promisify(execFile)(file, args, {
      cwd: job.root, signal, env: childEnv(), windowsHide: true, maxBuffer: 4 * 1024 * 1024,
      encoding: "utf8", killSignal: "SIGKILL", shell: false,
    });
    return stdout.trimEnd();
  } catch {
    if (signal.aborted) throw signal.reason;
    throw new Problem("COMMAND_FAILED", "Local command failed. Check prerequisites and project permissions.");
  }
}

export function blenderPath() {
  const file = [process.env.BLENDER_PATH, "C:/Program Files/Blender Foundation/Blender 4.5/blender.exe",
    "/Applications/Blender.app/Contents/MacOS/Blender", "/usr/bin/blender"].find(p => p && path.isAbsolute(p) && existsSync(p));
  requireSafe(file, "NO_BLENDER", "Set BLENDER_PATH to Blender 4.5.");
  return file;
}

export async function blenderVersion(job: Job) {
  const file = blenderPath();
  const version = (await run(job, file, ["--version"])).match(/Blender 4\.5\.\d+( LTS)?/)?.[0];
  requireSafe(version, "BLENDER_VERSION", "This pipeline requires Blender 4.5.");
  return { file, version };
}
