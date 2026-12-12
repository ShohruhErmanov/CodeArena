import { execFileSync } from "node:child_process";
import path from "node:path";
import type { TestProject } from "vitest/node";
import { BACKEND_ROOT, startServer, testDatabaseUrl, type RunningServer } from "./server.js";

let server: RunningServer | undefined;

declare module "vitest" {
  export interface ProvidedContext {
    baseUrl: string;
  }
}

/**
 * Brings the dedicated test database to the latest migration and reference data,
 * then starts one API server for all integration files. The test database is never
 * reset or truncated: tests create uniquely named accounts instead.
 */
export async function setup(project: TestProject): Promise<void> {
  const env = { ...process.env, DATABASE_URL: testDatabaseUrl() };
  const prismaCli = path.join(BACKEND_ROOT, "node_modules", "prisma", "build", "index.js");
  execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], { cwd: BACKEND_ROOT, env, stdio: "pipe" });
  execFileSync(process.execPath, ["dist/prisma/seed.js"], { cwd: BACKEND_ROOT, env, stdio: "pipe" });
  server = await startServer(3901);
  project.provide("baseUrl", server.baseUrl);
}

export async function teardown(): Promise<void> {
  await server?.stop();
}
