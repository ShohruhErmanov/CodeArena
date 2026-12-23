import { c, type BackendChallengeSource } from "../backend/types.js";
import { call, calls, same, statuses, steps, tr } from "./cases.js";

const LISTENS = tr("The server listens on port 3000", "Server 3000-portni tinglaydi", "Сервер слушает порт 3000");

/** Lessons 74–77: first server, routing, request and response, middleware. */
export const EXPRESS_CHALLENGES_1: BackendChallengeSource[] = [
  // ─── 74. What is Express.js? ───
  {
    code: "express-first-server",
    lesson: 74,
    kind: "CODE",
    title: tr("Your first Express server", "Birinchi Express serveringiz", "Ваш первый сервер на Express"),
    description: tr("Create an app, answer one address and start the server.", "Ilova yarating, bitta manzilga javob bering va serverni ishga tushiring.", "Создайте приложение, ответьте на один адрес и запустите сервер."),
    learningObjective: tr("Know the four steps of every Express program.", "Har bir Express dasturidagi toʻrt qadamni bilish.", "Знать четыре шага любой программы на Express."),
    instructions: tr(
      "Write a server that greets its visitors.\n- 1. Load express with require and create app.\n- 2. Answer GET / with the text Hello, Express!\n- 3. Listen on port 3000.\n- 4. When the server is ready, print exactly: Server is running on port 3000",
      "Mehmonlarni kutib oladigan server yozing.\n- 1. express’ni require bilan yuklang va app yarating.\n- 2. GET / soʻroviga Hello, Express! matni bilan javob bering.\n- 3. 3000-portni tinglang.\n- 4. Server tayyor boʻlganda aynan shuni chiqaring: Server is running on port 3000",
      "Напишите сервер, который приветствует посетителей.\n- 1. Загрузите express через require и создайте app.\n- 2. Ответьте на GET / текстом Hello, Express!\n- 3. Слушайте порт 3000.\n- 4. Когда сервер готов, выведите ровно: Server is running on port 3000",
    ),
    difficulty: "BEGINNER",
    estimatedMinutes: 8,
    starterJs: `// 1. Load express and create app

// 2. Answer GET /

// 3. Listen on port 3000 and print the message
`,
    checks: [
      c.source("uses-express", tr("The app is created with express()", "Ilova express() bilan yaratilgan", "Приложение создано через express()"), tr('Write const express = require("express"); and const app = express();', 'const express = require("express"); va const app = express(); deb yozing.', 'Напишите const express = require("express"); и const app = express();'), { uses: ["require\\s*\\(", "express\\s*\\(\\s*\\)"] }),
      c.run("hello", tr("GET / answers Hello, Express!", "GET / soʻroviga Hello, Express! javobi keladi", "GET / отвечает Hello, Express!"), same('app.get("/", (req, res) => { res.send("Hello, Express!"); });'), call("GET /", 200, "Hello, Express!")),
      c.run("port", LISTENS, tr("Call app.listen(3000, callback) and print the message inside the callback.", "app.listen(3000, callback) ni chaqiring va xabarni callback ichida chiqaring.", "Вызовите app.listen(3000, callback) и выведите сообщение внутри callback."), steps('const r = await t.request("GET", "/", { port: 3000 }); return [r.status, t.output()];', [200, ["Server is running on port 3000"]])),
    ],
  },
  {
    code: "express-two-pages",
    lesson: 74,
    kind: "CODE",
    title: tr("A small website", "Kichik sayt", "Маленький сайт"),
    description: tr("Add several addresses to one server.", "Bitta serverga bir nechta manzil qoʻshing.", "Добавьте серверу несколько адресов."),
    learningObjective: tr("Add a route for each page and see what Express does with unknown ones.", "Har bir sahifa uchun marshrut qoʻshish va nomaʼlum manzillarda Express nima qilishini koʻrish.", "Добавлять маршрут для каждой страницы и увидеть, что Express делает с неизвестными."),
    instructions: tr(
      "The app is created for you. Add three pages:\n- GET / → <h1>CodeArena</h1>\n- GET /about → We teach programming\n- GET /contact → Write to hello@codearena.dev\nDo not add anything for other addresses: Express answers 404 by itself.",
      "Ilova siz uchun yaratilgan. Uchta sahifa qoʻshing:\n- GET / → <h1>CodeArena</h1>\n- GET /about → We teach programming\n- GET /contact → Write to hello@codearena.dev\nBoshqa manzillar uchun hech narsa qoʻshmang: Express 404 javobini oʻzi beradi.",
      "Приложение уже создано. Добавьте три страницы:\n- GET / → <h1>CodeArena</h1>\n- GET /about → We teach programming\n- GET /contact → Write to hello@codearena.dev\nДля других адресов ничего не добавляйте: Express сам ответит 404.",
    ),
    difficulty: "BEGINNER",
    estimatedMinutes: 8,
    starterJs: `const express = require("express");
const app = express();

// Add three pages here

app.listen(3000);
`,
    checks: [
      c.run("home", tr("GET / shows the heading", "GET / sarlavhani koʻrsatadi", "GET / показывает заголовок"), same('res.send("<h1>CodeArena</h1>")'), call("GET /", 200, "<h1>CodeArena</h1>")),
      c.run("about", tr("GET /about tells about the site", "GET /about sayt haqida aytadi", "GET /about рассказывает о сайте"), same('app.get("/about", (req, res) => { res.send("We teach programming"); });'), call("GET /about", 200, "We teach programming")),
      c.run("contact", tr("GET /contact shows the address", "GET /contact manzilni koʻrsatadi", "GET /contact показывает адрес"), same('app.get("/contact", …)'), call("GET /contact", 200, "Write to hello@codearena.dev")),
      c.run("unknown", tr("The pages work and other addresses still get 404", "Sahifalar ishlaydi, boshqa manzillarga esa 404 qaytadi", "Страницы работают, а другие адреса получают 404"), tr("Give each page its own exact path, without a catch-all route.", "Har bir sahifaga oʻzining aniq yoʻlini bering, hammasiga mos marshrut yozmang.", "Дайте каждой странице точный путь, без маршрута на всё."), statuses(["GET /about", "GET /prices", "POST /about"], [200, 404, 404])),
    ],
  },
  {
    code: "express-from-http",
    lesson: 74,
    kind: "CODE",
    title: tr("From node:http to Express", "node:http’dan Express’ga", "От node:http к Express"),
    description: tr("Rewrite a plain Node.js server with Express: same answers, less code.", "Oddiy Node.js serverini Express bilan qayta yozing: javoblar bir xil, kod kamroq.", "Перепишите обычный сервер Node.js на Express: те же ответы, меньше кода."),
    learningObjective: tr("See which work Express takes over from the http module.", "Express http modulidan qaysi ishni oʻz zimmasiga olishini koʻrish.", "Увидеть, какую работу Express берёт у модуля http."),
    instructions: tr(
      "The server below works, but it is written with node:http. Rewrite the whole file with Express so that a client sees no difference.\n- GET / → the text Home\n- GET /api/status → JSON { \"status\": \"ok\", \"version\": 1 }\n- GET /api/languages → the JSON array of languages\nDo not use createServer, writeHead or JSON.stringify: Express does it for you.",
      "Quyidagi server ishlaydi, lekin node:http bilan yozilgan. Butun faylni Express bilan shunday qayta yozingki, mijoz farqni sezmasin.\n- GET / → Home matni\n- GET /api/status → JSON { \"status\": \"ok\", \"version\": 1 }\n- GET /api/languages → tillarning JSON massivi\ncreateServer, writeHead va JSON.stringify’dan foydalanmang: buni siz uchun Express bajaradi.",
      "Сервер ниже работает, но написан на node:http. Перепишите весь файл на Express так, чтобы клиент не заметил разницы.\n- GET / → текст Home\n- GET /api/status → JSON { \"status\": \"ok\", \"version\": 1 }\n- GET /api/languages → JSON-массив языков\nНе используйте createServer, writeHead и JSON.stringify: это делает Express.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const http = require("node:http");

const languages = ["JavaScript", "Python", "Go"];

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html" });
    return res.end("Home");
  }
  if (req.method === "GET" && req.url === "/api/status") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ status: "ok", version: 1 }));
  }
  if (req.method === "GET" && req.url === "/api/languages") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(languages));
  }
  res.writeHead(404);
  res.end("Not found");
});

