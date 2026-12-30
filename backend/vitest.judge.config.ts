import { defineConfig } from "vitest/config";

// The production sandbox (AWS Lambda): `npm run judge:check` in a container laid out like Lambda, `judge:check:aws` in AWS itself.
export default defineConfig({
  test: {
    include: ["test/judge/**/*.test.ts"],
    environment: "node",
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});
