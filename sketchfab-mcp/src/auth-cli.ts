#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hasLocalClient, resolveClient, saveClient } from "./local-client.js";
import { createServer } from "node:http";
import { loadConfig } from "./config.js";
import { authorizeUrl, newState, SketchfabAuth } from "./auth.js";

/**
 * npm --prefix sketchfab-mcp run auth -- setup   enter the application credentials privately on Windows
 * npm --prefix sketchfab-mcp run auth            sign in once (opens nothing by itself: open the printed link)
 * npm --prefix sketchfab-mcp run auth -- status  shows what is configured, without secrets
 * npm --prefix sketchfab-mcp run auth -- logout  deletes the stored tokens
 */
let config = loadConfig();
const auth = new SketchfabAuth(config);
const command = process.argv[2] ?? "login";

if (command === "status") {
  console.log(JSON.stringify(await auth.status(), null, 2));
  process.exit(0);
}
if (command === "logout") {
  await auth.logout();
  console.log("Stored Sketchfab tokens deleted.");
  process.exit(0);
}

if (command !== "login" && command !== "setup") {
  console.error("Expected setup, login, status or logout.");
  process.exit(1);
}
if (command === "setup" && !config.clientId && !config.clientSecret && !hasLocalClient(config)) {
  if (!config.clientFile || !process.stdin.isTTY || !process.stderr.isTTY) {
    console.error("Windows PowerShell terminalida ishga tushiring. Kalitlarni buyruq satriga yozmang.");
    process.exit(1);
  }
  // A terminal in raw mode prevents echo, and all readline redraws go to a discard stream.
  const input = createInterface({
    input: process.stdin, terminal: true, historySize: 0,
    output: new Writable({write(_chunk, _encoding, done) { done(); }}),
  });
  input.on("SIGINT", () => { input.close(); process.exit(130); });
  const ask = async (label: string) => {
    process.stderr.write(label + " (yashirin): ");
    const value = await input.question("");
    process.stderr.write("\n");
    return value.trim();
  };
  try {
    const clientId = await ask("Client ID");
    const clientSecret = await ask("Client Secret");
    saveClient(config, { clientId, clientSecret });
    console.error("Kalitlar Windows hisobingiz uchun shifrlanib saqlandi.");
  } catch {
    console.error("Kalitlarni saqlab bo‘lmadi. Kiritilgan qiymatlar va Windows profilingizni tekshiring.");
    process.exitCode = 1;
  } finally {
    input.close();
    process.stdin.pause();
  }
  if (process.exitCode) process.exit(1);
}
try {
  config = resolveClient(config);
} catch {
  console.error("Saqlangan kalitlarni o‘qib bo‘lmadi. Avvalgi Windows hisobidan foydalaning.");
  process.exit(1);
}
if (!config.clientId || !config.clientSecret) {
  console.error("Client ID va Client Secret kerak. Windows uchun: npm.cmd --prefix sketchfab-mcp run auth -- setup");
  process.exit(1);
}

const state = newState();
const url = authorizeUrl(config, state);
const timeout = setTimeout(() => {
  console.error("No answer from Sketchfab within 5 minutes; nothing was stored.");
  process.exit(1);
}, 5 * 60_000);

const server = createServer(async (req, res) => {
  const incoming = new URL(req.url ?? "/", `http://127.0.0.1:${config.redirectPort}`);
  if (incoming.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const finish = (status: number, text: string, code: number) => {
    res.writeHead(status, { "content-type": "text/plain; charset=utf-8" }).end(text);
    clearTimeout(timeout);
    server.close();
    process.exitCode = code;
  };
  if (incoming.searchParams.get("state") !== state) return finish(400, "State mismatch: the sign-in was not started here. Nothing was stored.", 1);
  const error = incoming.searchParams.get("error");
  if (error) return finish(400, "Authorization was not granted. Nothing was stored.", 1);
  const code = incoming.searchParams.get("code");
  if (!code) return finish(400, "No authorization code in the answer. Nothing was stored.", 1);
  try {
    await auth.exchangeCode(code);
    console.log("Authorized. Tokens stored outside the repository; they are refreshed automatically.");
    finish(200, "CodeArena is authorized for Sketchfab downloads. You can close this tab.", 0);
  } catch {
    console.error("Token exchange failed. Check OAuth configuration.");
    finish(500, "Token exchange failed. See the terminal.", 1);
  }
});

server.on("error", () => {
  clearTimeout(timeout);
  console.error("OAuth callback portini ochib bo‘lmadi. Portni tekshiring va qayta urinib ko‘ring.");
  process.exitCode = 1;
});
server.listen(config.redirectPort, "127.0.0.1", () => {
  console.log("Havolani shu kompyuter brauzerida oching, Sketchfab hisobingizga kiring va ruxsat bering. Havolani ulashmang.\n");
  console.log(url);
  console.log(`\nWaiting for the answer on http://127.0.0.1:${config.redirectPort}/callback …`);
});