server.listen(3000);
`,
    checks: [
      c.source("express-only", tr("The server is written with Express, without createServer, writeHead or JSON.stringify", "Server createServer, writeHead va JSON.stringify’siz, Express bilan yozilgan", "Сервер написан на Express, без createServer, writeHead и JSON.stringify"), tr("Use const app = express(); app.get(path, handler), res.send(text) and res.json(value).", "const app = express(); app.get(path, handler), res.send(text) va res.json(value) dan foydalaning.", "Используйте const app = express(); app.get(path, handler), res.send(text) и res.json(value)."), { uses: ["express\\s*\\(\\s*\\)"], avoids: ["createServer", "writeHead", "JSON\\s*\\.\\s*stringify"] }),
      c.run("home", tr("GET / answers Home", "GET / soʻroviga Home javobi keladi", "GET / отвечает Home"), same('app.get("/", (req, res) => res.send("Home"));'), call("GET /", 200, "Home")),
      c.run("status", tr("GET /api/status answers JSON", "GET /api/status JSON bilan javob beradi", "GET /api/status отвечает в JSON"), same('res.json({ status: "ok", version: 1 })'), call("GET /api/status", 200, { status: "ok", version: 1 })),
      c.run("languages", tr("GET /api/languages answers the array as JSON", "GET /api/languages massivni JSON sifatida qaytaradi", "GET /api/languages отвечает массивом в JSON"), same("res.json(languages)"), call("GET /api/languages", 200, ["JavaScript", "Python", "Go"])),
    ],
  },

  // ─── 75. Routing ───
  {
    code: "express-methods",
    lesson: 75,
    kind: "CODE",
    title: tr("One path, four methods", "Bitta yoʻl, toʻrt metod", "Один путь, четыре метода"),
    description: tr("Answer GET, POST, PUT and DELETE differently on the same address.", "Bitta manzilda GET, POST, PUT va DELETE’ga turlicha javob bering.", "Отвечайте по-разному на GET, POST, PUT и DELETE по одному адресу."),
    learningObjective: tr("Connect each HTTP method with its Express function.", "Har bir HTTP metodini uning Express funksiyasi bilan bogʻlash.", "Связывать каждый метод HTTP с функцией Express."),
    instructions: tr(
      "A library server has one address, /books. Add four routes that answer with these texts:\n- GET /books → List of books\n- POST /books → Book created\n- PUT /books → Book updated\n- DELETE /books → Book deleted",
      "Kutubxona serverida bitta manzil bor: /books. Quyidagi matnlar bilan javob beradigan toʻrtta marshrut qoʻshing:\n- GET /books → List of books\n- POST /books → Book created\n- PUT /books → Book updated\n- DELETE /books → Book deleted",
      "У сервера библиотеки один адрес — /books. Добавьте четыре маршрута с такими ответами:\n- GET /books → List of books\n- POST /books → Book created\n- PUT /books → Book updated\n- DELETE /books → Book deleted",
    ),
    difficulty: "BEGINNER",
    estimatedMinutes: 8,
    starterJs: `const express = require("express");
const app = express();

// Four routes for /books

