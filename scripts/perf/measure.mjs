// Measures a built copy of the site in a fresh headless Chrome. See docs/performance/PERFORMANCE_REGRESSION_TESTS.md.
//   npx vite preview --port 4173            (in another terminal; the API is optional)
//   node scripts/perf/measure.mjs <startup|play|session|repeat> [--url=…] [--dist=dist] [--tier=high|medium|low]
//        [--runs=3] [--cpu=1] [--mbit=0] [--width=1920] [--height=1080] [--minutes=5] [--uncapped] [--profile] [--focus] [--out=file.json]
import { readFileSync, writeFileSync } from "node:fs";
import { launch, sleep } from "./browser.mjs";
import { summarize } from "./profile.mjs";

const [scenario = "startup", ...rest] = process.argv.slice(2);
const options = Object.fromEntries(rest.map((arg) => arg.replace(/^--/, "").split("=")).map(([key, value]) => [key, value ?? true]));
const { url = "http://localhost:4173", dist = "dist", tier = "high" } = options;
const width = Number(options.width ?? 1920);
const height = Number(options.height ?? 1080);
const probe = readFileSync(new URL("./probe.js", import.meta.url), "utf8");
const round = (n, digits = 1) => Number(n.toFixed(digits));

/** Auto quality starts from these hints, so they choose the profile without touching the app. */
const HINTS = {
  high: "",
  medium: "Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 4 });",
  low: "Object.defineProperty(window, 'innerWidth', { get: () => 767 });",
};

async function open({ profile = false } = {}) {
  const browser = await launch({ width, height, uncapped: Boolean(options.uncapped), gpu: options.gpu });
  const { send, on } = browser;
  const network = { requests: 0, bytes: 0, urls: new Map(), failed: [] };
  const messages = [];
  const names = new Map();
  on("Network.requestWillBeSent", ({ requestId, request }) => {
    names.set(requestId, request.url);
    if (!request.url.startsWith("http")) return;
    network.requests += 1;
    network.urls.set(request.url, (network.urls.get(request.url) ?? 0) + 1);
  });
  on("Network.loadingFinished", ({ encodedDataLength }) => (network.bytes += encodedDataLength));
  on("Network.loadingFailed", ({ requestId, errorText, canceled }) => !canceled && network.failed.push(`${errorText} ${names.get(requestId)}`));
  on("Runtime.exceptionThrown", ({ exceptionDetails: e }) => messages.push(`exception: ${e.exception?.description ?? e.text}`));
  on("Runtime.consoleAPICalled", ({ type, args }) => ["error", "warning"].includes(type) && messages.push(`${type}: ${args.map((a) => a.value ?? a.description).join(" ").slice(0, 300)}`));
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");
  await send("Performance.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: Number(options.dpr ?? 1), mobile: Boolean(options.mobile) });
  if (options.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  // Unfocused, Auto quality leaves the profile alone, so every run measures the same picture.
  await send("Emulation.setFocusEmulationEnabled", { enabled: Boolean(options.focus) });
  if (options.cpu) await send("Emulation.setCPUThrottlingRate", { rate: Number(options.cpu) });
  if (Number(options.mbit)) {
    const throughput = (Number(options.mbit) * 1e6) / 8;
    await send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: throughput, uploadThroughput: throughput });
  }
  await send("Page.addScriptToEvaluateOnNewDocument", { source: HINTS[tier] + probe });
  if (profile) {
    await send("Profiler.enable");
    await send("Profiler.setSamplingInterval", { interval: 500 });
    await send("Profiler.start");
  }
  await send("Page.navigate", { url: `${url}/?debug` });
  return { ...browser, network, messages };
}

const KEYS = { w: ["KeyW", 87], a: ["KeyA", 65], d: ["KeyD", 68], s: ["KeyS", 83], e: ["KeyE", 69], " ": ["Space", 32], Shift: ["ShiftLeft", 16], Escape: ["Escape", 27] };
const key = (page, type, name) => page.send("Input.dispatchKeyEvent", { type: type === "down" ? "rawKeyDown" : "keyUp", key: name, code: KEYS[name][0], windowsVirtualKeyCode: KEYS[name][1] });
const press = async (page, name, ms = 80) => {
  await key(page, "down", name);
  await sleep(ms);
  await key(page, "up", name);
};

