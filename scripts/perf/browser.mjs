// A fresh Chrome driven over the DevTools protocol, without extra packages (needs Node 22+, which has WebSocket).
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Starts a browser with an empty profile: nothing cached, nothing stored, no extensions. */
export async function launch({ width = 1920, height = 1080, uncapped = false, gpu = "high" } = {}) {
  const chrome = CANDIDATES.find((file) => file && existsSync(file));
  if (!chrome) throw new Error("No Chrome or Edge found; set CHROME_PATH");
  const profile = mkdtempSync(path.join(tmpdir(), "codearena-perf-"));
  const child = spawn(
    chrome,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--enable-precise-memory-info",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      gpu === "high" ? "--force_high_performance_gpu" : "--force_low_power_gpu",
      ...(uncapped ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : []),
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  const endpoint = await new Promise((resolve, reject) => {
    let text = "";
    const timer = setTimeout(() => reject(new Error(`Chrome did not start: ${text}`)), 20_000);
    child.stderr.on("data", (chunk) => {
      text += chunk;
      const found = /DevTools listening on (ws:\S+)/.exec(text);
      if (!found) return;
      clearTimeout(timer);
      resolve(found[1]);
    });
  });
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("DevTools connection failed"));
  });
  let id = 0;
  const waiting = new Map();
  const listeners = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject, method } = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) reject(new Error(`${method}: ${message.error.message}`));
      else resolve(message.result);
      return;
    }
    for (const listener of listeners.get(message.method) ?? []) listener(message.params);
  };
  const raw = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      id += 1;
      waiting.set(id, { resolve, reject, method });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetId } = await raw("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => raw(method, params, sessionId);
  const on = (method, listener) => listeners.set(method, [...(listeners.get(method) ?? []), listener]);

  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const until = async (expression, timeout = 60_000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const value = await evaluate(expression);
      if (value) return value;
      await sleep(50);
    }
    throw new Error(`Timed out waiting for: ${expression}`);
  };
  /** Records what all of Chrome's processes do; the returned function stops it and gives the events. */
  const trace = async () => {
    const events = [];
    listeners.set("Tracing.dataCollected", [({ value }) => events.push(...value)]);
    const complete = new Promise((done) => listeners.set("Tracing.tracingComplete", [done]));
    await raw("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["toplevel", "gpu", "blink.user_timing", "devtools.timeline", "disabled-by-default-gpu.service", "gpu.angle", "disabled-by-default-gpu.dawn"] } });
    return async () => {
      await raw("Tracing.end");
      await complete;
      return events;
    };
  };
  const close = async () => {
    const gone = new Promise((done) => child.once("exit", done));
    await raw("Browser.close").catch(() => {});
    await Promise.race([gone, sleep(4000)]);
    if (child.exitCode === null) child.kill();
    socket.close();
    await sleep(300);
    // Its own temporary profile, made above.
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  };
  return { send, on, evaluate, until, trace, close };
}
