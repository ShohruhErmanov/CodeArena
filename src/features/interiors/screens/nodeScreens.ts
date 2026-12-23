import { arrow, box, chart, code, fill, inTile, mono, sans, text, type CodeTheme, type Ctx, type Tile } from "./canvas";

export const NODE_TILES: Readonly<Record<string, Tile>> = {
  dashboard: { x: 0, y: 0, w: 1024, h: 576 },
  architecture: { x: 1024, y: 0, w: 1024, h: 576 },
  "event-loop": { x: 0, y: 576, w: 1024, h: 576 },
  "code-server": { x: 1024, y: 576, w: 512, h: 288 },
  "code-stream": { x: 1536, y: 576, w: 512, h: 288 },
  "code-cluster": { x: 1024, y: 864, w: 512, h: 288 },
  terminal: { x: 1536, y: 864, w: 512, h: 288 },
  metrics: { x: 0, y: 1152, w: 512, h: 288 },
  rack: { x: 512, y: 1152, w: 320, h: 860 },
};

const GREEN = "#7fe05a";
const THEME: CodeTheme = { background: "#0f1612", bar: "#1a241d", text: "#d5e2d6", keyword: "#8be068", string: "#e8c77a", comment: "#5f7565", call: "#7cc7e8", gutter: "#46574a" };
const LOAD = [0.3, 0.42, 0.38, 0.55, 0.5, 0.63, 0.58, 0.72, 0.6, 0.66, 0.52, 0.7, 0.81, 0.68, 0.74, 0.6];
const LAG = [0.2, 0.24, 0.18, 0.3, 0.22, 0.26, 0.44, 0.28, 0.24, 0.2, 0.3, 0.27, 0.21, 0.25];

function dashboard(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#0d1410", w, h);
  text(ctx, "PRODUCTION · node-api", 36, 58, "#e6f3e4", sans(34));
  text(ctx, "all systems healthy", w - 36, 56, GREEN, sans(24), "right");
  const cards: [string, string][] = [["requests / s", "12 480"], ["event loop lag", "3.1 ms"], ["heap used", "218 MB"], ["uptime", "41 d"]];
  cards.forEach(([label, value], i) => {
    const x = 36 + i * 242;
    box(ctx, x, 88, 226, 108, { fill: "#16211a", radius: 12 });
    text(ctx, value, x + 18, 142, "#f0faee", sans(40));
    text(ctx, label, x + 18, 176, "#8aa58e", sans(20, 500));
  });
  box(ctx, 36, 220, 614, 320, { fill: "#16211a", radius: 12 });
  text(ctx, "Throughput", 58, 258, "#cfe3cf", sans(22));
  chart(ctx, 60, 284, 566, 226, LOAD, GREEN, "#25352a");
  box(ctx, 674, 220, 314, 320, { fill: "#16211a", radius: 12 });
  text(ctx, "Workers", 696, 258, "#cfe3cf", sans(22));
  [0.82, 0.64, 0.71, 0.58, 0.77, 0.49].forEach((load, i) => {
    const y = 288 + i * 40;
    text(ctx, `#${i + 1}`, 698, y + 18, "#8aa58e", mono(18));
    box(ctx, 742, y, 220, 22, { fill: "#25352a", radius: 6 });
    box(ctx, 742, y, 220 * load, 22, { fill: load > 0.75 ? "#e8c77a" : GREEN, radius: 6 });
  });
}

function architecture(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#101815", w, h);
  text(ctx, "Node.js runtime", 36, 58, "#e6f3e4", sans(36));
  const layer = (y: number, height: number, label: string, items: string[], color: string) => {
    box(ctx, 36, y, w - 72, height, { stroke: color, width: 3, radius: 14 });
    text(ctx, label, 58, y + 34, color, sans(22));
    const width = (w - 116 - (items.length - 1) * 16) / items.length;
    items.forEach((item, i) => {
      const x = 58 + i * (width + 16);
      box(ctx, x, y + 50, width, height - 68, { fill: "#1b2822", radius: 8 });
      text(ctx, item, x + width / 2, y + 50 + (height - 68) / 2 + 8, "#e2eee1", sans(22, 500), "center");
    });
  };
  layer(86, 126, "JavaScript", ["your code", "npm packages", "node: modules"], GREEN);
  layer(240, 126, "Bindings (C++)", ["fs", "net", "crypto", "zlib"], "#e8c77a");
  layer(394, 142, "Engine and I/O", ["V8", "libuv event loop", "thread pool"], "#7cc7e8");
  [260, w / 2, w - 260].forEach((x) => {
    arrow(ctx, x, 212, x, 240, "#6d8573", 4);
    arrow(ctx, x, 366, x, 394, "#6d8573", 4);
  });
}