/** From here the player really moves: hold W until the position changes. */
async function untilPlayable(page) {
  await page.until("window.__perf?.marks.cityVisible && !!window.__codearena", 45_000 * Number(options.cpu ?? 1));
  await page.evaluate("(() => { const c = window.__codearena.runtime.character; window.__from = [c.x, c.z]; })()");
  await key(page, "down", "w");
  const at = await page.until("(() => { const c = window.__codearena.runtime.character; return Math.hypot(c.x - __from[0], c.z - __from[1]) > 0.05 && performance.now(); })()");
  await key(page, "up", "w");
  return at;
}

function blocking(tasks, from = 0, to = Infinity) {
  const hit = tasks.filter(([at]) => at >= from && at < to);
  return {
    longTasks: hit.length,
    longest: Math.round(Math.max(0, ...hit.map(([, ms]) => ms))),
    blocked: Math.round(hit.reduce((sum, [, ms]) => sum + ms - 50, 0)),
  };
}

/** What the longest tasks were busy with (needs --profile --tasks=<how many>). */
async function explain(page, profile, tasks) {
  const { metrics } = await page.send("Performance.getMetrics");
  const now = await page.evaluate("performance.now()");
  const offset = metrics.find((m) => m.name === "Timestamp").value * 1e6 - now * 1000;
  for (const [at, ms] of [...tasks].sort((a, b) => b[1] - a[1]).slice(0, Number(options.tasks)).sort((a, b) => a[0] - b[0])) {
    const { self, total } = summarize(profile, dist, Number(options.top ?? 25), offset + at * 1000, offset + (at + ms) * 1000);
    const own = total.filter(([time, name]) => time > 8 && !/^~@react-three.fiber|^~scheduler|^~react-dom|^\(root/.test(name));
    console.log(`\n${Math.round(at)} + ${Math.round(ms)} ms\n  own: ${self.slice(0, 7).map((r) => r.join(" ")).join(" | ")}\n  ${own.map((r) => r.join(" ")).join("\n  ")}`);
  }
}

function frameStats(frames) {
  const times = frames.map(([, ms]) => ms).sort((a, b) => a - b);
  if (!times.length) return null;
  const sum = times.reduce((a, b) => a + b, 0);
  const at = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))];
  const slowest = times.slice(-Math.max(1, Math.ceil(times.length / 100)));
  return {
    fps: round((1000 * times.length) / sum),
    low1: round((1000 * slowest.length) / slowest.reduce((a, b) => a + b, 0)),
    p50: round(at(0.5)),
    p95: round(at(0.95)),
    p99: round(at(0.99)),
    worst: round(times.at(-1)),
    cpu: round(frames.map(([, , w]) => w.cpuMs).sort((a, b) => a - b)[Math.floor(frames.length / 2)], 2),
    over33: times.filter((t) => t > 34).length,
    over100: times.filter((t) => t > 100).length,
    draws: Math.round(frames.reduce((s, f) => s + f[2].draws, 0) / frames.length),
    spikes: [...frames]
      .filter(([at, ms]) => ms > 50 && at > ms)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([at, ms, w]) => `${Math.round(ms)}ms at ${Math.round(at - ms)} (${w.programs} programs ${Math.round(w.linkMs)}ms, ${w.textures} textures + ${round(w.bufferMB)}MB buffers ${Math.round(w.uploadMs)}ms)`),
  };
}

/** Frames between now and the end of `action`. */
async function record(page, action) {
  const from = await page.evaluate('(() => { __perf.frames = []; __perf.recording = true; performance.mark("codearena:record"); return performance.now(); })()');
  await action();
  const { frames, tasks } = await page.evaluate("(() => { __perf.recording = false; return { frames: __perf.frames, tasks: __perf.longTasks }; })()");
  // Times count from the start of the recording, like those of --trace.
  return { ...frameStats(frames.map(([at, ...rest]) => [at - from, ...rest])), ...blocking(tasks, from) };
}

async function memory(page) {
  await page.send("HeapProfiler.collectGarbage");
  const { metrics } = await page.send("Performance.getMetrics");
  const of = (name) => metrics.find((m) => m.name === name)?.value ?? 0;
  const live = await page.evaluate("({ ...__perf.live, all: performance.memory.usedJSHeapSize })");
  // allMB also counts array buffers (geometry, pictures), which the heap figure leaves out.
  return { heapMB: round(of("JSHeapUsedSize") / 1048576), allMB: round(live.all / 1048576), listeners: of("JSEventListeners"), nodes: of("Nodes"), buffers: live.buffers, textures: live.textures, programs: live.programs, contexts: live.contexts };
}

