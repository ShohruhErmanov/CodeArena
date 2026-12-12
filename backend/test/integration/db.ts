import { execFileSync } from "node:child_process";
import pg from "pg";
import { BACKEND_ROOT, testDatabaseUrl } from "./server.js";

/** Direct SQL against the test database, for assertions the API deliberately does not expose. */
export async function sql<T extends Record<string, unknown>>(query: string, params: unknown[] = []): Promise<T[]> {
  const client = new pg.Client({ connectionString: testDatabaseUrl() });
  await client.connect();
  try {
    return (await client.query<T>(query, params)).rows;
  } finally {
    await client.end();
  }
}

/** Runs the operator CLI exactly as an administrator would. */
export function grantRole(email: string, role: string): string {
  return execFileSync(process.execPath, ["dist/scripts/grant-role.js", email, role], {
    cwd: BACKEND_ROOT,
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    encoding: "utf8",
  });
}
