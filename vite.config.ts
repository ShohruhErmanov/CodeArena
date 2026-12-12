import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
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
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
});
