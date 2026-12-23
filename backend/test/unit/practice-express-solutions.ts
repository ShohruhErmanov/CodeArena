import { EXPRESS_CHALLENGE_SOURCES } from "../../prisma/seed-data/practice/express/index.js";

/** Reference answers of the Express.js track. Test-only: every challenge needs an index.js that passes. */

const HEAD = `const express = require("express");
const app = express();
`;
const JSON_HEAD = `${HEAD}app.use(express.json());
`;

/** The code a challenge starts from. */
const starter = (code: string): string => {
  const source = EXPRESS_CHALLENGE_SOURCES.find((challenge) => challenge.code === code)?.starterJs;
  if (!source) throw new Error(`No starter for ${code}`);
  return source;
};

/** The starter with some parts rewritten; every part must be there. */
const edited = (code: string, ...edits: Array<[from: string, to: string]>): string =>
  edits.reduce((text, [from, to]) => {
    if (!text.includes(from)) throw new Error(`"${from}" is not in the starter of ${code}`);
    return text.replace(from, () => to);
  }, starter(code));

const TEST_HEAD = `const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./notes-app");

let server;
let baseUrl;
before(() => {
  server = createApp().listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});
after(() => server.close());
`;

/** Stage 4 of the final project: the given app inside createApp, then the learner's tests. */
const finalProject = (): string => {
  const [head, rest] = starter("express-tasks-tests").split("// ─── Part 1");
  const body = rest!
    .slice(rest!.indexOf("\n") + 1)
    .split("// ─── Part 2")[0]!
    .replace('const apiKey = "test-key";\n', "")
    .replace("app.listen(3000);", "return app;");
  return `${head}function createApp({ apiKey }) {
${body}
}

module.exports = { createApp };

let server;
let baseUrl;
before(() => {
  server = createApp({ apiKey: "test-key" }).listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});
after(() => server.close());

function send(method, path, body, key = "test-key") {
  return fetch(baseUrl + path, {
    method,
    headers: { "Content-Type": "application/json", ...(key ? { "X-Api-Key": key } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

test("health", async () => {
  const response = await send("GET", "/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("creates a task", async () => {
  const response = await send("POST", "/api/tasks", { title: " Test " });
  assert.equal(response.status, 201);
  const task = await response.json();
  assert.equal(task.title, "Test");
  assert.equal(task.status, "todo");
});

test("needs the key", async () => {
  assert.equal((await send("POST", "/api/tasks", { title: "A" }, null)).status, 401);
});

test("needs a title", async () => {
  assert.equal((await send("POST", "/api/tasks", {})).status, 400);
});

test("changes the status", async () => {
  const task = await (await send("POST", "/api/tasks", { title: "A" })).json();
  const response = await send("PATCH", "/api/tasks/" + task.id, { status: "done" });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).status, "done");
});

test("deletes a task", async () => {
  const task = await (await send("POST", "/api/tasks", { title: "A" })).json();
  assert.equal((await send("DELETE", "/api/tasks/" + task.id)).status, 204);
  assert.equal((await send("GET", "/api/tasks/" + task.id)).status, 404);
});
`;
};

