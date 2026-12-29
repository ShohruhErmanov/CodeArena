import { spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import path from "node:path";

export const BACKEND_ROOT = path.resolve(import.meta.dirname, "../..");

/** Reads TEST_DATABASE_URL from backend/.env (or the environment) without printing it. */
export function testDatabaseUrl(): string {
  if (!process.env.TEST_DATABASE_URL) {
    try {
      process.loadEnvFile(path.join(BACKEND_ROOT, ".env"));
    } catch {
      // fall through
    }
  }
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is not set (backend/.env or environment)");
  if (!/codearena_test/.test(url)) throw new Error("Refusing to run integration tests against a database not named codearena_test");
  return url;
}

export interface RunningServer {
  baseUrl: string;
  stop: () => Promise<void>;
}

/** Starts the compiled API (dist/) against the test database on its own port. */
export async function startServer(port: number, extraEnv: Record<string, string> = {}): Promise<RunningServer> {
  const child: ChildProcess = spawn(process.execPath, ["dist/src/main.js"], {
    cwd: BACKEND_ROOT,
    env: {
      PATH: process.env.PATH ?? "",
      SYSTEMROOT: process.env.SYSTEMROOT ?? "",
      // The Docker CLI (practical-assessment sandbox) locates Docker Desktop through the user profile.
      ...Object.fromEntries(
        ["USERPROFILE", "HOMEDRIVE", "HOMEPATH", "HOME", "APPDATA", "LOCALAPPDATA", "ProgramData", "ProgramFiles", "DOCKER_HOST", "DOCKER_CONTEXT"]
          .filter((key) => process.env[key])
          .map((key) => [key, process.env[key] as string]),
      ),
      NODE_ENV: "test",
      PORT: String(port),
      DATABASE_URL: testDatabaseUrl(),
      JWT_SECRET: randomBytes(48).toString("base64url"),
      AUTH_RATE_LIMIT: "1000",
      ASSESSMENT_RATE_LIMIT: "1000",
      VERIFICATION_RATE_LIMIT: "1000",
      REVIEW_RATE_LIMIT: "1000",
      PROMOTION_RATE_LIMIT: "1000",
      PROJECT_RATE_LIMIT: "1000",
      PROJECT_REVIEW_RATE_LIMIT: "1000",
      PORTFOLIO_RATE_LIMIT: "1000",
      PRACTICE_RATE_LIMIT: "1000",
      RECRUITMENT_RATE_LIMIT: "1000",
      EMPLOYMENT_RATE_LIMIT: "1000",
      WORK_RATE_LIMIT: "1000",
      VEHICLE_RATE_LIMIT: "1000",
      ECONOMY_RATE_LIMIT: "1000",
      JOB_RATE_LIMIT: "1000",
      TUTORIAL_RATE_LIMIT: "1000",
      ONBOARDING_RATE_LIMIT: "1000",
      CODE_RUNNER: "docker",
      ...(process.env.CODE_RUNNER_IMAGE ? { CODE_RUNNER_IMAGE: process.env.CODE_RUNNER_IMAGE } : {}),
      ...extraEnv,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout?.on("data", (chunk: Buffer) => (output += chunk.toString()));
  child.stderr?.on("data", (chunk: Buffer) => (output += chunk.toString()));

  const baseUrl = `http://127.0.0.1:${port}/api`;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`API exited during start-up:\n${output.slice(-2000)}`);
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) break;
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (Date.now() >= deadline) {
    // Left running, it would answer for the next test that uses this port.
    child.kill();
    throw new Error(`API did not become healthy:\n${output.slice(-2000)}`);
  }

  return {
    baseUrl,
    stop: () =>
      new Promise<void>((resolve) => {
        if (child.exitCode !== null) return resolve();
        child.once("exit", () => resolve());
        child.kill();
      }),
  };
}
