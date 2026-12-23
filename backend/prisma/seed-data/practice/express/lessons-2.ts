import type { BackendLessonSource } from "../backend/types.js";
import { tr } from "./cases.js";

const STEPS = tr("Step by step", "Bosqichma-bosqich", "Шаг за шагом");

/** Lessons 78–81: routers and structure, REST, CRUD, validation. */
export const EXPRESS_LESSONS_2: BackendLessonSource[] = [
  {
    number: 78,
    title: tr("Router and Project Structure", "Router va Project Structure", "Router и структура проекта"),
    summary: tr(
      "Split a growing server into routers, controllers and services, so that each file has one job.",
      "Kattalashib borayotgan serverni router, controller va servicelarga boʻlish: har bir faylning bitta vazifasi boʻladi.",
      "Разделение растущего сервера на роутеры, контроллеры и сервисы, чтобы у каждого файла была одна задача.",
    ),
    objectives: [
      tr("Create a router with express.Router() and mount it at a path.", "express.Router() bilan router yaratish va uni yoʻlga ulash.", "Создавать роутер через express.Router() и подключать его к пути."),
      tr("Give a router its own middleware.", "Routerga oʻz middleware’ini berish.", "Давать роутеру собственные middleware."),
      tr("Separate routes, controllers and services.", "Marshrut, controller va servicelarni ajratish.", "Разделять маршруты, контроллеры и сервисы."),
    ],
    sections: [
      {
        heading: tr("A router is a small app", "Router — kichik ilova", "Роутер — маленькое приложение"),
        body: tr(
          "express.Router() gives an object with the same get, post and use functions as app, but it cannot listen. You add routes to it and connect it with app.use(\"/path\", router).\nPaths inside the router are relative: router.get(\"/\") mounted at /teachers answers /teachers, and router.get(\"/:id\") answers /teachers/5.",
          "express.Router() app’dagi kabi get, post va use funksiyalari bor obyekt beradi, lekin u portni tinglay olmaydi. Unga marshrutlar qoʻshasiz va app.use(\"/path\", router) bilan ulaysiz.\nRouter ichidagi yoʻllar nisbiy: /teachers’ga ulangan router.get(\"/\") — /teachers’ga, router.get(\"/:id\") esa /teachers/5’ga javob beradi.",
          "express.Router() возвращает объект с теми же функциями get, post и use, что у app, но слушать порт он не может. Вы добавляете в него маршруты и подключаете через app.use(\"/path\", router).\nПути внутри роутера относительные: router.get(\"/\"), подключённый к /teachers, отвечает на /teachers, а router.get(\"/:id\") — на /teachers/5.",
        ),
        code: `const teachersRouter = express.Router();

teachersRouter.get("/", (req, res) => res.json(teachers));
teachersRouter.get("/:id", (req, res) => res.send("Teacher " + req.params.id));

app.use("/teachers", teachersRouter);`,
      },
      {
        heading: tr("Folders of a real project", "Haqiqiy loyiha papkalari", "Папки настоящего проекта"),
        body: tr(
          "One file is fine for ten routes and painful for a hundred. A common structure:\n- app.js creates the app and mounts routers;\n- server.js only calls listen;\n- routes/ says which address goes to which function;\n- controllers/ reads the request and sends the answer;\n- services/ holds the rules and the data, and knows nothing about req and res;\n- middleware/ holds loggers, guards and error handlers.\nEach file exports its part with module.exports, and app.js connects them with require. In CodeArena you write one index.js, so functions play the role of files.",
          "Oʻnta marshrut uchun bitta fayl yetadi, yuzta marshrut uchun esa azob. Keng tarqalgan tuzilma:\n- app.js ilovani yaratadi va routerlarni ulaydi;\n- server.js faqat listen’ni chaqiradi;\n- routes/ qaysi manzil qaysi funksiyaga borishini aytadi;\n- controllers/ soʻrovni oʻqiydi va javob yuboradi;\n- services/ qoidalar va maʼlumotlarni saqlaydi, req va res haqida hech narsa bilmaydi;\n- middleware/ logger, qoʻriqchi va xato handlerlarini saqlaydi.\nHar bir fayl oʻz qismini module.exports bilan eksport qiladi, app.js ularni require bilan bogʻlaydi. CodeArenada bitta index.js yozasiz, shuning uchun fayllar rolini funksiyalar oʻynaydi.",
          "Для десяти маршрутов хватает одного файла, для сотни это мучение. Распространённая структура:\n- app.js создаёт приложение и подключает роутеры;\n- server.js только вызывает listen;\n- routes/ говорит, какой адрес ведёт к какой функции;\n- controllers/ читает запрос и отправляет ответ;\n- services/ хранит правила и данные и ничего не знает о req и res;\n- middleware/ хранит логгеры, охранников и обработчики ошибок.\nКаждый файл экспортирует свою часть через module.exports, а app.js связывает их через require. В CodeArena вы пишете один index.js, поэтому роль файлов играют функции.",
        ),
        code: `my-api/
  server.js
  app.js
  routes/teachers.routes.js
  controllers/teachers.controller.js
  services/teachers.service.js
  middleware/logger.js`,
      },
      {
        heading: tr("Why a service?", "Service nega kerak?", "Зачем нужен сервис?"),
        body: tr(
          "A service is plain JavaScript: you can test it without a server, and replace the array with a database later without touching the routes.\nPass the service into the controller, and the controller into the router, instead of using global variables. Then each part can be tried alone.",
          "Service — oddiy JavaScript: uni serversiz sinash mumkin, keyinroq massivni marshrutlarga tegmasdan maʼlumotlar bazasiga almashtirish mumkin.\nGlobal oʻzgaruvchilar oʻrniga service’ni controllerga, controllerni routerga uzating. Shunda har bir qismni alohida sinab koʻrish mumkin.",
          "Сервис — это обычный JavaScript: его можно проверить без сервера, а позже заменить массив базой данных, не трогая маршруты.\nПередавайте сервис в контроллер, а контроллер в роутер вместо глобальных переменных. Тогда каждую часть можно проверить отдельно.",
        ),
        code: `function createTeacherService(teachers) {
  return {
    getAll: () => teachers,
    count: () => teachers.length,
  };
}

function createTeacherController(service) {
  return {
    list: (req, res) => res.json(service.getAll()),
  };
}`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Group routes that start with the same path.\n- 2. Move each group to a router and remove the common part from its paths.\n- 3. Mount the router with app.use.\n- 4. Move rules and data out of the handlers into a service.",
          "- 1. Bir xil yoʻl bilan boshlanadigan marshrutlarni guruhlang.\n- 2. Har bir guruhni routerga koʻchiring va yoʻllardan umumiy qismni olib tashlang.\n- 3. Routerni app.use bilan ulang.\n- 4. Qoidalar va maʼlumotlarni handlerlardan service’ga chiqaring.",
          "- 1. Сгруппируйте маршруты с одинаковым началом пути.\n- 2. Перенесите каждую группу в роутер и уберите общую часть из путей.\n- 3. Подключите роутер через app.use.\n- 4. Вынесите правила и данные из обработчиков в сервис.",
        ),
      },
    ],
    examples: [
      {
        title: tr("A parameter from the parent path", "Yuqori yoʻldagi parametr", "Параметр из родительского пути"),
        body: tr("A nested router sees the parameters of its mount path only with mergeParams.", "Ichki router ulangan yoʻlidagi parametrlarni faqat mergeParams bilan koʻradi.", "Вложенный роутер видит параметры пути подключения только с mergeParams."),
        code: `const lessonsRouter = express.Router({ mergeParams: true });

lessonsRouter.get("/", (req, res) => {
  res.send("Lessons of teacher " + req.params.teacherId);
});

app.use("/teachers/:teacherId/lessons", lessonsRouter);
// GET /teachers/4/lessons`,
        output: "Lessons of teacher 4",
      },
    ],
    recap: [
      tr("A router groups routes; app.use(path, router) mounts it.", "Router marshrutlarni guruhlaydi; app.use(path, router) uni ulaydi.", "Роутер группирует маршруты; app.use(path, router) подключает его."),
      tr("Routes choose, controllers talk HTTP, services hold the rules.", "Marshrut tanlaydi, controller HTTP bilan gaplashadi, service qoidalarni saqlaydi.", "Маршруты выбирают, контроллеры говорят по HTTP, сервисы хранят правила."),
      tr("mergeParams: true lets a nested router read parent parameters.", "mergeParams: true ichki routerga yuqori parametrlarni oʻqish imkonini beradi.", "mergeParams: true позволяет вложенному роутеру читать параметры родителя."),
    ],
  },
  {
    number: 79,
    title: tr("REST API", "REST API", "REST API"),
    summary: tr(
      "Design addresses around resources, let HTTP methods be the verbs, and answer with status codes any client understands.",
      "Manzillarni resurslar atrofida loyihalash, feʼllarni HTTP metodlariga topshirish va har qanday mijoz tushunadigan status kodlari bilan javob berish.",
      "Проектирование адресов вокруг ресурсов, методы HTTP вместо глаголов и коды состояния, понятные любому клиенту.",
    ),
    objectives: [
      tr("Name resources with plural nouns and use methods as verbs.", "Resurslarni koʻplikdagi otlar bilan nomlash va metodlarni feʼl sifatida ishlatish.", "Называть ресурсы существительными во множественном числе, а методы использовать как глаголы."),
      tr("Choose the status code for each outcome.", "Har bir natija uchun status kodini tanlash.", "Выбирать код состояния для каждого исхода."),
      tr("Offer filtering, sorting and pages for lists.", "Roʻyxatlar uchun filtr, saralash va sahifalash berish.", "Давать для списков фильтр, сортировку и страницы."),
    ],
    sections: [
      {
        heading: tr("Resources, not actions", "Amallar emas, resurslar", "Ресурсы, а не действия"),
        body: tr(
          "REST is a set of agreements. The address names a thing, and the method says what to do with it.\n- /getArticles and /deleteArticle?id=3 are actions: every client must learn your words;\n- GET /articles and DELETE /articles/3 are resources: everybody already knows the words.\nUse plural nouns, lower case and no verbs. A thing that belongs to another goes below it: /articles/3/comments.",
          "REST — kelishuvlar toʻplami. Manzil narsani nomlaydi, metod esa u bilan nima qilishni aytadi.\n- /getArticles va /deleteArticle?id=3 — amallar: har bir mijoz sizning soʻzlaringizni oʻrganishi kerak;\n- GET /articles va DELETE /articles/3 — resurslar: bu soʻzlarni hamma biladi.\nKoʻplikdagi otlar va kichik harflardan foydalaning, feʼl yozmang. Boshqasiga tegishli narsa uning ostida turadi: /articles/3/comments.",
          "REST — это набор договорённостей. Адрес называет вещь, а метод говорит, что с ней сделать.\n- /getArticles и /deleteArticle?id=3 — действия: каждый клиент должен учить ваши слова;\n- GET /articles и DELETE /articles/3 — ресурсы: эти слова все уже знают.\nИспользуйте существительные во множественном числе, строчные буквы и никаких глаголов. То, что принадлежит другому, стоит под ним: /articles/3/comments.",
        ),
      },
      {
        heading: tr("Which status when?", "Qaysi status qachon?", "Какой статус когда?"),
        body: tr(
          "- GET of a list → 200, even when it is empty;\n- GET of one → 200 or 404;\n- POST → 201, the new object and a Location header with its address;\n- PUT and PATCH → 200 with the changed object;\n- DELETE → 204 without a body, or 404;\n- wrong data → 400; a conflict with existing data, such as a name that is taken → 409.\nKeep one shape for errors everywhere, for example { \"error\": \"…\" }.",
          "- Roʻyxat uchun GET → 200, boʻsh boʻlsa ham;\n- bitta element uchun GET → 200 yoki 404;\n- POST → 201, yangi obyekt va uning manzili yozilgan Location headeri;\n- PUT va PATCH → oʻzgargan obyekt bilan 200;\n- DELETE → body’siz 204 yoki 404;\n- notoʻgʻri maʼlumot → 400; mavjud maʼlumot bilan ziddiyat, masalan band nom → 409.\nXatolar uchun hamma joyda bitta shaklni saqlang, masalan { \"error\": \"…\" }.",
          "- GET списка → 200, даже если он пуст;\n- GET одного → 200 или 404;\n- POST → 201, новый объект и заголовок Location с его адресом;\n- PUT и PATCH → 200 с изменённым объектом;\n- DELETE → 204 без тела или 404;\n- неверные данные → 400; конфликт с существующими, например занятое имя → 409.\nСохраняйте одну форму ошибок везде, например { \"error\": \"…\" }.",
        ),
        code: `app.post("/articles", (req, res) => {
  const { slug } = req.body;
  if (articles.some((a) => a.slug === slug)) {
    return res.status(409).json({ error: "Slug is taken" });
  }
  const article = { id: nextId++, slug };
  articles.push(article);
  res.status(201).location("/articles/" + article.id).json(article);
});`,
      },
      {
        heading: tr("Lists that can grow", "Oʻsib boradigan roʻyxatlar", "Списки, которые растут"),
        body: tr(
          "Never send a million rows. Let the client ask with the query: ?category=news filters, ?sort=date sorts, ?page=2&limit=20 takes one page.\nThe order of work is important: filter first, then count the total, then sort, then cut the page with slice((page - 1) * limit, page * limit).\nsort changes the array itself: sort a copy, [...items].sort(…).",
          "Hech qachon million qatorni birdan yubormang. Mijoz query bilan soʻrasin: ?category=news filtrlaydi, ?sort=date saralaydi, ?page=2&limit=20 bitta sahifani oladi.\nIsh tartibi muhim: avval filtrlang, keyin umumiy sonni sanang, keyin saralang, soʻng slice((page - 1) * limit, page * limit) bilan sahifani kesib oling.\nsort massivning oʻzini oʻzgartiradi: nusxasini saralang, [...items].sort(…).",
          "Никогда не отправляйте миллион строк. Пусть клиент просит через query: ?category=news фильтрует, ?sort=date сортирует, ?page=2&limit=20 берёт одну страницу.\nПорядок работы важен: сначала фильтр, затем общее число, затем сортировка, затем страница через slice((page - 1) * limit, page * limit).\nsort меняет сам массив: сортируйте копию, [...items].sort(…).",
        ),
        code: `const page = Number(req.query.page ?? 1);
const limit = Number(req.query.limit ?? 20);
const start = (page - 1) * limit;
res.json({ data: found.slice(start, start + limit), page, limit, total: found.length });`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. List the things your API is about: these are the resources.\n- 2. For each, write the table: method, address, status codes.\n- 3. Check that no address contains a verb.\n- 4. Only then write the routes.",
          "- 1. API’ingiz nimalar haqida ekanini yozib chiqing: bular resurslar.\n- 2. Har biri uchun jadval tuzing: metod, manzil, status kodlari.\n- 3. Hech bir manzilda feʼl yoʻqligini tekshiring.\n- 4. Faqat shundan keyin marshrutlarni yozing.",
          "- 1. Выпишите, о чём ваш API: это ресурсы.\n- 2. Для каждого составьте таблицу: метод, адрес, коды состояния.\n- 3. Проверьте, что ни в одном адресе нет глагола.\n- 4. Только потом пишите маршруты.",
        ),
      },
    ],
    examples: [
      {
        title: tr("A plan for an API", "API rejasi", "План API"),
        body: tr("Five lines describe the whole resource.", "Besh qator butun resursni tasvirlaydi.", "Пять строк описывают весь ресурс."),
        code: `GET    /articles       200
GET    /articles/:id   200, 404
POST   /articles       201, 400, 409
PATCH  /articles/:id   200, 400, 404
DELETE /articles/:id   204, 404`,
      },
    ],
    recap: [
      tr("Addresses are nouns; methods are verbs.", "Manzillar — ot, metodlar — feʼl.", "Адреса — существительные, методы — глаголы."),
      tr("201 for created, 204 for deleted, 409 for a conflict.", "Yaratilganda 201, oʻchirilganda 204, ziddiyatda 409.", "201 — создано, 204 — удалено, 409 — конфликт."),
      tr("Filter, count, sort, then cut one page.", "Filtrlang, sanang, saralang, keyin bitta sahifani oling.", "Фильтр, подсчёт, сортировка, затем одна страница."),
    ],
  },
  {
    number: 80,
    title: tr("CRUD API", "CRUD API", "CRUD API"),
    summary: tr(
      "Create, read, update and delete: the four operations behind almost every backend, written in full.",
      "Yaratish, oʻqish, yangilash va oʻchirish: deyarli har bir backend asosidagi toʻrtta amal toʻliq holda.",
      "Создание, чтение, обновление и удаление: четыре операции, на которых стоит почти любой бэкенд.",
    ),
    objectives: [
      tr("Write all five CRUD routes for a resource.", "Resurs uchun beshta CRUD marshrutining hammasini yozish.", "Писать все пять CRUD-маршрутов ресурса."),
      tr("Tell PUT from PATCH.", "PUT va PATCH’ni farqlash.", "Различать PUT и PATCH."),
      tr("Give ids that are never reused.", "Hech qachon qayta ishlatilmaydigan id berish.", "Выдавать id, которые не используются повторно."),
    ],
    sections: [
      {
        heading: tr("Create and read", "Yaratish va oʻqish", "Создание и чтение"),
        body: tr(
          "Data lives in an array for now: it disappears when the server restarts, and later a database takes its place.\nThe server chooses the id, never the client. Do not use array.length + 1: after a deletion it gives an id that already exists. Keep a counter that only grows.",
          "Hozircha maʼlumot massivda turadi: server qayta ishga tushganda yoʻqoladi, keyinroq oʻrnini maʼlumotlar bazasi egallaydi.\nid’ni mijoz emas, server tanlaydi. array.length + 1 dan foydalanmang: oʻchirishdan keyin u mavjud id’ni berib qoʻyadi. Faqat oʻsadigan hisoblagich saqlang.",
          "Пока данные живут в массиве: при перезапуске они исчезают, позже их место займёт база данных.\nid выбирает сервер, а не клиент. Не используйте array.length + 1: после удаления получится уже существующий id. Храните счётчик, который только растёт.",
        ),
        code: `let nextId = 1;
const cars = [];

app.post("/cars", (req, res) => {
  const car = { id: nextId++, model: req.body.model, year: req.body.year };
  cars.push(car);
  res.status(201).json(car);
});

app.get("/cars/:id", (req, res) => {
  const car = cars.find((c) => c.id === Number(req.params.id));
  if (!car) return res.status(404).json({ error: "Car not found" });
  res.json(car);
});`,
      },
      {
        heading: tr("PUT or PATCH?", "PUT yoki PATCH?", "PUT или PATCH?"),
        body: tr(
          "- PUT replaces the whole object: the client sends every field, and a missing one is an error;\n- PATCH changes only the fields that were sent, the others stay.\nIn both cases the id comes from the address. If the body also has an id, ignore it, otherwise a client could change the identity of a record.\nWith PATCH check for undefined, not for a falsy value: false, 0 and \"\" may be real new values.",
          "- PUT butun obyektni almashtiradi: mijoz hamma maydonni yuboradi, birortasi yoʻq boʻlsa — xato;\n- PATCH faqat yuborilgan maydonlarni oʻzgartiradi, qolganlari oʻz holicha qoladi.\nIkkala holatda ham id manzildan olinadi. Body’da ham id boʻlsa, uni eʼtiborsiz qoldiring, aks holda mijoz yozuvning id’sini oʻzgartirib yuborishi mumkin.\nPATCH’da falsy qiymatni emas, undefined’ni tekshiring: false, 0 va \"\" haqiqiy yangi qiymat boʻlishi mumkin.",
          "- PUT заменяет весь объект: клиент присылает все поля, отсутствие любого — ошибка;\n- PATCH меняет только присланные поля, остальные остаются.\nВ обоих случаях id берётся из адреса. Если id есть и в теле, игнорируйте его, иначе клиент сможет изменить идентификатор записи.\nВ PATCH проверяйте undefined, а не ложное значение: false, 0 и \"\" могут быть настоящими новыми значениями.",
        ),
        code: `app.patch("/cars/:id", (req, res) => {
  const car = cars.find((c) => c.id === Number(req.params.id));
  if (!car) return res.status(404).json({ error: "Car not found" });
  const { model, year } = req.body;
  if (model !== undefined) car.model = model;
  if (year !== undefined) car.year = year;
  res.json(car);
});`,
      },
      {
        heading: tr("Delete", "Oʻchirish", "Удаление"),
        body: tr(
          "Find the position with findIndex, remove one element with splice and answer 204. A second DELETE of the same id gets 404, because the thing is gone.\nfindIndex gives -1 when nothing is found, and splice(-1, 1) would remove the last element: always check before you remove.",
          "findIndex bilan oʻrnini toping, splice bilan bitta elementni olib tashlang va 204 javob bering. Oʻsha id’ga ikkinchi DELETE 404 oladi, chunki u endi yoʻq.\nHech narsa topilmasa findIndex -1 beradi, splice(-1, 1) esa oxirgi elementni oʻchirib yuboradi: oʻchirishdan oldin doim tekshiring.",
          "Найдите позицию через findIndex, удалите один элемент через splice и ответьте 204. Второй DELETE того же id получит 404, потому что его больше нет.\nЕсли ничего не найдено, findIndex вернёт -1, а splice(-1, 1) удалит последний элемент: всегда проверяйте перед удалением.",
        ),
        code: `app.delete("/cars/:id", (req, res) => {
  const index = cars.findIndex((c) => c.id === Number(req.params.id));
  if (index === -1) return res.status(404).json({ error: "Car not found" });
  cars.splice(index, 1);
  res.status(204).end();
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Write GET for the list and POST, and try them together.\n- 2. Add GET for one item with its 404.\n- 3. Add PATCH or PUT, then DELETE.\n- 4. Notice the repeated search: move it to a function or a middleware.",
          "- 1. Roʻyxat uchun GET va POST’ni yozing, birga sinab koʻring.\n- 2. Bitta element uchun GET’ni 404’i bilan qoʻshing.\n- 3. PATCH yoki PUT’ni, keyin DELETE’ni qoʻshing.\n- 4. Takrorlanayotgan qidiruvga eʼtibor bering: uni funksiya yoki middleware’ga chiqaring.",
          "- 1. Напишите GET списка и POST и проверьте их вместе.\n- 2. Добавьте GET одного элемента с 404.\n- 3. Добавьте PATCH или PUT, затем DELETE.\n- 4. Заметьте повторяющийся поиск: вынесите его в функцию или middleware.",
        ),
      },
    ],
    examples: [
      {
        title: tr("One search for three routes", "Uch marshrut uchun bitta qidiruv", "Один поиск для трёх маршрутов"),
        body: tr("A middleware finds the car once and puts it on req.", "Middleware mashinani bir marta topadi va req’ga qoʻyadi.", "Middleware один раз находит машину и кладёт её в req."),
        code: `function findCar(req, res, next) {
  req.car = cars.find((c) => c.id === Number(req.params.id));
  if (!req.car) return res.status(404).json({ error: "Car not found" });
  next();
}

app.get("/cars/:id", findCar, (req, res) => res.json(req.car));`,
      },
    ],
    recap: [
      tr("The server gives ids from a counter that only grows.", "id’ni server faqat oʻsadigan hisoblagichdan beradi.", "Сервер выдаёт id из счётчика, который только растёт."),
      tr("PUT replaces everything, PATCH changes what was sent.", "PUT hammasini almashtiradi, PATCH yuborilganini oʻzgartiradi.", "PUT заменяет всё, PATCH меняет присланное."),
      tr("Check for -1 before splice, and answer 204 after deleting.", "splice’dan oldin -1 ni tekshiring, oʻchirgach 204 javob bering.", "Проверяйте -1 перед splice и отвечайте 204 после удаления."),
    ],
  },
  {
    number: 81,
    title: tr("Request Validation", "Request Validation", "Валидация запросов"),
    summary: tr(
      "Never trust what a client sends: check the body, parameters and query before your code uses them, and explain what is wrong.",
      "Mijoz yuborgan narsaga hech qachon ishonmang: body, parametr va query’ni kodingiz ishlatishidan oldin tekshiring va nima notoʻgʻriligini tushuntiring.",
      "Никогда не доверяйте тому, что прислал клиент: проверяйте тело, параметры и query до использования и объясняйте, что не так.",
    ),
    objectives: [
      tr("Check types, required fields and ranges.", "Turlar, majburiy maydonlar va oraliqlarni tekshirish.", "Проверять типы, обязательные поля и диапазоны."),
      tr("Report every problem at once in a clear 400 answer.", "Barcha muammolarni bitta aniq 400 javobida aytish.", "Сообщать обо всех проблемах сразу в понятном ответе 400."),
      tr("Write a reusable validation middleware.", "Qayta ishlatiladigan validatsiya middleware’ini yozish.", "Писать переиспользуемый middleware валидации."),
    ],
    sections: [
      {
        heading: tr("Why the server must check", "Nega server tekshirishi kerak", "Почему проверять должен сервер"),
        body: tr(
          "A form in the browser may check the fields, but anybody can send a request without your form. Only the server's check protects your data.\nCheck three things:\n- is it there and of the right type? typeof value === \"string\";\n- is it sensible? value.trim() !== \"\", Number.isInteger(n), n >= 1;\n- is it allowed? take only the fields you know. push(req.body) would also save a field such as isAdmin that a stranger added.",
          "Brauzerdagi forma maydonlarni tekshirishi mumkin, lekin har kim formangizsiz ham soʻrov yubora oladi. Maʼlumotingizni faqat serverdagi tekshiruv himoya qiladi.\nUch narsani tekshiring:\n- u bormi va turi toʻgʻrimi? typeof value === \"string\";\n- maʼnosi bormi? value.trim() !== \"\", Number.isInteger(n), n >= 1;\n- ruxsat etilganmi? faqat oʻzingiz biladigan maydonlarni oling. push(req.body) begona odam qoʻshgan isAdmin kabi maydonni ham saqlab yuboradi.",
          "Форма в браузере может проверять поля, но любой может отправить запрос без вашей формы. Данные защищает только проверка на сервере.\nПроверяйте три вещи:\n- есть ли значение и верен ли тип? typeof value === \"string\";\n- разумно ли оно? value.trim() !== \"\", Number.isInteger(n), n >= 1;\n- разрешено ли оно? берите только известные поля. push(req.body) сохранит и поле вроде isAdmin, которое добавил посторонний.",
        ),
      },
      {
        heading: tr("Collect all errors", "Hamma xatoni yigʻing", "Собирайте все ошибки"),
        body: tr(
          "A client who gets one error at a time has to try again and again. Collect the messages in an array and answer once. Say which field is wrong and what you expect.\nIn Express 5 req.body is undefined when no JSON was sent, so start with req.body ?? {}.",
          "Xatolarni bittadan olgan mijoz qayta-qayta urinishga majbur boʻladi. Xabarlarni massivga yigʻing va bir marta javob bering. Qaysi maydon notoʻgʻri va nima kutilayotganini ayting.\nJSON yuborilmasa Express 5’da req.body — undefined, shuning uchun req.body ?? {} dan boshlang.",
          "Клиенту, который получает ошибки по одной, придётся пробовать снова и снова. Соберите сообщения в массив и ответьте один раз. Скажите, какое поле неверно и чего вы ждёте.\nВ Express 5 req.body равен undefined, если JSON не прислали, поэтому начинайте с req.body ?? {}.",
        ),
        code: `function checkRoom(body) {
  const errors = [];
  if (typeof body.title !== "string" || body.title.trim() === "") {
    errors.push("title must be a non-empty string");
  }
  if (!Number.isInteger(body.seats) || body.seats < 1) {
    errors.push("seats must be a positive integer");
  }
  return errors;
}

app.post("/rooms", (req, res) => {
  const errors = checkRoom(req.body ?? {});
  if (errors.length > 0) return res.status(400).json({ errors });
  const { title, seats } = req.body;
  res.status(201).json({ title: title.trim(), seats });
});`,
      },
      {
        heading: tr("A function that makes middleware", "Middleware yasaydigan funksiya", "Функция, создающая middleware"),
        body: tr(
          "The same check is needed on many routes with different rules. Write a function that receives the rules and returns a middleware: it is called once when the server starts, and the middleware runs for each request.\nIn real projects libraries such as zod or joi do this with richer rules. The idea is the same.",
          "Bir xil tekshiruv turli qoidalar bilan koʻp marshrutda kerak boʻladi. Qoidalarni olib, middleware qaytaradigan funksiya yozing: u server ishga tushganda bir marta chaqiriladi, middleware esa har bir soʻrovda ishlaydi.\nHaqiqiy loyihalarda buni zod yoki joi kabi kutubxonalar boyroq qoidalar bilan bajaradi. Gʻoya bir xil.",
          "Одна и та же проверка нужна на многих маршрутах с разными правилами. Напишите функцию, которая получает правила и возвращает middleware: её вызывают один раз при запуске, а middleware выполняется для каждого запроса.\nВ реальных проектах это делают библиотеки вроде zod или joi с более богатыми правилами. Идея та же.",
        ),
        code: `function maxLength(field, limit) {
  return (req, res, next) => {
    if (String(req.body?.[field] ?? "").length > limit) {
      return res.status(400).json({ error: field + " is too long" });
    }
    next();
  };
}

app.post("/comments", maxLength("text", 200), (req, res) => {
  res.status(201).json({ text: req.body.text });
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Write the rules in words, field by field.\n- 2. Turn each rule into one if that adds a message.\n- 3. Answer 400 before anything is saved.\n- 4. Build the new object from known fields only.",
          "- 1. Qoidalarni maydonma-maydon soʻz bilan yozing.\n- 2. Har bir qoidani xabar qoʻshadigan bitta if’ga aylantiring.\n- 3. Hech narsa saqlanmasdan oldin 400 javob bering.\n- 4. Yangi obyektni faqat maʼlum maydonlardan tuzing.",
          "- 1. Запишите правила словами, поле за полем.\n- 2. Превратите каждое правило в один if, добавляющий сообщение.\n- 3. Отвечайте 400 до любого сохранения.\n- 4. Собирайте новый объект только из известных полей.",
        ),
      },
    ],
    examples: [
      {
        title: tr("Strings that look like numbers", "Songa oʻxshagan satrlar", "Строки, похожие на числа"),
        body: tr("Number() is generous: an empty string becomes 0. A pattern is stricter.", "Number() saxiy: boʻsh satr 0 boʻladi. Pattern qatʼiyroq.", "Number() щедрый: пустая строка становится 0. Шаблон строже."),
        code: `console.log(Number(""));
console.log(Number("12abc"));
console.log(/^[1-9]\\d*$/.test("12"));
console.log(/^[1-9]\\d*$/.test("-3"));`,
        output: "0\nNaN\ntrue\nfalse",
      },
    ],
    recap: [
      tr("The server checks everything, whatever the form did.", "Forma nima qilganidan qatʼi nazar, server hammasini tekshiradi.", "Сервер проверяет всё, что бы ни делала форма."),
      tr("Collect all errors and answer 400 once.", "Hamma xatoni yigʻing va bir marta 400 javob bering.", "Соберите все ошибки и ответьте 400 один раз."),
      tr("Save only known fields.", "Faqat maʼlum maydonlarni saqlang.", "Сохраняйте только известные поля."),
    ],
  },
];