const place = (page, x, z, yaw = 0) =>
  page.evaluate(`(() => { const r = __codearena.runtime; Object.assign(r.character, { x: ${x}, z: ${z}, yaw: ${yaw}, y: 0 }); r.cameraYaw = ${yaw} + Math.PI; })()`);
/** The app's own fast travel, from the info panel. */
const travel = (page, index) =>
  page.evaluate(`(() => {
    const panel = document.querySelector("aside");
    const toggle = panel.querySelector("button[aria-expanded]");
    if (toggle.getAttribute("aria-expanded") === "false") toggle.click();
    panel.querySelectorAll("ul button")[${index}].click();
    toggle.getAttribute("aria-expanded") === "true" && toggle.click();
  })()`);

/** Opens the city map, does something with its controls and closes it. */
const inMap = async (page, action) => {
  await page.evaluate("document.querySelector('button[aria-haspopup=dialog]').click()");
  await page.until("!!document.querySelector('[role=dialog][aria-modal=true] select')");
  await page.evaluate(`(() => { const dialog = document.querySelector("[role=dialog][aria-modal=true]"); ${action}; })()`);
  await press(page, "Escape");
};

async function startup() {
  const runs = [];
  for (let i = 0; i < Number(options.runs ?? 3); i += 1) {
    const page = await open({ profile: Boolean(options.profile) });
    try {
      const playable = await untilPlayable(page);
      await sleep(Number(options.after ?? 5000)); // what still arrives after the loading screen counts too
      const { waited, marks, tasks, totals, app } = await page.evaluate(
        "({ waited: __perf.slowPrograms.map(([at, ms, ...what]) => [Math.round(at), Math.round(ms), ...what]), marks: __perf.marks, tasks: __perf.longTasks, totals: __perf.totals, app: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('codearena:')).map((m) => [m.name.slice(10), Math.round(m.startTime)]) })",
      );
      if (options.profile) {
        const { profile } = await page.send("Profiler.stop");
        if (options.tasks) await explain(page, profile, tasks);
        else {
          const { self, total } = summarize(profile, dist, Number(options.top ?? 40));
          console.log("self time, ms\n" + self.map((r) => r.join("\t")).join("\n"));
          console.log("\nwith callees, ms\n" + total.map((r) => r.join("\t")).join("\n"));
        }
      }
      const twice = [...page.network.urls].filter(([, n]) => n > 1).map(([u, n]) => `${n}× ${new URL(u).pathname}`);
      runs.push({
        firstPaint: Math.round(marks["first-contentful-paint"] ?? 0),
        firstUi: Math.round(marks.firstUi),
        canvas: Math.round(marks.canvas),
        firstDraw: Math.round(marks.firstDraw),
        cityVisible: Math.round(marks.cityVisible),
        playable: Math.round(playable),
        app: Object.fromEntries(app),
        ...blocking(tasks),
        tasks: tasks.filter(([, ms]) => ms > 100).map(([at, ms]) => `${Math.round(at)}+${Math.round(ms)}`).join(" "),
        afterOpen: blocking(tasks, marks.cityVisible),
        requests: page.network.requests,
        MB: round(page.network.bytes / 1048576, 2),
        programs: totals.programs,
        waited: waited.map(([at, ms, vertex]) => `${vertex.replace(/#define \S+ /, "")} ${at}+${ms}`),
        textures: totals.textures,
        twice,
        problems: [...page.network.failed, ...page.messages],
        gpu: await page.evaluate("(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })()"),
      });
      console.log(JSON.stringify(runs.at(-1)));
    } finally {
      await page.close();
    }
  }
  const median = (name) => runs.map((r) => r[name]).sort((a, b) => a - b)[Math.floor(runs.length / 2)];
  const result = Object.fromEntries(["firstPaint", "firstUi", "canvas", "firstDraw", "cityVisible", "playable", "longest", "blocked", "requests", "MB"].map((k) => [k, median(k)]));
  console.log("median", JSON.stringify(result));
  return { median: result, runs };
}

/** Beside the desk of developer-1 on the first floor of the headquarters (src/features/company-interiors/data). */
const OFFICE_FLOOR = { x: 55.5, y: 4.2, z: 57.7 };

