import { c, type BackendChallengeSource } from "../backend/types.js";
import { call, calls, same, steps, tr } from "./cases.js";

/** Starts the program with these environment variables. */
const env = (values: Record<string, string>): string => `Object.assign(process.env, ${JSON.stringify(values)});`;

/** Puts a bug into the given notes-app.js before the learner's tests load it. */
const mutant = (from: string, to: string): string =>
  `const fs = require("node:fs"); const source = fs.readFileSync("notes-app.js", "utf8"); fs.writeFileSync("notes-app.js", source.replace(${JSON.stringify(from)}, ${JSON.stringify(to)}));`;
/** At least `count` tests, and all of them pass. */
const allPass = (count: number) => steps(`const r = await t.tests(); return [r.length >= ${count}, r.filter((x) => !x.passed).map((x) => x.name + ": " + x.message)];`, [true, []]);
/** The tests notice the bug. */
const notices = (from: string, to: string) => steps("return (await t.tests()).some((x) => !x.passed);", true, mutant(from, to));

const BROKEN_JSON = ["POST /api/tasks", "{ title: oops", { "content-type": "application/json", "x-api-key": "k1" }] as [string, string, Record<string, string>];
const KEY = { "x-api-key": "k1" };

const TASKS_STAGE_1 = `const express = require("express");
const app = express();

app.use(express.json());

app.use((req, res, next) => {
  console.log(req.method + " " + req.originalUrl);
  next();
});

const tasks = [];
let nextId = 1;

const tasksRouter = express.Router();

tasksRouter.get("/", (req, res) => {
  res.json(tasks);
});

tasksRouter.get("/:id", (req, res) => {
  const task = tasks.find((item) => item.id === Number(req.params.id));
  if (!task) return res.status(404).json({ error: "Task not found" });
  res.json(task);
});

tasksRouter.post("/", (req, res) => {
  const task = { id: nextId++, title: req.body.title, status: "todo" };
  tasks.push(task);
  res.status(201).json(task);
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/tasks", tasksRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(3000);
`;

const TASKS_STAGE_2 = `const express = require("express");
const app = express();

app.use(express.json());

app.use((req, res, next) => {
  console.log(req.method + " " + req.originalUrl);
  next();
});

const STATUSES = ["todo", "in-progress", "done"];
const tasks = [];
let nextId = 1;

function checkTask({ title, status }, partial) {
  const errors = [];
  if (!(partial && title === undefined) && (typeof title !== "string" || title.trim() === "")) {
    errors.push("title must be a non-empty string");
  }
  if (status !== undefined && !STATUSES.includes(status)) {
    errors.push("status must be todo, in-progress or done");
  }
  return errors;
}

function findTask(req, res, next) {
  req.task = tasks.find((item) => item.id === Number(req.params.id));
  if (!req.task) return res.status(404).json({ error: "Task not found" });
  next();
}

const tasksRouter = express.Router();

tasksRouter.get("/", (req, res) => {
  const { status } = req.query;
  res.json(status === undefined ? tasks : tasks.filter((item) => item.status === status));
});

tasksRouter.get("/:id", findTask, (req, res) => res.json(req.task));

tasksRouter.post("/", (req, res) => {
  const body = req.body ?? {};
  const errors = checkTask(body, false);
  if (errors.length > 0) return res.status(400).json({ errors });
  const task = { id: nextId++, title: body.title.trim(), status: body.status ?? "todo" };
  tasks.push(task);
  res.status(201).json(task);
});

tasksRouter.patch("/:id", findTask, (req, res) => {
  const body = req.body ?? {};
  const errors = checkTask(body, true);
  if (errors.length > 0) return res.status(400).json({ errors });
  if (body.title !== undefined) req.task.title = body.title.trim();
  if (body.status !== undefined) req.task.status = body.status;
  res.json(req.task);
});

tasksRouter.delete("/:id", findTask, (req, res) => {
  tasks.splice(tasks.indexOf(req.task), 1);
  res.status(204).end();
});

app.get("/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/tasks", tasksRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(3000);
`;

/** The body of createApp in stage 4: stage 3's app with its configuration passed in. */
const TASKS_STAGE_4 = `const express = require("express");
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const STATUSES = ["todo", "in-progress", "done"];

class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// ─── Part 1: turn this into createApp({ apiKey }), without listen ───
const apiKey = "test-key";
const app = express();
const tasks = [];
let nextId = 1;

app.use(express.json());
app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/tasks", (req, res, next) => {
  if (req.method !== "GET" && req.get("X-Api-Key") !== apiKey) throw new AppError(401, "Invalid API key");
  next();
});

function findTask(id) {
  const task = tasks.find((item) => item.id === Number(id));
  if (!task) throw new AppError(404, "Task not found");
  return task;
}

app.get("/api/tasks", (req, res) => res.json(tasks));
app.get("/api/tasks/:id", (req, res) => res.json(findTask(req.params.id)));

app.post("/api/tasks", (req, res) => {
  const title = req.body?.title;
  if (typeof title !== "string" || title.trim() === "") throw new AppError(400, "title is required");
  const task = { id: nextId++, title: title.trim(), status: "todo" };
  tasks.push(task);
  res.status(201).json(task);
});

app.patch("/api/tasks/:id", (req, res) => {
  const task = findTask(req.params.id);
  const status = req.body?.status;
  if (!STATUSES.includes(status)) throw new AppError(400, "status is not valid");
  task.status = status;
  res.json(task);
});

app.delete("/api/tasks/:id", (req, res) => {
  tasks.splice(tasks.indexOf(findTask(req.params.id)), 1);
  res.status(204).end();
});

app.use((req, res) => res.status(404).json({ error: "Not found" }));

app.use((err, req, res, next) => {
  const known = err.status >= 400 && err.status < 500;
  res.status(known ? err.status : 500).json({ error: known ? err.message : "Internal server error" });
});

app.listen(3000);

// ─── Part 2: at least six tests ───
`;

