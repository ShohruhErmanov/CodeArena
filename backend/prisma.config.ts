import { defineConfig, env } from "prisma/config";

// Prisma 7 does not read .env by itself. Load it when present (never committed);
// CI and tests provide DATABASE_URL directly.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file: rely on the environment
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node dist/prisma/seed.js",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