const STEPS = {
  stand: async () => sleep(4000),
  look: async (page) => {
    for (let i = 0; i < 60; i += 1) {
      await page.evaluate("__codearena.runtime.cameraYaw += Math.PI / 30");
      await sleep(50);
    }
  },
  run: async (page) => {
    await key(page, "down", "Shift");
    await key(page, "down", "w");
    for (const turn of [0, 0.8, -0.8, 1.2]) {
      await page.evaluate(`__codearena.runtime.cameraYaw += ${turn}`);
      await sleep(1500);
      await press(page, " ");
    }
    await key(page, "up", "w");
    await key(page, "up", "Shift");
  },
  travel: async (page) => {
    for (const index of [1, 2, 3, 4, 5, 6, 0]) {
      await travel(page, index);
      await sleep(1500);
    }
  },
  // Beside the busy southern roundabout.
  junction: async (page) => {
    await place(page, 26, 176, 0);
    await sleep(6000);
  },
  // Through the door of two buildings and out again.
  enter: async (page) => {
    for (const [x, door] of [[58, 62.9], [-60, 70.25]]) {
      await place(page, x + 0.5, door + 3.5, Math.PI);
      await sleep(3000);
      await press(page, "e");
      await sleep(5000);
      await key(page, "down", "w");
      await sleep(900);
      await key(page, "up", "w");
      const inside = await page.evaluate("(() => { const c = __codearena.runtime.character; return [c.x, c.z]; })()");
      await sleep(800);
      await page.evaluate(`Object.assign(__codearena.runtime.character, { x: ${x - 0.6}, z: ${door - 1.6}, yaw: 0 })`);
      await sleep(600);
      await press(page, "e");
      await sleep(4500);
      const outside = await page.evaluate("__codearena.runtime.character.z");
      if (inside[1] > door || outside < door) console.log(`the door at ${x}, ${door} was not used: ${inside}, ${outside}`);
    }
  },
  // Three steps in this order: into the headquarters, a look around on two floors, out again.
  officeIn: async (page) => {
    await place(page, 58.5, 66.4, Math.PI);
    await sleep(3000);
    await press(page, "e");
    await sleep(5000);
  },
  office: async (page) => {
    // The hall behind the door, and the open floor of the developers (a colleague's place in the layout).
    for (const spot of [{}, OFFICE_FLOOR]) {
      await page.evaluate(`(Object.assign(__codearena.runtime.character, ${JSON.stringify({ ...spot, vx: 0, vy: 0, vz: 0 })}), 0)`);
      await sleep(1500);
      for (let i = 0; i < 40; i += 1) {
        await page.evaluate("__codearena.runtime.cameraYaw += Math.PI / 20");
        await sleep(100);
      }
      const { x, y, z } = await page.evaluate("(({ x, y, z }) => ({ x, y, z }))(__codearena.runtime.character)");
      if (z > 62.9) console.log(`not inside the headquarters: ${x}, ${y}, ${z}`);
      if (options.shots) writeFileSync(`${options.shots}/office-${Math.round(y)}.jpg`, Buffer.from((await page.send("Page.captureScreenshot", { format: "jpeg", quality: 70 })).data, "base64"));
    }
  },
  officeOut: async (page) => {
    await page.evaluate("Object.assign(__codearena.runtime.character, { x: 57.4, y: 0, z: 61.3, yaw: 0 })");
    await sleep(600);
    await press(page, "e");
    await sleep(4500);
    if ((await page.evaluate("__codearena.runtime.character.z")) < 62.9) console.log("still inside the headquarters");
  },
  // Into the starter home and out again.
  home: async (page) => {
    await place(page, -45.35, -203.4, 0);
    await sleep(3000);
    await press(page, "e");
    await sleep(6000);
    const inside = await page.evaluate("(() => { const c = __codearena.runtime.character; return [c.x, c.z]; })()");
    if (options.shots) writeFileSync(`${options.shots}/home.jpg`, Buffer.from((await page.send("Page.captureScreenshot", { format: "jpeg", quality: 70 })).data, "base64"));
    // The exit is 1.45 m behind the place where one comes in.
    await page.evaluate("(() => { const c = __codearena.runtime.character; c.z += 1.3; })()");
    await sleep(600);
    await press(page, "e");
    await sleep(4500);
    const outside = await page.evaluate("__codearena.runtime.character.z");
    if (inside[1] > -205 || outside < -205) console.log(`the home was not used: ${inside}, ${outside}`);
  },
  // Into the parked Tahoe and out again.
  seat: async (page) => {
    await place(page, -1.2, 46.3);
    await sleep(500);
    await press(page, "e");
    await sleep(8000);
    const seated = await page.evaluate("!!__codearena.runtime.vehiclePose");
    await press(page, "e");
    await sleep(7000);
    const out = await page.evaluate("!__codearena.runtime.vehiclePose");
    if (!seated || !out) console.log("the car was not entered and left", seated, out);
  },
  drive: async (page) => {
    // Beside the driver's door of the Tahoe.
    const [x, z] = JSON.parse(String(options.car ?? "[-1.2,46.3]"));
    await place(page, x, z);
    await sleep(500);
    await press(page, "e");
    await sleep(6000);
    await key(page, "down", "w");
    await sleep(3000);
    await key(page, "down", "a");
    await sleep(700);
    await key(page, "up", "a");
    await sleep(3000);
    await key(page, "up", "w");
    await key(page, "down", "s");
    await sleep(2500);
    await key(page, "up", "s");
    await press(page, "e");
    await sleep(3500);
  },
  // Day, golden hour, night and automatic again, from the city map.
  sky: async (page) => {
    for (let i = 0; i < 4; i += 1) {
      await inMap(page, "[...dialog.querySelectorAll('button[title]')].find((b) => b.closest('div').nextElementSibling?.matches('label')).click()");
      await sleep(3500);
      if (options.shots) writeFileSync(`${options.shots}/sky-${i}.jpg`, Buffer.from((await page.send("Page.captureScreenshot", { format: "jpeg", quality: 60 })).data, "base64"));
    }
  },
  // Every graphics profile by hand. Shadows go on or off with the canvas, so Low loads the scene again.
  quality: async (page) => {
    await page.evaluate("window.__canvas = document.querySelector('canvas'); 0");
    for (const tier of ["medium", "low", "high"]) {
      const from = await page.evaluate("performance.now()");
      await inMap(page, `(() => {
        const select = [...dialog.querySelectorAll("select")].find((s) => s.querySelector("option[value=medium]"));
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(select, "${tier}");
        select.dispatchEvent(new Event("change", { bubbles: true }));
      })()`);
      await sleep(9000);
      const shown = await page.evaluate("(document.querySelector('aside').innerText.match(/Graphics\\s+(\\w+)/) ?? [])[1] + ' ' + (window.__canvas === (window.__canvas = document.querySelector('canvas')) ? 'same canvas' : 'new canvas')");
      const { frames, tasks } = await page.evaluate("({ frames: __perf.frames, tasks: __perf.longTasks })");
      const later = frames.filter(([at]) => at > from);
      console.log(`  to ${tier} (shows ${shown})`, JSON.stringify({ worst: Math.round(Math.max(0, ...later.map(([, ms]) => ms))), ...blocking(tasks, from) }));
    }
  },
  // To both car dealerships: from afar, before the glass, and between the cars on show.
  dealer: async (page) => {
    for (const [name, spots] of [["bmw", [[42, 430, Math.PI], [42, 404, Math.PI], [42, 378, Math.PI]]], ["mercedes", [[415, -325, -Math.PI / 2], [398, -325, -Math.PI / 2], [373, -325, -Math.PI / 2]]]]) {
      for (const [i, [x, z, yaw]] of spots.entries()) {
        await place(page, x, z, yaw);
        await sleep(3000);
        if (options.shots) writeFileSync(`${options.shots}/${name}-${i}.jpg`, Buffer.from((await page.send("Page.captureScreenshot", { format: "jpeg", quality: 60 })).data, "base64"));
      }
    }
  },
  openWorld: async (page) => {
    for (const [x, z] of [[0, 220], [300, 0], [-300, 60], [0, -260]]) {
      await place(page, x, z);
      await sleep(1800);
    }
  },
};

