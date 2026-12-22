/**
 * Reference answers of the backend (Node.js) track. Test-only, like practice-js-solutions.ts:
 * every code challenge needs a solution that passes, every quiz a set of answers that passes.
 */

/** Correct answers per quiz: choice ids map to the option index, answer ids to one accepted text. */
export const QUIZ_ANSWERS: Record<string, Record<string, string>> = {
  "node-environment-quiz": { lts: "1", "node-version": "node -v", "npm-version": "npm --version", secrets: "1", "env-type": "1" },
  "node-terminal-commands": { mkdir: "mkdir shop", cd: "cd shop", init: "npm init -y", install: "npm i express", "install-dev": "npm install -D nodemon", "run-dev": "npm run dev", ignore: "1" },
  "node-modules-quiz": { "exports-trap": "1", cache: "1", relative: "1", "esm-dirname": "1", builtin: 'require("node:fs")' },
  "node-process-quiz": { argv: "0", cwd: "1", exit: "1", "env-string": "80801" },
  "node-path-quiz": { join: "/app/public/logo.png", extname: ".gz", basename: "report", resolve: "1", cpus: "1" },
  "node-fs-quiz": { append: "1", enoent: "1", buffer: "1", "callback-order": "1", recursive: "recursive" },
  "node-events-quiz": { once: "A, B, A", sync: "1", error: "1", off: "1" },
  "node-streams-quiz": { bytes: "1 2", base64: "Hi!", chunk: "1", transform: "2", pipeline: "1" },
  "node-http-quiz": { created: "1", "not-found": "2", "json-type": "application/json", "no-end": "1", method: "1" },
  "node-server-quiz": { query: '"2"', pathname: "/search", twice: "1", "invalid-json": "2", limit: "1" },
};

