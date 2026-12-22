import { defineConfig } from "vitest/config";

// Own config: without it Vitest would pick up the app's vite.config.ts from the parent folder.
export default defineConfig({
  test: { root: import.meta.dirname, include: ["test/**/*.test.ts"], environment: "node" },
});
