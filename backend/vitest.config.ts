import { defineConfig } from "vitest/config";

// Unit tests: pure domain logic, no database, no server.
export default defineConfig({
  test: {
    include: ["test/unit/**/*.test.ts"],
    environment: "node",
    // Many files start child processes of their own: with a worker for every core they starve each other and time out.
    maxWorkers: "25%",
  },
});