/** The longest tasks of the graphics process: while it is busy no frame is shown, however idle the page is (--trace). */
function gpuTasks(events) {
  const named = (kind) => new Map(events.filter((e) => e.name === kind).map((e) => [kind === "process_name" ? e.pid : `${e.pid}:${e.tid}`, e.args.name]));
  const [processes, threads] = [named("process_name"), named("thread_name")];
  const gpu = events.filter((e) => e.ph === "X" && e.dur > 12_000 && processes.get(e.pid) === "GPU Process");
  const start = events.find((e) => e.name === "codearena:record")?.ts ?? 0;
  for (const e of gpu.sort((a, b) => a.ts - b.ts).slice(0, 120)) {
    console.log(`${Math.round((e.ts - start) / 1000)}\t+${Math.round(e.dur / 1000)} ms\t${threads.get(`${e.pid}:${e.tid}`)}\t${e.name}\t${JSON.stringify(e.args).slice(0, 160)}`);
  }
}

async function play() {
  const page = await open();
  try {
    await untilPlayable(page);
    await sleep(6000);
    const result = {};
    // The browser compiles shaders of its own the first time it paints the travel panel: "travel,travel" shows both rounds.
    for (const name of (options.steps ?? "stand,look,run,travel,junction,openWorld,enter,drive").split(",")) {
      const before = await page.evaluate("performance.now()");
      if (options.profile) {
        await page.send("Profiler.enable");
        await page.send("Profiler.setSamplingInterval", { interval: 500 });
        await page.send("Profiler.start");
      }
      const stopTrace = options.trace ? await page.trace() : null;
      result[name] = await record(page, () => STEPS[name](page));
      if (stopTrace) gpuTasks(await stopTrace());
      console.log(name, JSON.stringify(result[name]));
      const waited = await page.evaluate(`__perf.slowPrograms.filter(([at]) => at > ${before}).map(([at, ms, ...what]) => [Math.round(at - ${before}), Math.round(ms), ...what])`);
      if (waited.length) console.log("  waited for shaders", JSON.stringify(waited));
      if (options.profile) {
        const { profile } = await page.send("Profiler.stop");
        if (options.tasks) {
          await explain(page, profile, await page.evaluate(`__perf.longTasks.filter(([at]) => at > ${before})`));
          console.log("slow uploads", JSON.stringify(await page.evaluate(`__perf.slowUploads.filter(([at]) => at > ${before})`)), JSON.stringify(await page.evaluate("Object.entries(__perf.sizes).sort((a, b) => b[1] - a[1]).slice(0, 14)")));
          continue;
        }
        const { self, total } = summarize(profile, dist, Number(options.top ?? 25));
        console.log("self time, ms\n" + self.map((r) => r.join("\t")).join("\n"));
        console.log("\nwith callees, ms\n" + total.map((r) => r.join("\t")).join("\n"));
      }
      if (options.shots) {
        const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 70 });
        writeFileSync(`${options.shots}/${tier}-${name}.jpg`, Buffer.from(data, "base64"));
      }
    }
    result.memory = await memory(page);
    console.log("memory", JSON.stringify(result.memory));
    result.problems = [...page.network.failed, ...page.messages];
    if (result.problems.length) console.log("problems", result.problems.slice(0, 20));
    return result;
  } finally {
    await page.close();
  }
}

