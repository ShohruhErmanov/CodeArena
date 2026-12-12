import { defineConfig } from "vitest/config";

// Unit tests: pure domain logic, no database, no server.
export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    environment: "node",
  },
});
