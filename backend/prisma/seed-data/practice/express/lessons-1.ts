import type { BackendLessonSource } from "../backend/types.js";
import { tr } from "./cases.js";

const STEPS = tr("Step by step", "Bosqichma-bosqich", "Шаг за шагом");

/** Lessons 74–77: what Express is, routing, request and response, middleware. */
export const EXPRESS_LESSONS_1: BackendLessonSource[] = [
  {
    number: 74,
    title: tr("What Is Express.js?", "Express.js nima?", "Что такое Express.js?"),
    summary: tr(
      "The most used web framework for Node.js: what it adds to the http module, how to install it and how to start a first server.",
      "Node.js uchun eng koʻp ishlatiladigan veb-freymvork: http moduliga nima qoʻshadi, qanday oʻrnatiladi va birinchi server qanday ishga tushiriladi.",
      "Самый популярный веб-фреймворк для Node.js: что он добавляет к модулю http, как его установить и запустить первый сервер.",
    ),
    objectives: [
      tr("Explain what Express does and what it leaves to you.", "Express nima qilishini va nimani sizga qoldirishini tushuntirish.", "Объяснять, что делает Express, а что оставляет вам."),
      tr("Create an app, add a route and start listening on a port.", "Ilova yaratish, marshrut qoʻshish va portni tinglashni boshlash.", "Создавать приложение, добавлять маршрут и слушать порт."),
      tr("Turn a plain node:http server into an Express one.", "Oddiy node:http serverini Express serveriga aylantirish.", "Превращать обычный сервер node:http в сервер на Express."),
    ],
    sections: [
      {
        heading: tr("Why a framework?", "Freymvork nega kerak?", "Зачем нужен фреймворк?"),
        body: tr(
          "With node:http you compare req.method and req.url yourself, set every header and turn every object into JSON by hand. It works, but the same lines repeat in every project.\nExpress is a small layer over that same module. It gives you:\n- routing: app.get(\"/books\", handler) instead of long if chains;\n- helpers on the response: res.json(), res.status(), res.redirect();\n- middleware: functions that run before your routes, such as a logger or a JSON parser.\nExpress is unopinionated: it does not choose your database or your folder structure. That freedom is why you will learn to organise a project yourself in this course.",
          "node:http bilan req.method va req.url’ni oʻzingiz solishtirasiz, har bir headerni qoʻyasiz va har bir obyektni qoʻlda JSON’ga aylantirasiz. Bu ishlaydi, lekin bir xil qatorlar har bir loyihada takrorlanadi.\nExpress — aynan shu modul ustidagi yupqa qatlam. U sizga quyidagilarni beradi:\n- routing: uzun if zanjirlari oʻrniga app.get(\"/books\", handler);\n- javob uchun yordamchilar: res.json(), res.status(), res.redirect();\n- middleware: marshrutlardan oldin ishlaydigan funksiyalar, masalan logger yoki JSON parser.\nExpress sizga qaror majburlamaydi: maʼlumotlar bazasini ham, papkalar tuzilmasini ham tanlamaydi. Shuning uchun bu kursda loyihani oʻzingiz tartibga solishni oʻrganasiz.",
          "С node:http вы сами сравниваете req.method и req.url, выставляете каждый заголовок и вручную превращаете объекты в JSON. Это работает, но одни и те же строки повторяются в каждом проекте.\nExpress — тонкий слой над тем же модулем. Он даёт:\n- маршрутизацию: app.get(\"/books\", handler) вместо длинных цепочек if;\n- помощников для ответа: res.json(), res.status(), res.redirect();\n- middleware: функции, которые выполняются до маршрутов, например логгер или разбор JSON.\nExpress ничего не навязывает: он не выбирает за вас базу данных или структуру папок. Поэтому в этом курсе вы научитесь организовывать проект сами.",
        ),
      },
      {
        heading: tr("Installing Express", "Express’ni oʻrnatish", "Установка Express"),
        body: tr(
          "On your own computer, create a folder and run these commands. npm downloads Express into node_modules and writes it to dependencies in package.json.\nIn CodeArena you do not install anything: Express 5 is ready in the sandbox, and require(\"express\") just works.",
          "Oʻz kompyuteringizda papka yarating va quyidagi buyruqlarni bajaring. npm Express’ni node_modules papkasiga yuklaydi va package.json’dagi dependencies’ga yozadi.\nCodeArenada hech narsa oʻrnatmaysiz: Express 5 sandboxda tayyor turadi, require(\"express\") darhol ishlaydi.",
          "На своём компьютере создайте папку и выполните эти команды. npm скачает Express в node_modules и запишет его в dependencies файла package.json.\nВ CodeArena ничего устанавливать не нужно: Express 5 уже есть в песочнице, и require(\"express\") сразу работает.",
        ),
        code: `mkdir my-api
cd my-api
npm init -y
npm install express
node index.js`,
      },
      {
        heading: tr("The smallest server", "Eng kichik server", "Самый маленький сервер"),
        body: tr(
          "Four steps are in every Express program:\n- require(\"express\") loads the library, which is a function;\n- express() creates your application, usually called app;\n- app.get(path, handler) says what to answer to a GET request for that path;\n- app.listen(port, callback) starts the server, and the callback runs once it is ready.\nres.send(text) sends the answer and ends it: you do not call res.end(). A path without a route gets 404 automatically.",
          "Har bir Express dasturida toʻrtta qadam bor:\n- require(\"express\") kutubxonani yuklaydi, u funksiyadir;\n- express() ilovangizni yaratadi, odatda uni app deb nomlashadi;\n- app.get(path, handler) shu yoʻlga kelgan GET soʻroviga nima javob berishni aytadi;\n- app.listen(port, callback) serverni ishga tushiradi, callback esa server tayyor boʻlganda ishlaydi.\nres.send(text) javobni yuboradi va yakunlaydi: res.end() chaqirish shart emas. Marshruti yoʻq yoʻlga avtomatik 404 qaytadi.",
          "В каждой программе на Express есть четыре шага:\n- require(\"express\") загружает библиотеку, это функция;\n- express() создаёт приложение, обычно его называют app;\n- app.get(path, handler) говорит, что ответить на GET-запрос к этому пути;\n- app.listen(port, callback) запускает сервер, а callback выполняется, когда он готов.\nres.send(text) отправляет ответ и завершает его: res.end() вызывать не нужно. Путь без маршрута автоматически получает 404.",
        ),
        code: `const express = require("express");
const app = express();

app.get("/", (req, res) => {
  res.send("Welcome!");
});

app.listen(3000, () => {
  console.log("Listening on http://localhost:3000");
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Load express and create app.\n- 2. Add one route and start the server.\n- 3. Open the address in a browser or with curl.\n- 4. Change the text, restart the server and look again: Node.js does not reload a file by itself (node --watch index.js does).",
          "- 1. express’ni yuklang va app yarating.\n- 2. Bitta marshrut qoʻshing va serverni ishga tushiring.\n- 3. Manzilni brauzerda yoki curl bilan oching.\n- 4. Matnni oʻzgartiring, serverni qayta ishga tushiring va yana qarang: Node.js faylni oʻzi qayta yuklamaydi (node --watch index.js yuklaydi).",
          "- 1. Загрузите express и создайте app.\n- 2. Добавьте один маршрут и запустите сервер.\n- 3. Откройте адрес в браузере или через curl.\n- 4. Измените текст, перезапустите сервер и посмотрите снова: Node.js сам не перечитывает файл (это делает node --watch index.js).",
        ),
      },
    ],
    examples: [
      {
        title: tr("The same answer, twice", "Bitta javob, ikki usul", "Один ответ двумя способами"),
        body: tr("Both routes send the same JSON. The second lets Express set the header and the text.", "Ikkala marshrut ham bir xil JSON yuboradi. Ikkinchisida header va matnni Express oʻzi tayyorlaydi.", "Оба маршрута отправляют один и тот же JSON. Во втором заголовок и текст готовит Express."),
        code: `app.get("/long", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify({ ok: true }));
});

app.get("/short", (req, res) => {
  res.json({ ok: true });
});`,
        output: `{"ok":true}`,
      },
    ],
    recap: [
      tr("Express is a thin layer over node:http that adds routing, response helpers and middleware.", "Express — node:http ustidagi yupqa qatlam: routing, javob yordamchilari va middleware qoʻshadi.", "Express — тонкий слой над node:http: добавляет маршруты, помощников ответа и middleware."),
      tr("express() creates the app; app.get adds a route; app.listen starts the server.", "express() ilovani yaratadi; app.get marshrut qoʻshadi; app.listen serverni ishga tushiradi.", "express() создаёт приложение; app.get добавляет маршрут; app.listen запускает сервер."),
      tr("res.send and res.json finish the answer by themselves.", "res.send va res.json javobni oʻzi yakunlaydi.", "res.send и res.json сами завершают ответ."),
    ],
  },
  {
    number: 75,
    title: tr("Express Routing", "Express Routing", "Маршрутизация в Express"),
    summary: tr(
      "Answer by method and path, read parts of the address with route parameters, and understand why the order of routes matters.",
      "Metod va yoʻl boʻyicha javob berish, manzil qismlarini marshrut parametrlari bilan oʻqish va marshrutlar tartibi nega muhimligini tushunish.",
      "Отвечать по методу и пути, читать части адреса через параметры маршрута и понимать, почему важен порядок маршрутов.",
    ),
    objectives: [
      tr("Add GET, POST, PUT and DELETE routes for one path.", "Bitta yoʻl uchun GET, POST, PUT va DELETE marshrutlarini qoʻshish.", "Добавлять маршруты GET, POST, PUT и DELETE для одного пути."),
      tr("Read route parameters from req.params and convert them.", "Marshrut parametrlarini req.params’dan oʻqish va oʻgirish.", "Читать параметры маршрута из req.params и преобразовывать их."),
      tr("Order routes so that the right one answers.", "Marshrutlarni toʻgʻri keladigani javob beradigan tartibda joylash.", "Располагать маршруты так, чтобы отвечал нужный."),
    ],
    sections: [
      {
        heading: tr("Method and path", "Metod va yoʻl", "Метод и путь"),
        body: tr(
          "A route is a method, a path and a handler: app.METHOD(path, handler). The same path may have several routes, one per method.\n- GET reads, POST creates, PUT replaces, PATCH changes a part, DELETE removes.\nThe browser's address bar always sends GET. For the other methods use curl, Postman or a test.",
          "Marshrut — bu metod, yoʻl va handler: app.METHOD(path, handler). Bitta yoʻlda har bir metod uchun alohida marshrut boʻlishi mumkin.\n- GET oʻqiydi, POST yaratadi, PUT toʻliq almashtiradi, PATCH bir qismini oʻzgartiradi, DELETE oʻchiradi.\nBrauzerning manzil qatori doim GET yuboradi. Boshqa metodlar uchun curl, Postman yoki testdan foydalaning.",
          "Маршрут — это метод, путь и обработчик: app.METHOD(path, handler). У одного пути может быть несколько маршрутов, по одному на метод.\n- GET читает, POST создаёт, PUT заменяет, PATCH меняет часть, DELETE удаляет.\nАдресная строка браузера всегда отправляет GET. Для остальных методов используйте curl, Postman или тест.",
        ),
        code: `app.get("/songs", (req, res) => res.send("All songs"));
app.post("/songs", (req, res) => res.send("Song added"));

// The same, grouped by path
app
  .route("/artists")
  .get((req, res) => res.send("All artists"))
  .post((req, res) => res.send("Artist added"));`,
      },
      {
        heading: tr("Route parameters", "Marshrut parametrlari", "Параметры маршрута"),
        body: tr(
          "A part of the path that starts with : is a parameter. /songs/:id matches /songs/1 and /songs/abc, and req.params.id holds the text.\nA parameter is always a string, even when it looks like a number. Convert it before comparing with a number: Number(req.params.id).",
          "Yoʻlning : bilan boshlangan qismi — parametr. /songs/:id yoʻli /songs/1 va /songs/abc’ga mos keladi, req.params.id esa shu matnni saqlaydi.\nParametr songa oʻxshasa ham doim satr boʻladi. Son bilan solishtirishdan oldin oʻgiring: Number(req.params.id).",
          "Часть пути, начинающаяся с :, — это параметр. /songs/:id подходит для /songs/1 и /songs/abc, а req.params.id хранит текст.\nПараметр всегда строка, даже если похож на число. Перед сравнением с числом преобразуйте его: Number(req.params.id).",
        ),
        code: `app.get("/artists/:artistId/songs/:songId", (req, res) => {
  const { artistId, songId } = req.params;
  res.json({ artistId, songId });
});`,
      },
      {
        heading: tr("Order matters", "Tartib muhim", "Порядок важен"),
        body: tr(
          "Express checks routes from top to bottom and uses the first one that matches. If /songs/:id stands above /songs/top, a request for /songs/top is answered by the first one with id = \"top\".\n- Put exact paths above paths with parameters.\n- Put the \"not found\" answer last: app.use((req, res) => res.status(404)…) matches everything that is left.",
          "Express marshrutlarni yuqoridan pastga tekshiradi va mos kelgan birinchisini ishlatadi. Agar /songs/:id marshruti /songs/top’dan yuqorida tursa, /songs/top soʻroviga birinchisi id = \"top\" bilan javob beradi.\n- Aniq yoʻllarni parametrli yoʻllardan yuqoriga qoʻying.\n- «Topilmadi» javobini eng oxiriga qoʻying: app.use((req, res) => res.status(404)…) qolgan hamma soʻrovga mos keladi.",
          "Express проверяет маршруты сверху вниз и использует первый подходящий. Если /songs/:id стоит выше /songs/top, на запрос /songs/top ответит первый, с id = \"top\".\n- Ставьте точные пути выше путей с параметрами.\n- Ответ «не найдено» ставьте последним: app.use((req, res) => res.status(404)…) подходит ко всему, что осталось.",
        ),
        code: `app.get("/songs/top", (req, res) => res.send("Top 10"));
app.get("/songs/:id", (req, res) => res.send("Song " + req.params.id));

app.use((req, res) => {
  res.status(404).send("Nothing here");
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Write down the addresses and methods your server needs.\n- 2. Add the exact paths first, then those with parameters.\n- 3. Add the 404 answer at the end.\n- 4. Request every address once, including a wrong one.",
          "- 1. Serveringizga kerakli manzillar va metodlarni yozib chiqing.\n- 2. Avval aniq yoʻllarni, keyin parametrli yoʻllarni qoʻshing.\n- 3. Oxiriga 404 javobini qoʻshing.\n- 4. Har bir manzilga bir martadan soʻrov yuboring, notoʻgʻri manzilga ham.",
          "- 1. Выпишите адреса и методы, которые нужны серверу.\n- 2. Сначала добавьте точные пути, затем пути с параметрами.\n- 3. В конце добавьте ответ 404.\n- 4. Запросите каждый адрес по разу, включая неверный.",
        ),
      },
    ],
    examples: [
      {
        title: tr("A calculator in the address", "Manzildagi kalkulyator", "Калькулятор в адресе"),
        body: tr("Two parameters, converted to numbers before adding.", "Ikki parametr qoʻshishdan oldin songa oʻgiriladi.", "Два параметра преобразуются в числа перед сложением."),
        code: `app.get("/add/:a/:b", (req, res) => {
  const sum = Number(req.params.a) + Number(req.params.b);
  res.json({ sum });
});

// GET /add/2/40`,
        output: `{"sum":42}`,
      },
    ],
    recap: [
      tr("A route is a method, a path and a handler.", "Marshrut — metod, yoʻl va handler.", "Маршрут — это метод, путь и обработчик."),
      tr("req.params values are strings: convert numbers.", "req.params qiymatlari satr: sonlarni oʻgiring.", "Значения req.params — строки: числа преобразуйте."),
      tr("The first matching route answers, so exact paths go first and 404 goes last.", "Mos kelgan birinchi marshrut javob beradi: aniq yoʻllar oldin, 404 oxirida turadi.", "Отвечает первый подходящий маршрут: точные пути выше, 404 — последним."),
    ],
  },
  {
    number: 76,
    title: tr("Request and Response", "Request va Response", "Request и Response"),
    summary: tr(
      "Everything a client sends (query, headers, JSON body) and everything you can answer with (status, headers, JSON, redirects).",
      "Mijoz yuboradigan hamma narsa (query, headerlar, JSON body) va siz javob bera oladigan hamma narsa (status, headerlar, JSON, redirect).",
      "Всё, что присылает клиент (query, заголовки, JSON-тело), и всё, чем можно ответить (статус, заголовки, JSON, перенаправления).",
    ),
    objectives: [
      tr("Read req.query, req.get() and req.body.", "req.query, req.get() va req.body’ni oʻqish.", "Читать req.query, req.get() и req.body."),
      tr("Send the right status code and headers.", "Toʻgʻri status kodi va headerlarni yuborish.", "Отправлять правильный код состояния и заголовки."),
      tr("Accept JSON with express.json().", "express.json() bilan JSON qabul qilish.", "Принимать JSON с помощью express.json()."),
    ],
    sections: [
      {
        heading: tr("Reading the request", "Soʻrovni oʻqish", "Чтение запроса"),
        body: tr(
          "The same request carries data in different places:\n- req.params: parts of the path, /films/7;\n- req.query: after the question mark, /films?year=2020;\n- req.get(\"X-Name\"): a header, upper or lower case does not matter;\n- req.body: the data sent with POST, PUT or PATCH.\nQuery values are strings, and a missing one is undefined. Decide what each missing value means: a default, or a 400 answer.",
          "Bitta soʻrov maʼlumotni turli joylarda olib keladi:\n- req.params: yoʻl qismlari, /films/7;\n- req.query: soʻroq belgisidan keyingi qism, /films?year=2020;\n- req.get(\"X-Name\"): header, katta-kichik harf farqi yoʻq;\n- req.body: POST, PUT yoki PATCH bilan yuborilgan maʼlumot.\nQuery qiymatlari satr boʻladi, berilmagani esa undefined. Har bir yoʻq qiymat nimani anglatishini hal qiling: default qiymatmi yoki 400 javobimi.",
          "Один запрос несёт данные в разных местах:\n- req.params: части пути, /films/7;\n- req.query: после знака вопроса, /films?year=2020;\n- req.get(\"X-Name\"): заголовок, регистр букв не важен;\n- req.body: данные, отправленные с POST, PUT или PATCH.\nЗначения query — строки, а отсутствующее равно undefined. Решите, что означает каждое отсутствующее значение: значение по умолчанию или ответ 400.",
        ),
        code: `app.get("/films", (req, res) => {
  const year = req.query.year ? Number(req.query.year) : null;
  const language = req.get("Accept-Language") ?? "en";
  res.json({ year, language });
});`,
      },
      {
        heading: tr("The JSON body", "JSON body", "JSON-тело"),
        body: tr(
          "Express does not read the body until you ask for it. app.use(express.json()) reads a JSON body and puts the result in req.body. Write it above the routes that need it.\nIt only works when the client sends the header Content-Type: application/json. Without the parser, or without the header, req.body is undefined in Express 5, and reading req.body.name throws an error.",
          "Siz soʻramaguningizcha Express body’ni oʻqimaydi. app.use(express.json()) JSON body’ni oʻqiydi va natijani req.body’ga qoʻyadi. Uni body kerak boʻlgan marshrutlardan yuqoriga yozing.\nU faqat mijoz Content-Type: application/json headerini yuborganda ishlaydi. Parser yoki header boʻlmasa, Express 5’da req.body — undefined, va req.body.name’ni oʻqish xato beradi.",
          "Express не читает тело, пока вы не попросите. app.use(express.json()) читает JSON-тело и кладёт результат в req.body. Пишите это выше маршрутов, которым нужно тело.\nРаботает только если клиент отправил заголовок Content-Type: application/json. Без парсера или без заголовка в Express 5 req.body равен undefined, и чтение req.body.name вызывает ошибку.",
        ),
        code: `app.use(express.json());

app.post("/films", (req, res) => {
  const { title } = req.body;
  res.status(201).json({ id: 1, title });
});`,
      },
      {
        heading: tr("Building the answer", "Javobni tuzish", "Построение ответа"),
        body: tr(
          "res.status(code) sets the status and returns res, so calls can be chained. The status is a promise to the client:\n- 200 OK, 201 Created, 204 No Content (no body at all);\n- 301 and 302: look at another address, sent by res.redirect;\n- 400 your request is wrong, 401 I do not know you, 403 you may not, 404 there is no such thing;\n- 500 my code failed.\nA handler must answer exactly once. After sending, use return: a second answer throws \"Cannot set headers after they are sent\".",
          "res.status(code) statusni qoʻyadi va res’ni qaytaradi, shuning uchun chaqiruvlarni zanjir qilish mumkin. Status — mijozga berilgan vaʼda:\n- 200 OK, 201 Created, 204 No Content (umuman body yoʻq);\n- 301 va 302: boshqa manzilga qarang, uni res.redirect yuboradi;\n- 400 soʻrovingiz notoʻgʻri, 401 sizni tanimayman, 403 ruxsatingiz yoʻq, 404 bunday narsa yoʻq;\n- 500 mening kodim ishlamadi.\nHandler aynan bir marta javob berishi kerak. Yuborgandan keyin return yozing: ikkinchi javob \"Cannot set headers after they are sent\" xatosini beradi.",
          "res.status(code) ставит статус и возвращает res, поэтому вызовы можно соединять в цепочку. Статус — обещание клиенту:\n- 200 OK, 201 Created, 204 No Content (совсем без тела);\n- 301 и 302: смотрите другой адрес, их отправляет res.redirect;\n- 400 запрос неверен, 401 я вас не знаю, 403 вам нельзя, 404 такого нет;\n- 500 сломался мой код.\nОбработчик должен ответить ровно один раз. После отправки пишите return: второй ответ вызовет \"Cannot set headers after they are sent\".",
        ),
        code: `app.delete("/films/:id", (req, res) => {
  res.status(204).end();
});

app.get("/movies", (req, res) => {
  res.redirect(301, "/films");
});

app.get("/version", (req, res) => {
  res.set("Cache-Control", "no-store").json({ version: "1.0" });
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Decide where the client puts each value: path, query, header or body.\n- 2. Read it and check that it is there.\n- 3. If not, answer 4xx and return.\n- 4. Otherwise answer with the right 2xx status.",
          "- 1. Mijoz har bir qiymatni qayerga qoʻyishini hal qiling: yoʻl, query, header yoki body.\n- 2. Uni oʻqing va borligini tekshiring.\n- 3. Yoʻq boʻlsa, 4xx javob bering va return qiling.\n- 4. Aks holda toʻgʻri 2xx status bilan javob bering.",
          "- 1. Решите, где клиент передаёт каждое значение: путь, query, заголовок или тело.\n- 2. Прочитайте его и проверьте, что оно есть.\n- 3. Если нет — ответьте 4xx и сделайте return.\n- 4. Иначе ответьте правильным статусом 2xx.",
        ),
      },
    ],
    examples: [
      {
        title: tr("Sending JSON with curl", "curl bilan JSON yuborish", "Отправка JSON через curl"),
        body: tr("-H adds the header express.json() looks for, and -d is the body.", "-H express.json() qidiradigan headerni qoʻshadi, -d esa body.", "-H добавляет заголовок, который ищет express.json(), а -d — это тело."),
        code: `curl -i -X POST http://localhost:3000/films \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Inception"}'`,
        output: `HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{"id":1,"title":"Inception"}`,
      },
    ],
    recap: [
      tr("params come from the path, query from after ?, body from express.json().", "params — yoʻldan, query — ? dan keyin, body — express.json() orqali keladi.", "params — из пути, query — после ?, body — через express.json()."),
      tr("The status code tells the client what happened; do not send 200 for an error.", "Status kodi mijozga nima boʻlganini aytadi; xato uchun 200 yubormang.", "Код состояния говорит клиенту, что произошло; не отправляйте 200 при ошибке."),
      tr("Answer once, then return.", "Bir marta javob bering, keyin return qiling.", "Отвечайте один раз, затем return."),
    ],
  },
  {
    number: 77,
    title: tr("Middleware", "Middleware", "Middleware"),
    summary: tr(
      "Functions that every request passes through: loggers, body parsers, access checks, and how next() connects them.",
      "Har bir soʻrov oʻtadigan funksiyalar: logger, body parser, ruxsat tekshiruvi va ularni next() qanday bogʻlashi.",
      "Функции, через которые проходит каждый запрос: логгеры, парсеры тела, проверка доступа и то, как их связывает next().",
    ),
    objectives: [
      tr("Write a middleware and call next() at the right moment.", "Middleware yozish va next() ni toʻgʻri paytda chaqirish.", "Писать middleware и вызывать next() в нужный момент."),
      tr("Apply middleware to every route, one path or one route.", "Middleware’ni hamma marshrutga, bitta yoʻlga yoki bitta marshrutga qoʻllash.", "Применять middleware ко всем маршрутам, к одному пути или к одному маршруту."),
      tr("Stop a request early with 401 or 403.", "Soʻrovni 401 yoki 403 bilan erta toʻxtatish.", "Останавливать запрос заранее ответом 401 или 403."),
    ],
    sections: [
      {
        heading: tr("A chain of functions", "Funksiyalar zanjiri", "Цепочка функций"),
        body: tr(
          "A middleware is a function (req, res, next). It can do one of two things:\n- call next() to pass the request on;\n- send an answer, which ends the chain.\nIf it does neither, the client waits forever. This is the most common middleware mistake.\nThe chain runs in the order you wrote it, exactly like routes. Routes are the last links of the same chain.",
          "Middleware — bu (req, res, next) funksiyasi. U ikki ishdan birini qiladi:\n- soʻrovni keyingisiga oʻtkazish uchun next() ni chaqiradi;\n- javob yuboradi va shu bilan zanjirni tugatadi.\nAgar ikkalasini ham qilmasa, mijoz cheksiz kutadi. Bu middleware’dagi eng koʻp uchraydigan xato.\nZanjir siz yozgan tartibda ishlaydi, xuddi marshrutlar kabi. Marshrutlar — shu zanjirning oxirgi halqalari.",
          "Middleware — это функция (req, res, next). Она делает одно из двух:\n- вызывает next(), чтобы передать запрос дальше;\n- отправляет ответ и этим завершает цепочку.\nЕсли не сделать ни того ни другого, клиент будет ждать вечно. Это самая частая ошибка в middleware.\nЦепочка выполняется в том порядке, в котором написана, как и маршруты. Маршруты — последние звенья той же цепочки.",
        ),
        code: `function addStartTime(req, res, next) {
  req.startedAt = Date.now();
  next();
}

app.use(addStartTime);

app.get("/time", (req, res) => {
  res.json({ startedAt: req.startedAt });
});`,
      },
      {
        heading: tr("Where a middleware applies", "Middleware qayerda ishlaydi", "Где действует middleware"),
        body: tr(
          "- app.use(fn): every request below this line;\n- app.use(\"/shop\", fn): only paths that start with /shop;\n- app.get(\"/cart\", fn, handler): only this route.\nExpress has useful ones built in: express.json() for JSON, express.urlencoded() for forms and express.static(\"public\") for files such as images and CSS.",
          "- app.use(fn): shu qatordan pastdagi har bir soʻrov;\n- app.use(\"/shop\", fn): faqat /shop bilan boshlanadigan yoʻllar;\n- app.get(\"/cart\", fn, handler): faqat shu marshrut.\nExpress’da tayyor foydali middleware’lar bor: JSON uchun express.json(), formalar uchun express.urlencoded(), rasm va CSS kabi fayllar uchun express.static(\"public\").",
          "- app.use(fn): каждый запрос ниже этой строки;\n- app.use(\"/shop\", fn): только пути, начинающиеся с /shop;\n- app.get(\"/cart\", fn, handler): только этот маршрут.\nВ Express есть полезные встроенные middleware: express.json() для JSON, express.urlencoded() для форм и express.static(\"public\") для файлов, например картинок и CSS.",
        ),
      },
      {
        heading: tr("A guard", "Qoʻriqchi", "Охранник"),
        body: tr(
          "A guard checks something and either stops the request or lets it through. Notice the return: without it the code would answer and then call next(), and the route would answer a second time.\n401 means \"I do not know who you are\"; 403 means \"I know, but you may not\".",
          "Qoʻriqchi biror narsani tekshiradi va soʻrovni yo toʻxtatadi, yo oʻtkazadi. return’ga eʼtibor bering: usiz kod javob berib, keyin next() ni ham chaqiradi va marshrut ikkinchi marta javob beradi.\n401 — «kimligingizni bilmayman»; 403 — «bilaman, lekin sizga mumkin emas».",
          "Охранник что-то проверяет и либо останавливает запрос, либо пропускает его. Обратите внимание на return: без него код ответит, а затем вызовет next(), и маршрут ответит второй раз.\n401 — «я не знаю, кто вы»; 403 — «знаю, но вам нельзя».",
        ),
        code: `function onlyAdults(req, res, next) {
  const age = Number(req.query.age);
  if (!(age >= 18)) {
    return res.status(403).json({ error: "Adults only" });
  }
  next();
}

app.get("/casino", onlyAdults, (req, res) => {
  res.send("Welcome in");
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Put parsers and the logger at the top.\n- 2. Then guards, then routes.\n- 3. Put the 404 answer after all routes.\n- 4. For every middleware ask: does each path through it end with next() or an answer?",
          "- 1. Parserlar va loggerni eng yuqoriga qoʻying.\n- 2. Keyin qoʻriqchilar, keyin marshrutlar.\n- 3. 404 javobini hamma marshrutlardan keyin qoʻying.\n- 4. Har bir middleware uchun soʻrang: undagi har bir yoʻl next() yoki javob bilan tugaydimi?",
          "- 1. Парсеры и логгер — в самом верху.\n- 2. Затем охранники, затем маршруты.\n- 3. Ответ 404 — после всех маршрутов.\n- 4. Для каждого middleware спросите: каждая ветка заканчивается next() или ответом?",
        ),
      },
    ],
    examples: [
      {
        title: tr("Logging after the answer", "Javobdan keyin yozish", "Запись после ответа"),
        body: tr("The status is only known at the end, so the logger waits for the finish event of res.", "Status faqat oxirida maʼlum boʻladi, shuning uchun logger res’ning finish hodisasini kutadi.", "Статус известен только в конце, поэтому логгер ждёт событие finish у res."),
        code: `app.use((req, res, next) => {
  res.on("finish", () => {
    console.log(req.method, req.originalUrl, res.statusCode);
  });
  next();
});`,
        output: "GET /time 200",
      },
    ],
    recap: [
      tr("A middleware calls next() or answers, never both and never neither.", "Middleware yo next() ni chaqiradi, yo javob beradi: ikkalasini ham emas, hech birini qilmasdan ham emas.", "Middleware вызывает next() или отвечает: не оба сразу и не ничего."),
      tr("app.use works for everything below it, so order matters.", "app.use oʻzidan pastdagi hamma narsaga taʼsir qiladi, shuning uchun tartib muhim.", "app.use действует на всё, что ниже, поэтому порядок важен."),
      tr("Guards answer 401 or 403 and return.", "Qoʻriqchilar 401 yoki 403 javob berib, return qiladi.", "Охранники отвечают 401 или 403 и делают return."),
    ],
  },
];
