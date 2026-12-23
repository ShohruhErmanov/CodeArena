import { arrow, box, code, fill, inTile, mono, sans, text, type CodeTheme, type Ctx, type Tile } from "./canvas";

export const EXPRESS_TILES: Readonly<Record<string, Tile>> = {
  "rest-api": { x: 0, y: 0, w: 1366, h: 768 },
  middleware: { x: 0, y: 768, w: 1024, h: 576 },
  "code-route": { x: 1366, y: 0, w: 512, h: 288 },
  "code-middleware": { x: 1366, y: 288, w: 512, h: 288 },
  "api-client": { x: 1024, y: 768, w: 512, h: 288 },
  tests: { x: 1536, y: 768, w: 512, h: 288 },
  "poster-get": { x: 1024, y: 1056, w: 512, h: 760 },
  "poster-next": { x: 1536, y: 1056, w: 512, h: 760 },
};

const PINK = "#ff9ecb";
const LILAC = "#b9a2ff";
const THEME: CodeTheme = { background: "#1b1522", bar: "#2a2134", text: "#ece3f0", keyword: "#ff9ecb", string: "#ffd59a", comment: "#806f8d", call: "#b9a2ff", gutter: "#5d4d69" };
const METHODS: Record<string, string> = { GET: "#7bdcb5", POST: "#ffd59a", PATCH: LILAC, DELETE: "#ff8f8f" };

function badge(ctx: Ctx, method: string, x: number, y: number, size: number): void {
  const width = size * 3.7;
  box(ctx, x, y - size * 1.05, width, size * 1.45, { fill: METHODS[method]!, radius: size * 0.3 });
  text(ctx, method, x + width / 2, y, "#1b1522", sans(size * 0.92), "center");
}

function restApi(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#1a1321", w, h);
  text(ctx, "Tasks API", 56, 88, "#fff3f9", sans(56));
  text(ctx, "one resource, four verbs", w - 56, 84, "#c5a9c0", sans(30, 500), "right");
  const nodes: [string, string, string][] = [["Client", "web · mobile", "#ffd59a"], ["Express app", "router + middleware", PINK], ["Service", "business rules", LILAC], ["Database", "PostgreSQL", "#7bdcb5"]];
  nodes.forEach(([name, note, color], i) => {
    const x = 56 + i * 326;
    box(ctx, x, 140, 270, 150, { fill: "#271d31", stroke: color, width: 4, radius: 18 });
    text(ctx, name, x + 135, 208, "#fff3f9", sans(34), "center");
    text(ctx, note, x + 135, 250, "#bda9c6", sans(24, 500), "center");
    if (i < 3) {
      arrow(ctx, x + 274, 196, x + 322, 196, color, 5);
      arrow(ctx, x + 322, 236, x + 274, 236, "#8c7a97", 5);
    }
  });
  const rows: [string, string, string, string][] = [["GET", "/tasks?page=2", "list, filtered and paged", "200"], ["POST", "/tasks", "validate, then create", "201"], ["PATCH", "/tasks/:id", "change some fields", "200"], ["DELETE", "/tasks/:id", "remove for good", "204"]];
  rows.forEach(([method, path, note, status], i) => {
    const y = 340 + i * 98;
    box(ctx, 56, y, w - 112, 82, { fill: "#231a2c", radius: 14 });
    badge(ctx, method, 80, y + 53, 30);
    text(ctx, path, 230, y + 53, "#fff3f9", mono(32));
    text(ctx, note, 690, y + 52, "#bda9c6", sans(28, 500));
    text(ctx, status, w - 92, y + 53, METHODS[method]!, mono(34, 700), "right");
  });
}

/** A light board with the way of a request through the middleware. */
function middleware(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#fbf5f7", w, h);
  text(ctx, "Middleware chain", 40, 66, "#3a2440", sans(42));
  const steps: [string, string][] = [["json()", "#f7c6dc"], ["auth", "#dccffb"], ["validate", "#fbe2bd"], ["handler", "#c4eedd"]];
  steps.forEach(([name, color], i) => {
    const x = 44 + i * 244;
    box(ctx, x, 170, 190, 110, { fill: color, stroke: "#3a2440", width: 4, radius: 16 });
    text(ctx, name, x + 95, 236, "#3a2440", sans(34), "center");
    if (i < 3) {
      arrow(ctx, x + 192, 225, x + 242, 225, "#a8487d", 6);
      text(ctx, "next()", x + 217, 156, "#a8487d", sans(22), "center");
    }
  });
  arrow(ctx, 130, 124, 130, 168, "#3a2440", 5);
  text(ctx, "req", 146, 144, "#3a2440", sans(26));
  arrow(ctx, 870, 282, 870, 330, "#3a2440", 5);
  text(ctx, "res", 886, 318, "#3a2440", sans(26));
  box(ctx, 280, 390, 470, 90, { fill: "#ffd3d3", stroke: "#b0392f", width: 4, radius: 16 });
  text(ctx, "error handler (err, req, res, next)", 515, 444, "#7b2620", sans(26), "center");
  [383, 627].forEach((x) => arrow(ctx, x, 284, x, 386, "#b0392f", 4));
  text(ctx, "order matters!", 44, 530, "#a8487d", sans(30));
}