/** The same trip again and again: whatever still grows after the second round is a leak. */
async function repeat() {
  const page = await open();
  try {
    await untilPlayable(page);
    await sleep(5000);
    const rounds = [];
    for (let i = 0; i < Number(options.runs ?? 6); i += 1) {
      for (const name of (options.steps ?? "travel,openWorld").split(",")) await STEPS[name](page);
      await travel(page, 0);
      await sleep(3000);
      rounds.push(await memory(page));
      console.log(i + 1, JSON.stringify(rounds.at(-1)));
    }
    if (page.messages.length) console.log("problems", page.messages.slice(0, 20));
    return { rounds };
  } finally {
    await page.close();
  }
}

/** A long visit: runs around the city, one line a minute. */
async function session() {
  const page = await open();
  try {
    await untilPlayable(page);
    await sleep(5000);
    const minutes = [];
    for (let i = 0; i < Number(options.minutes ?? 5); i += 1) {
      const end = Date.now() + 60_000;
      const stats = await record(page, async () => {
        while (Date.now() < end) {
          await travel(page, (i + Math.floor((end - Date.now()) / 9000)) % 7);
          await sleep(1200);
          await STEPS.run(page);
        }
      });
      minutes.push({ ...stats, ...(await memory(page)) });
      console.log(i + 1, JSON.stringify(minutes.at(-1)));
    }
    if (page.messages.length) console.log("problems", page.messages.slice(0, 20));
    return { minutes };
  } finally {
    await page.close();
  }
}

const answer = await fetch(url).catch(() => null);
if (!answer?.ok) {
  console.error(`No site at ${url}: start it with "npx vite preview --port 4173" after "npm run build"`);
  process.exit(1);
}
const result = await { startup, play, repeat, session }[scenario]();
if (options.out) writeFileSync(options.out, JSON.stringify({ scenario, options, when: new Date().toISOString(), result }, null, 2));
process.exit(0);
