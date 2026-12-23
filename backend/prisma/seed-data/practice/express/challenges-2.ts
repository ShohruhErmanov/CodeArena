import { c, type BackendChallengeSource } from "../backend/types.js";
import { call, calls, same, statuses, steps, tr } from "./cases.js";

/** Lessons 78–81: routers and layers, REST, CRUD, validation. */
export const EXPRESS_CHALLENGES_2: BackendChallengeSource[] = [
  // ─── 78. Router and project structure ───
  {
    code: "express-router-books",
    lesson: 78,
    kind: "CODE",
    title: tr("Move routes into a router", "Marshrutlarni routerga koʻchiring", "Перенесите маршруты в роутер"),
    description: tr("Take the book routes out of app and mount them at a new address.", "Kitob marshrutlarini app’dan chiqaring va yangi manzilga ulang.", "Вынесите маршруты книг из app и подключите их по новому адресу."),
    learningObjective: tr("Create a router and mount it with app.use.", "Router yaratish va uni app.use bilan ulash.", "Создавать роутер и подключать его через app.use."),
    instructions: tr(
      "All routes are written on app. Move the book routes to a router.\n- 1. Create booksRouter with express.Router().\n- 2. Move the list and the single book to it, with short paths: / and /:id.\n- 3. Mount it at /api/books. The old address /books must disappear (404).\n- 4. Keep GET / on app.",
      "Hamma marshrutlar app’da yozilgan. Kitob marshrutlarini routerga koʻchiring.\n- 1. express.Router() bilan booksRouter yarating.\n- 2. Roʻyxat va bitta kitob marshrutini qisqa yoʻllar bilan unga koʻchiring: / va /:id.\n- 3. Uni /api/books’ga ulang. Eski /books manzili yoʻqolishi kerak (404).\n- 4. GET / app’da qolsin.",
      "Все маршруты написаны на app. Перенесите маршруты книг в роутер.\n- 1. Создайте booksRouter через express.Router().\n- 2. Перенесите в него список и одну книгу с короткими путями: / и /:id.\n- 3. Подключите его к /api/books. Старый адрес /books должен исчезнуть (404).\n- 4. GET / оставьте на app.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 10,
    starterJs: `const express = require("express");
const app = express();

const books = [
  { id: 1, title: "Clean Code" },
  { id: 2, title: "Refactoring" },
];

app.get("/", (req, res) => res.send("Library API"));

app.get("/books", (req, res) => res.json(books));

app.get("/books/:id", (req, res) => {
  const book = books.find((b) => b.id === Number(req.params.id));
  if (!book) return res.status(404).json({ error: "Book not found" });
  res.json(book);
});

app.listen(3000);
`,
    checks: [
      c.source("router", tr("The routes are on an express.Router()", "Marshrutlar express.Router() da", "Маршруты находятся в express.Router()"), same("const booksRouter = express.Router();"), { uses: ["\\bRouter\\s*\\("] }),
      c.run("list", tr("GET /api/books lists the books", "GET /api/books kitoblarni chiqaradi", "GET /api/books выдаёт книги"), same('booksRouter.get("/", …); app.use("/api/books", booksRouter);'), call("GET /api/books", 200, [{ id: 1, title: "Clean Code" }, { id: 2, title: "Refactoring" }])),
      c.run("one", tr("GET /api/books/<id> answers a book or 404", "GET /api/books/<id> kitob yoki 404 qaytaradi", "GET /api/books/<id> отвечает книгой или 404"), same('booksRouter.get("/:id", …)'), calls(["GET /api/books/2", "GET /api/books/9"], [[200, { id: 2, title: "Refactoring" }], [404, { error: "Book not found" }]])),
      c.run("old", tr("The old address is gone and GET / still works", "Eski manzil yoʻq, GET / esa ishlaydi", "Старого адреса нет, а GET / работает"), tr("Remove the app.get(\"/books\"…) routes after moving them.", "Koʻchirgandan keyin app.get(\"/books\"…) marshrutlarini oʻchiring.", "После переноса удалите маршруты app.get(\"/books\"…)."), statuses(["GET /api/books", "GET /books", "GET /books/1", "GET /"], [200, 404, 404, 200])),
    ],
  },
  {
    code: "express-nested-routers",
    lesson: 78,
    kind: "CODE",
    title: tr("Two routers and a guard", "Ikki router va qoʻriqchi", "Два роутера и охранник"),
    description: tr("Connect a users router, a nested orders router and a version prefix.", "Users routerini, ichki orders routerini va versiya prefiksini ulang.", "Подключите роутер пользователей, вложенный роутер заказов и префикс версии."),
    learningObjective: tr("Nest routers with mergeParams and give one of them its own middleware.", "Routerlarni mergeParams bilan ichma-ich joylash va biriga oʻz middleware’ini berish.", "Вкладывать роутеры через mergeParams и давать одному из них свой middleware."),
    instructions: tr(
      "The data is given. Build these routes with routers only:\n- 1. usersRouter: GET /api/v1/users → all users\n- 2. ordersRouter, nested below a user: GET /api/v1/users/1/orders → the orders of user 1, or an empty array\n- 3. ordersRouter has its own middleware: without the header X-Client every orders request gets 400 { \"error\": \"X-Client header is required\" }. The users list does not need the header.",
      "Maʼlumotlar berilgan. Bu marshrutlarni faqat routerlar bilan quring:\n- 1. usersRouter: GET /api/v1/users → hamma foydalanuvchilar\n- 2. foydalanuvchi ostidagi ordersRouter: GET /api/v1/users/1/orders → 1-foydalanuvchining buyurtmalari yoki boʻsh massiv\n- 3. ordersRouter’ning oʻz middleware’i bor: X-Client headeri boʻlmasa har bir orders soʻrovi 400 { \"error\": \"X-Client header is required\" } oladi. Foydalanuvchilar roʻyxatiga header kerak emas.",
      "Данные есть. Постройте эти маршруты только на роутерах:\n- 1. usersRouter: GET /api/v1/users → все пользователи\n- 2. ordersRouter, вложенный под пользователя: GET /api/v1/users/1/orders → заказы пользователя 1 или пустой массив\n- 3. у ordersRouter свой middleware: без заголовка X-Client любой запрос заказов получает 400 { \"error\": \"X-Client header is required\" }. Списку пользователей заголовок не нужен.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();

const users = [
  { id: 1, name: "Aziza" },
  { id: 2, name: "Jasur" },
];
const orders = [
  { id: 10, userId: 1, item: "Laptop" },
  { id: 11, userId: 1, item: "Mouse" },
];

const usersRouter = express.Router();
const ordersRouter = express.Router();

// Routes and the guard

// Mount the routers

app.listen(3000);
`,
    checks: [
      c.run("users", tr("GET /api/v1/users needs no header", "GET /api/v1/users header talab qilmaydi", "GET /api/v1/users не требует заголовка"), same('app.use("/api/v1/users", usersRouter)'), call("GET /api/v1/users", 200, [{ id: 1, name: "Aziza" }, { id: 2, name: "Jasur" }])),
      c.run("orders", tr("Orders belong to the user in the address", "Buyurtmalar manzildagi foydalanuvchiga tegishli", "Заказы принадлежат пользователю из адреса"), tr('Create ordersRouter with express.Router({ mergeParams: true }) and mount it with usersRouter.use("/:userId/orders", ordersRouter).', 'ordersRouter’ni express.Router({ mergeParams: true }) bilan yarating va usersRouter.use("/:userId/orders", ordersRouter) bilan ulang.', 'Создайте ordersRouter через express.Router({ mergeParams: true }) и подключите usersRouter.use("/:userId/orders", ordersRouter).'), calls([["GET /api/v1/users/1/orders", undefined, { "x-client": "web" }], ["GET /api/v1/users/2/orders", undefined, { "x-client": "web" }]], [[200, [{ id: 10, userId: 1, item: "Laptop" }, { id: 11, userId: 1, item: "Mouse" }]], [200, []]])),
      c.run("guard", tr("Only the orders router asks for X-Client", "X-Client’ni faqat orders routeri soʻraydi", "X-Client требует только роутер заказов"), tr("Call ordersRouter.use(guard) above its routes, not app.use(guard).", "app.use(guard) emas, marshrutlaridan yuqorida ordersRouter.use(guard) ni chaqiring.", "Вызовите ordersRouter.use(guard) выше его маршрутов, а не app.use(guard)."), calls(["GET /api/v1/users/1/orders", "GET /api/v1/users"], [[400, { error: "X-Client header is required" }], [200, [{ id: 1, name: "Aziza" }, { id: 2, name: "Jasur" }]]])),
    ],
  },
  {
    code: "express-layers",
    lesson: 78,
    kind: "CODE",
    title: tr("Service, controller, router", "Service, controller, router", "Сервис, контроллер, роутер"),
    description: tr("Split one handler into three layers that can be tested alone.", "Bitta handlerni alohida sinaladigan uch qatlamga boʻling.", "Разделите обработчик на три слоя, которые можно проверить отдельно."),
    learningObjective: tr("Keep the rules in a service that knows nothing about HTTP.", "Qoidalarni HTTP haqida hech narsa bilmaydigan service’da saqlash.", "Держать правила в сервисе, который ничего не знает об HTTP."),
    instructions: tr(
      "Write three functions and connect them:\n- 1. createCourseService(courses) returns an object with getAll(), getById(id) (the course, or null) and add(title) (creates { id, title } with the next id, stores and returns it). It must not use req or res.\n- 2. createCourseController(service) returns list, getOne and create: they read req, call the service and answer (200; 200 or 404 { \"error\": \"Course not found\" }; 201).\n- 3. createCourseRouter(controller) returns a router with GET /, GET /:id and POST /.\n- 4. Mount it at /courses.",
      "Uchta funksiya yozing va ularni bogʻlang:\n- 1. createCourseService(courses) getAll(), getById(id) (kurs yoki null) va add(title) (keyingi id bilan { id, title } yaratadi, saqlaydi va qaytaradi) metodlari bor obyekt qaytaradi. U req yoki res’dan foydalanmasligi kerak.\n- 2. createCourseController(service) list, getOne va create’ni qaytaradi: ular req’ni oʻqiydi, service’ni chaqiradi va javob beradi (200; 200 yoki 404 { \"error\": \"Course not found\" }; 201).\n- 3. createCourseRouter(controller) GET /, GET /:id va POST / bor router qaytaradi.\n- 4. Uni /courses’ga ulang.",
      "Напишите три функции и соедините их:\n- 1. createCourseService(courses) возвращает объект с getAll(), getById(id) (курс или null) и add(title) (создаёт { id, title } со следующим id, сохраняет и возвращает). Он не должен использовать req и res.\n- 2. createCourseController(service) возвращает list, getOne и create: они читают req, вызывают сервис и отвечают (200; 200 или 404 { \"error\": \"Course not found\" }; 201).\n- 3. createCourseRouter(controller) возвращает роутер с GET /, GET /:id и POST /.\n- 4. Подключите его к /courses.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: `const express = require("express");

function createCourseService(courses) {
  return {
    // getAll, getById, add
  };
}

function createCourseController(service) {
  return {
    // list, getOne, create
  };
}

function createCourseRouter(controller) {
  const router = express.Router();
  // GET /, GET /:id, POST /
  return router;
}

const app = express();
app.use(express.json());

const service = createCourseService([{ id: 1, title: "Node.js" }]);
// Connect the layers and mount them at /courses

app.listen(3000);
`,
    checks: [
      c.run("service", tr("The service works without a server", "Service serversiz ishlaydi", "Сервис работает без сервера"), tr("getById takes a number and gives null when nothing is found; add returns the new course.", "getById son oladi va topilmasa null qaytaradi; add yangi kursni qaytaradi.", "getById принимает число и возвращает null, если не найдено; add возвращает новый курс."), steps('const s = createCourseService([{ id: 5, title: "SQL" }]); const added = s.add("Git"); return [s.getById(5), s.getById(99), added.title, s.getById(added.id), s.getAll().length];', [{ id: 5, title: "SQL" }, null, "Git", { id: 6, title: "Git" }, 2])),
      c.run("controller", tr("The controller uses the service it is given", "Controller oʻziga berilgan service’dan foydalanadi", "Контроллер использует переданный ему сервис"), tr("Call service.getAll() inside list; do not reach for the array directly.", "list ichida service.getAll() ni chaqiring; massivga toʻgʻridan-toʻgʻri murojaat qilmang.", "Внутри list вызывайте service.getAll(), не обращайтесь к массиву напрямую."), steps('let sent; createCourseController({ getAll: () => ["fake"] }).list({}, { json: (value) => { sent = value; } }); return sent;', ["fake"])),
      c.run("http", tr("The three routes work together", "Uchta marshrut birga ishlaydi", "Три маршрута работают вместе"), same('app.use("/courses", createCourseRouter(createCourseController(service)));'), calls(["GET /courses/1", ["POST /courses", { title: "Express" }], "GET /courses", "GET /courses/7"], [[200, { id: 1, title: "Node.js" }], [201, { id: 2, title: "Express" }], [200, [{ id: 1, title: "Node.js" }, { id: 2, title: "Express" }]], [404, { error: "Course not found" }]])),
    ],
  },

  // ─── 79. REST API ───
  {
    code: "express-rest-names",
    lesson: 79,
    kind: "CODE",
    title: tr("From actions to resources", "Amallardan resurslarga", "От действий к ресурсам"),
    description: tr("Give a badly named API proper REST addresses.", "Yomon nomlangan API’ga toʻgʻri REST manzillarini bering.", "Дайте плохо названному API правильные REST-адреса."),
    learningObjective: tr("Replace verbs in addresses with HTTP methods and matching statuses.", "Manzillardagi feʼllarni HTTP metodlari va mos statuslarga almashtirish.", "Заменять глаголы в адресах методами HTTP и подходящими статусами."),
    instructions: tr(
      "This API works, but every address is an action and everything is a GET. Redesign it:\n- /getMovies → GET /movies, status 200\n- /getMovie?id=1 → GET /movies/1, status 200 or 404 { \"error\": \"Movie not found\" }\n- /createMovie?title=Up → POST /movies with a JSON body { \"title\": \"Up\" }, status 201 and the new movie\n- /deleteMovie?id=1 → DELETE /movies/1, status 204 or the same 404\nRemove the old addresses.",
      "Bu API ishlaydi, lekin har bir manzil — amal va hammasi GET. Uni qayta loyihalang:\n- /getMovies → GET /movies, status 200\n- /getMovie?id=1 → GET /movies/1, status 200 yoki 404 { \"error\": \"Movie not found\" }\n- /createMovie?title=Up → { \"title\": \"Up\" } JSON body bilan POST /movies, status 201 va yangi film\n- /deleteMovie?id=1 → DELETE /movies/1, status 204 yoki oʻsha 404\nEski manzillarni olib tashlang.",
      "Этот API работает, но каждый адрес — действие, и всё сделано через GET. Переделайте его:\n- /getMovies → GET /movies, статус 200\n- /getMovie?id=1 → GET /movies/1, статус 200 или 404 { \"error\": \"Movie not found\" }\n- /createMovie?title=Up → POST /movies с JSON-телом { \"title\": \"Up\" }, статус 201 и новый фильм\n- /deleteMovie?id=1 → DELETE /movies/1, статус 204 или тот же 404\nСтарые адреса удалите.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

let nextId = 3;
let movies = [
  { id: 1, title: "Inception" },
  { id: 2, title: "Coco" },
];

app.get("/getMovies", (req, res) => res.json(movies));

app.get("/getMovie", (req, res) => {
  res.json(movies.find((m) => m.id === Number(req.query.id)) ?? {});
});

app.get("/createMovie", (req, res) => {
  const movie = { id: nextId++, title: req.query.title };
  movies.push(movie);
  res.json(movie);
});

app.get("/deleteMovie", (req, res) => {
  movies = movies.filter((m) => m.id !== Number(req.query.id));
  res.send("deleted");
});

app.listen(3000);
`,
    checks: [
      c.run("read", tr("Movies are read by address", "Filmlar manzil boʻyicha oʻqiladi", "Фильмы читаются по адресу"), same('app.get("/movies", …); app.get("/movies/:id", …)'), calls(["GET /movies", "GET /movies/2", "GET /movies/8"], [[200, [{ id: 1, title: "Inception" }, { id: 2, title: "Coco" }]], [200, { id: 2, title: "Coco" }], [404, { error: "Movie not found" }]])),
      c.run("create", tr("POST /movies creates a movie", "POST /movies film yaratadi", "POST /movies создаёт фильм"), same("res.status(201).json(movie)"), call(["POST /movies", { title: "Up" }], 201, { id: 3, title: "Up" })),
      c.run("delete", tr("DELETE /movies/<id> removes one movie", "DELETE /movies/<id> bitta filmni oʻchiradi", "DELETE /movies/<id> удаляет один фильм"), tr("Check that the movie exists first (404), then remove it and answer res.status(204).end().", "Avval film borligini tekshiring (404), keyin oʻchiring va res.status(204).end() javobini bering.", "Сначала проверьте, что фильм есть (404), затем удалите и ответьте res.status(204).end()."), calls(["DELETE /movies/1", "DELETE /movies/1", "GET /movies"], [[204, ""], [404, { error: "Movie not found" }], [200, [{ id: 2, title: "Coco" }]]])),
      c.run("old", tr("The action addresses are gone", "Amal manzillari olib tashlangan", "Адреса-действия удалены"), tr("Delete the four old routes.", "Toʻrtta eski marshrutni oʻchiring.", "Удалите четыре старых маршрута."), statuses(["GET /movies", "GET /getMovies", "GET /getMovie?id=1", "GET /createMovie?title=X", "GET /deleteMovie?id=1"], [200, 404, 404, 404, 404])),
    ],
  },
  {
    code: "express-rest-statuses",
    lesson: 79,
    kind: "CODE",
    title: tr("Every outcome has a code", "Har bir natijaning oʻz kodi bor", "У каждого исхода свой код"),
    description: tr("Answer 201, 400, 404 and 409 at the right moments.", "201, 400, 404 va 409 kodlarini oʻz vaqtida qaytaring.", "Отвечайте 201, 400, 404 и 409 в нужные моменты."),
    learningObjective: tr("Choose a status code for success, wrong data, absence and conflict.", "Muvaffaqiyat, notoʻgʻri maʼlumot, yoʻqlik va ziddiyat uchun status kodini tanlash.", "Выбирать код состояния для успеха, неверных данных, отсутствия и конфликта."),
    instructions: tr(
      "Tags have a unique name. Complete the API:\n- GET /tags → 200 and all tags\n- GET /tags/js → 200 and the tag { \"name\", \"color\" }, or 404 { \"error\": \"Tag not found\" }\n- POST /tags with { \"name\", \"color\" } → 201, the new tag and the header Location: /tags/<name>\n- POST /tags without a name → 400 { \"error\": \"name is required\" }\n- POST /tags with a name that is taken → 409 { \"error\": \"Tag already exists\" }",
      "Teglarning nomi takrorlanmaydi. API’ni toʻldiring:\n- GET /tags → 200 va hamma teglar\n- GET /tags/js → 200 va { \"name\", \"color\" } tegi yoki 404 { \"error\": \"Tag not found\" }\n- { \"name\", \"color\" } bilan POST /tags → 201, yangi teg va Location: /tags/<nom> headeri\n- nomsiz POST /tags → 400 { \"error\": \"name is required\" }\n- band nom bilan POST /tags → 409 { \"error\": \"Tag already exists\" }",
      "Имя тега уникально. Дополните API:\n- GET /tags → 200 и все теги\n- GET /tags/js → 200 и тег { \"name\", \"color\" } или 404 { \"error\": \"Tag not found\" }\n- POST /tags с { \"name\", \"color\" } → 201, новый тег и заголовок Location: /tags/<имя>\n- POST /tags без имени → 400 { \"error\": \"name is required\" }\n- POST /tags с занятым именем → 409 { \"error\": \"Tag already exists\" }",
    ),
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

const tags = [{ name: "js", color: "yellow" }];

app.get("/tags", (req, res) => res.json(tags));

// GET /tags/:name

app.post("/tags", (req, res) => {
  tags.push(req.body);
  res.json(req.body);
});

app.listen(3000);
`,
    checks: [
      c.run("one", tr("GET /tags/<name> answers 200 or 404", "GET /tags/<nom> 200 yoki 404 javob beradi", "GET /tags/<имя> отвечает 200 или 404"), same("tags.find((tag) => tag.name === req.params.name)"), calls(["GET /tags/js", "GET /tags/rust"], [[200, { name: "js", color: "yellow" }], [404, { error: "Tag not found" }]])),
      c.run("created", tr("POST /tags answers 201 and Location", "POST /tags 201 va Location bilan javob beradi", "POST /tags отвечает 201 и Location"), same('res.status(201).location("/tags/" + name).json(tag)'), steps('const r = await send("POST /tags", { name: "go", color: "blue" }); const all = await send("GET /tags", null); return [r.status, r.headers.location ?? null, r.data, all.data.length];', [201, "/tags/go", { name: "go", color: "blue" }, 2])),
      c.run("required", tr("A tag without a name gets 400", "Nomsiz teg 400 oladi", "Тег без имени получает 400"), same('if (!name) return res.status(400).json({ error: "name is required" });'), call(["POST /tags", { color: "red" }], 400, { error: "name is required" })),
      c.run("conflict", tr("A name that is taken gets 409, and nothing is added", "Band nom 409 oladi va hech narsa qoʻshilmaydi", "Занятое имя получает 409, и ничего не добавляется"), tr("Check tags.some((tag) => tag.name === name) before push.", "push’dan oldin tags.some((tag) => tag.name === name) ni tekshiring.", "Проверьте tags.some((tag) => tag.name === name) до push."), calls([["POST /tags", { name: "js", color: "green" }], "GET /tags"], [[409, { error: "Tag already exists" }], [200, [{ name: "js", color: "yellow" }]]])),
    ],
  },
  {
    code: "express-rest-list",
    lesson: 79,
    kind: "CODE",
    title: tr("Filter, sort, page", "Filtr, saralash, sahifa", "Фильтр, сортировка, страница"),
    description: tr("Build a product list the way real shops do.", "Mahsulotlar roʻyxatini haqiqiy doʻkonlardagidek quring.", "Постройте список товаров так, как в настоящих магазинах."),
    learningObjective: tr("Combine filtering, sorting and pagination in the right order.", "Filtr, saralash va sahifalashni toʻgʻri tartibda birlashtirish.", "Сочетать фильтр, сортировку и страницы в правильном порядке."),
    instructions: tr(
      "Write GET /api/products. Every query parameter is optional:\n- 1. category: only products of this category\n- 2. sort=price: cheapest first; sort=-price: most expensive first; otherwise the original order\n- 3. page (1 by default) and limit (2 by default)\n- 4. Answer { \"data\": the products of this page, \"page\", \"limit\", \"total\": products after filtering, \"pages\": number of pages }\nOne request must not change the order for the next one.",
      "GET /api/products’ni yozing. Har bir query parametri ixtiyoriy:\n- 1. category: faqat shu kategoriyadagi mahsulotlar\n- 2. sort=price: avval arzoni; sort=-price: avval qimmati; aks holda asl tartib\n- 3. page (default 1) va limit (default 2)\n- 4. Javob: { \"data\": shu sahifadagi mahsulotlar, \"page\", \"limit\", \"total\": filtrdan keyingi mahsulotlar soni, \"pages\": sahifalar soni }\nBitta soʻrov keyingisi uchun tartibni oʻzgartirib qoʻymasin.",
      "Напишите GET /api/products. Все параметры query необязательны:\n- 1. category: только товары этой категории\n- 2. sort=price: сначала дешёвые; sort=-price: сначала дорогие; иначе исходный порядок\n- 3. page (по умолчанию 1) и limit (по умолчанию 2)\n- 4. Ответ: { \"data\": товары этой страницы, \"page\", \"limit\", \"total\": число товаров после фильтра, \"pages\": число страниц }\nОдин запрос не должен менять порядок для следующего.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: `const express = require("express");
const app = express();

const products = [
  { id: 1, name: "Laptop", category: "tech", price: 900 },
  { id: 2, name: "Chair", category: "home", price: 80 },
  { id: 3, name: "Phone", category: "tech", price: 500 },
  { id: 4, name: "Lamp", category: "home", price: 30 },
  { id: 5, name: "Mouse", category: "tech", price: 25 },
];

app.get("/api/products", (req, res) => {
  res.json({ data: products });
});

app.listen(3000);
`,
    checks: [
      c.run("defaults", tr("Without parameters: the first page of two", "Parametrlarsiz: ikkitalik birinchi sahifa", "Без параметров: первая страница по два"), same("{ data, page, limit, total, pages: Math.ceil(total / limit) }"), steps('const r = (await send("GET /api/products", null)).data; return [r.data.map((p) => p.id), r.page, r.limit, r.total, r.pages];', [[1, 2], 1, 2, 5, 3])),
      c.run("filter", tr("category filters before the total is counted", "category umumiy son sanalishidan oldin filtrlaydi", "category фильтрует до подсчёта total"), tr("Filter first; total is the length of the filtered list, not of the page.", "Avval filtrlang; total — sahifaning emas, filtrlangan roʻyxatning uzunligi.", "Сначала фильтр; total — длина отфильтрованного списка, а не страницы."), steps('const r = (await send("GET /api/products?category=tech", null)).data; return [r.data.map((p) => p.id), r.total, r.pages];', [[1, 3], 3, 2])),
      c.run("sort", tr("sort works both ways and does not touch the original", "sort ikki tomonga ishlaydi va asl massivga tegmaydi", "sort работает в обе стороны и не трогает оригинал"), tr("Sort a copy: [...list].sort((a, b) => a.price - b.price).", "Nusxani saralang: [...list].sort((a, b) => a.price - b.price).", "Сортируйте копию: [...list].sort((a, b) => a.price - b.price)."), steps('const ids = async (q) => (await send("GET /api/products" + q, null)).data.data.map((p) => p.id); return [await ids("?sort=price&limit=5"), await ids("?sort=-price&limit=3"), await ids("?limit=5")];', [[5, 4, 2, 3, 1], [1, 3, 2], [1, 2, 3, 4, 5]])),
      c.run("page", tr("page and limit choose the part", "page va limit qismni tanlaydi", "page и limit выбирают часть"), same("list.slice((page - 1) * limit, page * limit)"), steps('const r = (await send("GET /api/products?sort=price&page=2&limit=3", null)).data; const beyond = (await send("GET /api/products?page=9", null)).data; return [r.data.map((p) => p.id), r.page, r.limit, r.pages, beyond.data];', [[3, 1], 2, 3, 2, []])),
    ],
  },

  // ─── 80. CRUD API ───
  {
    code: "express-crud-create-read",
    lesson: 80,
    kind: "CODE",
    title: tr("Create and read", "Yaratish va oʻqish", "Создание и чтение"),
    description: tr("The first half of CRUD: add notes and read them back.", "CRUD’ning birinchi yarmi: eslatma qoʻshing va qayta oʻqing.", "Первая половина CRUD: добавляйте заметки и читайте их."),
    learningObjective: tr("Create records with ids chosen by the server.", "id’sini server tanlaydigan yozuvlar yaratish.", "Создавать записи с id, выбранным сервером."),
    instructions: tr(
      "Start with an empty list of notes.\n- 1. POST /notes with { \"text\": \"Buy milk\" } → 201 { \"id\": 1, \"text\": \"Buy milk\" }. Ids are 1, 2, 3, … and an id sent by the client is ignored.\n- 2. GET /notes → 200 and all notes\n- 3. GET /notes/1 → 200 and the note, or 404 { \"error\": \"Note not found\" }",
      "Boʻsh eslatmalar roʻyxatidan boshlang.\n- 1. { \"text\": \"Buy milk\" } bilan POST /notes → 201 { \"id\": 1, \"text\": \"Buy milk\" }. id’lar 1, 2, 3, … boʻladi, mijoz yuborgan id eʼtiborsiz qoldiriladi.\n- 2. GET /notes → 200 va hamma eslatmalar\n- 3. GET /notes/1 → 200 va eslatma yoki 404 { \"error\": \"Note not found\" }",
      "Начните с пустого списка заметок.\n- 1. POST /notes с { \"text\": \"Buy milk\" } → 201 { \"id\": 1, \"text\": \"Buy milk\" }. id — 1, 2, 3, …, а id от клиента игнорируется.\n- 2. GET /notes → 200 и все заметки\n- 3. GET /notes/1 → 200 и заметка или 404 { \"error\": \"Note not found\" }",
    ),
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

const notes = [];
let nextId = 1;

// POST /notes

// GET /notes

// GET /notes/:id

app.listen(3000);
`,
    checks: [
      c.run("create", tr("POST /notes creates a note with its id", "POST /notes id’li eslatma yaratadi", "POST /notes создаёт заметку с id"), same("const note = { id: nextId++, text: req.body.text };"), call(["POST /notes", { text: "Buy milk" }], 201, { id: 1, text: "Buy milk" }), calls([["POST /notes", { text: "A" }], ["POST /notes", { id: 77, text: "B" }]], [[201, { id: 1, text: "A" }], [201, { id: 2, text: "B" }]])),
      c.run("list", tr("GET /notes shows what was created", "GET /notes yaratilganlarni koʻrsatadi", "GET /notes показывает созданное"), tr("Push the new note into the array before answering.", "Javob berishdan oldin yangi eslatmani massivga qoʻshing.", "Добавьте новую заметку в массив до ответа."), calls(["GET /notes", ["POST /notes", { text: "A" }], "GET /notes"], [[200, []], [201, { id: 1, text: "A" }], [200, [{ id: 1, text: "A" }]]])),
      c.run("one", tr("GET /notes/<id> finds one note or answers 404", "GET /notes/<id> bitta eslatmani topadi yoki 404 beradi", "GET /notes/<id> находит заметку или отвечает 404"), same("notes.find((n) => n.id === Number(req.params.id))"), calls([["POST /notes", { text: "A" }], ["POST /notes", { text: "B" }], "GET /notes/2", "GET /notes/3"], [[201, { id: 1, text: "A" }], [201, { id: 2, text: "B" }], [200, { id: 2, text: "B" }], [404, { error: "Note not found" }]])),
    ],
  },
  {
    code: "express-crud-update",
    lesson: 80,
    kind: "CODE",
    title: tr("PUT and PATCH", "PUT va PATCH", "PUT и PATCH"),
    description: tr("Replace a whole record, or change only a part of it.", "Yozuvni toʻliq almashtiring yoki faqat bir qismini oʻzgartiring.", "Замените запись целиком или измените только её часть."),
    learningObjective: tr("Implement both kinds of update without losing or leaking fields.", "Maydonlarni yoʻqotmasdan yangilashning ikkala turini yozish.", "Реализовать оба вида обновления, не теряя полей."),
    instructions: tr(
      "The employees are given: { id, name, position, remote }.\n- 1. PUT /employees/1 needs name, position and remote. All three are replaced → 200 and the new record. If one is missing (undefined) → 400 { \"error\": \"name, position and remote are required\" }, and nothing changes.\n- 2. PATCH /employees/1 changes only the fields that were sent, also when the new value is false → 200 and the record.\n- 3. The id never changes, even if the body has one, and unknown fields are not saved.\n- 4. An unknown id → 404 { \"error\": \"Employee not found\" }",
      "Xodimlar berilgan: { id, name, position, remote }.\n- 1. PUT /employees/1 uchun name, position va remote kerak. Uchalasi ham almashtiriladi → 200 va yangi yozuv. Birortasi yoʻq (undefined) boʻlsa → 400 { \"error\": \"name, position and remote are required\" }, hech narsa oʻzgarmaydi.\n- 2. PATCH /employees/1 faqat yuborilgan maydonlarni oʻzgartiradi, yangi qiymat false boʻlsa ham → 200 va yozuv.\n- 3. Body’da boʻlsa ham id hech qachon oʻzgarmaydi, nomaʼlum maydonlar saqlanmaydi.\n- 4. Nomaʼlum id → 404 { \"error\": \"Employee not found\" }",
      "Сотрудники даны: { id, name, position, remote }.\n- 1. PUT /employees/1 требует name, position и remote. Все три заменяются → 200 и новая запись. Если какого-то нет (undefined) → 400 { \"error\": \"name, position and remote are required\" }, ничего не меняется.\n- 2. PATCH /employees/1 меняет только присланные поля, даже если новое значение false → 200 и запись.\n- 3. id никогда не меняется, даже если он есть в теле, а неизвестные поля не сохраняются.\n- 4. Неизвестный id → 404 { \"error\": \"Employee not found\" }",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

const employees = [
  { id: 1, name: "Nodira", position: "Developer", remote: true },
  { id: 2, name: "Sardor", position: "Designer", remote: false },
];

app.get("/employees/:id", (req, res) => {
  const employee = employees.find((e) => e.id === Number(req.params.id));
  if (!employee) return res.status(404).json({ error: "Employee not found" });
  res.json(employee);
});

// PUT /employees/:id

// PATCH /employees/:id

app.listen(3000);
`,
    checks: [
      c.run("put", tr("PUT replaces the three fields", "PUT uchta maydonni almashtiradi", "PUT заменяет три поля"), same("Object.assign(employee, { name, position, remote })"), calls([["PUT /employees/2", { id: 9, name: "Sardor A.", position: "Lead", remote: true, salary: 1 }], "GET /employees/2"], [[200, { id: 2, name: "Sardor A.", position: "Lead", remote: true }], [200, { id: 2, name: "Sardor A.", position: "Lead", remote: true }]])),
      c.run("put-partial", tr("PUT with a missing field gets 400 and changes nothing", "Maydoni yetishmagan PUT 400 oladi va hech narsani oʻzgartirmaydi", "PUT без поля получает 400 и ничего не меняет"), tr("Check for undefined before changing anything; remote: false is a real value.", "Oʻzgartirishdan oldin undefined’ni tekshiring; remote: false — haqiqiy qiymat.", "Проверьте undefined до изменений; remote: false — настоящее значение."), calls([["PUT /employees/1", { name: "X" }], ["PUT /employees/1", { name: "Nodira", position: "CTO", remote: false }]], [[400, { error: "name, position and remote are required" }], [200, { id: 1, name: "Nodira", position: "CTO", remote: false }]])),
      c.run("patch", tr("PATCH keeps the fields that were not sent", "PATCH yuborilmagan maydonlarni saqlab qoladi", "PATCH сохраняет неприсланные поля"), tr("if (remote !== undefined) employee.remote = remote; and the same for the other fields.", "if (remote !== undefined) employee.remote = remote; qolgan maydonlar uchun ham shunday.", "if (remote !== undefined) employee.remote = remote; и так же для остальных полей."), calls([["PATCH /employees/1", { remote: false }], ["PATCH /employees/1", { id: 50, position: "Architect", hacked: true }]], [[200, { id: 1, name: "Nodira", position: "Developer", remote: false }], [200, { id: 1, name: "Nodira", position: "Architect", remote: false }]])),
      c.run("missing", tr("An unknown employee gets 404", "Nomaʼlum xodim 404 oladi", "Неизвестный сотрудник получает 404"), same('if (!employee) return res.status(404).json({ error: "Employee not found" });'), calls([["PUT /employees/9", { name: "A", position: "B", remote: true }], ["PATCH /employees/9", { name: "A" }]], [[404, { error: "Employee not found" }], [404, { error: "Employee not found" }]])),
    ],
  },
  {
    code: "express-crud-contacts",
    lesson: 80,
    kind: "CODE",
    title: tr("A full CRUD: contacts", "Toʻliq CRUD: kontaktlar", "Полный CRUD: контакты"),
    description: tr("All five routes on one resource, from an empty file.", "Bitta resursdagi beshta marshrutning hammasi, boʻsh fayldan boshlab.", "Все пять маршрутов одного ресурса с пустого файла."),
    learningObjective: tr("Write a complete CRUD API without help.", "Toʻliq CRUD API’ni yordamsiz yozish.", "Написать полный CRUD API без подсказок."),
    instructions: tr(
      "Write the whole server. A contact is { id, name, phone }.\n- 1. GET /contacts → 200 and all contacts (none at first)\n- 2. POST /contacts with { name, phone } → 201 and the contact\n- 3. GET /contacts/:id → 200 and the contact\n- 4. PATCH /contacts/:id → 200 and the changed contact\n- 5. DELETE /contacts/:id → 204\nAn unknown id is always 404 { \"error\": \"Contact not found\" }. An id is never used twice, even after a deletion. Listen on port 3000.",
      "Butun serverni yozing. Kontakt — { id, name, phone }.\n- 1. GET /contacts → 200 va hamma kontaktlar (boshida boʻsh)\n- 2. { name, phone } bilan POST /contacts → 201 va kontakt\n- 3. GET /contacts/:id → 200 va kontakt\n- 4. PATCH /contacts/:id → 200 va oʻzgargan kontakt\n- 5. DELETE /contacts/:id → 204\nNomaʼlum id uchun doim 404 { \"error\": \"Contact not found\" }. id oʻchirishdan keyin ham ikki marta ishlatilmaydi. 3000-portni tinglang.",
      "Напишите весь сервер. Контакт — { id, name, phone }.\n- 1. GET /contacts → 200 и все контакты (сначала пусто)\n- 2. POST /contacts с { name, phone } → 201 и контакт\n- 3. GET /contacts/:id → 200 и контакт\n- 4. PATCH /contacts/:id → 200 и изменённый контакт\n- 5. DELETE /contacts/:id → 204\nНеизвестный id — всегда 404 { \"error\": \"Contact not found\" }. id не используется дважды даже после удаления. Слушайте порт 3000.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: `// Write the whole server here
`,
    checks: [
      c.run("create-read", tr("Contacts are created and read", "Kontaktlar yaratiladi va oʻqiladi", "Контакты создаются и читаются"), tr("Remember app.use(express.json()) and status 201 for POST.", "app.use(express.json()) ni va POST uchun 201 statusini unutmang.", "Не забудьте app.use(express.json()) и статус 201 для POST."), calls(["GET /contacts", ["POST /contacts", { name: "Ali", phone: "101" }], "GET /contacts/1", "GET /contacts"], [[200, []], [201, { id: 1, name: "Ali", phone: "101" }], [200, { id: 1, name: "Ali", phone: "101" }], [200, [{ id: 1, name: "Ali", phone: "101" }]]])),
      c.run("update", tr("PATCH changes a part of a contact", "PATCH kontaktning bir qismini oʻzgartiradi", "PATCH меняет часть контакта"), tr("Change only the fields that are not undefined.", "Faqat undefined boʻlmagan maydonlarni oʻzgartiring.", "Меняйте только поля, не равные undefined."), calls([["POST /contacts", { name: "Ali", phone: "101" }], ["PATCH /contacts/1", { phone: "202" }], "GET /contacts/1"], [[201, { id: 1, name: "Ali", phone: "101" }], [200, { id: 1, name: "Ali", phone: "202" }], [200, { id: 1, name: "Ali", phone: "202" }]])),
      c.run("delete", tr("DELETE removes only that contact, and its id is not reused", "DELETE faqat shu kontaktni oʻchiradi, id’si qayta ishlatilmaydi", "DELETE удаляет только этот контакт, а его id не используется снова"), tr("Take the id from a counter that only grows, not from contacts.length + 1.", "id’ni contacts.length + 1 dan emas, faqat oʻsadigan hisoblagichdan oling.", "Берите id из растущего счётчика, а не из contacts.length + 1."), calls([["POST /contacts", { name: "A", phone: "1" }], ["POST /contacts", { name: "B", phone: "2" }], "DELETE /contacts/2", ["POST /contacts", { name: "C", phone: "3" }], "GET /contacts"], [[201, { id: 1, name: "A", phone: "1" }], [201, { id: 2, name: "B", phone: "2" }], [204, ""], [201, { id: 3, name: "C", phone: "3" }], [200, [{ id: 1, name: "A", phone: "1" }, { id: 3, name: "C", phone: "3" }]]])),
      c.run("missing", tr("An unknown id gets 404 on every route", "Nomaʼlum id har bir marshrutda 404 oladi", "Неизвестный id получает 404 на каждом маршруте"), same('res.status(404).json({ error: "Contact not found" })'), calls(["GET /contacts/5", ["PATCH /contacts/5", { name: "X" }], "DELETE /contacts/5"], [[404, { error: "Contact not found" }], [404, { error: "Contact not found" }], [404, { error: "Contact not found" }]])),
    ],
  },

  // ─── 81. Request validation ───
  {
    code: "express-validate-body",
    lesson: 81,
    kind: "CODE",
    title: tr("Check a sign-up", "Roʻyxatdan oʻtishni tekshiring", "Проверьте регистрацию"),
    description: tr("Collect every mistake in the body and answer once.", "Body’dagi hamma xatoni yigʻing va bir marta javob bering.", "Соберите все ошибки в теле и ответьте один раз."),
    learningObjective: tr("Validate types and ranges and report all problems together.", "Turlar va oraliqlarni tekshirish hamda hamma muammoni birga aytish.", "Проверять типы и диапазоны и сообщать обо всех проблемах вместе."),
    instructions: tr(
      "POST /users accepts { name, email, age }. Add these messages to an array, in this order:\n- 1. name must be a string with at least 2 characters after trim → name must have at least 2 characters\n- 2. email must be a string that contains @ → email must be valid\n- 3. age must be a whole number from 16 to 120 → age must be an integer from 16 to 120\nIf there are messages → 400 { \"errors\": [ … ] }. Otherwise → 201 { \"id\": 1, \"name\": the trimmed name, \"email\", \"age\" }. A request without a body has all three errors.",
      "POST /users { name, email, age } qabul qiladi. Quyidagi xabarlarni shu tartibda massivga qoʻshing:\n- 1. name trim’dan keyin kamida 2 belgili satr boʻlishi kerak → name must have at least 2 characters\n- 2. email ichida @ bor satr boʻlishi kerak → email must be valid\n- 3. age 16 dan 120 gacha butun son boʻlishi kerak → age must be an integer from 16 to 120\nXabarlar boʻlsa → 400 { \"errors\": [ … ] }. Aks holda → 201 { \"id\": 1, \"name\": trim qilingan ism, \"email\", \"age\" }. Body’siz soʻrovda uchala xato ham boʻladi.",
      "POST /users принимает { name, email, age }. Добавляйте в массив сообщения в таком порядке:\n- 1. name — строка минимум из 2 символов после trim → name must have at least 2 characters\n- 2. email — строка, содержащая @ → email must be valid\n- 3. age — целое число от 16 до 120 → age must be an integer from 16 to 120\nЕсли сообщения есть → 400 { \"errors\": [ … ] }. Иначе → 201 { \"id\": 1, \"name\": имя после trim, \"email\", \"age\" }. У запроса без тела все три ошибки.",
    ),
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

let nextId = 1;

app.post("/users", (req, res) => {
  const { name, email, age } = req.body ?? {};
  const errors = [];

  // Add a message for each problem

  res.status(201).json({ id: nextId++, name, email, age });
});

app.listen(3000);
`,
    checks: [
      c.run("valid", tr("A correct user is created, with the name trimmed", "Toʻgʻri foydalanuvchi trim qilingan ism bilan yaratiladi", "Верный пользователь создаётся с обрезанным именем"), same("name: name.trim()"), call(["POST /users", { name: "  Ali ", email: "ali@mail.uz", age: 20 }], 201, { id: 1, name: "Ali", email: "ali@mail.uz", age: 20 })),
      c.run("all-errors", tr("All problems come in one answer", "Hamma muammolar bitta javobda keladi", "Все проблемы приходят в одном ответе"), tr("Do not return after the first problem: push each message, then check errors.length.", "Birinchi muammodayoq return qilmang: har bir xabarni push qiling, keyin errors.length’ni tekshiring.", "Не делайте return после первой проблемы: добавляйте каждое сообщение, затем проверьте errors.length."), call(["POST /users", { name: "A", email: "mail", age: 10 }], 400, { errors: ["name must have at least 2 characters", "email must be valid", "age must be an integer from 16 to 120"] }), statuses(["POST /users"], [400])),
      c.run("types", tr("Wrong types are refused, not only wrong values", "Faqat qiymat emas, notoʻgʻri tur ham rad etiladi", "Отклоняются и неверные типы, а не только значения"), tr('Use typeof name === "string" and Number.isInteger(age): the text "20" is not a number.', 'typeof name === "string" va Number.isInteger(age) dan foydalaning: "20" matni son emas.', 'Используйте typeof name === "string" и Number.isInteger(age): текст "20" — не число.'), calls([["POST /users", { name: 12345, email: "a@b.c", age: 20 }], ["POST /users", { name: "Ali", email: "a@b.c", age: "20" }], ["POST /users", { name: "Ali", email: "a@b.c", age: 20.5 }], ["POST /users", { name: "    ", email: "a@b.c", age: 120 }]], [[400, { errors: ["name must have at least 2 characters"] }], [400, { errors: ["age must be an integer from 16 to 120"] }], [400, { errors: ["age must be an integer from 16 to 120"] }], [400, { errors: ["name must have at least 2 characters"] }]])),
    ],
  },
  {
    code: "express-validate-middleware",
    lesson: 81,
    kind: "CODE",
    title: tr("A reusable validator", "Qayta ishlatiladigan validator", "Переиспользуемый валидатор"),
    description: tr("Write validate(rules), a function that makes middleware.", "Middleware yasaydigan validate(rules) funksiyasini yozing.", "Напишите validate(rules) — функцию, создающую middleware."),
    learningObjective: tr("Build middleware from rules, so that routes only describe their data.", "Middleware’ni qoidalardan yasash: marshrutlar faqat oʻz maʼlumotini tasvirlaydi.", "Создавать middleware из правил, чтобы маршруты лишь описывали данные."),
    instructions: tr(
      "Write validate(rules), where rules is for example { title: \"string\", price: \"number\" }.\n- 1. It returns a middleware (req, res, next).\n- 2. For each field whose typeof is not the one in the rules, the errors object gets field: \"must be a string\" (or number, boolean).\n- 3. If there are errors → 400 { \"errors\": { … } }\n- 4. Otherwise req.body keeps only the fields in the rules, and next() is called.\n- 5. Use it on POST /products (title: string, price: number) and POST /events (name: string, online: boolean). Both answer 201 with req.body.",
      "validate(rules) ni yozing, rules masalan { title: \"string\", price: \"number\" }.\n- 1. U (req, res, next) middleware’ini qaytaradi.\n- 2. typeof’i qoidadagidan farq qiladigan har bir maydon uchun errors obyektiga field: \"must be a string\" (yoki number, boolean) qoʻshiladi.\n- 3. Xatolar boʻlsa → 400 { \"errors\": { … } }\n- 4. Aks holda req.body’da faqat qoidadagi maydonlar qoladi va next() chaqiriladi.\n- 5. Uni POST /products (title: string, price: number) va POST /events (name: string, online: boolean) da ishlating. Ikkalasi ham req.body bilan 201 javob beradi.",
      "Напишите validate(rules), где rules, например, { title: \"string\", price: \"number\" }.\n- 1. Она возвращает middleware (req, res, next).\n- 2. Для каждого поля, у которого typeof не совпадает с правилом, в объект errors попадает field: \"must be a string\" (или number, boolean).\n- 3. Если ошибки есть → 400 { \"errors\": { … } }\n- 4. Иначе в req.body остаются только поля из правил, и вызывается next().\n- 5. Используйте её в POST /products (title: string, price: number) и POST /events (name: string, online: boolean). Оба отвечают 201 с req.body.",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();
app.use(express.json());

function validate(rules) {
  return (req, res, next) => {
    // Object.entries(rules) gives [field, type] pairs
    next();
  };
}

app.post("/products", validate({ title: "string", price: "number" }), (req, res) => {
  res.status(201).json(req.body);
});

// POST /events

app.listen(3000);
`,
    checks: [
      c.run("products", tr("POST /products names each wrong field", "POST /products har bir notoʻgʻri maydonni aytadi", "POST /products называет каждое неверное поле"), same('if (typeof body[field] !== type) errors[field] = "must be a " + type;'), call(["POST /products", { title: 5 }], 400, { errors: { title: "must be a string", price: "must be a number" } }), calls([["POST /products", { title: "Pen", price: "2" }], "POST /products"], [[400, { errors: { price: "must be a number" } }], [400, { errors: { title: "must be a string", price: "must be a number" } }]])),
      c.run("known", tr("Only the fields in the rules pass", "Faqat qoidadagi maydonlar oʻtadi", "Проходят только поля из правил"), tr("Build a new object from the rules' fields and assign it to req.body.", "Qoidadagi maydonlardan yangi obyekt tuzing va uni req.body’ga bering.", "Соберите новый объект из полей правил и присвойте его req.body."), call(["POST /products", { title: "Pen", price: 2, isAdmin: true }], 201, { title: "Pen", price: 2 })),
      c.run("events", tr("The same function works for POST /events", "Shu funksiya POST /events uchun ham ishlaydi", "Та же функция работает для POST /events"), same('app.post("/events", validate({ name: "string", online: "boolean" }), …)'), calls([["POST /events", { name: "Meetup", online: false }], ["POST /events", { name: "Meetup", online: "yes" }]], [[201, { name: "Meetup", online: false }], [400, { errors: { online: "must be a boolean" } }]])),
      c.run("factory", tr("validate is general: it works with any rules", "validate umumiy: istalgan qoida bilan ishlaydi", "validate универсальна: работает с любыми правилами"), tr("Read the field names from rules, do not write title or price inside validate.", "Maydon nomlarini rules’dan oʻqing, validate ichida title yoki price yozmang.", "Берите имена полей из rules, не пишите title или price внутри validate."), steps('let passed = false; let sent = null; const res = { status: () => res, json: (v) => { sent = v; return res; } }; validate({ seats: "number" })({ body: { seats: 4 } }, res, () => { passed = true; }); validate({ seats: "number" })({ body: {} }, res, () => {}); return [passed, sent];', [true, { errors: { seats: "must be a number" } }])),
    ],
  },
  {
    code: "express-validate-params",
    lesson: 81,
    kind: "CODE",
    title: tr("Ids and pages that make sense", "Maʼnoli id va sahifalar", "Осмысленные id и страницы"),
    description: tr("Validate what comes in the address, not only the body.", "Faqat body’ni emas, manzildagi qiymatlarni ham tekshiring.", "Проверяйте не только тело, но и то, что приходит в адресе."),
    learningObjective: tr("Validate route parameters and query values, which are always strings.", "Doim satr boʻlib keladigan marshrut parametrlari va query qiymatlarini tekshirish.", "Проверять параметры маршрута и query, которые всегда приходят строками."),
    instructions: tr(
      "Forty photos with ids 1–40 are given.\n- 1. validateId: if :id is not a positive whole number (abc, 0, -1, 1.5) → 400 { \"error\": \"id must be a positive integer\" }. Otherwise store the number in req.photoId and continue.\n- 2. GET /photos/:id → the photo, or 404 { \"error\": \"Photo not found\" }. Use validateId.\n- 3. GET /photos?page=&limit= → { \"page\", \"limit\", \"data\" }. page is 1 by default, limit is 10. page must be a whole number from 1, limit from 1 to 20; otherwise 400 { \"error\": \"page or limit is not valid\" }",
      "id’lari 1–40 boʻlgan qirqta rasm berilgan.\n- 1. validateId: :id musbat butun son boʻlmasa (abc, 0, -1, 1.5) → 400 { \"error\": \"id must be a positive integer\" }. Aks holda sonni req.photoId’ga saqlab, davom eting.\n- 2. GET /photos/:id → rasm yoki 404 { \"error\": \"Photo not found\" }. validateId’dan foydalaning.\n- 3. GET /photos?page=&limit= → { \"page\", \"limit\", \"data\" }. page default 1, limit 10. page 1 dan boshlanadigan butun son, limit 1 dan 20 gacha boʻlishi kerak; aks holda 400 { \"error\": \"page or limit is not valid\" }",
      "Даны сорок фото с id 1–40.\n- 1. validateId: если :id не положительное целое (abc, 0, -1, 1.5) → 400 { \"error\": \"id must be a positive integer\" }. Иначе сохраните число в req.photoId и продолжайте.\n- 2. GET /photos/:id → фото или 404 { \"error\": \"Photo not found\" }. Используйте validateId.\n- 3. GET /photos?page=&limit= → { \"page\", \"limit\", \"data\" }. По умолчанию page 1, limit 10. page — целое от 1, limit — от 1 до 20; иначе 400 { \"error\": \"page or limit is not valid\" }",
    ),
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const express = require("express");
const app = express();

const photos = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, name: "photo-" + (i + 1) + ".jpg" }));

function validateId(req, res, next) {
  next();
}

// GET /photos

// GET /photos/:id

app.listen(3000);
`,
    checks: [
      c.run("id", tr("Only a positive whole number is an id", "Faqat musbat butun son id boʻla oladi", "id — только положительное целое"), same("const id = Number(req.params.id); Number.isInteger(id) && id > 0"), call("GET /photos/abc", 400, { error: "id must be a positive integer" }), statuses(["GET /photos/0", "GET /photos/-1", "GET /photos/1.5"], [400, 400, 400])),
      c.run("photo", tr("A valid id finds the photo or gets 404", "Toʻgʻri id rasmni topadi yoki 404 oladi", "Верный id находит фото или получает 404"), same('app.get("/photos/:id", validateId, (req, res) => { photos.find((p) => p.id === req.photoId) … })'), calls(["GET /photos/7", "GET /photos/41"], [[200, { id: 7, name: "photo-7.jpg" }], [404, { error: "Photo not found" }]])),
      c.run("list", tr("page and limit choose the photos", "page va limit rasmlarni tanlaydi", "page и limit выбирают фото"), same("photos.slice((page - 1) * limit, page * limit)"), steps('const get = async (q) => { const r = (await send("GET /photos" + q, null)).data; return [r.page, r.limit, r.data[0]?.id ?? null, r.data.length]; }; return [await get(""), await get("?page=3&limit=20"), await get("?page=2&limit=5")];', [[1, 10, 1, 10], [3, 20, null, 0], [2, 5, 6, 5]])),
      c.run("query-invalid", tr("A wrong page or limit gets 400", "Notoʻgʻri page yoki limit 400 oladi", "Неверные page или limit получают 400"), tr("Convert with Number, check Number.isInteger, then the range. NaN is not an integer either.", "Number bilan oʻgiring, Number.isInteger’ni, keyin oraliqni tekshiring. NaN ham butun son emas.", "Преобразуйте через Number, проверьте Number.isInteger, затем диапазон. NaN тоже не целое."), call("GET /photos?limit=1000", 400, { error: "page or limit is not valid" }), statuses(["GET /photos?page=0", "GET /photos?page=x", "GET /photos?limit=0", "GET /photos?limit=20"], [400, 400, 400, 200])),
    ],
  },
];
