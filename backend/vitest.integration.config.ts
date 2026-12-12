import { defineConfig } from "vitest/config";

// Integration tests: real HTTP against the built server (dist/) and a real PostgreSQL
// test database (TEST_DATABASE_URL). Files run one after another against one server.
export default defineConfig({
  test: {
    include: ["test/integration/**/*.test.ts"],
    environment: "node",
    globalSetup: ["test/integration/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