export const EXPRESS_CHALLENGES_3: BackendChallengeSource[] = [
  // ─── 82. Error handling ───
  {
    code: "express-error-middleware",
    lesson: 82,
    kind: "CODE",
    title: tr("Catch everything in one place", "Hammasini bitta joyda ushlang", "Поймать всё в одном месте"),
    description: tr("Turn HTML error pages into safe JSON answers.", "HTML xato sahifalarini xavfsiz JSON javoblarga aylantiring.", "Превратите HTML-страницы ошибок в безопасные ответы JSON."),
    learningObjective: tr("Add a 404 answer and an error middleware in the right places.", "404 javobi va xato middleware’ini toʻgʻri joylarga qoʻshish.", "Добавить ответ 404 и middleware ошибок в нужные места."),
    instructions: tr(
      "The routes are given and must stay as they are: one of them always fails.\n- 1. Any unknown address → 404 { \"error\": \"Not found\" }\n- 2. Any error → 500 { \"error\": \"Internal server error\" }. The client must not see the real message.\n- 3. Print the real message for yourself with console.error.",
      "Marshrutlar berilgan va oʻzgarmasligi kerak: ulardan biri doim xato beradi.\n- 1. Har qanday nomaʼlum manzil → 404 { \"error\": \"Not found\" }\n- 2. Har qanday xato → 500 { \"error\": \"Internal server error\" }. Mijoz haqiqiy xabarni koʻrmasligi kerak.\n- 3. Haqiqiy xabarni oʻzingiz uchun console.error bilan chiqaring.",
      "Маршруты даны и должны остаться без изменений: один из них всегда падает.\n- 1. Любой неизвестный адрес → 404 { \"error\": \"Not found\" }\n- 2. Любая ошибка → 500 { \"error\": \"Internal server error\" }. Клиент не должен видеть настоящее сообщение.\n- 3. Настоящее сообщение выведите для себя через console.error.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 10,
    starterJs: `const express = require("express");
const app = express();

app.get("/", (req, res) => res.send("Home"));

app.get("/report", (req, res) => {
  throw new Error("Database password is wrong");
});

// The 404 answer

// The error middleware

app.listen(3000);
`,
    checks: [
      c.run("not-found", tr("Unknown addresses answer JSON 404", "Nomaʼlum manzillar JSON 404 javob beradi", "Неизвестные адреса отвечают JSON 404"), same('app.use((req, res) => res.status(404).json({ error: "Not found" }));'), call("GET /nothing", 404, { error: "Not found" })),
      c.run("error", tr("An error answers a safe JSON 500", "Xatoga xavfsiz JSON 500 javobi qaytadi", "На ошибку приходит безопасный JSON 500"), tr("The error middleware needs exactly four arguments: (err, req, res, next).", "Xato middleware’iga aynan toʻrtta argument kerak: (err, req, res, next).", "Middleware ошибок нужны ровно четыре аргумента: (err, req, res, next)."), calls(["GET /report", "GET /"], [[500, { error: "Internal server error" }], [200, "Home"]])),
      c.run("logged", tr("The real message is printed with console.error", "Haqiqiy xabar console.error bilan chiqariladi", "Настоящее сообщение выводится через console.error"), same("console.error(err.message);"), steps('const r = await send("GET /report", null); return [r.body.includes("password"), t.errors().some((text) => text.includes("Database password is wrong"))];', [false, true])),
    ],
  },
  {
    code: "express-app-error",
    lesson: 82,
    kind: "CODE",
    title: tr("Errors that know their status", "Oʻz statusini biladigan xatolar", "Ошибки, знающие свой статус"),
    description: tr("Write an AppError class and throw it instead of answering everywhere.", "AppError klassini yozing va har joyda javob berish oʻrniga uni throw qiling.", "Напишите класс AppError и выбрасывайте его вместо ответов повсюду."),
    learningObjective: tr("Separate expected errors from bugs.", "Kutilgan xatolarni buglardan ajratish.", "Отделять ожидаемые ошибки от багов."),
    instructions: tr(
      "A small bank with two accounts is given.\n- 1. class AppError extends Error takes (status, message) and stores the status.\n- 2. GET /accounts/:id → the account; an unknown one throws AppError 404 Account not found\n- 3. POST /accounts/:id/withdraw with { \"amount\": 50 } → the account with the smaller balance. An amount that is not a positive number → 400 amount must be positive; more than the balance → 409 Not enough money\n- 4. The error middleware answers { \"error\": message } with the status of an AppError, 400 { \"error\": \"Invalid JSON\" } for broken JSON, and 500 { \"error\": \"Internal server error\" } for anything else. GET /bug is there to test the last one.",
      "Ikki hisobli kichik bank berilgan.\n- 1. class AppError extends Error (status, message) oladi va statusni saqlaydi.\n- 2. GET /accounts/:id → hisob; nomaʼlumi uchun AppError 404 Account not found throw qilinadi\n- 3. { \"amount\": 50 } bilan POST /accounts/:id/withdraw → balansi kamaygan hisob. amount musbat son boʻlmasa → 400 amount must be positive; balansdan koʻp boʻlsa → 409 Not enough money\n- 4. Xato middleware’i AppError uchun uning statusi bilan { \"error\": xabar }, buzilgan JSON uchun 400 { \"error\": \"Invalid JSON\" }, qolgan hammasi uchun 500 { \"error\": \"Internal server error\" } javob beradi. Oxirgisini sinash uchun GET /bug bor.",
      "Дан маленький банк с двумя счетами.\n- 1. class AppError extends Error принимает (status, message) и хранит статус.\n- 2. GET /accounts/:id → счёт; для неизвестного выбрасывается AppError 404 Account not found\n- 3. POST /accounts/:id/withdraw с { \"amount\": 50 } → счёт с уменьшенным балансом. amount не положительное число → 400 amount must be positive; больше баланса → 409 Not enough money\n- 4. Middleware ошибок отвечает { \"error\": сообщение } со статусом AppError, 400 { \"error\": \"Invalid JSON\" } для сломанного JSON и 500 { \"error\": \"Internal server error\" } для остального. GET /bug нужен для проверки последнего.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

const accounts = [
  { id: 1, owner: "Malika", balance: 100 },
  { id: 2, owner: "Otabek", balance: 20 },
];

class AppError extends Error {
  // constructor(status, message)
}

// GET /accounts/:id

// POST /accounts/:id/withdraw

app.get("/bug", (req, res) => {
  accounts.missing.property;
});

// The error middleware

app.listen(3000);
`,
    checks: [
      c.run("class", tr("AppError is an Error with a status", "AppError — statusi bor Error", "AppError — это Error со статусом"), same("constructor(status, message) { super(message); this.status = status; }"), steps('const e = new AppError(418, "Teapot"); return [e instanceof Error, e.status, e.message];', [true, 418, "Teapot"])),
      c.run("account", tr("Accounts are read, and unknown ones get 404", "Hisoblar oʻqiladi, nomaʼlumi 404 oladi", "Счета читаются, неизвестные получают 404"), same('if (!account) throw new AppError(404, "Account not found");'), calls(["GET /accounts/1", "GET /accounts/8", ["POST /accounts/8/withdraw", { amount: 1 }]], [[200, { id: 1, owner: "Malika", balance: 100 }], [404, { error: "Account not found" }], [404, { error: "Account not found" }]])),
      c.run("withdraw", tr("Money is taken only when the request is right", "Pul faqat soʻrov toʻgʻri boʻlganda yechiladi", "Деньги снимаются только при верном запросе"), tr("Check amount first (400), then the balance (409), and only then change it.", "Avval amount’ni (400), keyin balansni (409) tekshiring, shundan keyingina oʻzgartiring.", "Сначала проверьте amount (400), затем баланс (409) и только потом меняйте его."), calls([["POST /accounts/1/withdraw", { amount: 30 }], ["POST /accounts/1/withdraw", { amount: 500 }], ["POST /accounts/1/withdraw", { amount: -5 }], ["POST /accounts/1/withdraw", { amount: "10" }], "GET /accounts/1"], [[200, { id: 1, owner: "Malika", balance: 70 }], [409, { error: "Not enough money" }], [400, { error: "amount must be positive" }], [400, { error: "amount must be positive" }], [200, { id: 1, owner: "Malika", balance: 70 }]])),
      c.run("others", tr("Broken JSON is 400 and a bug is a safe 500", "Buzilgan JSON — 400, bug esa xavfsiz 500", "Сломанный JSON — 400, баг — безопасный 500"), tr('Check err.type === "entity.parse.failed" for JSON and err instanceof AppError for your own errors.', 'JSON uchun err.type === "entity.parse.failed" ni, oʻz xatolaringiz uchun err instanceof AppError’ni tekshiring.', 'Проверяйте err.type === "entity.parse.failed" для JSON и err instanceof AppError для своих ошибок.'), calls([["POST /accounts/1/withdraw", "{ amount", { "content-type": "application/json" }], "GET /bug"], [[400, { error: "Invalid JSON" }], [500, { error: "Internal server error" }]])),
    ],
  },
  {
    code: "express-async-errors",
    lesson: 82,
    kind: "DEBUG",
    title: tr("Errors that come later", "Keyinroq keladigan xatolar", "Ошибки, которые приходят позже"),
    description: tr("Some errors here escape Express. Bring them back.", "Bu yerdagi baʼzi xatolar Express’dan qochib ketadi. Ularni qaytaring.", "Некоторые ошибки здесь ускользают от Express. Верните их."),
    learningObjective: tr("Handle failures of promises and callbacks in Express 5.", "Express 5’da promise va callback xatolarini qayta ishlash.", "Обрабатывать сбои промисов и колбэков в Express 5."),
    instructions: tr(
      "loadUser returns a promise and readOld uses a callback. Do not change these two functions. Expected behaviour:\n- GET /users/1 → 200 { \"id\": 1, \"name\": \"Zarina\" }\n- GET /users/9 → 503 { \"error\": \"User service is down\" }\n- GET /old/ok → 200 { \"data\": \"old data\" }\n- GET /old/bad → 503 { \"error\": \"Old service is down\" }\nThe errors carry their status in err.status. Fix four bugs: a missing await, a wrong way to report the callback's error, a missing return, and a handler Express does not recognise.",
      "loadUser promise qaytaradi, readOld esa callback ishlatadi. Bu ikki funksiyani oʻzgartirmang. Kutilgan natija:\n- GET /users/1 → 200 { \"id\": 1, \"name\": \"Zarina\" }\n- GET /users/9 → 503 { \"error\": \"User service is down\" }\n- GET /old/ok → 200 { \"data\": \"old data\" }\n- GET /old/bad → 503 { \"error\": \"Old service is down\" }\nXatolar oʻz statusini err.status’da olib yuradi. Toʻrtta xatoni tuzating: unutilgan await, callback xatosini notoʻgʻri uzatish, unutilgan return va Express tanimaydigan handler.",
      "loadUser возвращает промис, а readOld использует колбэк. Эти две функции не меняйте. Ожидаемое поведение:\n- GET /users/1 → 200 { \"id\": 1, \"name\": \"Zarina\" }\n- GET /users/9 → 503 { \"error\": \"User service is down\" }\n- GET /old/ok → 200 { \"data\": \"old data\" }\n- GET /old/bad → 503 { \"error\": \"Old service is down\" }\nОшибки несут статус в err.status. Исправьте четыре бага: пропущенный await, неверную передачу ошибки колбэка, пропущенный return и обработчик, который Express не узнаёт.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();

const failure = (message) => Object.assign(new Error(message), { status: 503 });

async function loadUser(id) {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (id !== 1) throw failure("User service is down");
  return { id, name: "Zarina" };
}

function readOld(name, callback) {
  setTimeout(() => {
    if (name === "bad") callback(failure("Old service is down"));
    else callback(null, "old data");
  }, 20);
}

app.get("/users/:id", async (req, res) => {
  const user = loadUser(Number(req.params.id));
  res.json(user);
});

app.get("/old/:name", (req, res, next) => {
  readOld(req.params.name, (err, data) => {
    if (err) throw err;
    res.json({ data });
  });
});

app.use((err, res) => {
  res.status(err.status ?? 500).json({ error: err.message });
});

app.listen(3000);
`,
    checks: [
      c.run("user", tr("GET /users/1 sends the user, not a promise", "GET /users/1 promise emas, foydalanuvchini yuboradi", "GET /users/1 отправляет пользователя, а не промис"), tr("A promise turns into {} in JSON: write await loadUser(…).", "Promise JSON’da {} ga aylanadi: await loadUser(…) deb yozing.", "Промис в JSON превращается в {}: напишите await loadUser(…)."), call("GET /users/1", 200, { id: 1, name: "Zarina" })),
      c.run("rejected", tr("A rejected promise reaches the error middleware", "Rad etilgan promise xato middleware’iga yetib boradi", "Отклонённый промис доходит до middleware ошибок"), tr("The error middleware needs four arguments: (err, req, res, next).", "Xato middleware’iga toʻrtta argument kerak: (err, req, res, next).", "Middleware ошибок нужны четыре аргумента: (err, req, res, next)."), call("GET /users/9", 503, { error: "User service is down" })),
      c.run("callback", tr("The callback's error reaches it too", "Callback xatosi ham unga yetib boradi", "Ошибка колбэка тоже доходит"), tr("A throw inside a callback escapes Express. Write if (err) return next(err);", "Callback ichidagi throw Express’dan qochib ketadi. if (err) return next(err); deb yozing.", "throw внутри колбэка ускользает от Express. Напишите if (err) return next(err);"), call("GET /old/bad", 503, { error: "Old service is down" }), steps('const r = await send("GET /old/bad", null); await t.tick(50); return r.status;', 503)),
      c.run("ok", tr("The good path still works", "Muvaffaqiyatli yoʻl ham ishlaydi", "Успешный путь по-прежнему работает"), same("res.json({ data });"), call("GET /old/ok", 200, { data: "old data" }), calls(["GET /old/bad", "GET /old/ok", "GET /users/9", "GET /users/1"], [[503, { error: "Old service is down" }], [200, { data: "old data" }], [503, { error: "User service is down" }], [200, { id: 1, name: "Zarina" }]])),
    ],
  },

  // ─── 83. Environment variables ───
  {
    code: "express-env-port",
    lesson: 83,
    kind: "CODE",
    title: tr("A port from outside", "Tashqaridan kelgan port", "Порт снаружи"),
    description: tr("Read the port and the name of the app from process.env.", "Port va ilova nomini process.env’dan oʻqing.", "Читайте порт и имя приложения из process.env."),
    learningObjective: tr("Use environment variables with defaults.", "Environment variable’larni default qiymatlar bilan ishlatish.", "Использовать переменные окружения со значениями по умолчанию."),
    instructions: tr(
      "The port and the name are written in the code. Move them out:\n- 1. PORT: the port to listen on, 3000 when it is not set\n- 2. APP_NAME: the name, My API when it is not set\n- 3. GET / → { \"app\": the name }\n- 4. When ready, print: <name> is running on port <port>",
      "Port va nom kodda yozib qoʻyilgan. Ularni tashqariga chiqaring:\n- 1. PORT: tinglanadigan port, berilmagan boʻlsa 3000\n- 2. APP_NAME: nom, berilmagan boʻlsa My API\n- 3. GET / → { \"app\": nom }\n- 4. Tayyor boʻlganda chiqaring: <nom> is running on port <port>",
      "Порт и имя записаны в коде. Вынесите их наружу:\n- 1. PORT: порт, 3000 если не задан\n- 2. APP_NAME: имя, My API если не задано\n- 3. GET / → { \"app\": имя }\n- 4. Когда сервер готов, выведите: <имя> is running on port <порт>",
    ),
    difficulty: "EASY",
    estimatedMinutes: 10,
    starterJs: `const express = require("express");
const app = express();

const port = 8080;
const appName = "Test";

app.get("/", (req, res) => {
  res.json({ app: appName });
});

app.listen(port, () => {
  console.log(appName + " is running on port " + port);
});
`,
    checks: [
      c.run("defaults", tr("Without variables: My API on port 3000", "Oʻzgaruvchilarsiz: My API 3000-portda", "Без переменных: My API на порту 3000"), same("const port = Number(process.env.PORT ?? 3000);"), steps('const r = await t.request("GET", "/", { port: 3000 }); return [r.body, t.output()];', ['{"app":"My API"}', ["My API is running on port 3000"]])),
      c.run("custom", tr("With variables: their values", "Oʻzgaruvchilar bilan: ularning qiymatlari", "С переменными: их значения"), same('const appName = process.env.APP_NAME ?? "My API";'), steps('const r = await t.request("GET", "/", { port: 5050 }); return [r.body, t.output()];', ['{"app":"Shop"}', ["Shop is running on port 5050"]], env({ PORT: "5050", APP_NAME: "Shop" }))),
    ],
  },
  {
    code: "express-env-config",
    lesson: 83,
    kind: "CODE",
    title: tr("A checked configuration", "Tekshirilgan konfiguratsiya", "Проверенная конфигурация"),
    description: tr("Write loadConfig(env): numbers are numbers, and a missing secret stops the start.", "loadConfig(env) yozing: sonlar son boʻladi, maxfiy kalit yoʻqligi esa ishga tushishni toʻxtatadi.", "Напишите loadConfig(env): числа — это числа, а отсутствие секрета останавливает запуск."),
    learningObjective: tr("Convert and validate all settings in one function.", "Hamma sozlamani bitta funksiyada oʻgirish va tekshirish.", "Преобразовывать и проверять все настройки в одной функции."),
    instructions: tr(
      "Write loadConfig(env), which receives an object such as process.env and returns { port, mode, apiKey, corsOrigins }:\n- 1. port: a number from PORT, 3000 by default. Not a whole number from 1 to 65535 → throw an Error with the message PORT is not valid\n- 2. mode: NODE_ENV, development by default\n- 3. apiKey: API_KEY. Missing or empty → throw an Error with the message API_KEY is required\n- 4. corsOrigins: an array from CORS_ORIGINS, which is separated by commas (\"https://a.uz, https://b.uz\"), without spaces; [] when it is not set\nThe function must read only its argument. The server below uses it with a test key.",
      "process.env kabi obyekt olib, { port, mode, apiKey, corsOrigins } qaytaradigan loadConfig(env) ni yozing:\n- 1. port: PORT’dan olingan son, default 3000. 1 dan 65535 gacha butun son boʻlmasa → PORT is not valid xabarli Error throw qiling\n- 2. mode: NODE_ENV, default development\n- 3. apiKey: API_KEY. Yoʻq yoki boʻsh boʻlsa → API_KEY is required xabarli Error throw qiling\n- 4. corsOrigins: vergul bilan ajratilgan CORS_ORIGINS’dan (\"https://a.uz, https://b.uz\") boʻsh joylarsiz massiv; berilmagan boʻlsa []\nFunksiya faqat oʻz argumentini oʻqishi kerak. Pastdagi server uni test kaliti bilan ishlatadi.",
      "Напишите loadConfig(env), которая получает объект вроде process.env и возвращает { port, mode, apiKey, corsOrigins }:\n- 1. port: число из PORT, по умолчанию 3000. Не целое от 1 до 65535 → выбросьте Error с сообщением PORT is not valid\n- 2. mode: NODE_ENV, по умолчанию development\n- 3. apiKey: API_KEY. Нет или пусто → выбросьте Error с сообщением API_KEY is required\n- 4. corsOrigins: массив из CORS_ORIGINS через запятую (\"https://a.uz, https://b.uz\") без пробелов; [] если не задано\nФункция должна читать только свой аргумент. Сервер ниже использует её с тестовым ключом.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");

function loadConfig(env) {
  return {
    port: 3000,
  };
}

const config = loadConfig({ API_KEY: "local-test-key", ...process.env });
const app = express();

app.get("/mode", (req, res) => res.json({ mode: config.mode }));

app.listen(config.port);
`,
    checks: [
      c.run("defaults", tr("Only API_KEY is needed", "Faqat API_KEY shart", "Нужен только API_KEY"), tr("Give the other settings their defaults with ??.", "Qolgan sozlamalarga ?? bilan default bering.", "Задайте остальным настройкам значения по умолчанию через ??."), steps('return loadConfig({ API_KEY: "k" });', { port: 3000, mode: "development", apiKey: "k", corsOrigins: [] })),
      c.run("custom", tr("Values are converted: a number and an array", "Qiymatlar oʻgiriladi: son va massiv", "Значения преобразуются: число и массив"), same('env.CORS_ORIGINS.split(",").map((s) => s.trim())'), steps('return loadConfig({ API_KEY: "k", PORT: "8081", NODE_ENV: "production", CORS_ORIGINS: "https://a.uz, https://b.uz" });', { port: 8081, mode: "production", apiKey: "k", corsOrigins: ["https://a.uz", "https://b.uz"] })),
      c.run("errors", tr("Wrong settings stop the start with a clear message", "Notoʻgʻri sozlama aniq xabar bilan ishga tushishni toʻxtatadi", "Неверные настройки останавливают запуск с понятным сообщением"), same('throw new Error("API_KEY is required");'), steps('const message = (e) => { try { loadConfig(e); return "no error"; } catch (error) { return error.message; } }; return [message({}), message({ API_KEY: "" }), message({ API_KEY: "k", PORT: "abc" }), message({ API_KEY: "k", PORT: "70000" })];', ["API_KEY is required", "API_KEY is required", "PORT is not valid", "PORT is not valid"])),
      c.run("server", tr("The server uses the configuration", "Server konfiguratsiyadan foydalanadi", "Сервер использует конфигурацию"), tr("Return mode from loadConfig.", "loadConfig’dan mode’ni qaytaring.", "Верните mode из loadConfig."), steps('const r = await t.request("GET", "/mode", { port: 6060 }); return r.body;', '{"mode":"production"}', env({ PORT: "6060", NODE_ENV: "production" }))),
    ],
  },
  {
    code: "express-env-modes",
    lesson: 83,
    kind: "CODE",
    title: tr("Development and production", "Development va production", "Разработка и продакшен"),
    description: tr("Load .env, protect a route with a key and hide error details in production.", ".env’ni yuklang, marshrutni kalit bilan himoyalang va productionda xato tafsilotlarini yashiring.", "Загрузите .env, защитите маршрут ключом и скройте детали ошибок в продакшене."),
    learningObjective: tr("Use a .env file, and change behaviour by NODE_ENV without leaking secrets.", ".env faylidan foydalanish va maxfiy kalitni oshkor qilmasdan NODE_ENV boʻyicha ishlash.", "Использовать файл .env и менять поведение по NODE_ENV, не раскрывая секретов."),
    instructions: tr(
      "The project folder already has a .env file with APP_NAME, PORT and API_KEY.\n- 1. Load it with process.loadEnvFile() and listen on PORT.\n- 2. GET /config → { \"app\": APP_NAME, \"mode\": NODE_ENV } and nothing else, above all not the key\n- 3. GET /private → { \"ok\": true } when the header X-Api-Key equals API_KEY, otherwise 401 { \"error\": \"Invalid API key\" }\n- 4. The error middleware answers 500: in production { \"error\": \"Internal server error\" }, in any other mode { \"error\": the real message }. GET /bug tests it.\nDo not write the key in your code.",
      "Loyiha papkasida APP_NAME, PORT va API_KEY bor .env fayli tayyor turadi.\n- 1. Uni process.loadEnvFile() bilan yuklang va PORT’ni tinglang.\n- 2. GET /config → { \"app\": APP_NAME, \"mode\": NODE_ENV }, boshqa hech narsa emas, ayniqsa kalit\n- 3. GET /private → X-Api-Key headeri API_KEY’ga teng boʻlsa { \"ok\": true }, aks holda 401 { \"error\": \"Invalid API key\" }\n- 4. Xato middleware’i 500 javob beradi: productionda { \"error\": \"Internal server error\" }, boshqa rejimlarda { \"error\": haqiqiy xabar }. Uni GET /bug sinaydi.\nKalitni kodingizga yozmang.",
      "В папке проекта уже есть файл .env с APP_NAME, PORT и API_KEY.\n- 1. Загрузите его через process.loadEnvFile() и слушайте PORT.\n- 2. GET /config → { \"app\": APP_NAME, \"mode\": NODE_ENV } и ничего больше, тем более не ключ\n- 3. GET /private → { \"ok\": true }, если заголовок X-Api-Key равен API_KEY, иначе 401 { \"error\": \"Invalid API key\" }\n- 4. Middleware ошибок отвечает 500: в production { \"error\": \"Internal server error\" }, в других режимах { \"error\": настоящее сообщение }. Его проверяет GET /bug.\nНе пишите ключ в коде.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `// Load .env first

const express = require("express");
const app = express();

// GET /config

// GET /private

app.get("/bug", (req, res) => {
  throw new Error("Cannot read table users");
});

// The error middleware

app.listen(process.env.PORT);
`,
    checks: [
      c.source("load", tr("The .env file is loaded", ".env fayli yuklangan", "Файл .env загружен"), same("process.loadEnvFile();"), { uses: ["process\\s*\\.\\s*loadEnvFile\\s*\\("] }),
      c.run("config", tr("GET /config shows the name and the mode only", "GET /config faqat nom va rejimni koʻrsatadi", "GET /config показывает только имя и режим"), tr("Name the two fields yourself; never send the whole process.env.", "Ikki maydonni oʻzingiz sanab yozing; butun process.env’ni hech qachon yubormang.", "Перечислите два поля сами; никогда не отправляйте весь process.env."), steps('const r = await t.request("GET", "/config", { port: 4000 }); return JSON.parse(r.body);', { app: "CodeArena API", mode: "development" })),
      c.run("private", tr("GET /private opens with the key from the environment", "GET /private muhitdagi kalit bilan ochiladi", "GET /private открывается ключом из окружения"), tr("Compare req.get(\"X-Api-Key\") with process.env.API_KEY, not with a text in the code.", "req.get(\"X-Api-Key\") ni koddagi matn bilan emas, process.env.API_KEY bilan solishtiring.", "Сравнивайте req.get(\"X-Api-Key\") с process.env.API_KEY, а не с текстом в коде."), calls([["GET /private", undefined, { "x-api-key": "practice-key" }], ["GET /private", undefined, { "x-api-key": "no" }], "GET /private"], [[200, { ok: true }], [401, { error: "Invalid API key" }], [401, { error: "Invalid API key" }]]), calls([["GET /private", undefined, { "x-api-key": "other" }], ["GET /private", undefined, { "x-api-key": "practice-key" }]], [[200, { ok: true }], [401, { error: "Invalid API key" }]], env({ API_KEY: "other" }))),
      c.run("errors", tr("Error details are hidden in production only", "Xato tafsilotlari faqat productionda yashiriladi", "Детали ошибки скрыты только в продакшене"), same('process.env.NODE_ENV === "production" ? "Internal server error" : err.message'), calls(["GET /bug"], [[500, { error: "Cannot read table users" }]]), calls(["GET /bug"], [[500, { error: "Internal server error" }]], env({ NODE_ENV: "production" }))),
    ],
  },

  // ─── 84. API testing ───
  {
    code: "express-first-tests",
    lesson: 84,
    kind: "CODE",
    title: tr("Your first API tests", "Birinchi API testlaringiz", "Ваши первые тесты API"),
    description: tr("Test two endpoints of a given app. Your tests are checked against broken copies.", "Berilgan ilovaning ikki endpointini sinang. Testlaringiz buzilgan nusxalarda tekshiriladi.", "Протестируйте два эндпоинта данного приложения. Ваши тесты проверят на сломанных копиях."),
    learningObjective: tr("Start an app in a test, call it with fetch and compare the answer.", "Test ichida ilovani ishga tushirish, uni fetch bilan chaqirish va javobni solishtirish.", "Запускать приложение в тесте, вызывать его через fetch и сравнивать ответ."),
    instructions: tr(
      "The file notes-app.js from the lesson is ready next to index.js, and the server is started for you. Write at least two tests:\n- 1. GET /health answers 200 with { \"status\": \"ok\" }\n- 2. GET /notes answers 200 with exactly one note: { \"id\": 1, \"text\": \"Learn Express\" }\nCheck both the status and the body. The tests must pass with the given app and fail when it is broken.",
      "Darsdagi notes-app.js fayli index.js yonida tayyor, server ham siz uchun ishga tushirilgan. Kamida ikkita test yozing:\n- 1. GET /health { \"status\": \"ok\" } bilan 200 javob beradi\n- 2. GET /notes aynan bitta eslatma bilan 200 javob beradi: { \"id\": 1, \"text\": \"Learn Express\" }\nStatusni ham, body’ni ham tekshiring. Testlar berilgan ilovada oʻtishi va u buzilganda yiqilishi kerak.",
      "Файл notes-app.js из урока уже лежит рядом с index.js, сервер тоже запускается за вас. Напишите минимум два теста:\n- 1. GET /health отвечает 200 с { \"status\": \"ok\" }\n- 2. GET /notes отвечает 200 ровно с одной заметкой: { \"id\": 1, \"text\": \"Learn Express\" }\nПроверяйте и статус, и тело. Тесты должны проходить на данном приложении и падать, когда оно сломано.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./notes-app");

let server;
let baseUrl;

before(() => {
  server = createApp().listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});

after(() => server.close());

test("GET /health", async () => {
  const response = await fetch(baseUrl + "/health");
  // Compare the status and the body
});

// A test for GET /notes
`,
    checks: [
      c.run("pass", tr("At least two tests pass with the correct app", "Toʻgʻri ilovada kamida ikkita test oʻtadi", "На правильном приложении проходят минимум два теста"), tr("Each test needs a name and an async function; await both fetch and response.json().", "Har bir testga nom va async funksiya kerak; fetch’ni ham, response.json() ni ham await qiling.", "Каждому тесту нужны имя и async-функция; ожидайте и fetch, и response.json()."), allPass(2)),
      c.run("health", tr("The tests notice a broken /health", "Testlar buzilgan /health’ni sezadi", "Тесты замечают сломанный /health"), same('assert.equal(response.status, 200); assert.deepEqual(await response.json(), { status: "ok" });'), notices('{ status: "ok" }', '{ status: "down" }'), notices('app.get("/health", (req, res) => {', 'app.get("/health", (req, res) => { res.status(500);')),
      c.run("notes", tr("The tests notice a broken list", "Testlar buzilgan roʻyxatni sezadi", "Тесты замечают сломанный список"), same('assert.deepEqual(await response.json(), [{ id: 1, text: "Learn Express" }]);'), notices("res.json(notes);", "res.json([]);"), notices("res.json(notes);", "res.status(202).json(notes);")),
    ],
  },
  {
    code: "express-crud-tests",
    lesson: 84,
    kind: "CODE",
    title: tr("Test success and failure", "Muvaffaqiyat va xatoni sinang", "Проверяйте успех и ошибки"),
    description: tr("Cover creating, missing and deleting notes, so that no bug gets through.", "Eslatma yaratish, topilmaslik va oʻchirishni qamrab oling, birorta bug oʻtib ketmasin.", "Покройте создание, отсутствие и удаление заметок, чтобы ни один баг не прошёл."),
    learningObjective: tr("Send JSON in a test and check error cases.", "Testda JSON yuborish va xato holatlarini tekshirish.", "Отправлять JSON в тесте и проверять случаи ошибок."),
    instructions: tr(
      "Write at least five tests for notes-app.js:\n- 1. POST /notes with { \"text\": \" Read \" } → 201, and the text is trimmed: Read\n- 2. A created note can be read with GET /notes/:id\n- 3. POST /notes with an empty text → 400\n- 4. GET /notes/999 → 404 with { \"error\": \"Note not found\" }\n- 5. DELETE of a note → 204, and after that GET of the same note → 404\nThe checker breaks one of these at a time and expects a test to fail. The tests share one server: use the id you got, not a guessed one.",
      "notes-app.js uchun kamida beshta test yozing:\n- 1. { \"text\": \" Read \" } bilan POST /notes → 201, matn esa trim qilingan: Read\n- 2. Yaratilgan eslatmani GET /notes/:id bilan oʻqish mumkin\n- 3. Boʻsh matn bilan POST /notes → 400\n- 4. GET /notes/999 → { \"error\": \"Note not found\" } bilan 404\n- 5. Eslatmani DELETE qilish → 204, shundan keyin oʻsha eslatmaga GET → 404\nTekshiruvchi har safar bittasini buzadi va biror test yiqilishini kutadi. Testlar bitta serverdan foydalanadi: id’ni taxmin qilmang, olingan id’ni ishlating.",
      "Напишите минимум пять тестов для notes-app.js:\n- 1. POST /notes с { \"text\": \" Read \" } → 201, текст обрезан: Read\n- 2. Созданную заметку можно прочитать через GET /notes/:id\n- 3. POST /notes с пустым текстом → 400\n- 4. GET /notes/999 → 404 с { \"error\": \"Note not found\" }\n- 5. DELETE заметки → 204, после этого GET той же заметки → 404\nПроверка каждый раз ломает что-то одно и ждёт, что какой-то тест упадёт. У тестов один сервер: используйте полученный id, а не угаданный.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 30,
    starterJs: `const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./notes-app");

let server;
let baseUrl;

before(() => {
  server = createApp().listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});

after(() => server.close());

function createNote(text) {
  return fetch(baseUrl + "/notes", {
    method: "POST",
    // The header and the body
  });
}

test("creates a note", async () => {
  const response = await createNote(" Read ");
  assert.equal(response.status, 201);
});
`,
    checks: [
      c.run("pass", tr("At least five tests pass with the correct app", "Toʻgʻri ilovada kamida beshta test oʻtadi", "На правильном приложении проходят минимум пять тестов"), tr('createNote needs headers: { "Content-Type": "application/json" } and body: JSON.stringify({ text }).', 'createNote’ga headers: { "Content-Type": "application/json" } va body: JSON.stringify({ text }) kerak.', 'createNote нужны headers: { "Content-Type": "application/json" } и body: JSON.stringify({ text }).'), allPass(5)),
      c.run("create", tr("The tests notice a wrong create", "Testlar notoʻgʻri yaratishni sezadi", "Тесты замечают неверное создание"), tr("Check the status 201 and the text of the created note, and read the note back.", "201 statusini va yaratilgan eslatma matnini tekshiring, eslatmani qayta oʻqing.", "Проверьте статус 201 и текст созданной заметки и прочитайте её снова."), notices("res.status(201)", "res.status(200)"), notices("text: text.trim()", "text"), notices("notes.push(note);", "")),
      c.run("invalid", tr("The tests notice a missing validation", "Testlar validatsiya yoʻqligini sezadi", "Тесты замечают отсутствие валидации"), same('assert.equal((await createNote("")).status, 400);'), notices('text.trim() === ""', "false")),
      c.run("missing", tr("The tests notice a wrong 404", "Testlar notoʻgʻri 404’ni sezadi", "Тесты замечают неверный 404"), tr("Check the status and the error text of GET /notes/999.", "GET /notes/999 statusini va xato matnini tekshiring.", "Проверьте статус и текст ошибки GET /notes/999."), notices('if (!note) return res.status(404).json({ error: "Note not found" });', "if (!note) return res.json(null);"), notices('if (!note) return res.status(404).json({ error: "Note not found" });', 'if (!note) return res.status(404).json({ error: "Oops" });')),
      c.run("delete", tr("The tests notice a delete that deletes nothing", "Testlar hech narsani oʻchirmaydigan delete’ni sezadi", "Тесты замечают удаление, которое ничего не удаляет"), tr("After the 204, ask for the same note again and expect 404.", "204’dan keyin oʻsha eslatmani yana soʻrang va 404 kuting.", "После 204 запросите ту же заметку снова и ждите 404."), notices("notes.splice(index, 1);", ""), notices("res.status(204).end()", "res.status(200).end()")),
    ],
  },
  {
    code: "express-testable-app",
    lesson: 84,
    kind: "CODE",
    title: tr("An app that can be tested", "Sinash mumkin boʻlgan ilova", "Приложение, которое можно тестировать"),
    description: tr("Separate the app from listen, so that every test gets a fresh one.", "Ilovani listen’dan ajrating, har bir test yangi ilova olsin.", "Отделите приложение от listen, чтобы каждый тест получал новое."),
    learningObjective: tr("Export createApp and pass dependencies such as the clock into it.", "createApp’ni eksport qilish va unga soat kabi bogʻliqliklarni uzatish.", "Экспортировать createApp и передавать в него зависимости, например часы."),
    instructions: tr(
      "This server cannot be tested: it starts by itself, its data is shared, and the date changes every time.\n- 1. Move everything into createApp({ now }), which returns the app. now is a function that gives the current date as text.\n- 2. Each call of createApp has its own messages.\n- 3. Do not call listen, and export the function: module.exports = { createApp };\n- 4. Without now, createApp() must still work and use new Date().toISOString().",
      "Bu serverni sinab boʻlmaydi: u oʻzi ishga tushadi, maʼlumoti umumiy, sana esa har safar oʻzgaradi.\n- 1. Hammasini app qaytaradigan createApp({ now }) ichiga koʻchiring. now — joriy sanani matn qilib beradigan funksiya.\n- 2. createApp’ning har bir chaqiruvi oʻz xabarlariga ega boʻlsin.\n- 3. listen’ni chaqirmang va funksiyani eksport qiling: module.exports = { createApp };\n- 4. now berilmasa ham createApp() ishlashi va new Date().toISOString() dan foydalanishi kerak.",
      "Этот сервер нельзя протестировать: он запускается сам, данные общие, а дата каждый раз другая.\n- 1. Перенесите всё в createApp({ now }), которая возвращает app. now — функция, дающая текущую дату текстом.\n- 2. У каждого вызова createApp свои сообщения.\n- 3. Не вызывайте listen и экспортируйте функцию: module.exports = { createApp };\n- 4. Без now вызов createApp() тоже должен работать и использовать new Date().toISOString().",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");

const app = express();
const messages = [];

app.use(express.json());

app.get("/messages", (req, res) => res.json(messages));

app.post("/messages", (req, res) => {
  const message = { text: req.body.text, createdAt: new Date().toISOString() };
  messages.push(message);
  res.status(201).json(message);
});

app.listen(3000);
`,
    checks: [
      c.run("export", tr("createApp is exported and nothing listens yet", "createApp eksport qilingan va hali hech narsa tinglamaydi", "createApp экспортирован, и пока никто не слушает порт"), tr("Remove app.listen and write module.exports = { createApp };", "app.listen’ni olib tashlang va module.exports = { createApp }; deb yozing.", "Уберите app.listen и напишите module.exports = { createApp };"), steps('const busy = await fetch("http://localhost:3000/messages").then(() => true, () => false); return [typeof module.exports.createApp, busy];', ["function", false])),
      c.run("clock", tr("The date comes from now()", "Sana now() dan keladi", "Дата приходит из now()"), same("createdAt: now()"), steps('module.exports.createApp({ now: () => "2026-01-01" }).listen(3000); const r = await send("POST /messages", { text: "Hi" }); return [r.status, r.data];', [201, { text: "Hi", createdAt: "2026-01-01" }])),
      c.run("fresh", tr("Two apps do not share messages", "Ikki ilova xabarlarni boʻlishmaydi", "Два приложения не делят сообщения"), tr("Create the messages array inside createApp.", "messages massivini createApp ichida yarating.", "Создавайте массив messages внутри createApp."), steps('const { createApp } = module.exports; createApp({ now: () => "x" }).listen(4001); createApp({ now: () => "x" }).listen(4002); await t.request("POST", "/messages", { port: 4001, body: { text: "A" } }); const a = await t.request("GET", "/messages", { port: 4001 }); const b = await t.request("GET", "/messages", { port: 4002 }); return [JSON.parse(a.body).length, JSON.parse(b.body).length];', [1, 0])),
      c.run("default", tr("createApp() works without arguments", "createApp() argumentlarsiz ham ishlaydi", "createApp() работает без аргументов"), same("function createApp({ now = () => new Date().toISOString() } = {})"), steps('module.exports.createApp().listen(3000); const r = await send("POST /messages", { text: "Hi" }); return /^\\d{4}-\\d\\d-\\d\\dT/.test(r.data.createdAt);', true)),
    ],
  },

  // ─── 85. Task Management REST API ───
  {
    code: "express-tasks-core",
    lesson: 85,
    kind: "PROJECT",
    title: tr("Stage 1: server, router, create and read", "1-bosqich: server, router, yaratish va oʻqish", "Этап 1: сервер, роутер, создание и чтение"),
    description: tr("Lay the foundation of the Task Management API.", "Task Management API’ning poydevorini quring.", "Заложите основу Task Management API."),
    learningObjective: tr("Start a project with middleware, a router and the first endpoints.", "Loyihani middleware, router va birinchi endpointlar bilan boshlash.", "Начать проект с middleware, роутера и первых эндпоинтов."),
    instructions: tr(
      "Create the server from an empty file.\n- 1. Express server on port 3000 with express.json().\n- 2. A logger middleware prints every request as GET /api/tasks.\n- 3. GET /health → { \"status\": \"ok\" }\n- 4. A router mounted at /api/tasks:\n- GET /api/tasks → all tasks, [] at first\n- POST /api/tasks with { \"title\": \"Learn Express\" } → 201 { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }\n- GET /api/tasks/1 → the task, or 404 { \"error\": \"Task not found\" }\n- 5. Any other address → 404 { \"error\": \"Not found\" }",
      "Serverni boʻsh fayldan yarating.\n- 1. express.json() bilan 3000-portdagi Express server.\n- 2. Logger middleware har bir soʻrovni GET /api/tasks koʻrinishida chiqaradi.\n- 3. GET /health → { \"status\": \"ok\" }\n- 4. /api/tasks’ga ulangan router:\n- GET /api/tasks → hamma tasklar, boshida []\n- { \"title\": \"Learn Express\" } bilan POST /api/tasks → 201 { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }\n- GET /api/tasks/1 → task yoki 404 { \"error\": \"Task not found\" }\n- 5. Boshqa har qanday manzil → 404 { \"error\": \"Not found\" }",
      "Создайте сервер с пустого файла.\n- 1. Сервер Express на порту 3000 с express.json().\n- 2. Middleware-логгер печатает каждый запрос в виде GET /api/tasks.\n- 3. GET /health → { \"status\": \"ok\" }\n- 4. Роутер, подключённый к /api/tasks:\n- GET /api/tasks → все задачи, сначала []\n- POST /api/tasks с { \"title\": \"Learn Express\" } → 201 { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }\n- GET /api/tasks/1 → задача или 404 { \"error\": \"Task not found\" }\n- 5. Любой другой адрес → 404 { \"error\": \"Not found\" }",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 30,
    starterJs: `// Task Management REST API, stage 1
// 1. express, app, express.json()
// 2. logger
// 3. tasksRouter: GET /, GET /:id, POST /
// 4. /health, the router, 404, listen
`,
    checks: [
      c.source("router", tr("The task routes are on a router", "Task marshrutlari routerda", "Маршруты задач находятся в роутере"), same("const tasksRouter = express.Router();"), { uses: ["\\bRouter\\s*\\("] }),
      c.run("base", tr("The server is healthy and unknown addresses get 404", "Server ishlaydi, nomaʼlum manzillar 404 oladi", "Сервер жив, неизвестные адреса получают 404"), tr("Put the 404 answer after all routes.", "404 javobini hamma marshrutlardan keyin qoʻying.", "Поставьте ответ 404 после всех маршрутов."), calls(["GET /health", "GET /api/users"], [[200, { status: "ok" }], [404, { error: "Not found" }]])),
      c.run("logger", tr("Every request is printed", "Har bir soʻrov chiqariladi", "Печатается каждый запрос"), same('console.log(req.method + " " + req.originalUrl); next();'), steps('await send("GET /api/tasks", null); await send("GET /nope", null); return t.output().slice(-2);', ["GET /api/tasks", "GET /nope"])),
      c.run("create-read", tr("Tasks are created and read", "Tasklar yaratiladi va oʻqiladi", "Задачи создаются и читаются"), same('const task = { id: nextId++, title: req.body.title, status: "todo" };'), calls(["GET /api/tasks", ["POST /api/tasks", { title: "Learn Express" }], ["POST /api/tasks", { title: "Rest" }], "GET /api/tasks/2", "GET /api/tasks"], [[200, []], [201, { id: 1, title: "Learn Express", status: "todo" }], [201, { id: 2, title: "Rest", status: "todo" }], [200, { id: 2, title: "Rest", status: "todo" }], [200, [{ id: 1, title: "Learn Express", status: "todo" }, { id: 2, title: "Rest", status: "todo" }]]])),
      c.run("missing", tr("An unknown task gets 404", "Nomaʼlum task 404 oladi", "Неизвестная задача получает 404"), same('res.status(404).json({ error: "Task not found" })'), call("GET /api/tasks/5", 404, { error: "Task not found" })),
    ],
  },
  {
    code: "express-tasks-crud",
    lesson: 85,
    kind: "PROJECT",
    title: tr("Stage 2: update, delete, validate", "2-bosqich: yangilash, oʻchirish, validatsiya", "Этап 2: обновление, удаление, валидация"),
    description: tr("Finish CRUD and refuse data that makes no sense.", "CRUD’ni yakunlang va maʼnosiz maʼlumotni rad eting.", "Завершите CRUD и отклоняйте бессмысленные данные."),
    learningObjective: tr("Combine CRUD, filtering and validation in one router.", "CRUD, filtr va validatsiyani bitta routerda birlashtirish.", "Объединить CRUD, фильтр и валидацию в одном роутере."),
    instructions: tr(
      "The first stage is given. Add:\n- 1. PATCH /api/tasks/:id with title and/or status → 200 and the task; other fields stay the same\n- 2. DELETE /api/tasks/:id → 204\n- 3. GET /api/tasks?status=done → only the tasks with that status\n- 4. Validation in POST and PATCH → 400 { \"errors\": [ … ] } with, in this order:\n- title must be a non-empty string (the title is required in POST; in PATCH only if it was sent)\n- status must be todo, in-progress or done (only if it was sent)\n- 5. The title is stored trimmed. POST may also set the status, todo by default.\nAn unknown id is 404 { \"error\": \"Task not found\" } on every route.",
      "Birinchi bosqich berilgan. Quyidagilarni qoʻshing:\n- 1. title va/yoki status bilan PATCH /api/tasks/:id → 200 va task; boshqa maydonlar oʻzgarmaydi\n- 2. DELETE /api/tasks/:id → 204\n- 3. GET /api/tasks?status=done → faqat shu statusdagi tasklar\n- 4. POST va PATCH’da validatsiya → 400 { \"errors\": [ … ] }, shu tartibda:\n- title must be a non-empty string (POST’da title majburiy; PATCH’da faqat yuborilgan boʻlsa)\n- status must be todo, in-progress or done (faqat yuborilgan boʻlsa)\n- 5. title trim qilib saqlanadi. POST status ham berishi mumkin, default todo.\nNomaʼlum id har bir marshrutda 404 { \"error\": \"Task not found\" }.",
      "Первый этап дан. Добавьте:\n- 1. PATCH /api/tasks/:id с title и/или status → 200 и задача; остальные поля не меняются\n- 2. DELETE /api/tasks/:id → 204\n- 3. GET /api/tasks?status=done → только задачи с этим статусом\n- 4. Валидация в POST и PATCH → 400 { \"errors\": [ … ] } в таком порядке:\n- title must be a non-empty string (в POST title обязателен; в PATCH — только если прислан)\n- status must be todo, in-progress or done (только если прислан)\n- 5. title хранится обрезанным. POST может задать и status, по умолчанию todo.\nНеизвестный id — 404 { \"error\": \"Task not found\" } на каждом маршруте.",
    ),
    difficulty: "ADVANCED",
    estimatedMinutes: 40,
    starterJs: TASKS_STAGE_1,
    checks: [
      c.run("update", tr("PATCH changes only what was sent", "PATCH faqat yuborilganini oʻzgartiradi", "PATCH меняет только присланное"), tr("Check each field for undefined before you assign it.", "Har bir maydonni berishdan oldin undefined’ga tekshiring.", "Перед присваиванием проверяйте каждое поле на undefined."), calls([["POST /api/tasks", { title: "A" }], ["PATCH /api/tasks/1", { status: "done" }], ["PATCH /api/tasks/1", { title: " B " }]], [[201, { id: 1, title: "A", status: "todo" }], [200, { id: 1, title: "A", status: "done" }], [200, { id: 1, title: "B", status: "done" }]])),
      c.run("delete", tr("DELETE removes the task", "DELETE taskni oʻchiradi", "DELETE удаляет задачу"), same("tasks.splice(index, 1); res.status(204).end();"), calls([["POST /api/tasks", { title: "A" }], ["POST /api/tasks", { title: "B" }], "DELETE /api/tasks/1", "GET /api/tasks/1", "GET /api/tasks"], [[201, { id: 1, title: "A", status: "todo" }], [201, { id: 2, title: "B", status: "todo" }], [204, ""], [404, { error: "Task not found" }], [200, [{ id: 2, title: "B", status: "todo" }]]])),
      c.run("filter", tr("?status= filters the list", "?status= roʻyxatni filtrlaydi", "?status= фильтрует список"), same("tasks.filter((item) => item.status === req.query.status)"), calls([["POST /api/tasks", { title: "A", status: "done" }], ["POST /api/tasks", { title: "B" }], "GET /api/tasks?status=done", "GET /api/tasks?status=in-progress"], [[201, { id: 1, title: "A", status: "done" }], [201, { id: 2, title: "B", status: "todo" }], [200, [{ id: 1, title: "A", status: "done" }]], [200, []]])),
      c.run("validate-create", tr("POST refuses wrong tasks and adds nothing", "POST notoʻgʻri tasklarni rad etadi va hech narsa qoʻshmaydi", "POST отклоняет неверные задачи и ничего не добавляет"), tr("Collect the messages in an array; start from req.body ?? {}.", "Xabarlarni massivga yigʻing; req.body ?? {} dan boshlang.", "Соберите сообщения в массив; начните с req.body ?? {}."), call(["POST /api/tasks", { title: "  ", status: "later" }], 400, { errors: ["title must be a non-empty string", "status must be todo, in-progress or done"] }), calls(["POST /api/tasks", ["POST /api/tasks", { title: 5 }], "GET /api/tasks"], [[400, { errors: ["title must be a non-empty string"] }], [400, { errors: ["title must be a non-empty string"] }], [200, []]])),
      c.run("validate-update", tr("PATCH validates what was sent and keeps the task", "PATCH yuborilganini tekshiradi va taskni saqlab qoladi", "PATCH проверяет присланное и сохраняет задачу"), tr("In PATCH a missing title is fine, but an empty one is not.", "PATCH’da title yoʻqligi mumkin, boʻsh boʻlishi mumkin emas.", "В PATCH отсутствие title допустимо, а пустой — нет."), calls([["POST /api/tasks", { title: "A" }], ["PATCH /api/tasks/1", { title: "" }], ["PATCH /api/tasks/1", { status: "x" }], "GET /api/tasks/1"], [[201, { id: 1, title: "A", status: "todo" }], [400, { errors: ["title must be a non-empty string"] }], [400, { errors: ["status must be todo, in-progress or done"] }], [200, { id: 1, title: "A", status: "todo" }]])),
      c.run("missing", tr("An unknown id gets 404 on every route", "Nomaʼlum id har bir marshrutda 404 oladi", "Неизвестный id получает 404 на каждом маршруте"), tr("A findTask middleware saves you from repeating the check.", "findTask middleware’i tekshiruvni takrorlashdan qutqaradi.", "Middleware findTask избавит от повторения проверки."), calls(["GET /api/tasks/9", ["PATCH /api/tasks/9", { status: "done" }], "DELETE /api/tasks/9"], [[404, { error: "Task not found" }], [404, { error: "Task not found" }], [404, { error: "Task not found" }]])),
    ],
  },
  {
    code: "express-tasks-secure",
    lesson: 85,
    kind: "PROJECT",
    title: tr("Stage 3: configuration, key and errors", "3-bosqich: sozlamalar, kalit va xatolar", "Этап 3: конфигурация, ключ и ошибки"),
    description: tr("Prepare the API for real life: environment variables, access and one error format.", "API’ni haqiqiy hayotga tayyorlang: environment variable’lar, ruxsat va bitta xato formati.", "Подготовьте API к реальной жизни: переменные окружения, доступ и один формат ошибок."),
    learningObjective: tr("Add environment configuration, a guard and central error handling to a working API.", "Ishlayotgan API’ga muhit sozlamalari, qoʻriqchi va markaziy xato boshqaruvini qoʻshish.", "Добавить к рабочему API конфигурацию окружения, охранника и центральную обработку ошибок."),
    instructions: tr(
      "The second stage is given and must keep working. Add:\n- 1. PORT from the environment, 3000 by default\n- 2. API_KEY from the environment. If it is not set, use dev-key and print with console.warn: API_KEY is not set, using dev-key\n- 3. A guard for /api/tasks: POST, PATCH and DELETE need the header X-Api-Key with that key, otherwise 401 { \"error\": \"Invalid API key\" }. GET stays open.\n- 4. An error middleware, the very last one: broken JSON → 400 { \"error\": \"Invalid JSON\" }; any other error → 500 { \"error\": \"Internal server error\" }\n- 5. To test it, add GET /api/crash, which throws an Error with any message.",
      "Ikkinchi bosqich berilgan va ishlashda davom etishi kerak. Quyidagilarni qoʻshing:\n- 1. Muhitdan PORT, default 3000\n- 2. Muhitdan API_KEY. Berilmagan boʻlsa dev-key’ni ishlating va console.warn bilan chiqaring: API_KEY is not set, using dev-key\n- 3. /api/tasks uchun qoʻriqchi: POST, PATCH va DELETE shu kalitli X-Api-Key headerini talab qiladi, aks holda 401 { \"error\": \"Invalid API key\" }. GET ochiq qoladi.\n- 4. Eng oxirida xato middleware’i: buzilgan JSON → 400 { \"error\": \"Invalid JSON\" }; boshqa har qanday xato → 500 { \"error\": \"Internal server error\" }\n- 5. Uni sinash uchun istalgan xabarli Error throw qiladigan GET /api/crash’ni qoʻshing.",
      "Второй этап дан и должен продолжать работать. Добавьте:\n- 1. PORT из окружения, по умолчанию 3000\n- 2. API_KEY из окружения. Если не задан, используйте dev-key и выведите через console.warn: API_KEY is not set, using dev-key\n- 3. Охранника для /api/tasks: POST, PATCH и DELETE требуют заголовок X-Api-Key с этим ключом, иначе 401 { \"error\": \"Invalid API key\" }. GET остаётся открытым.\n- 4. Middleware ошибок, самым последним: сломанный JSON → 400 { \"error\": \"Invalid JSON\" }; любая другая ошибка → 500 { \"error\": \"Internal server error\" }\n- 5. Для проверки добавьте GET /api/crash, который выбрасывает Error с любым сообщением.",
    ),
    difficulty: "ADVANCED",
    estimatedMinutes: 40,
    starterJs: TASKS_STAGE_2,
    checks: [
      c.run("config", tr("The port and the key come from the environment", "Port va kalit muhitdan keladi", "Порт и ключ приходят из окружения"), same("app.listen(Number(process.env.PORT ?? 3000));"), steps('const r = await t.request("POST", "/api/tasks", { port: 7070, body: { title: "A" }, headers: { "x-api-key": "k1" } }); return [r.status, t.errors()];', [201, []], env({ PORT: "7070", API_KEY: "k1" }))),
      c.run("default-key", tr("Without API_KEY it warns and uses dev-key", "API_KEY boʻlmasa ogohlantiradi va dev-key’ni ishlatadi", "Без API_KEY предупреждает и использует dev-key"), same('console.warn("API_KEY is not set, using dev-key");'), steps('const r = await send("POST /api/tasks", { title: "A" }, { "x-api-key": "dev-key" }); return [r.status, t.errors()[0] ?? null];', [201, "API_KEY is not set, using dev-key"])),
      c.run("guard", tr("Changing tasks needs the key, reading does not", "Tasklarni oʻzgartirish uchun kalit kerak, oʻqish uchun kerak emas", "Изменение задач требует ключ, чтение — нет"), tr('if (req.method === "GET") return next(); then compare req.get("X-Api-Key").', 'if (req.method === "GET") return next(); keyin req.get("X-Api-Key") ni solishtiring.', 'if (req.method === "GET") return next(); затем сравните req.get("X-Api-Key").'), calls([["POST /api/tasks", { title: "A" }], ["DELETE /api/tasks/1", undefined, { "x-api-key": "bad" }], ["PATCH /api/tasks/1", { status: "done" }], "GET /api/tasks", "GET /health"], [[401, { error: "Invalid API key" }], [401, { error: "Invalid API key" }], [401, { error: "Invalid API key" }], [200, []], [200, { status: "ok" }]], env({ API_KEY: "k1" }))),
      c.run("errors", tr("Errors have one safe JSON format", "Xatolar bitta xavfsiz JSON formatida", "Ошибки в одном безопасном формате JSON"), tr('(err, req, res, next) at the very end; err.type === "entity.parse.failed" means broken JSON.', 'Eng oxirida (err, req, res, next); err.type === "entity.parse.failed" — buzilgan JSON.', '(err, req, res, next) в самом конце; err.type === "entity.parse.failed" — сломанный JSON.'), calls([BROKEN_JSON, "GET /api/crash", "GET /api/none"], [[400, { error: "Invalid JSON" }], [500, { error: "Internal server error" }], [404, { error: "Not found" }]], env({ API_KEY: "k1" }))),
      c.run("still-works", tr("The task routes still work with the key", "Task marshrutlari kalit bilan ishlashda davom etadi", "Маршруты задач по-прежнему работают с ключом"), tr("The guard must call next() for the right key.", "Qoʻriqchi toʻgʻri kalit uchun next() ni chaqirishi kerak.", "Охранник должен вызывать next() для верного ключа."), calls([["POST /api/tasks", { title: "A" }, KEY], ["PATCH /api/tasks/1", { status: "done" }, KEY], "GET /api/tasks?status=done", ["POST /api/tasks", {}, KEY], ["DELETE /api/tasks/1", undefined, KEY], "GET /api/tasks/1"], [[201, { id: 1, title: "A", status: "todo" }], [200, { id: 1, title: "A", status: "done" }], [200, [{ id: 1, title: "A", status: "done" }]], [400, { errors: ["title must be a non-empty string"] }], [204, ""], [404, { error: "Task not found" }]], env({ API_KEY: "k1" }))),
    ],
  },
  {
    code: "express-tasks-tests",
    lesson: 85,
    kind: "PROJECT",
    title: tr("Stage 4: createApp and your own tests", "4-bosqich: createApp va oʻz testlaringiz", "Этап 4: createApp и собственные тесты"),
    description: tr("Finish the project: make the API testable and prove that it works.", "Loyihani yakunlang: API’ni sinaladigan qiling va ishlashini isbotlang.", "Завершите проект: сделайте API тестируемым и докажите, что он работает."),
    learningObjective: tr("Deliver an API together with the tests that protect it.", "API’ni uni himoya qiladigan testlar bilan birga topshirish.", "Сдать API вместе с тестами, которые его защищают."),
    instructions: tr(
      "A shorter version of the task API is given.\n- Part 1. Turn it into createApp({ apiKey }): it returns the app, every call has its own tasks, and nothing listens by itself. Export it: module.exports = { createApp };\n- Part 2. Write at least six tests in the same file. Start the app with createApp({ apiKey: \"test-key\" }).listen(0) in before and close it in after. Cover:\n- the health check\n- creating a task with the key (201 and the body)\n- creating without the key (401)\n- creating without a title (400)\n- changing the status (200)\n- deleting a task (204), and then not finding it (404)\nEvery test must compare something from the answer: the checker also runs your tests with a server whose answers are all wrong, and expects every test to fail.",
      "Task API’ning qisqaroq versiyasi berilgan.\n- 1-qism. Uni createApp({ apiKey }) ga aylantiring: u app qaytaradi, har bir chaqiruvda oʻz tasklari boʻladi va hech narsa oʻzi tinglamaydi. Eksport qiling: module.exports = { createApp };\n- 2-qism. Shu faylning oʻzida kamida oltita test yozing. before’da ilovani createApp({ apiKey: \"test-key\" }).listen(0) bilan ishga tushiring, after’da yoping. Quyidagilarni qamrab oling:\n- health tekshiruvi\n- kalit bilan task yaratish (201 va body)\n- kalitsiz yaratish (401)\n- title’siz yaratish (400)\n- statusni oʻzgartirish (200)\n- taskni oʻchirish (204) va keyin topa olmaslik (404)\nHar bir test javobdan nimanidir solishtirishi kerak: tekshiruvchi testlaringizni hamma javobi notoʻgʻri server bilan ham ishga tushiradi va har bir test yiqilishini kutadi.",
      "Дана более короткая версия API задач.\n- Часть 1. Превратите её в createApp({ apiKey }): она возвращает app, у каждого вызова свои задачи, и ничего не слушает порт само. Экспортируйте: module.exports = { createApp };\n- Часть 2. Напишите в том же файле минимум шесть тестов. Запустите приложение через createApp({ apiKey: \"test-key\" }).listen(0) в before и закройте в after. Покройте:\n- проверку health\n- создание задачи с ключом (201 и тело)\n- создание без ключа (401)\n- создание без title (400)\n- изменение статуса (200)\n- удаление задачи (204), после которого её нет (404)\nКаждый тест должен что-то сравнивать в ответе: проверка запускает ваши тесты и с сервером, у которого все ответы неверны, и ждёт, что упадёт каждый тест.",
    ),
    difficulty: "ADVANCED",
    estimatedMinutes: 50,
    starterJs: TASKS_STAGE_4,
    checks: [
      c.run("export", tr("createApp is exported and nothing listens by itself", "createApp eksport qilingan va hech narsa oʻzi tinglamaydi", "createApp экспортирован, и ничего не слушает само"), tr("Move the app into function createApp({ apiKey }) { … return app; } and remove app.listen(3000).", "Ilovani function createApp({ apiKey }) { … return app; } ichiga koʻchiring va app.listen(3000) ni olib tashlang.", "Перенесите приложение в function createApp({ apiKey }) { … return app; } и удалите app.listen(3000)."), steps('const busy = await fetch("http://localhost:3000/health").then(() => true, () => false); return [typeof module.exports.createApp, busy];', ["function", false])),
      c.run("api", tr("The API of createApp works with the given key", "createApp API’si berilgan kalit bilan ishlaydi", "API из createApp работает с переданным ключом"), tr("Compare X-Api-Key with the apiKey argument, not with a constant.", "X-Api-Key’ni konstanta bilan emas, apiKey argumenti bilan solishtiring.", "Сравнивайте X-Api-Key с аргументом apiKey, а не с константой."), steps('module.exports.createApp({ apiKey: "z9" }).listen(3000); const out = []; for (const [line, body, headers] of [["POST /api/tasks", { title: " A " }, { "x-api-key": "z9" }], ["POST /api/tasks", { title: "B" }, { "x-api-key": "test-key" }], ["PATCH /api/tasks/1", { status: "done" }, { "x-api-key": "z9" }], ["DELETE /api/tasks/1", null, { "x-api-key": "z9" }], ["GET /api/tasks/1", null]]) { const r = await send(line, body, headers); out.push([r.status, r.data]); } return out;', [[201, { id: 1, title: "A", status: "todo" }], [401, { error: "Invalid API key" }], [200, { id: 1, title: "A", status: "done" }], [204, ""], [404, { error: "Task not found" }]])),
      c.run("fresh", tr("Every app has its own tasks", "Har bir ilovaning oʻz tasklari bor", "У каждого приложения свои задачи"), tr("Create tasks and nextId inside createApp.", "tasks va nextId’ni createApp ichida yarating.", "Создавайте tasks и nextId внутри createApp."), steps('const { createApp } = module.exports; createApp({ apiKey: "a" }).listen(4001); createApp({ apiKey: "b" }).listen(4002); const make = (port, key) => t.request("POST", "/api/tasks", { port, body: { title: "T" }, headers: { "x-api-key": key } }); await make(4001, "a"); return JSON.parse((await make(4002, "b")).body).id;', 1)),
      c.run("tests-pass", tr("At least six tests pass", "Kamida oltita test oʻtadi", "Проходят минимум шесть тестов"), tr("Start your own server in before with createApp({ apiKey: \"test-key\" }).listen(0).", "before’da oʻz serveringizni createApp({ apiKey: \"test-key\" }).listen(0) bilan ishga tushiring.", "Запустите свой сервер в before через createApp({ apiKey: \"test-key\" }).listen(0)."), allPass(6)),
      c.run("tests-strict", tr("Every test fails when the answers are wrong", "Javoblar notoʻgʻri boʻlganda har bir test yiqiladi", "Каждый тест падает, когда ответы неверны"), tr("Each test needs an assert on response.status or on the body.", "Har bir testda response.status yoki body uchun assert boʻlishi kerak.", "В каждом тесте нужен assert для response.status или тела."), steps("const r = await t.tests(); return [r.length >= 6, r.filter((x) => x.passed).length];", [true, 0], 'const real = globalThis.fetch; globalThis.fetch = async (...args) => { const r = await real(...args); return { ...r, status: 599, ok: false, json: async () => ({ wrong: true }), text: async () => "wrong" }; };')),
      c.run("tests-cover", tr("The tests cover 201, 204, 400, 401 and 404", "Testlar 201, 204, 400, 401 va 404’ni qamraydi", "Тесты покрывают 201, 204, 400, 401 и 404"), tr("Look at the list in the task: one of the cases is never requested.", "Vazifadagi roʻyxatga qarang: holatlardan biriga soʻrov yuborilmagan.", "Посмотрите на список в задании: один из случаев ни разу не запрошен."), steps("await t.tests(); return [201, 204, 400, 401, 404].filter((s) => !globalThis.seenStatuses.has(s));", [], 'const real = globalThis.fetch; globalThis.seenStatuses = new Set(); globalThis.fetch = async (...args) => { const r = await real(...args); globalThis.seenStatuses.add(r.status); return r; };')),
    ],
  },
];