export const EXPRESS_SOLUTIONS: Record<string, string> = {
  "express-first-server": `${HEAD}
app.get("/", (req, res) => {
  res.send("Hello, Express!");
});
app.listen(3000, () => console.log("Server is running on port 3000"));
`,
  "express-two-pages": `${HEAD}
app.get("/", (req, res) => res.send("<h1>CodeArena</h1>"));
app.get("/about", (req, res) => res.send("We teach programming"));
app.get("/contact", (req, res) => res.send("Write to hello@codearena.dev"));
app.listen(3000);
`,
  "express-from-http": `${HEAD}
const languages = ["JavaScript", "Python", "Go"];
app.get("/", (req, res) => res.send("Home"));
app.get("/api/status", (req, res) => res.json({ status: "ok", version: 1 }));
app.get("/api/languages", (req, res) => res.json(languages));
app.listen(3000);
`,
  "express-methods": `${HEAD}
app.get("/books", (req, res) => res.send("List of books"));
app.post("/books", (req, res) => res.send("Book created"));
app.put("/books", (req, res) => res.send("Book updated"));
app.delete("/books", (req, res) => res.send("Book deleted"));
app.listen(3000);
`,
  "express-route-params": `${HEAD}
app.get("/users/:id", (req, res) => res.send("User " + req.params.id));
app.get("/users/:userId/posts/:postId", (req, res) => res.json({ userId: req.params.userId, postId: req.params.postId }));
app.get("/square/:number", (req, res) => {
  const number = Number(req.params.number);
  if (Number.isNaN(number)) return res.status(400).json({ error: "Not a number" });
  res.json({ number, square: number * number });
});
app.listen(3000);
`,
  "express-route-order": `${HEAD}
const products = [
  { id: 1, name: "Keyboard" },
  { id: 2, name: "Mouse" },
];
app.get("/products/new", (req, res) => res.send("New product form"));
app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});
app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.listen(3000);
`,
  "express-query-search": edited("express-query-search", ["  res.json({ query: q });", `  if (!q) return res.status(400).json({ error: "q is required" });
  const limit = Number(req.query.limit ?? 10);
  const results = courses.filter((title) => title.toLowerCase().includes(q.toLowerCase())).slice(0, limit);
  res.json({ query: q, count: results.length, results });`]),
  "express-status-headers": `${HEAD}
app.post("/orders", (req, res) => res.status(201).location("/orders/1").json({ id: 1 }));
app.delete("/orders/:id", (req, res) => res.status(204).end());
app.get("/old-orders", (req, res) => res.redirect(301, "/orders"));
app.get("/secret", (req, res) => {
  if (req.get("X-Api-Key") !== "letmein") return res.status(401).json({ error: "Unauthorized" });
  res.send("Top secret");
});
app.listen(3000);
`,
  "express-json-body": `${JSON_HEAD}
app.post("/sum", (req, res) => {
  const numbers = req.body?.numbers;
  if (!Array.isArray(numbers)) return res.status(400).json({ error: "numbers must be an array" });
  res.json({ count: numbers.length, sum: numbers.reduce((total, n) => total + n, 0) });
});
app.post("/profile", (req, res) => {
  const { firstName, lastName } = req.body;
  res.status(201).json({ fullName: firstName + " " + lastName });
});
app.listen(3000);
`,
  "express-logger": edited("express-logger", ["  // Print the method and the address, then pass the request on", `  console.log(req.method + " " + req.originalUrl);
  next();`], ["// Use both middleware", `app.use(logger);
app.use((req, res, next) => {
  count += 1;
  req.requestNumber = count;
  next();
});`]),
  "express-auth-guard": edited("express-auth-guard", ["  // Authorization: Bearer <token>\n  next();", `  const token = req.get("Authorization")?.replace("Bearer ", "");
  req.user = users.find((user) => user.token === token);
  if (!req.user) return res.status(401).json({ error: "Please sign in" });
  next();`], ["function requireAdmin(req, res, next) {", `function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admins only" });`], ["// GET /me", 'app.get("/me", authenticate, (req, res) => res.json({ name: req.user.name }));'], ["// GET /admin/stats", 'app.get("/admin/stats", authenticate, requireAdmin, (req, res) => res.json({ users: users.length }));']),
  "express-middleware-bugs": `${JSON_HEAD}
const messages = [];
app.use((req, res, next) => {
  console.log(req.method);
  next();
});
function block(req, res, next) {
  if (req.get("X-Blocked") === "yes") return res.status(403).json({ error: "Blocked" });
  next();
}
app.get("/ping", (req, res) => res.send("pong"));
app.post("/messages", block, (req, res) => {
  messages.push(req.body.text);
  res.status(201).json({ saved: req.body.text });
});
app.get("/messages", (req, res) => res.json(messages));
app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.listen(3000);
`,
  "express-router-books": edited("express-router-books", ['app.get("/books", ', 'const booksRouter = express.Router();\nbooksRouter.get("/", '], ['app.get("/books/:id"', 'booksRouter.get("/:id"'], ["app.listen", 'app.use("/api/books", booksRouter);\napp.listen']),
  "express-nested-routers": edited("express-nested-routers", ["const ordersRouter = express.Router();", "const ordersRouter = express.Router({ mergeParams: true });"], ["// Routes and the guard", `usersRouter.get("/", (req, res) => res.json(users));
ordersRouter.use((req, res, next) => {
  if (!req.get("X-Client")) return res.status(400).json({ error: "X-Client header is required" });
  next();
});
ordersRouter.get("/", (req, res) => res.json(orders.filter((order) => order.userId === Number(req.params.userId))));`], ["// Mount the routers", `usersRouter.use("/:userId/orders", ordersRouter);
app.use("/api/v1/users", usersRouter);`]),
  "express-layers": edited("express-layers", ["    // getAll, getById, add", `    getAll: () => courses,
    getById: (id) => courses.find((course) => course.id === id) ?? null,
    add(title) {
      const course = { id: Math.max(0, ...courses.map((c) => c.id)) + 1, title };
      courses.push(course);
      return course;
    },`], ["    // list, getOne, create", `    list: (req, res) => res.json(service.getAll()),
    getOne(req, res) {
      const course = service.getById(Number(req.params.id));
      if (!course) return res.status(404).json({ error: "Course not found" });
      res.json(course);
    },
    create: (req, res) => res.status(201).json(service.add(req.body.title)),`], ["  // GET /, GET /:id, POST /", `  router.get("/", controller.list);
  router.get("/:id", controller.getOne);
  router.post("/", controller.create);`], ["// Connect the layers and mount them at /courses", 'app.use("/courses", createCourseRouter(createCourseController(service)));']),
  "express-rest-names": `${JSON_HEAD}
let nextId = 3;
const movies = [
  { id: 1, title: "Inception" },
  { id: 2, title: "Coco" },
];
function findMovie(req, res, next) {
  req.movie = movies.find((m) => m.id === Number(req.params.id));
  if (!req.movie) return res.status(404).json({ error: "Movie not found" });
  next();
}
app.get("/movies", (req, res) => res.json(movies));
app.get("/movies/:id", findMovie, (req, res) => res.json(req.movie));
app.post("/movies", (req, res) => {
  const movie = { id: nextId++, title: req.body.title };
  movies.push(movie);
  res.status(201).json(movie);
});
app.delete("/movies/:id", findMovie, (req, res) => {
  movies.splice(movies.indexOf(req.movie), 1);
  res.status(204).end();
});
app.listen(3000);
`,
  "express-rest-statuses": edited("express-rest-statuses", ["// GET /tags/:name", `app.get("/tags/:name", (req, res) => {
  const tag = tags.find((item) => item.name === req.params.name);
  if (!tag) return res.status(404).json({ error: "Tag not found" });
  res.json(tag);
});`], ["  tags.push(req.body);\n  res.json(req.body);", `  const { name, color } = req.body ?? {};
  if (!name) return res.status(400).json({ error: "name is required" });
  if (tags.some((tag) => tag.name === name)) return res.status(409).json({ error: "Tag already exists" });
  const tag = { name, color };
  tags.push(tag);
  res.status(201).location("/tags/" + name).json(tag);`]),
  "express-rest-list": edited("express-rest-list", ["  res.json({ data: products });", `  const { category, sort } = req.query;
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 2);
  const found = products.filter((p) => category === undefined || p.category === category);
  if (sort === "price") found.sort((a, b) => a.price - b.price);
  if (sort === "-price") found.sort((a, b) => b.price - a.price);
  const start = (page - 1) * limit;
  res.json({ data: found.slice(start, start + limit), page, limit, total: found.length, pages: Math.ceil(found.length / limit) });`]),
  "express-crud-create-read": edited("express-crud-create-read", ["// POST /notes", `app.post("/notes", (req, res) => {
  const note = { id: nextId++, text: req.body.text };
  notes.push(note);
  res.status(201).json(note);
});`], ["// GET /notes\n", 'app.get("/notes", (req, res) => res.json(notes));\n'], ["// GET /notes/:id", `app.get("/notes/:id", (req, res) => {
  const note = notes.find((n) => n.id === Number(req.params.id));
  if (!note) return res.status(404).json({ error: "Note not found" });
  res.json(note);
});`]),
  "express-crud-update": edited("express-crud-update", ["// PUT /employees/:id", `app.put("/employees/:id", (req, res) => {
  const employee = employees.find((e) => e.id === Number(req.params.id));
  if (!employee) return res.status(404).json({ error: "Employee not found" });
  const { name, position, remote } = req.body;
  if (name === undefined || position === undefined || remote === undefined) {
    return res.status(400).json({ error: "name, position and remote are required" });
  }
  Object.assign(employee, { name, position, remote });
  res.json(employee);
});`], ["// PATCH /employees/:id", `app.patch("/employees/:id", (req, res) => {
  const employee = employees.find((e) => e.id === Number(req.params.id));
  if (!employee) return res.status(404).json({ error: "Employee not found" });
  for (const field of ["name", "position", "remote"]) {
    if (req.body[field] !== undefined) employee[field] = req.body[field];
  }
  res.json(employee);
});`]),
  "express-crud-contacts": `${JSON_HEAD}
const contacts = [];
let nextId = 1;
function findContact(req, res, next) {
  req.contact = contacts.find((c) => c.id === Number(req.params.id));
  if (!req.contact) return res.status(404).json({ error: "Contact not found" });
  next();
}
app.get("/contacts", (req, res) => res.json(contacts));
app.post("/contacts", (req, res) => {
  const contact = { id: nextId++, name: req.body.name, phone: req.body.phone };
  contacts.push(contact);
  res.status(201).json(contact);
});
app.get("/contacts/:id", findContact, (req, res) => res.json(req.contact));
app.patch("/contacts/:id", findContact, (req, res) => {
  const { name, phone } = req.body;
  if (name !== undefined) req.contact.name = name;
  if (phone !== undefined) req.contact.phone = phone;
  res.json(req.contact);
});
app.delete("/contacts/:id", findContact, (req, res) => {
  contacts.splice(contacts.indexOf(req.contact), 1);
  res.status(204).end();
});
app.listen(3000);
`,
  "express-validate-body": edited("express-validate-body", ["  // Add a message for each problem", `  if (typeof name !== "string" || name.trim().length < 2) errors.push("name must have at least 2 characters");
  if (typeof email !== "string" || !email.includes("@")) errors.push("email must be valid");
  if (!Number.isInteger(age) || age < 16 || age > 120) errors.push("age must be an integer from 16 to 120");
  if (errors.length > 0) return res.status(400).json({ errors });`], ["id: nextId++, name,", "id: nextId++, name: name.trim(),"]),
  "express-validate-middleware": edited("express-validate-middleware", ["    // Object.entries(rules) gives [field, type] pairs", `    const body = req.body ?? {};
    const errors = {};
    const clean = {};
    for (const [field, type] of Object.entries(rules)) {
      if (typeof body[field] !== type) errors[field] = "must be a " + type;
      else clean[field] = body[field];
    }
    if (Object.keys(errors).length > 0) return res.status(400).json({ errors });
    req.body = clean;`], ["// POST /events", `app.post("/events", validate({ name: "string", online: "boolean" }), (req, res) => {
  res.status(201).json(req.body);
});`]),
  "express-validate-params": edited("express-validate-params", ["function validateId(req, res, next) {", `function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "id must be a positive integer" });
  req.photoId = id;`], ["// GET /photos\n", `app.get("/photos", (req, res) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 20) {
    return res.status(400).json({ error: "page or limit is not valid" });
  }
  res.json({ page, limit, data: photos.slice((page - 1) * limit, page * limit) });
});
`], ["// GET /photos/:id", `app.get("/photos/:id", validateId, (req, res) => {
  const photo = photos.find((p) => p.id === req.photoId);
  if (!photo) return res.status(404).json({ error: "Photo not found" });
  res.json(photo);
});`]),
  "express-error-middleware": edited("express-error-middleware", ["// The 404 answer", 'app.use((req, res) => res.status(404).json({ error: "Not found" }));'], ["// The error middleware", `app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: "Internal server error" });
});`]),
  "express-app-error": edited("express-app-error", ["  // constructor(status, message)", `  constructor(status, message) {
    super(message);
    this.status = status;
  }`], ["// GET /accounts/:id\n", `function findAccount(id) {
  const account = accounts.find((a) => a.id === Number(id));
  if (!account) throw new AppError(404, "Account not found");
  return account;
}
app.get("/accounts/:id", (req, res) => res.json(findAccount(req.params.id)));
`], ["// POST /accounts/:id/withdraw", `app.post("/accounts/:id/withdraw", (req, res) => {
  const account = findAccount(req.params.id);
  const amount = req.body?.amount;
  if (typeof amount !== "number" || !(amount > 0)) throw new AppError(400, "amount must be positive");
  if (amount > account.balance) throw new AppError(409, "Not enough money");
  account.balance -= amount;
  res.json(account);
});`], ["// The error middleware", `app.use((err, req, res, next) => {
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  res.status(500).json({ error: "Internal server error" });
});`]),
  "express-async-errors": edited("express-async-errors", ["= loadUser(", "= await loadUser("], ["if (err) throw err;", "if (err) return next(err);"], ["app.use((err, res)", "app.use((err, req, res, next)"]),
  "express-env-port": edited("express-env-port", ["const port = 8080;", "const port = Number(process.env.PORT ?? 3000);"], ['const appName = "Test";', 'const appName = process.env.APP_NAME ?? "My API";']),
  "express-env-config": edited("express-env-config", ["  return {\n    port: 3000,\n  };", `  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT is not valid");
  if (!env.API_KEY) throw new Error("API_KEY is required");
  return {
    port,
    mode: env.NODE_ENV ?? "development",
    apiKey: env.API_KEY,
    corsOrigins: env.CORS_ORIGINS ? env.CORS_ORIGINS.split(",").map((origin) => origin.trim()) : [],
  };`]),
  "express-env-modes": edited("express-env-modes", ["// Load .env first", "process.loadEnvFile();"], ["// GET /config", `const mode = process.env.NODE_ENV ?? "development";
app.get("/config", (req, res) => res.json({ app: process.env.APP_NAME, mode }));`], ["// GET /private", `app.get("/private", (req, res) => {
  if (req.get("X-Api-Key") !== process.env.API_KEY) return res.status(401).json({ error: "Invalid API key" });
  res.json({ ok: true });
});`], ["// The error middleware", `app.use((err, req, res, next) => {
  res.status(500).json({ error: mode === "production" ? "Internal server error" : err.message });
});`]),
  "express-first-tests": `${TEST_HEAD}
test("GET /health", async () => {
  const response = await fetch(baseUrl + "/health");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});
test("GET /notes", async () => {
  const response = await fetch(baseUrl + "/notes");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{ id: 1, text: "Learn Express" }]);
});
`,
  "express-crud-tests": `${TEST_HEAD}
function createNote(text) {
  return fetch(baseUrl + "/notes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}
test("creates a note", async () => {
  const response = await createNote(" Read ");
  assert.equal(response.status, 201);
  assert.equal((await response.json()).text, "Read");
});
test("reads a created note", async () => {
  const note = await (await createNote("Walk")).json();
  const response = await fetch(baseUrl + "/notes/" + note.id);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), note);
});
test("refuses an empty text", async () => {
  assert.equal((await createNote("")).status, 400);
});
test("answers 404 for an unknown note", async () => {
  const response = await fetch(baseUrl + "/notes/999");
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "Note not found" });
});
test("deletes a note", async () => {
  const note = await (await createNote("Old")).json();
  const response = await fetch(baseUrl + "/notes/" + note.id, { method: "DELETE" });
  assert.equal(response.status, 204);
  assert.equal((await fetch(baseUrl + "/notes/" + note.id)).status, 404);
});
`,
  "express-testable-app": `const express = require("express");
function createApp({ now = () => new Date().toISOString() } = {}) {
  const app = express();
  const messages = [];
  app.use(express.json());
  app.get("/messages", (req, res) => res.json(messages));
  app.post("/messages", (req, res) => {
    const message = { text: req.body.text, createdAt: now() };
    messages.push(message);
    res.status(201).json(message);
  });
  return app;
}
module.exports = { createApp };
`,
  // Each stage of the project starts from a finished version of the stage before it.
  "express-tasks-core": starter("express-tasks-crud"),
  "express-tasks-crud": starter("express-tasks-secure"),
  "express-tasks-secure": edited("express-tasks-secure", ['app.use("/api/tasks", tasksRouter);', `if (!process.env.API_KEY) console.warn("API_KEY is not set, using dev-key");
const apiKey = process.env.API_KEY || "dev-key";
app.get("/api/crash", () => {
  throw new Error("secret detail");
});
app.use("/api/tasks", (req, res, next) => {
  if (req.method === "GET" || req.get("X-Api-Key") === apiKey) return next();
  res.status(401).json({ error: "Invalid API key" });
});
app.use("/api/tasks", tasksRouter);`], ["app.listen(3000);", `app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  res.status(500).json({ error: "Internal server error" });
});
app.listen(Number(process.env.PORT ?? 3000));`]),
  "express-tasks-tests": finalProject(),
};