app.listen(3000);
`,
    checks: [
      c.run("get", tr("GET /books lists", "GET /books roʻyxatni beradi", "GET /books выдаёт список"), same('app.get("/books", (req, res) => res.send("List of books"));'), call("GET /books", 200, "List of books")),
      c.run("post", tr("POST /books creates", "POST /books yaratadi", "POST /books создаёт"), same('app.post("/books", …)'), call("POST /books", 200, "Book created")),
      c.run("put", tr("PUT /books updates", "PUT /books yangilaydi", "PUT /books обновляет"), same('app.put("/books", …)'), call("PUT /books", 200, "Book updated")),
      c.run("delete", tr("DELETE /books deletes, and PATCH is still unknown", "DELETE /books oʻchiradi, PATCH esa hali nomaʼlum", "DELETE /books удаляет, а PATCH всё ещё неизвестен"), tr("Use app.delete, not app.all: PATCH /books must get 404.", "app.all emas, app.delete ishlating: PATCH /books 404 olishi kerak.", "Используйте app.delete, а не app.all: PATCH /books должен получить 404."), call("DELETE /books", 200, "Book deleted"), statuses(["PATCH /books"], [404])),
    ],
  },
  {
    code: "express-route-params",
    lesson: 75,
    kind: "CODE",
    title: tr("Reading the address", "Manzilni oʻqish", "Чтение адреса"),
    description: tr("Take values out of the path with route parameters.", "Marshrut parametrlari bilan yoʻldan qiymatlarni oling.", "Извлекайте значения из пути через параметры маршрута."),
    learningObjective: tr("Use one and several route parameters and convert them to numbers.", "Bitta va bir nechta marshrut parametridan foydalanish hamda ularni songa oʻgirish.", "Использовать один и несколько параметров маршрута и преобразовывать их в числа."),
    instructions: tr(
      "Add three routes with parameters:\n- GET /users/7 → the text User 7 (any id)\n- GET /users/7/posts/3 → JSON { \"userId\": \"7\", \"postId\": \"3\" }\n- GET /square/5 → JSON { \"number\": 5, \"square\": 25 }, where both values are numbers. If the parameter is not a number (/square/abc) → 400 { \"error\": \"Not a number\" }",
      "Parametrli uchta marshrut qoʻshing:\n- GET /users/7 → User 7 matni (istalgan id uchun)\n- GET /users/7/posts/3 → JSON { \"userId\": \"7\", \"postId\": \"3\" }\n- GET /square/5 → JSON { \"number\": 5, \"square\": 25 }, ikkala qiymat ham son. Parametr son boʻlmasa (/square/abc) → 400 { \"error\": \"Not a number\" }",
      "Добавьте три маршрута с параметрами:\n- GET /users/7 → текст User 7 (для любого id)\n- GET /users/7/posts/3 → JSON { \"userId\": \"7\", \"postId\": \"3\" }\n- GET /square/5 → JSON { \"number\": 5, \"square\": 25 }, оба значения — числа. Если параметр не число (/square/abc) → 400 { \"error\": \"Not a number\" }",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();

// GET /users/:id

// GET /users/:userId/posts/:postId

// GET /square/:number

app.listen(3000);
`,
    checks: [
      c.run("user", tr("GET /users/<id> greets that user", "GET /users/<id> shu foydalanuvchini koʻrsatadi", "GET /users/<id> показывает этого пользователя"), same('app.get("/users/:id", (req, res) => res.send("User " + req.params.id));'), call("GET /users/7", 200, "User 7"), calls(["GET /users/ali"], [[200, "User ali"]])),
      c.run("post", tr("Two parameters are read", "Ikki parametr oʻqiladi", "Читаются два параметра"), same("res.json({ userId: req.params.userId, postId: req.params.postId })"), call("GET /users/7/posts/3", 200, { userId: "7", postId: "3" }), calls(["GET /users/12/posts/99"], [[200, { userId: "12", postId: "99" }]])),
      c.run("square", tr("GET /square/<n> answers with numbers", "GET /square/<n> sonlar bilan javob beradi", "GET /square/<n> отвечает числами"), same("const number = Number(req.params.number); res.json({ number, square: number * number })"), call("GET /square/5", 200, { number: 5, square: 25 }), calls(["GET /square/12"], [[200, { number: 12, square: 144 }]])),
      c.run("not-number", tr("A parameter that is not a number gets 400", "Son boʻlmagan parametrga 400 qaytadi", "Параметр не число — ответ 400"), tr('if (Number.isNaN(number)) return res.status(400).json({ error: "Not a number" });', 'if (Number.isNaN(number)) return res.status(400).json({ error: "Not a number" });', 'if (Number.isNaN(number)) return res.status(400).json({ error: "Not a number" });'), call("GET /square/abc", 400, { error: "Not a number" })),
    ],
  },
  {
    code: "express-route-order",
    lesson: 75,
    kind: "DEBUG",
    title: tr("The route that is never reached", "Hech qachon ishlamaydigan marshrut", "Маршрут, до которого не доходит"),
    description: tr("A shop server where some routes hide others. Put it right.", "Baʼzi marshrutlar boshqalarini toʻsib qoʻygan doʻkon serveri. Uni tuzating.", "Сервер магазина, где одни маршруты закрывают другие. Исправьте его."),
    learningObjective: tr("Debug route order and the string-versus-number comparison of ids.", "Marshrutlar tartibi va id’ni satr-son solishtirish xatolarini tuzatish.", "Исправлять порядок маршрутов и сравнение id строки с числом."),
    instructions: tr(
      "Three bugs are hidden in this server. Expected behaviour:\n- GET /products/new → New product form\n- GET /products/2 → JSON of the product with id 2\n- GET /products/50 → 404 { \"error\": \"Product not found\" }\n- GET /anything-else → 404 { \"error\": \"Route not found\" }\nRead the routes from top to bottom, as Express does.",
      "Bu serverda uchta xato yashiringan. Kutilgan natija:\n- GET /products/new → New product form\n- GET /products/2 → id’si 2 boʻlgan mahsulot JSON’i\n- GET /products/50 → 404 { \"error\": \"Product not found\" }\n- GET /anything-else → 404 { \"error\": \"Route not found\" }\nMarshrutlarni Express kabi yuqoridan pastga oʻqing.",
      "В этом сервере спрятаны три ошибки. Ожидаемое поведение:\n- GET /products/new → New product form\n- GET /products/2 → JSON товара с id 2\n- GET /products/50 → 404 { \"error\": \"Product not found\" }\n- GET /anything-else → 404 { \"error\": \"Route not found\" }\nЧитайте маршруты сверху вниз, как это делает Express.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();

const products = [
  { id: 1, name: "Keyboard" },
  { id: 2, name: "Mouse" },
];

app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.get("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  res.json(product);
});

app.get("/products/new", (req, res) => {
  res.send("New product form");
});

app.listen(3000);
`,
    checks: [
      c.run("new", tr("GET /products/new shows the form", "GET /products/new formani koʻrsatadi", "GET /products/new показывает форму"), tr("Move /products/new above /products/:id, otherwise \"new\" is taken for an id.", "/products/new’ni /products/:id’dan yuqoriga koʻchiring, aks holda \"new\" id deb olinadi.", "Поднимите /products/new выше /products/:id, иначе \"new\" считается id."), call("GET /products/new", 200, "New product form")),
      c.run("one", tr("GET /products/<id> finds the product", "GET /products/<id> mahsulotni topadi", "GET /products/<id> находит товар"), tr("req.params.id is a string: compare p.id with Number(req.params.id).", "req.params.id — satr: p.id’ni Number(req.params.id) bilan solishtiring.", "req.params.id — строка: сравнивайте p.id с Number(req.params.id)."), call("GET /products/2", 200, { id: 2, name: "Mouse" }), calls(["GET /products/1"], [[200, { id: 1, name: "Keyboard" }]])),
      c.run("missing", tr("An unknown product gets its own 404", "Nomaʼlum mahsulotga oʻz 404 javobi qaytadi", "Неизвестный товар получает свой 404"), tr("Keep the Product not found answer inside the /products/:id route.", "Product not found javobini /products/:id marshruti ichida qoldiring.", "Оставьте ответ Product not found внутри маршрута /products/:id."), call("GET /products/50", 404, { error: "Product not found" })),
      c.run("fallback", tr("Other addresses get Route not found, after all routes", "Boshqa manzillar hamma marshrutlardan keyin Route not found oladi", "Остальные адреса получают Route not found после всех маршрутов"), tr("Move app.use((req, res) => …404…) below every route.", "app.use((req, res) => …404…) ni hamma marshrutlardan pastga koʻchiring.", "Опустите app.use((req, res) => …404…) ниже всех маршрутов."), calls(["GET /carts", "GET /products/1"], [[404, { error: "Route not found" }], [200, { id: 1, name: "Keyboard" }]])),
    ],
  },

  // ─── 76. Request and response ───
  {
    code: "express-query-search",
    lesson: 76,
    kind: "CODE",
    title: tr("A search with query parameters", "Query parametrlari bilan qidiruv", "Поиск с параметрами query"),
    description: tr("Filter a list by what stands after the question mark.", "Roʻyxatni soʻroq belgisidan keyingi qiymatlar boʻyicha filtrlang.", "Фильтруйте список по тому, что стоит после знака вопроса."),
    learningObjective: tr("Read req.query, give defaults and refuse a missing required value.", "req.query’ni oʻqish, default qiymat berish va majburiy qiymat boʻlmasa rad etish.", "Читать req.query, задавать значения по умолчанию и отклонять отсутствующее обязательное."),
    instructions: tr(
      "Write GET /search for the given courses.\n- 1. q is required. Without it (or when it is empty) → 400 { \"error\": \"q is required\" }\n- 2. Find the courses whose title contains q, ignoring upper and lower case.\n- 3. limit is optional: at most that many results, 10 by default.\n- 4. Answer { \"query\": q, \"count\": number of results sent, \"results\": [the course titles] }",
      "Berilgan kurslar uchun GET /search’ni yozing.\n- 1. q majburiy. U boʻlmasa (yoki boʻsh boʻlsa) → 400 { \"error\": \"q is required\" }\n- 2. Nomida q bor kurslarni toping, katta-kichik harf farqlanmasin.\n- 3. limit ixtiyoriy: natijalar soni shundan oshmasin, default 10.\n- 4. Javob: { \"query\": q, \"count\": yuborilgan natijalar soni, \"results\": [kurs nomlari] }",
      "Напишите GET /search для данных курсов.\n- 1. q обязателен. Без него (или если он пуст) → 400 { \"error\": \"q is required\" }\n- 2. Найдите курсы, в названии которых есть q, без учёта регистра.\n- 3. limit необязателен: не больше стольких результатов, по умолчанию 10.\n- 4. Ответ: { \"query\": q, \"count\": число отправленных результатов, \"results\": [названия курсов] }",
    ),
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `const express = require("express");
const app = express();

const courses = ["Node.js Basics", "Express.js API", "React Basics", "SQL Basics", "Docker for Node.js"];

app.get("/search", (req, res) => {
  const { q } = req.query;
  // Check q, filter, limit, answer
  res.json({ query: q });
});

app.listen(3000);
`,
    checks: [
      c.run("search", tr("Finds courses in any letter case", "Kurslarni harf kattaligidan qatʼi nazar topadi", "Находит курсы в любом регистре"), same("courses.filter((title) => title.toLowerCase().includes(q.toLowerCase()))"), call("GET /search?q=node", 200, { query: "node", count: 2, results: ["Node.js Basics", "Docker for Node.js"] }), calls(["GET /search?q=API"], [[200, { query: "API", count: 1, results: ["Express.js API"] }]])),
      c.run("limit", tr("limit cuts the list", "limit roʻyxatni qisqartiradi", "limit обрезает список"), tr("const limit = Number(req.query.limit ?? 10); then results.slice(0, limit), and count the cut list.", "const limit = Number(req.query.limit ?? 10); keyin results.slice(0, limit), count esa qisqartirilgan roʻyxat uzunligi.", "const limit = Number(req.query.limit ?? 10); затем results.slice(0, limit), а count — длина обрезанного списка."), call("GET /search?q=basics&limit=2", 200, { query: "basics", count: 2, results: ["Node.js Basics", "React Basics"] })),
      c.run("empty", tr("Nothing found is an empty list, not an error", "Hech narsa topilmasa boʻsh roʻyxat qaytadi, xato emas", "Ничего не найдено — пустой список, а не ошибка"), tr("filter already returns [] when nothing matches: answer 200.", "Mos element boʻlmasa filter [] qaytaradi: 200 javob bering.", "filter вернёт [], если ничего не подошло: отвечайте 200."), call("GET /search?q=cobol", 200, { query: "cobol", count: 0, results: [] })),
      c.run("required", tr("Without q the answer is 400", "q boʻlmasa javob 400", "Без q ответ 400"), same('if (!q) return res.status(400).json({ error: "q is required" });'), call("GET /search", 400, { error: "q is required" }), calls(["GET /search?q="], [[400, { error: "q is required" }]])),
    ],
  },
  {
    code: "express-status-headers",
    lesson: 76,
    kind: "CODE",
    title: tr("The right status and headers", "Toʻgʻri status va headerlar", "Правильный статус и заголовки"),
    description: tr("Created, no content, moved, unauthorised: say each with its code.", "Yaratildi, kontent yoʻq, koʻchirildi, ruxsat yoʻq: har birini oʻz kodi bilan ayting.", "Создано, нет содержимого, перемещено, нет доступа: скажите это кодами."),
    learningObjective: tr("Use res.status, res.location, res.redirect and req.get.", "res.status, res.location, res.redirect va req.get’dan foydalanish.", "Использовать res.status, res.location, res.redirect и req.get."),
    instructions: tr(
      "Write four routes:\n- POST /orders → status 201, header Location: /orders/1, JSON { \"id\": 1 }\n- DELETE /orders/1 → status 204 without a body\n- GET /old-orders → redirect with status 301 to /orders\n- GET /secret → reads the header X-Api-Key. If it is letmein → the text Top secret; otherwise 401 { \"error\": \"Unauthorized\" }",
      "Toʻrtta marshrut yozing:\n- POST /orders → status 201, Location: /orders/1 headeri, JSON { \"id\": 1 }\n- DELETE /orders/1 → body’siz 204 status\n- GET /old-orders → 301 status bilan /orders’ga redirect\n- GET /secret → X-Api-Key headerini oʻqiydi. U letmein boʻlsa → Top secret matni; aks holda 401 { \"error\": \"Unauthorized\" }",
      "Напишите четыре маршрута:\n- POST /orders → статус 201, заголовок Location: /orders/1, JSON { \"id\": 1 }\n- DELETE /orders/1 → статус 204 без тела\n- GET /old-orders → перенаправление со статусом 301 на /orders\n- GET /secret → читает заголовок X-Api-Key. Если он равен letmein → текст Top secret; иначе 401 { \"error\": \"Unauthorized\" }",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();

// POST /orders

// DELETE /orders/:id

// GET /old-orders

// GET /secret

app.listen(3000);
`,
    checks: [
      c.run("created", tr("POST /orders answers 201 with a Location", "POST /orders Location bilan 201 javob beradi", "POST /orders отвечает 201 с Location"), same('res.status(201).location("/orders/1").json({ id: 1 })'), steps('const r = await send("POST /orders", null); return [r.status, r.headers.location ?? null, r.data];', [201, "/orders/1", { id: 1 }])),
      c.run("deleted", tr("DELETE /orders/1 answers 204 with no body", "DELETE /orders/1 body’siz 204 javob beradi", "DELETE /orders/1 отвечает 204 без тела"), same("res.status(204).end()"), call("DELETE /orders/1", 204, "")),
      c.run("moved", tr("GET /old-orders redirects to /orders", "GET /old-orders /orders’ga yoʻnaltiradi", "GET /old-orders перенаправляет на /orders"), same('res.redirect(301, "/orders")'), steps('const r = await send("GET /old-orders", null); return [r.status, r.headers.location ?? null];', [301, "/orders"])),
      c.run("secret", tr("GET /secret opens only with the right key", "GET /secret faqat toʻgʻri kalit bilan ochiladi", "GET /secret открывается только с верным ключом"), tr('Read it with req.get("X-Api-Key"). A wrong key is refused just like a missing one.', 'Uni req.get("X-Api-Key") bilan oʻqing. Notoʻgʻri kalit ham yoʻq kalit kabi rad etiladi.', 'Читайте через req.get("X-Api-Key"). Неверный ключ отклоняется так же, как отсутствующий.'), calls([["GET /secret", undefined, { "x-api-key": "letmein" }], ["GET /secret", undefined, { "x-api-key": "guess" }], "GET /secret"], [[200, "Top secret"], [401, { error: "Unauthorized" }], [401, { error: "Unauthorized" }]])),
    ],
  },
  {
    code: "express-json-body",
    lesson: 76,
    kind: "CODE",
    title: tr("Accepting JSON", "JSON qabul qilish", "Приём JSON"),
    description: tr("Turn on the JSON parser and work with req.body.", "JSON parserni yoqing va req.body bilan ishlang.", "Включите разбор JSON и работайте с req.body."),
    learningObjective: tr("Use express.json() and handle a missing body safely.", "express.json() dan foydalanish va body yoʻqligini xavfsiz qayta ishlash.", "Использовать express.json() и безопасно обрабатывать отсутствие тела."),
    instructions: tr(
      "Write two routes that read JSON:\n- 1. Turn on express.json() above the routes.\n- 2. POST /sum with { \"numbers\": [1, 2, 3] } → { \"count\": 3, \"sum\": 6 }. If numbers is not an array, or there is no body at all → 400 { \"error\": \"numbers must be an array\" }\n- 3. POST /profile with { \"firstName\": \"Ali\", \"lastName\": \"Valiyev\", ... } → 201 { \"fullName\": \"Ali Valiyev\" } and nothing else",
      "JSON oʻqiydigan ikkita marshrut yozing:\n- 1. express.json() ni marshrutlardan yuqorida yoqing.\n- 2. { \"numbers\": [1, 2, 3] } bilan POST /sum → { \"count\": 3, \"sum\": 6 }. numbers massiv boʻlmasa yoki body umuman boʻlmasa → 400 { \"error\": \"numbers must be an array\" }\n- 3. { \"firstName\": \"Ali\", \"lastName\": \"Valiyev\", ... } bilan POST /profile → 201 { \"fullName\": \"Ali Valiyev\" }, boshqa hech narsa emas",
      "Напишите два маршрута, читающих JSON:\n- 1. Включите express.json() выше маршрутов.\n- 2. POST /sum с { \"numbers\": [1, 2, 3] } → { \"count\": 3, \"sum\": 6 }. Если numbers не массив или тела нет совсем → 400 { \"error\": \"numbers must be an array\" }\n- 3. POST /profile с { \"firstName\": \"Ali\", \"lastName\": \"Valiyev\", ... } → 201 { \"fullName\": \"Ali Valiyev\" } и ничего больше",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();

// Turn on the JSON parser

app.post("/sum", (req, res) => {
  // req.body.numbers
});

app.post("/profile", (req, res) => {
  // req.body.firstName, req.body.lastName
});

app.listen(3000);
`,
    checks: [
      c.source("parser", tr("express.json() is turned on", "express.json() yoqilgan", "express.json() включён"), same("app.use(express.json());"), { uses: ["express\\s*\\.\\s*json\\s*\\("] }),
      c.run("sum", tr("POST /sum adds the numbers", "POST /sum sonlarni qoʻshadi", "POST /sum складывает числа"), same("numbers.reduce((total, n) => total + n, 0)"), call(["POST /sum", { numbers: [1, 2, 3] }], 200, { count: 3, sum: 6 }), calls([["POST /sum", { numbers: [] }], ["POST /sum", { numbers: [10, -4] }]], [[200, { count: 0, sum: 0 }], [200, { count: 2, sum: 6 }]])),
      c.run("sum-invalid", tr("POST /sum refuses anything but an array", "POST /sum massivdan boshqasini rad etadi", "POST /sum отклоняет всё, кроме массива"), tr("Without a body req.body is undefined: read it as req.body?.numbers and check Array.isArray.", "Body boʻlmasa req.body — undefined: uni req.body?.numbers deb oʻqing va Array.isArray bilan tekshiring.", "Без тела req.body равен undefined: читайте req.body?.numbers и проверяйте Array.isArray."), call(["POST /sum", { numbers: "1,2" }], 400, { error: "numbers must be an array" }), calls(["POST /sum"], [[400, { error: "numbers must be an array" }]])),
      c.run("profile", tr("POST /profile answers 201 with fullName only", "POST /profile faqat fullName bilan 201 javob beradi", "POST /profile отвечает 201 только с fullName"), same("res.status(201).json({ fullName: `${firstName} ${lastName}` })"), call(["POST /profile", { firstName: "Ali", lastName: "Valiyev", age: 20 }], 201, { fullName: "Ali Valiyev" })),
    ],
  },

  // ─── 77. Middleware ───
  {
    code: "express-logger",
    lesson: 77,
    kind: "CODE",
    title: tr("A request logger", "Soʻrovlar loggeri", "Логгер запросов"),
    description: tr("Write a middleware that sees every request.", "Har bir soʻrovni koʻradigan middleware yozing.", "Напишите middleware, который видит каждый запрос."),
    learningObjective: tr("Write a middleware, call next() and share data through req.", "Middleware yozish, next() ni chaqirish va req orqali maʼlumot uzatish.", "Писать middleware, вызывать next() и передавать данные через req."),
    instructions: tr(
      "- 1. Write a middleware logger that prints the method and the full address, for example GET /hello?name=Ali, and passes the request on.\n- 2. Write a second middleware that counts requests: it adds 1 to a counter and stores the number in req.requestNumber.\n- 3. Use both for every request, including those that end with 404.\n- 4. GET /hello → the text Hello, you are visitor <requestNumber>",
      "- 1. Metod va toʻliq manzilni chiqaradigan (masalan, GET /hello?name=Ali) va soʻrovni keyingisiga oʻtkazadigan logger middleware’ini yozing.\n- 2. Soʻrovlarni sanaydigan ikkinchi middleware yozing: u hisoblagichga 1 qoʻshadi va sonni req.requestNumber’ga saqlaydi.\n- 3. Ikkalasini ham har bir soʻrovga, jumladan 404 bilan tugaydiganlariga ham qoʻllang.\n- 4. GET /hello → Hello, you are visitor <requestNumber> matni",
      "- 1. Напишите middleware logger, который печатает метод и полный адрес, например GET /hello?name=Ali, и передаёт запрос дальше.\n- 2. Напишите второй middleware, который считает запросы: прибавляет 1 к счётчику и сохраняет число в req.requestNumber.\n- 3. Примените оба к каждому запросу, включая те, что заканчиваются 404.\n- 4. GET /hello → текст Hello, you are visitor <requestNumber>",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();

let count = 0;

function logger(req, res, next) {
  // Print the method and the address, then pass the request on
}

// A second middleware that sets req.requestNumber

// Use both middleware

app.get("/hello", (req, res) => {
  res.send("Hello, you are visitor " + req.requestNumber);
});

app.listen(3000);
`,
    checks: [
      c.run("passes-on", tr("Requests still reach the route", "Soʻrovlar marshrutgacha yetib boradi", "Запросы по-прежнему доходят до маршрута"), tr("Every middleware must end with next().", "Har bir middleware next() bilan tugashi kerak.", "Каждый middleware должен заканчиваться next()."), calls(["GET /hello", "GET /hello"], [[200, "Hello, you are visitor 1"], [200, "Hello, you are visitor 2"]])),
      c.run("logs", tr("Every request is printed", "Har bir soʻrov chiqariladi", "Печатается каждый запрос"), tr("console.log(req.method + \" \" + req.originalUrl), and app.use(logger) above the routes.", "console.log(req.method + \" \" + req.originalUrl), app.use(logger) esa marshrutlardan yuqorida.", "console.log(req.method + \" \" + req.originalUrl), а app.use(logger) — выше маршрутов."), steps('await send("GET /hello?name=Ali", null); await send("POST /missing", null); return t.output();', ["GET /hello?name=Ali", "POST /missing"])),
      c.run("counts", tr("Requests that end with 404 are counted too", "404 bilan tugagan soʻrovlar ham sanaladi", "Запросы с 404 тоже считаются"), tr("Use app.use(fn) without a path, so it runs for every request.", "app.use(fn) ni yoʻlsiz ishlating, shunda u har bir soʻrovda ishlaydi.", "Используйте app.use(fn) без пути, чтобы он выполнялся для каждого запроса."), steps('await send("GET /a", null); await send("GET /b", null); return (await send("GET /hello", null)).data;', "Hello, you are visitor 3")),
    ],
  },
  {
    code: "express-auth-guard",
    lesson: 77,
    kind: "CODE",
    title: tr("A guard for the admin area", "Admin boʻlimi uchun qoʻriqchi", "Охранник для админ-раздела"),
    description: tr("Let some requests through and stop the others with 401 or 403.", "Baʼzi soʻrovlarni oʻtkazing, qolganlarini 401 yoki 403 bilan toʻxtating.", "Пропускайте одни запросы и останавливайте другие ответом 401 или 403."),
    learningObjective: tr("Combine two guards and apply them only where they are needed.", "Ikki qoʻriqchini birlashtirish va faqat kerakli joyda qoʻllash.", "Сочетать двух охранников и применять их только там, где нужно."),
    instructions: tr(
      "The users and their tokens are given. A request sends its token in the header Authorization: Bearer <token>.\n- 1. authenticate: find the user by the token and store it in req.user. No header or an unknown token → 401 { \"error\": \"Please sign in\" }\n- 2. requireAdmin: if req.user.role is not admin → 403 { \"error\": \"Admins only\" }\n- 3. GET / is open to everybody → Public page\n- 4. GET /me needs authenticate → { \"name\": the user's name }\n- 5. GET /admin/stats needs both → { \"users\": number of users }",
      "Foydalanuvchilar va ularning tokenlari berilgan. Soʻrov tokenni Authorization: Bearer <token> headerida yuboradi.\n- 1. authenticate: foydalanuvchini token boʻyicha toping va req.user’ga saqlang. Header yoʻq yoki token nomaʼlum → 401 { \"error\": \"Please sign in\" }\n- 2. requireAdmin: req.user.role admin boʻlmasa → 403 { \"error\": \"Admins only\" }\n- 3. GET / hammaga ochiq → Public page\n- 4. GET /me uchun authenticate kerak → { \"name\": foydalanuvchi ismi }\n- 5. GET /admin/stats uchun ikkalasi ham kerak → { \"users\": foydalanuvchilar soni }",
      "Пользователи и их токены даны. Запрос передаёт токен в заголовке Authorization: Bearer <token>.\n- 1. authenticate: найдите пользователя по токену и сохраните в req.user. Нет заголовка или токен неизвестен → 401 { \"error\": \"Please sign in\" }\n- 2. requireAdmin: если req.user.role не admin → 403 { \"error\": \"Admins only\" }\n- 3. GET / открыт для всех → Public page\n- 4. GET /me требует authenticate → { \"name\": имя пользователя }\n- 5. GET /admin/stats требует обоих → { \"users\": число пользователей }",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();

const users = [
  { name: "Laylo", role: "admin", token: "a1" },
  { name: "Bekzod", role: "student", token: "b2" },
];

function authenticate(req, res, next) {
  // Authorization: Bearer <token>
  next();
}

function requireAdmin(req, res, next) {
  next();
}

app.get("/", (req, res) => res.send("Public page"));

// GET /me

// GET /admin/stats

app.listen(3000);
`,
    checks: [
      c.run("public", tr("GET / needs no token, GET /me does", "GET / token soʻramaydi, GET /me soʻraydi", "GET / не требует токена, а GET /me требует"), tr("Do not use app.use(authenticate) for everything: pass it to the routes that need it.", "app.use(authenticate) ni hammasiga qoʻllamang: uni kerakli marshrutlarga bering.", "Не применяйте app.use(authenticate) ко всему: передавайте его нужным маршрутам."), calls(["GET /", "GET /me"], [[200, "Public page"], [401, { error: "Please sign in" }]])),
      c.run("me", tr("GET /me names the owner of the token", "GET /me token egasining ismini aytadi", "GET /me называет владельца токена"), tr('const token = req.get("Authorization")?.replace("Bearer ", ""); then users.find((u) => u.token === token).', 'const token = req.get("Authorization")?.replace("Bearer ", ""); keyin users.find((u) => u.token === token).', 'const token = req.get("Authorization")?.replace("Bearer ", ""); затем users.find((u) => u.token === token).'), calls([["GET /me", undefined, { authorization: "Bearer b2" }], ["GET /me", undefined, { authorization: "Bearer a1" }], ["GET /me", undefined, { authorization: "Bearer zzz" }]], [[200, { name: "Bekzod" }], [200, { name: "Laylo" }], [401, { error: "Please sign in" }]])),
      c.run("admin", tr("GET /admin/stats is for admins", "GET /admin/stats faqat adminlar uchun", "GET /admin/stats — для админов"), same('app.get("/admin/stats", authenticate, requireAdmin, (req, res) => res.json({ users: users.length }));'), calls([["GET /admin/stats", undefined, { authorization: "Bearer a1" }], ["GET /admin/stats", undefined, { authorization: "Bearer b2" }], "GET /admin/stats"], [[200, { users: 2 }], [403, { error: "Admins only" }], [401, { error: "Please sign in" }]])),
    ],
  },
  {
    code: "express-middleware-bugs",
    lesson: 77,
    kind: "DEBUG",
    title: tr("The broken chain", "Uzilgan zanjir", "Разорванная цепочка"),
    description: tr("Requests hang and bodies are missing. Find the four middleware bugs.", "Soʻrovlar osilib qoladi, body yoʻqoladi. Toʻrtta middleware xatosini toping.", "Запросы зависают, тела пропадают. Найдите четыре ошибки в middleware."),
    learningObjective: tr("Recognise a missing next(), a missing return and wrong middleware order.", "Unutilgan next(), unutilgan return va notoʻgʻri middleware tartibini tanib olish.", "Узнавать пропущенный next(), пропущенный return и неверный порядок middleware."),
    instructions: tr(
      "Expected behaviour of this server:\n- every request prints its method, for example GET\n- GET /ping → pong\n- POST /messages with { \"text\": \"Hi\" } → 201 { \"saved\": \"Hi\" }\n- POST /messages with X-Blocked: yes → 403 { \"error\": \"Blocked\" }, and the message is not saved: GET /messages must not show it\n- GET /messages → the array of saved texts\n- any other address → 404 { \"error\": \"Not found\" }\nThere are four bugs. Follow one request through the chain, line by line.",
      "Bu serverdan kutilgan natija:\n- har bir soʻrov oʻz metodini chiqaradi, masalan GET\n- GET /ping → pong\n- { \"text\": \"Hi\" } bilan POST /messages → 201 { \"saved\": \"Hi\" }\n- X-Blocked: yes headerli POST /messages → 403 { \"error\": \"Blocked\" }, xabar esa saqlanmaydi: GET /messages uni koʻrsatmasligi kerak\n- GET /messages → saqlangan matnlar massivi\n- boshqa har qanday manzil → 404 { \"error\": \"Not found\" }\nToʻrtta xato bor. Bitta soʻrovni zanjir boʻylab qatorma-qator kuzating.",
      "Ожидаемое поведение сервера:\n- каждый запрос печатает свой метод, например GET\n- GET /ping → pong\n- POST /messages с { \"text\": \"Hi\" } → 201 { \"saved\": \"Hi\" }\n- POST /messages с X-Blocked: yes → 403 { \"error\": \"Blocked\" }, и сообщение не сохраняется: GET /messages не должен его показывать\n- GET /messages → массив сохранённых текстов\n- любой другой адрес → 404 { \"error\": \"Not found\" }\nОшибок четыре. Проследите один запрос по цепочке, строка за строкой.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `const express = require("express");
const app = express();

const messages = [];

app.use((req, res, next) => {
  console.log(req.method);
});

function block(req, res, next) {
  if (req.get("X-Blocked") === "yes") {
    res.status(403).json({ error: "Blocked" });
  }
  next();
}

app.get("/ping", (req, res) => res.send("pong"));

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.post("/messages", block, (req, res) => {
  messages.push(req.body.text);
  res.status(201).json({ saved: req.body.text });
});

app.get("/messages", (req, res) => res.json(messages));

app.use(express.json());

app.listen(3000);
`,
    checks: [
      c.run("next", tr("GET /ping gets its answer and is printed", "GET /ping javob oladi va chiqariladi", "GET /ping получает ответ и печатается"), tr("The first middleware prints and stops: it never calls next().", "Birinchi middleware chiqaradi va toʻxtaydi: u next() ni chaqirmaydi.", "Первый middleware печатает и останавливается: он не вызывает next()."), steps('const r = await send("GET /ping", null); return [r.data, t.output()];', ["pong", ["GET"]])),
      c.run("order", tr("POST /messages reads the JSON body", "POST /messages JSON body’ni oʻqiydi", "POST /messages читает JSON-тело"), tr("express.json() must stand above the routes that use req.body, and the 404 answer below them.", "express.json() req.body ishlatadigan marshrutlardan yuqorida, 404 javobi esa pastda turishi kerak.", "express.json() должен стоять выше маршрутов с req.body, а ответ 404 — ниже них."), calls([["POST /messages", { text: "Hi" }], "GET /messages"], [[201, { saved: "Hi" }], [200, ["Hi"]]])),
      c.run("blocked", tr("A blocked message is refused and not saved", "Bloklangan xabar rad etiladi va saqlanmaydi", "Заблокированное сообщение отклоняется и не сохраняется"), tr("Write return before res.status(403)…, so next() is not called after the answer.", "res.status(403)… oldiga return yozing, shunda javobdan keyin next() chaqirilmaydi.", "Напишите return перед res.status(403)…, чтобы next() не вызывался после ответа."), calls([["POST /messages", { text: "Spam" }, { "x-blocked": "yes" }], "GET /messages"], [[403, { error: "Blocked" }], [200, []]])),
      c.run("fallback", tr("Unknown addresses get 404 after all routes", "Nomaʼlum manzillar hamma marshrutlardan keyin 404 oladi", "Неизвестные адреса получают 404 после всех маршрутов"), tr("Move the 404 middleware to the end of the file.", "404 middleware’ini fayl oxiriga koʻchiring.", "Перенесите middleware с 404 в конец файла."), calls(["GET /messages", "GET /nothing"], [[200, []], [404, { error: "Not found" }]])),
    ],
  },
];