/** A whiteboard, drawn with markers. */
function eventLoop(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#f3f5f1", w, h);
  text(ctx, "The event loop", 40, 62, "#1f2a24", sans(40));
  const [cx, cy, r] = [360, 330, 176];
  const phases = ["timers", "pending", "poll", "check", "close"];
  ctx.strokeStyle = "#2f7d3a";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  phases.forEach((phase, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / phases.length;
    const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    box(ctx, x - 74, y - 27, 148, 54, { fill: phase === "poll" ? "#d9f2cf" : "#ffffff", stroke: "#2f7d3a", width: 4, radius: 26 });
    text(ctx, phase, x, y + 9, "#1f2a24", sans(26), "center");
  });
  text(ctx, "process.nextTick", cx, cy - 6, "#b0392f", sans(24), "center");
  text(ctx, "+ promises first", cx, cy + 26, "#b0392f", sans(22, 500), "center");
  const notes = ["don't block the loop!", "I/O → callbacks in poll", "setImmediate → check", "heavy CPU → worker_threads"];
  notes.forEach((note, i) => text(ctx, `• ${note}`, 640, 200 + i * 62, i === 0 ? "#b0392f" : "#24407a", sans(27, 500)));

}

function terminal(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#0b0f0c", w, h);
  const lines: [string, string][] = [
    ["$ node --test", "#e6f3e4"], ["✔ parses the config (2.1ms)", GREEN], ["✔ streams a large file (18.4ms)", GREEN], ["✔ retries with backoff (31.0ms)", GREEN],
    ["✔ closes on SIGTERM (5.2ms)", GREEN], ["ℹ tests 128  pass 128  fail 0", "#8aa58e"], ["$ node server.js", "#e6f3e4"], ["listening on :3000", "#7cc7e8"], ["GET /health 200 0.8ms", "#d5e2d6"], ["$ ▌", "#e6f3e4"],
  ];
  lines.forEach(([line, color], i) => text(ctx, line, 18, 34 + i * 26, color, mono(18)));
}

function metrics(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#0f1612", w, h);
  text(ctx, "event loop lag", 20, 36, "#cfe3cf", sans(22));
  text(ctx, "3.1 ms", w - 20, 36, GREEN, sans(24), "right");
  chart(ctx, 20, 56, w - 40, 96, LAG, "#e8c77a", "#25352a");
  text(ctx, "heap", 20, 186, "#cfe3cf", sans(22));
  chart(ctx, 20, 200, w - 40, 70, LOAD, GREEN, "#25352a");
}

/** The front of a server rack: units with drives, vents and status lights. */
function rack(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#0c0f11", w, h);
  const units = 16;
  const step = (h - 24) / units;
  for (let u = 0; u < units; u++) {
    const y = 12 + u * step;
    const kind = u % 5 === 4 ? "switch" : u % 7 === 3 ? "blank" : "server";
    box(ctx, 14, y + 2, w - 28, step - 5, { fill: kind === "blank" ? "#14181b" : "#20262b", stroke: "#2f373d", width: 1.5, radius: 3 });
    if (kind === "blank") continue;
    if (kind === "switch") {
      for (let i = 0; i < 16; i++) {
        box(ctx, 26 + i * 16.5, y + 13, 12, 12, { fill: "#0a0d0f", radius: 2 });
        box(ctx, 28 + i * 16.5, y + 29, 7, 5, { fill: (i * 7 + u) % 4 ? "#6dff7c" : "#e8b45a", radius: 1 });
      }
      continue;
    }
    for (let i = 0; i < 6; i++) box(ctx, 26 + i * 30, y + 9, 26, step - 20, { fill: "#12171a", stroke: "#39434a", width: 1.5, radius: 2 });
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(232 + i * 18, y + step / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = i === 2 && u % 3 === 0 ? "#58c8ff" : "#6dff7c";
      ctx.fill();
    }
  }
}

export function drawNodeScreens(ctx: Ctx): void {
  const t = NODE_TILES;
  inTile(ctx, t.dashboard!, (w, h) => dashboard(ctx, w, h));
  inTile(ctx, t.architecture!, (w, h) => architecture(ctx, w, h));
  inTile(ctx, t["event-loop"]!, (w, h) => eventLoop(ctx, w, h));
  inTile(ctx, t["code-server"]!, (w, h) =>
    code(ctx, w, h, THEME, "server.js", ['import { createServer } from "node:http";', "", "const server = createServer((req, res) => {", '  if (req.url === "/health") {', '    res.end("ok");', "    return;", "  }", "  route(req, res);", "});", "", "server.listen(3000);"], 16));
  inTile(ctx, t["code-stream"]!, (w, h) =>
    code(ctx, w, h, THEME, "export.js", ['import { pipeline } from "node:stream/promises";', 'import { createGzip } from "node:zlib";', "", "await pipeline(", "  createReadStream(source),", "  createGzip(),", "  createWriteStream(target),", ");", "", "// memory stays flat"], 16));
  inTile(ctx, t["code-cluster"]!, (w, h) =>
    code(ctx, w, h, THEME, "worker.js", ['import { Worker } from "node:worker_threads";', "", "export function run(task) {", "  return new Promise((resolve, reject) => {", '    const w = new Worker("./job.js");', '    w.once("message", resolve);', '    w.once("error", reject);', "    w.postMessage(task);", "  });", "}"], 16));
  inTile(ctx, t.terminal!, (w, h) => terminal(ctx, w, h));
  inTile(ctx, t.metrics!, (w, h) => metrics(ctx, w, h));
  inTile(ctx, t.rack!, (w, h) => rack(ctx, w, h));
}
