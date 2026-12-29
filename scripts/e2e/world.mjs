// The built site and the built API side by side, against the test database: what a player's browser meets.
//   Site: `vite preview` of dist/. API: backend/dist/, started as in the integration tests (never against another database than codearena_test).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { createServer, preview } from "vite";

const root = path.resolve(import.meta.dirname, "../..");
export const SITE = 4180;
export const API = 3905;

export async function startWorld() {
  // Vite reads the TypeScript of the tests' helpers and reference solutions; nothing of this server is listened to.
  const reader = await createServer({ root, configFile: path.join(root, "vite.config.ts"), cacheDir: ".cache/vite-e2e", logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, appType: "custom" });
  const read = (file) => reader.ssrLoadModule(`/backend/${file}`);
  const readSite = (file) => reader.ssrLoadModule(`/src/${file}`);
  const { startServer, testDatabaseUrl, BACKEND_ROOT } = await read("test/integration/server.ts");
  const env = { ...process.env, DATABASE_URL: testDatabaseUrl() };
  execFileSync(process.execPath, [path.join(BACKEND_ROOT, "node_modules/prisma/build/index.js"), "migrate", "deploy"], { cwd: BACKEND_ROOT, env, stdio: "pipe" });
  execFileSync(process.execPath, ["dist/prisma/seed.js"], { cwd: BACKEND_ROOT, env, stdio: "pipe" });
  const { sql } = await read("test/integration/db.ts");
  const api = await startServer(API);
  const site = await preview({ root, logLevel: "error", preview: { host: "127.0.0.1", port: SITE, strictPort: true, proxy: { "/api": { target: `http://127.0.0.1:${API}`, changeOrigin: false } } } });
  return {
    url: `http://127.0.0.1:${SITE}`,
    read,
    readSite,
    sql,
    async stop() {
      await site.close();
      await api.stop();
      await reader.close();
    },
  };
}