function apiClient(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#1b1522", w, h);
  badge(ctx, "POST", 18, 42, 18);
  box(ctx, 98, 20, w - 190, 32, { fill: "#2a2134", radius: 6 });
  text(ctx, "/tasks", 110, 42, "#ece3f0", mono(17));
  box(ctx, w - 80, 20, 62, 32, { fill: PINK, radius: 6 });
  text(ctx, "Send", w - 49, 42, "#1b1522", sans(18), "center");
  text(ctx, "201 Created · 14 ms", 18, 86, "#7bdcb5", sans(19));
  ['{', '  "id": 42,', '  "title": "Write the docs",', '  "done": false,', '  "createdAt": "2026-12-22"', '}'].forEach((line, i) => text(ctx, line, 18, 120 + i * 27, i === 0 || i === 5 ? "#ece3f0" : "#ffd59a", mono(18)));
}

function tests(ctx: Ctx, w: number, h: number): void {
  fill(ctx, "#1b1522", w, h);
  text(ctx, "GET /tasks", 18, 36, "#ece3f0", sans(22));
  ["returns the first page", "filters by status", "rejects a bad page", "needs a session"].forEach((name, i) => text(ctx, `✓ ${name}`, 30, 68 + i * 27, "#7bdcb5", mono(17)));
  text(ctx, "POST /tasks", 18, 190, "#ece3f0", sans(22));
  ["creates a task", "400 without a title"].forEach((name, i) => text(ctx, `✓ ${name}`, 30, 222 + i * 27, "#7bdcb5", mono(17)));
  box(ctx, w - 130, 18, 112, 30, { fill: "#2f5a49", radius: 8 });
  text(ctx, "6 passed", w - 74, 40, "#c9f7e2", sans(18), "center");
}

function poster(ctx: Ctx, w: number, h: number, colors: readonly [string, string, string], big: string, small: string): void {
  fill(ctx, colors[0], w, h);
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.34, 170, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors[2];
  ctx.beginPath();
  ctx.arc(w * 0.36, h * 0.46, 110, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, big, 40, h - 150, "#fff6fa", sans(92, 700));
  text(ctx, small, 44, h - 92, "#fff6fa", sans(30, 500));
}

export function drawExpressScreens(ctx: Ctx): void {
  const t = EXPRESS_TILES;
  inTile(ctx, t["rest-api"]!, (w, h) => restApi(ctx, w, h));
  inTile(ctx, t.middleware!, (w, h) => middleware(ctx, w, h));
  inTile(ctx, t["code-route"]!, (w, h) =>
    code(ctx, w, h, THEME, "tasks.routes.js", ["const router = express.Router();", "", 'router.get("/", listTasks);', 'router.post("/", validate(body), createTask);', 'router.patch("/:id", updateTask);', 'router.delete("/:id", removeTask);', "", "export default router;"], 16));
  inTile(ctx, t["code-middleware"]!, (w, h) =>
    code(ctx, w, h, THEME, "errors.js", ["// four arguments: an error handler", "export function onError(err, req, res, next) {", "  const status = err.status ?? 500;", "  res.status(status).json({", "    error: err.code,", "  });", "}", "", "app.use(onError);"], 16));
  inTile(ctx, t["api-client"]!, (w, h) => apiClient(ctx, w, h));
  inTile(ctx, t.tests!, (w, h) => tests(ctx, w, h));
  inTile(ctx, t["poster-get"]!, (w, h) => poster(ctx, w, h, ["#5b3c66", "#d3799f", "#ffcf9e"], "GET /", "start with one route"));
  inTile(ctx, t["poster-next"]!, (w, h) => poster(ctx, w, h, ["#2f2c4a", "#8f78d6", "#ff9ecb"], "next()", "keep the request moving"));
}
