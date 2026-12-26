import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Newer Node versions have their own `localStorage`, which is undefined without a file and hides the one of jsdom.
// Node 20 knows neither the storage nor the flag.
const WITHOUT_NODE_STORAGE = "--no-experimental-webstorage";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
  server: {
    // The NestJS API (backend/) runs on :3000; proxying keeps the session cookie same-origin.
    proxy: { "/api": { target: "http://127.0.0.1:3000", changeOrigin: false } },
  },
  preview: {
    proxy: { "/api": { target: "http://127.0.0.1:3000", changeOrigin: false } },
  },
  build: {
    target: "es2022",
    sourcemap: true,
    // The lazily loaded 3D chunk (three + fiber + drei + troika text) is ~1.26 MB minified (~355 kB gzip).
    // It never loads for the 2D map; warn only if it grows past this.
    chunkSizeWarningLimit: 1400,
  },
  test: {
    environment: "node",
    execArgv: process.allowedNodeEnvironmentFlags.has(WITHOUT_NODE_STORAGE) ? [WITHOUT_NODE_STORAGE] : [],
    include: ["src/**/*.test.ts", "src/**/*.test.tsx", "tests/**/*.test.ts"],
    // The first test of a file that needs the open world lays it out first: about five seconds on a busy computer.
    testTimeout: 20_000,
  },
});