/** One reference index.js per code challenge. */
export const NODE_SOLUTIONS: Record<string, string> = {
  "node-hello-print": `console.log("Salom, Node.js!");
`,
  "node-variable-greeting": `const name = "Ali";
console.log("Salom, " + name + "!");
`,
  "node-simple-sum": `const a = 10;
const b = 5;
console.log(a + b);
`,
  "node-greet-function": `function greet(name) {
  return \`Salom, \${name}!\`;
}

console.log(greet("Ali"));
`,
  "node-set-timeout": `console.log("Boshlanish");

setTimeout(() => {
  console.log("Tugadi");
}, 1000);
`,
  "node-first-script": `// My first Node.js script
const a = 2;
const b = 3;
console.log("Hello from Node.js!");
console.log("Node version: " + process.version);
console.log(\`\${a} + \${b} = \${a + b}\`);
`,
  "node-browser-to-node": `const user = { name: "Aziza", points: 120 };

console.log("Welcome, " + user.name + "!");
console.log("You have " + user.points + " points");
`,
  "node-version-check": `function isSupported(version) {
  const major = Number(version.replace(/^v/, "").split(".")[0]);
  return major >= 20;
}

function getMode() {
  return process.env.NODE_ENV || "development";
}

console.log(\`Node \${process.version}: \${isSupported(process.version) ? "supported" : "too old"}\`);
`,
  "node-greet-cli": `const name = process.argv.slice(2).join(" ");
if (name === "") {
  console.error("Usage: node index.js <name>");
  process.exit(1);
}
console.log(\`Salom, \${name}!\`);
`,
  "node-calculator-cli": `const [operation, a, b] = process.argv.slice(2);
const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const operations = {
  add: (x, y) => x + y,
  sub: (x, y) => x - y,
  mul: (x, y) => x * y,
  div: (x, y) => x / y,
};
if (!(operation in operations)) fail(\`Unknown operation: \${operation}\`);
const x = Number(a);
const y = Number(b);
if (a === undefined || b === undefined || Number.isNaN(x) || Number.isNaN(y)) fail("Both arguments must be numbers");
if (operation === "div" && y === 0) fail("Cannot divide by zero");
console.log(operations[operation](x, y));
`,
  "node-math-module": `const add = (a, b) => a + b;
const subtract = (a, b) => a - b;
const multiply = (a, b) => a * b;
function divide(a, b) {
  if (b === 0) throw new Error("Cannot divide by zero");
  return a / b;
}
const PI_ROUNDED = 3.14;

module.exports = { add, subtract, multiply, divide, PI_ROUNDED };
`,
  "node-exports-bug": `function capitalize(word) {
  if (word === "") return "";
  return word[0].toUpperCase() + word.slice(1);
}

function slugify(text) {
  return text.toLowerCase().trim().replace(/\\s+/g, "-");
}

module.exports = { capitalize, slugify };
`,
  "node-app-info": `function getAppInfo() {
  return { node: process.version, platform: process.platform, args: process.argv.slice(2), cwd: process.cwd() };
}

const info = getAppInfo();
console.log(\`Running on \${info.platform} with \${info.args.length} argument(s)\`);
`,
  "node-env-config": `function createConfig(env = process.env) {
  const port = env.PORT === undefined ? 3000 : Number(env.PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(\`Invalid PORT: \${env.PORT}\`);
  const origins = (env.ORIGINS ?? "").split(",").map((o) => o.trim()).filter((o) => o !== "");
  return { port, mode: env.NODE_ENV || "development", debug: env.DEBUG === "true", origins };
}

module.exports = { createConfig };
`,
  "node-path-tools": `const path = require("node:path");

const IMAGES = [".png", ".jpg", ".jpeg", ".gif", ".webp"];

function fileInfo(p) {
  const { dir, name, ext } = path.parse(p);
  return { dir, name, ext: ext.toLowerCase() };
}

function changeExt(file, ext) {
  const { dir, name } = path.parse(file);
  return path.join(dir, name + "." + ext.replace(/^\\./, ""));
}

function isImage(file) {
  return IMAGES.includes(path.extname(file).toLowerCase());
}
`,
  "node-system-report": `const os = require("node:os");

const UNITS = ["B", "KB", "MB", "GB", "TB"];

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + " B";
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return value.toFixed(1) + " " + UNITS[unit];
}

function systemReport() {
  return {
    platform: os.platform(),
    cores: os.cpus().length,
    totalMemory: formatBytes(os.totalmem()),
    freePercent: Math.round((os.freemem() / os.totalmem()) * 100),
    home: os.homedir(),
  };
}
`,
  "node-notes-file": `const fs = require("node:fs");
const path = require("node:path");

const FILE = path.join(__dirname, "notes.txt");

function addNote(text) {
  if (text.trim() === "") throw new Error("Note is empty");
  fs.appendFileSync(FILE, text + "\\n");
}

function readNotes() {
  if (!fs.existsSync(FILE)) return [];
  return fs.readFileSync(FILE, "utf8").split("\\n").filter((line) => line !== "");
}

function countNotes() {
  return readNotes().length;
}
`,
  "node-json-store": `const fs = require("node:fs/promises");
const path = require("node:path");

const FILE = path.join(__dirname, "users.json");

async function loadUsers() {
  try {
    return JSON.parse(await fs.readFile(FILE, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function saveUsers(users) {
  await fs.writeFile(FILE, JSON.stringify(users, null, 2));
}

async function addUser(name) {
  const clean = String(name ?? "").trim();
  if (clean === "") throw new Error("Name is required");
  const users = await loadUsers();
  const user = { id: Math.max(0, ...users.map((u) => u.id)) + 1, name: clean };
  users.push(user);
  await saveUsers(users);
  return user;
}
`,
  "node-fs-callback-bug": `const fs = require("node:fs");

async function getConfig() {
  let text;
  try {
    text = await fs.promises.readFile("config.json", "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return { theme: "light", language: "en" };
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("config.json is not valid JSON");
  }
}
`,
  "node-order-service": `const EventEmitter = require("node:events");

class OrderService extends EventEmitter {
  constructor() {
    super();
    this.orders = [];
  }

  placeOrder(item, qty) {
    if (!Number.isInteger(qty) || qty <= 0) {
      this.emit("error", new Error("Invalid quantity"));
      return null;
    }
    const order = { id: this.orders.length + 1, item, qty, status: "placed" };
    this.orders.push(order);
    this.emit("order:placed", order);
    return order;
  }

  cancelOrder(id) {
    const order = this.orders.find((o) => o.id === id);
    if (!order || order.status !== "placed") return false;
    order.status = "cancelled";
    this.emit("order:cancelled", order);
    return true;
  }

  getOrders() {
    return this.orders;
  }
}

module.exports = OrderService;
`,
  "node-countdown": `const EventEmitter = require("node:events");

class Countdown extends EventEmitter {
  start(seconds) {
    this.left = seconds;
    this.emit("start", seconds);
    this.timer = setInterval(() => {
      this.left -= 1;
      this.emit("tick", this.left);
      if (this.left === 0) {
        clearInterval(this.timer);
        this.timer = null;
        this.emit("done");
      }
    }, 1000);
  }

  stop() {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
    this.emit("stopped", this.left);
  }
}
`,
  "node-buffer-tools": `const toBase64 = (text) => Buffer.from(text, "utf8").toString("base64");
const fromBase64 = (encoded) => Buffer.from(encoded, "base64").toString("utf8");
const toHex = (text) => Buffer.from(text, "utf8").toString("hex");
const byteCount = (text) => Buffer.byteLength(text, "utf8");
`,
  "node-stream-files": `const fs = require("node:fs");
const { Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

async function copyWithProgress(src, dest) {
  let bytes = 0;
  const counter = new Transform({
    transform(chunk, encoding, callback) {
      bytes += chunk.length;
      callback(null, chunk);
    },
  });
  await pipeline(fs.createReadStream(src), counter, fs.createWriteStream(dest));
  return bytes;
}

function upperCaseFile(src, dest) {
  const upper = new Transform({
    transform(chunk, encoding, callback) {
      callback(null, chunk.toString().toUpperCase());
    },
  });
  return pipeline(fs.createReadStream(src), upper, fs.createWriteStream(dest));
}
`,
  "node-hello-server": `const http = require("node:http");

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Hello from Node.js server!");
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Not found");
});

server.listen(3000, () => console.log("Server running at http://localhost:3000"));
`,
  "node-json-api": `const http = require("node:http");

const courses = [
  { id: 1, title: "HTML & CSS", lessons: 23 },
  { id: 2, title: "JavaScript", lessons: 18 },
  { id: 3, title: "Node.js", lessons: 12 },
];

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  if (req.method !== "GET") return sendJson(res, 404, { error: "Not found" });
  if (req.url === "/api/status") return sendJson(res, 200, { status: "ok" });
  if (req.url === "/api/courses") return sendJson(res, 200, courses);
  const match = req.url.match(/^\\/api\\/courses\\/(\\d+)$/);
  if (match) {
    const course = courses.find((c) => c.id === Number(match[1]));
    return course ? sendJson(res, 200, course) : sendJson(res, 404, { error: "Course not found" });
  }
  sendJson(res, 404, { error: "Not found" });
});

server.listen(3000);
`,
  "node-products-api": `const http = require("node:http");

const products = [
  { id: 1, name: "Laptop", price: 900 },
  { id: 2, name: "Mouse", price: 25 },
  { id: 3, name: "Monitor", price: 240 },
];

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/api/products") {
    const min = Number(url.searchParams.get("minPrice") ?? 0);
    return sendJson(res, 200, products.filter((p) => p.price >= min));
  }
  const match = url.pathname.match(/^\\/api\\/products\\/(\\d+)$/);
  if (req.method === "GET" && match) {
    const product = products.find((p) => p.id === Number(match[1]));
    return product ? sendJson(res, 200, product) : sendJson(res, 404, { error: "Product not found" });
  }
  if (req.method === "POST" && url.pathname === "/api/products") {
    let body;
    try {
      body = await readJson(req);
    } catch {
      return sendJson(res, 400, { error: "Invalid JSON" });
    }
    const { name, price } = body ?? {};
    if (typeof name !== "string" || name.trim() === "" || typeof price !== "number" || !(price > 0)) {
      return sendJson(res, 400, { error: "name and a positive price are required" });
    }
    const product = { id: Math.max(0, ...products.map((p) => p.id)) + 1, name: name.trim(), price };
    products.push(product);
    return sendJson(res, 201, product);
  }
  sendJson(res, 404, { error: "Not found" });
});

server.listen(3000);
`,
  "node-server-bugs": `const http = require("node:http");

const books = [
  { id: 1, title: "Clean Code" },
  { id: 2, title: "You Don't Know JS" },
];

const server = http.createServer((req, res) => {
  if (req.url === "/books") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(books));
    return;
  }
  if (req.url.startsWith("/books/")) {
    const id = Number(req.url.split("/")[2]);
    const book = books.find((b) => b.id === id);
    if (!book) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Book not found" }));
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(book));
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

server.listen(3000);
`,
  "node-file-manager": `const fs = require("node:fs");

const USAGE = "Usage: node index.js <command> [arguments]";

class CliError extends Error {}
const fail = (message) => {
  throw new CliError(message);
};
const exists = (p) => fs.existsSync(p);
const mustExist = (p) => {
  if (!exists(p)) fail(\`Not found: \${p}\`);
};
const line = (words) => (words.length > 0 ? words.join(" ") + "\\n" : "");

const commands = {
  list: { min: 0, run(folder = ".") {
    mustExist(folder);
    const names = fs.readdirSync(folder, { withFileTypes: true }).map((e) => (e.isDirectory() ? e.name + "/" : e.name)).sort();
    console.log(names.length > 0 ? names.join("\\n") : "(empty)");
  } },
  create: { min: 1, run(file, ...words) {
    if (exists(file)) fail(\`Already exists: \${file}\`);
    fs.writeFileSync(file, line(words));
    console.log(\`Created \${file}\`);
  } },
  read: { min: 1, run(file) {
    mustExist(file);
    console.log(fs.readFileSync(file, "utf8").replace(/\\n$/, ""));
  } },
  append: { min: 2, run(file, ...words) {
    mustExist(file);
    fs.appendFileSync(file, line(words));
    console.log(\`Appended to \${file}\`);
  } },
  rename: { min: 2, run(from, to) {
    mustExist(from);
    if (exists(to)) fail(\`Already exists: \${to}\`);
    fs.renameSync(from, to);
    console.log(\`Renamed \${from} to \${to}\`);
  } },
  delete: { min: 1, run(file) {
    mustExist(file);
    if (fs.statSync(file).isDirectory()) fail(\`Is a folder: \${file}\`);
    fs.unlinkSync(file);
    console.log(\`Deleted \${file}\`);
  } },
  mkdir: { min: 1, run(folder) {
    if (exists(folder)) fail(\`Already exists: \${folder}\`);
    fs.mkdirSync(folder, { recursive: true });
    console.log(\`Created folder \${folder}\`);
  } },
  info: { min: 1, run(target) {
    mustExist(target);
    const stats = fs.statSync(target);
    console.log(stats.isDirectory() ? \`\${target}: folder\` : \`\${target}: file, \${stats.size} bytes\`);
  } },
};

const [name, ...args] = process.argv.slice(2);
const command = Object.hasOwn(commands, name ?? "") ? commands[name] : null;
if (!command || args.length < command.min) {
  console.error(USAGE);
  process.exit(1);
}
try {
  command.run(...args);
} catch (error) {
  console.error(error instanceof CliError ? error.message : \`Error: \${error.message}\`);
  process.exit(1);
}
`,
  "node-file-manager-safe": `const fs = require("node:fs");
const path = require("node:path");

const BASE = process.cwd();
const USAGE = "Usage: node index.js <command> [arguments]";

class AccessError extends Error {}

function safePath(p) {
  const target = path.resolve(BASE, p);
  if (target !== BASE && !target.startsWith(BASE + path.sep)) throw new AccessError(\`Access denied: \${p}\`);
  return target;
}

function walk(folder) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const commands = {
  read(file) {
    console.log(fs.readFileSync(safePath(file), "utf8").replace(/\\n$/, ""));
  },
  create(file, ...words) {
    fs.writeFileSync(safePath(file), words.length > 0 ? words.join(" ") + "\\n" : "", { flag: "wx" });
    console.log(\`Created \${file}\`);
  },
  list(folder = ".") {
    const names = fs.readdirSync(safePath(folder), { withFileTypes: true }).map((e) => (e.isDirectory() ? e.name + "/" : e.name)).sort();
    console.log(names.length > 0 ? names.join("\\n") : "(empty)");
  },
  search(word) {
    if (!word) throw new Error(USAGE);
    const needle = word.toLowerCase();
    const found = walk(BASE)
      .filter((file) => fs.readFileSync(file, "utf8").toLowerCase().includes(needle))
      .map((file) => path.relative(BASE, file).split(path.sep).join("/"))
      .sort();
    console.log(found.length > 0 ? found.join("\\n") : "No matches");
  },
};

const [command, ...args] = process.argv.slice(2);
if (!Object.hasOwn(commands, command ?? "")) {
  console.error(USAGE);
  process.exit(1);
}
try {
  commands[command](...args);
} catch (err) {
  const target = args[0];
  if (err instanceof AccessError) console.error(err.message);
  else if (err.code === "ENOENT") console.error(\`Not found: \${target}\`);
  else if (err.code === "EEXIST") console.error(\`Already exists: \${target}\`);
  else console.error(err.message);
  process.exitCode = 1;
}
`,
};
