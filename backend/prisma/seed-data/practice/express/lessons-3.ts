import type { BackendLessonSource } from "../backend/types.js";
import { NOTES_APP } from "../../../../src/modules/practice/express/project-files.js";
import { tr } from "./cases.js";

const STEPS = tr("Step by step", "Bosqichma-bosqich", "Шаг за шагом");

/** Lessons 82–85: errors, environment variables, API tests, the final project. */
export const EXPRESS_LESSONS_3: BackendLessonSource[] = [
  {
    number: 82,
    title: tr("Error Handling", "Error Handling", "Обработка ошибок"),
    summary: tr(
      "Send every error to one place, answer it in one format and never show the client what is inside your server.",
      "Har bir xatoni bitta joyga yuborish, bir xil formatda javob berish va server ichidagi narsalarni mijozga koʻrsatmaslik.",
      "Отправлять все ошибки в одно место, отвечать в одном формате и не показывать клиенту внутренности сервера.",
    ),
    objectives: [
      tr("Write an error middleware with four arguments.", "Toʻrt argumentli xato middleware’ini yozish.", "Писать middleware ошибок с четырьмя аргументами."),
      tr("Create an error class that carries a status.", "Statusni olib yuradigan xato klassini yaratish.", "Создавать класс ошибки, который несёт статус."),
      tr("Handle errors in async code and callbacks.", "Async kod va callbacklardagi xatolarni qayta ishlash.", "Обрабатывать ошибки в async-коде и колбэках."),
    ],
    sections: [
      {
        heading: tr("One place for all errors", "Hamma xato uchun bitta joy", "Одно место для всех ошибок"),
        body: tr(
          "When a handler throws, Express skips the remaining routes and looks for an error middleware. It is recognised by exactly four arguments: (err, req, res, next). With three it is an ordinary middleware, so keep next even if you do not use it.\nWithout one, Express answers with an HTML page that shows the stack trace in development. An API should answer with JSON.\nWrite the details to the log for yourself and send the client a short, safe sentence.",
          "Handler throw qilganda Express qolgan marshrutlarni oʻtkazib yuboradi va xato middleware’ini qidiradi. U aynan toʻrtta argumentidan taniladi: (err, req, res, next). Uchta boʻlsa — oddiy middleware, shuning uchun ishlatmasangiz ham next’ni qoldiring.\nBunday middleware boʻlmasa, Express developmentda stack trace koʻrsatadigan HTML sahifa qaytaradi. API esa JSON bilan javob berishi kerak.\nTafsilotlarni oʻzingiz uchun logga yozing, mijozga qisqa va xavfsiz gap yuboring.",
          "Когда обработчик выбрасывает ошибку, Express пропускает остальные маршруты и ищет middleware ошибок. Его узнают ровно по четырём аргументам: (err, req, res, next). С тремя это обычный middleware, поэтому оставляйте next, даже если не используете.\nБез него Express отвечает HTML-страницей, которая в режиме разработки показывает стек. API должен отвечать в JSON.\nПодробности пишите в лог для себя, а клиенту отправляйте короткую безопасную фразу.",
        ),
        code: `app.get("/report", (req, res) => {
  throw new Error("Cannot open /var/data/report.db");
});

// After all routes
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(500).json({ error: "Something went wrong" });
});`,
      },
      {
        heading: tr("Errors with a status", "Statusli xatolar", "Ошибки со статусом"),
        body: tr(
          "Some errors are expected: not found, no access, wrong data. Give them a class with a status, throw it anywhere, and let the error middleware turn it into an answer.\nTwo kinds need different treatment:\n- your own expected errors: send their status and message;\n- everything else is a bug: send 500 and a general text.\nexpress.json() also throws: for broken JSON the error has err.status 400 and err.type \"entity.parse.failed\".",
          "Baʼzi xatolar kutilgan boʻladi: topilmadi, ruxsat yoʻq, notoʻgʻri maʼlumot. Ularga statusli klass bering, istalgan joyda throw qiling va xato middleware’i uni javobga aylantirsin.\nIkki tur turlicha qayta ishlanadi:\n- oʻzingizning kutilgan xatolaringiz: status va xabarini yuboring;\n- qolgan hammasi — bug: 500 va umumiy matn yuboring.\nexpress.json() ham xato beradi: buzilgan JSON uchun err.status 400, err.type esa \"entity.parse.failed\" boʻladi.",
          "Некоторые ошибки ожидаемы: не найдено, нет доступа, неверные данные. Дайте им класс со статусом, выбрасывайте где угодно, а middleware ошибок превратит их в ответ.\nДва вида требуют разного обращения:\n- ваши ожидаемые ошибки: отправьте их статус и сообщение;\n- всё остальное — баг: отправьте 500 и общий текст.\nexpress.json() тоже выбрасывает ошибки: для сломанного JSON err.status равен 400, а err.type — \"entity.parse.failed\".",
        ),
        code: `class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

app.get("/rooms/:id", (req, res) => {
  const room = rooms.find((r) => r.id === Number(req.params.id));
  if (!room) throw new HttpError(404, "Room not found");
  res.json(room);
});`,
      },
      {
        heading: tr("Async code", "Async kod", "Асинхронный код"),
        body: tr(
          "Express 5 waits for the promise of an async handler: a rejected await goes to the error middleware by itself. In Express 4 you had to write try/catch and next(err), and you will meet that in older code.\nCallbacks are different. An error thrown inside setTimeout or a callback of an old library happens later, outside Express. There you must call next(err) yourself.",
          "Express 5 async handlerning promise’ini kutadi: rad etilgan await xatosi oʻzi xato middleware’iga boradi. Express 4’da try/catch va next(err) yozish kerak edi, eski kodda shuni uchratasiz.\nCallbacklar boshqacha. setTimeout yoki eski kutubxona callbacki ichida yuz bergan xato keyinroq, Express’dan tashqarida sodir boʻladi. U yerda next(err) ni oʻzingiz chaqirishingiz kerak.",
          "Express 5 ждёт промис async-обработчика: отклонённый await сам попадает в middleware ошибок. В Express 4 приходилось писать try/catch и next(err), это встретится в старом коде.\nС колбэками иначе. Ошибка внутри setTimeout или колбэка старой библиотеки происходит позже, вне Express. Там нужно самим вызвать next(err).",
        ),
        code: `app.get("/weather", async (req, res) => {
  const weather = await loadWeather(); // a rejection goes to the error middleware
  res.json(weather);
});

app.get("/legacy", (req, res, next) => {
  readOldFile((err, data) => {
    if (err) return next(err);
    res.json(data);
  });
});`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. After the routes, add the 404 answer for unknown addresses.\n- 2. After that, add the error middleware, the very last one.\n- 3. Replace repeated res.status(404)… with throw.\n- 4. Cause an error on purpose and look at the answer: is anything secret in it?",
          "- 1. Marshrutlardan keyin nomaʼlum manzillar uchun 404 javobini qoʻshing.\n- 2. Undan keyin, eng oxiriga xato middleware’ini qoʻshing.\n- 3. Takrorlangan res.status(404)… larni throw bilan almashtiring.\n- 4. Ataylab xato chiqaring va javobga qarang: unda maxfiy narsa yoʻqmi?",
          "- 1. После маршрутов добавьте ответ 404 для неизвестных адресов.\n- 2. После него, самым последним, добавьте middleware ошибок.\n- 3. Замените повторяющиеся res.status(404)… на throw.\n- 4. Вызовите ошибку нарочно и посмотрите на ответ: нет ли в нём секретов?",
        ),
      },
    ],
    examples: [
      {
        title: tr("Where an error goes", "Xato qayerga boradi", "Куда уходит ошибка"),
        body: tr("next(err) and throw lead to the same place; the route in between is skipped.", "next(err) va throw bitta joyga olib boradi; oradagi marshrut oʻtkazib yuboriladi.", "next(err) и throw ведут в одно место; маршрут между ними пропускается."),
        code: `app.use((req, res, next) => next(new Error("stop")));
app.get("/", (req, res) => res.send("never"));
app.use((err, req, res, next) => res.status(500).send("caught: " + err.message));`,
        output: "caught: stop",
      },
    ],
    recap: [
      tr("An error middleware has four arguments and stands last.", "Xato middleware’ida toʻrtta argument bor va u oxirida turadi.", "У middleware ошибок четыре аргумента, и он стоит последним."),
      tr("Expected errors carry a status; unexpected ones become a general 500.", "Kutilgan xatolar status olib yuradi; kutilmaganlari umumiy 500 ga aylanadi.", "Ожидаемые ошибки несут статус; неожиданные становятся общим 500."),
      tr("Express 5 catches async errors, but callbacks need next(err).", "Express 5 async xatolarni ushlaydi, callbacklarga esa next(err) kerak.", "Express 5 ловит async-ошибки, а колбэкам нужен next(err)."),
    ],
  },
  {
    number: 83,
    title: tr("Environment Variables", "Environment Variables", "Переменные окружения"),
    summary: tr(
      "Keep ports, addresses and secrets outside the code, check them at startup and behave differently in development and production.",
      "Port, manzil va maxfiy kalitlarni koddan tashqarida saqlash, ishga tushishda tekshirish hamda development va productionda turlicha ishlash.",
      "Хранить порты, адреса и секреты вне кода, проверять их при запуске и по-разному вести себя в разработке и продакшене.",
    ),
    objectives: [
      tr("Read settings from process.env with defaults.", "Sozlamalarni default qiymatlar bilan process.env’dan oʻqish.", "Читать настройки из process.env со значениями по умолчанию."),
      tr("Load a .env file and keep it out of Git.", ".env faylini yuklash va uni Git’dan tashqarida saqlash.", "Загружать файл .env и не добавлять его в Git."),
      tr("Stop at startup when a required setting is missing.", "Majburiy sozlama boʻlmasa, ishga tushishda toʻxtash.", "Останавливаться при запуске, если нет обязательной настройки."),
    ],
    sections: [
      {
        heading: tr("Settings live outside", "Sozlamalar tashqarida turadi", "Настройки живут снаружи"),
        body: tr(
          "The same code runs on your laptop, on a test server and in production, with different ports, databases and keys. What changes between them goes to environment variables.\nprocess.env values are always strings, or undefined when they are not set. Convert numbers, and compare flags with the text \"true\".",
          "Bitta kod noutbukingizda, test serverda va productionda turli port, baza va kalitlar bilan ishlaydi. Ular orasida oʻzgaradigan narsalar environment variable’larga chiqariladi.\nprocess.env qiymatlari doim satr, berilmagan boʻlsa undefined. Sonlarni oʻgiring, flaglarni esa \"true\" matni bilan solishtiring.",
          "Один и тот же код работает на ноутбуке, тестовом сервере и в продакшене с разными портами, базами и ключами. То, что меняется, выносят в переменные окружения.\nЗначения process.env — всегда строки или undefined, если не заданы. Числа преобразуйте, а флаги сравнивайте с текстом \"true\".",
        ),
        code: `const limit = Number(process.env.UPLOAD_LIMIT ?? 5);
const debug = process.env.DEBUG === "true";

// In the terminal: UPLOAD_LIMIT=20 DEBUG=true node index.js`,
      },
      {
        heading: tr("The .env file", ".env fayli", "Файл .env"),
        body: tr(
          "Typing variables every time is tiring, so they are written to a .env file, one NAME=value per line. Node.js 20.12 and later reads it with process.loadEnvFile() or with node --env-file=.env index.js. Older projects use the dotenv package for the same.\n- Never commit .env: add it to .gitignore. A key that was once pushed must be considered stolen.\n- Commit .env.example with the names and empty values, so that others know what is needed.\nA variable that is already set wins over the file.",
          "Oʻzgaruvchilarni har safar yozish charchatadi, shuning uchun ular .env fayliga yoziladi, har qatorda bitta NOM=qiymat. Node.js 20.12 va undan keyingisi uni process.loadEnvFile() yoki node --env-file=.env index.js bilan oʻqiydi. Eski loyihalar shu ish uchun dotenv paketidan foydalanadi.\n- .env’ni hech qachon commit qilmang: .gitignore’ga qoʻshing. Bir marta push qilingan kalitni oʻgʻirlangan deb hisoblash kerak.\n- Nomlari bor, qiymatlari boʻsh .env.example’ni commit qiling, shunda boshqalar nima kerakligini biladi.\nOldindan oʻrnatilgan oʻzgaruvchi fayldagidan ustun turadi.",
          "Вводить переменные каждый раз утомительно, поэтому их пишут в файл .env, по одной ИМЯ=значение на строку. Node.js 20.12 и новее читает его через process.loadEnvFile() или node --env-file=.env index.js. В старых проектах для этого используют пакет dotenv.\n- Никогда не коммитьте .env: добавьте его в .gitignore. Ключ, однажды попавший в push, считайте украденным.\n- Коммитьте .env.example с именами и пустыми значениями, чтобы другие знали, что нужно.\nУже заданная переменная важнее файла.",
        ),
        code: `# .env
APP_NAME=CodeArena API
PORT=4000
API_KEY=practice-key`,
      },
      {
        heading: tr("One config, checked once", "Bitta config, bir marta tekshiriladi", "Один конфиг, проверенный один раз"),
        body: tr(
          "Read process.env in one place and build a config object. If something required is missing, throw at startup: a server that does not start is better than one that fails at night on the first order.\nNODE_ENV tells which mode it is. In production answers must not contain error details, and secrets must never appear in answers or logs in any mode.",
          "process.env’ni bitta joyda oʻqing va config obyekti tuzing. Majburiy narsa boʻlmasa, ishga tushishda throw qiling: tunda birinchi buyurtmada yiqiladigan serverdan koʻra ishga tushmagan server yaxshi.\nNODE_ENV qaysi rejim ekanini aytadi. Productionda javoblarda xato tafsilotlari boʻlmasligi kerak, maxfiy kalitlar esa hech bir rejimda javob yoki logda koʻrinmasligi kerak.",
          "Читайте process.env в одном месте и собирайте объект config. Если нет чего-то обязательного, выбрасывайте ошибку при запуске: сервер, который не стартовал, лучше того, что упадёт ночью на первом заказе.\nNODE_ENV говорит, какой это режим. В продакшене в ответах не должно быть деталей ошибок, а секретов не должно быть в ответах и логах ни в каком режиме.",
        ),
        code: `function readDatabaseConfig(env) {
  if (!env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  return {
    url: env.DATABASE_URL,
    poolSize: Number(env.POOL_SIZE ?? 10),
  };
}`,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. Find every port, address and key written in the code.\n- 2. Move each to process.env with a sensible default; secrets get no default.\n- 3. Write .env, .env.example and .gitignore.\n- 4. Start the server without the secret and check that it says what is missing.",
          "- 1. Kodda yozilgan har bir port, manzil va kalitni toping.\n- 2. Har birini maʼqul default bilan process.env’ga chiqaring; maxfiy kalitlarga default bermang.\n- 3. .env, .env.example va .gitignore’ni yozing.\n- 4. Serverni maxfiy kalitsiz ishga tushiring va nima yetishmasligini aytishini tekshiring.",
          "- 1. Найдите в коде все порты, адреса и ключи.\n- 2. Вынесите каждый в process.env с разумным значением по умолчанию; секретам его не давайте.\n- 3. Напишите .env, .env.example и .gitignore.\n- 4. Запустите сервер без секрета и проверьте, что он говорит, чего не хватает.",
        ),
      },
    ],
    examples: [
      {
        title: tr("Strings, not numbers", "Son emas, satr", "Строки, а не числа"),
        body: tr("With PORT=4000 in the environment.", "Muhitda PORT=4000 boʻlganda.", "Если в окружении PORT=4000."),
        code: `console.log(process.env.PORT + 1);
console.log(Number(process.env.PORT) + 1);
console.log(process.env.MISSING ?? "default");`,
        output: "40001\n4001\ndefault",
      },
    ],
    recap: [
      tr("Settings come from process.env, as strings.", "Sozlamalar process.env’dan satr boʻlib keladi.", "Настройки приходят из process.env строками."),
      tr(".env stays out of Git; .env.example goes in.", ".env Git’ga kirmaydi, .env.example kiradi.", ".env не попадает в Git, .env.example попадает."),
      tr("Check required settings at startup.", "Majburiy sozlamalarni ishga tushishda tekshiring.", "Проверяйте обязательные настройки при запуске."),
    ],
  },
  {
    number: 84,
    title: tr("API Testing", "API Testing", "Тестирование API"),
    summary: tr(
      "Let the computer check your endpoints: start the app, send requests with fetch and compare the answers with node:test.",
      "Endpointlarni kompyuter tekshirsin: ilovani ishga tushiring, fetch bilan soʻrov yuboring va javoblarni node:test bilan solishtiring.",
      "Пусть эндпоинты проверяет компьютер: запустите приложение, отправьте запросы через fetch и сравните ответы с помощью node:test.",
    ),
    objectives: [
      tr("Write tests with node:test and node:assert.", "node:test va node:assert bilan test yozish.", "Писать тесты с node:test и node:assert."),
      tr("Start the app for the tests and close it afterwards.", "Testlar uchun ilovani ishga tushirish va keyin yopish.", "Запускать приложение для тестов и закрывать после."),
      tr("Test failures as well as success.", "Faqat muvaffaqiyatni emas, xato holatlarni ham sinash.", "Проверять не только успех, но и ошибки."),
    ],
    sections: [
      {
        heading: tr("What a test looks like", "Test qanday koʻrinadi", "Как выглядит тест"),
        body: tr(
          "Node.js has a test runner built in. A test has a name and a function. If the function throws, the test fails, and assert throws when a value is not the expected one.\n- assert.equal(actual, expected) compares simple values;\n- assert.deepEqual(actual, expected) compares objects and arrays.\nUse node:assert/strict, so that \"1\" and 1 are different. Run the tests with node --test.",
          "Node.js’da tayyor test runner bor. Testning nomi va funksiyasi boʻladi. Funksiya throw qilsa, test yiqiladi, assert esa qiymat kutilgandek boʻlmasa throw qiladi.\n- assert.equal(actual, expected) oddiy qiymatlarni solishtiradi;\n- assert.deepEqual(actual, expected) obyekt va massivlarni solishtiradi.\n\"1\" va 1 farqlanishi uchun node:assert/strict’dan foydalaning. Testlarni node --test bilan ishga tushiring.",
          "В Node.js есть встроенный запуск тестов. У теста есть имя и функция. Если функция выбрасывает ошибку, тест провален, а assert выбрасывает её, когда значение не то.\n- assert.equal(actual, expected) сравнивает простые значения;\n- assert.deepEqual(actual, expected) сравнивает объекты и массивы.\nИспользуйте node:assert/strict, чтобы \"1\" и 1 различались. Запускайте тесты командой node --test.",
        ),
        code: `const { test } = require("node:test");
const assert = require("node:assert/strict");

test("adds two numbers", () => {
  assert.equal(2 + 2, 4);
});`,
      },
      {
        heading: tr("Testing a server", "Serverni sinash", "Тестирование сервера"),
        body: tr(
          "The app must be separate from listen: app.js exports a function createApp(), and the test decides when to start it. listen(0) asks for any free port, and server.address().port tells which one it got.\nbefore runs once before the tests and after runs once at the end. Always close the server, otherwise the test program never finishes.\nfetch does not throw for 404 or 500: check response.status yourself. To send JSON you need three things: method, the Content-Type header and JSON.stringify.",
          "Ilova listen’dan alohida boʻlishi kerak: app.js createApp() funksiyasini eksport qiladi, uni qachon ishga tushirishni test hal qiladi. listen(0) istalgan boʻsh portni soʻraydi, server.address().port esa qaysi port olinganini aytadi.\nbefore testlardan oldin bir marta, after esa oxirida bir marta ishlaydi. Serverni doim yoping, aks holda test dasturi hech qachon tugamaydi.\nfetch 404 yoki 500 uchun throw qilmaydi: response.status’ni oʻzingiz tekshiring. JSON yuborish uchun uch narsa kerak: method, Content-Type headeri va JSON.stringify.",
          "Приложение должно быть отделено от listen: app.js экспортирует функцию createApp(), а тест решает, когда её запустить. listen(0) просит любой свободный порт, а server.address().port говорит, какой достался.\nbefore выполняется один раз до тестов, after — один раз в конце. Всегда закрывайте сервер, иначе программа тестов не завершится.\nfetch не выбрасывает ошибку при 404 или 500: проверяйте response.status сами. Чтобы отправить JSON, нужны три вещи: method, заголовок Content-Type и JSON.stringify.",
        ),
        code: `const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("./shop-app");

let server;
let baseUrl;

before(() => {
  server = createApp().listen(0);
  baseUrl = "http://localhost:" + server.address().port;
});

after(() => server.close());

test("creates an order", async () => {
  const response = await fetch(baseUrl + "/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item: "Book" }),
  });
  assert.equal(response.status, 201);
  const order = await response.json();
  assert.equal(order.item, "Book");
});`,
      },
      {
        heading: tr("The app you will test", "Siz sinaydigan ilova", "Приложение, которое вы будете тестировать"),
        body: tr(
          "In this lesson's challenges the file notes-app.js already lies next to your index.js. Read it carefully: your tests describe what it must do.\nA good test fails when the code is broken. CodeArena checks exactly that: it runs your tests against the correct app, and then against copies with a bug.",
          "Bu darsdagi topshiriqlarda notes-app.js fayli index.js yonida tayyor turadi. Uni diqqat bilan oʻqing: testlaringiz uning nima qilishi kerakligini tasvirlaydi.\nYaxshi test kod buzilganda yiqiladi. CodeArena aynan shuni tekshiradi: testlaringizni toʻgʻri ilovada, keyin xatosi bor nusxalarda ishga tushiradi.",
          "В заданиях этого урока файл notes-app.js уже лежит рядом с вашим index.js. Прочитайте его внимательно: ваши тесты описывают, что он должен делать.\nХороший тест падает, когда код сломан. CodeArena проверяет именно это: запускает ваши тесты на правильном приложении, а затем на копиях с ошибкой.",
        ),
        code: NOTES_APP,
      },
      {
        heading: STEPS,
        body: tr(
          "- 1. For each endpoint write a list: what is the success, what can go wrong?\n- 2. Write one test per line of the list, with a clear name.\n- 3. Check the status and the body.\n- 4. Break the code on purpose and see the test fail: only then trust it.",
          "- 1. Har bir endpoint uchun roʻyxat yozing: muvaffaqiyat nima, nima xato ketishi mumkin?\n- 2. Roʻyxatning har bir qatori uchun aniq nomli bitta test yozing.\n- 3. Status va body’ni tekshiring.\n- 4. Kodni ataylab buzing va test yiqilishini koʻring: shundan keyingina unga ishoning.",
          "- 1. Для каждого эндпоинта составьте список: что считать успехом и что может пойти не так?\n- 2. Напишите по тесту на каждую строку списка с понятным именем.\n- 3. Проверяйте статус и тело.\n- 4. Сломайте код нарочно и убедитесь, что тест падает: только тогда доверяйте ему.",
        ),
      },
    ],
    examples: [
      {
        title: tr("A test that checks nothing", "Hech narsani tekshirmaydigan test", "Тест, который ничего не проверяет"),
        body: tr("The first test passes even when the server answers 500. The second one notices.", "Birinchi test server 500 qaytarsa ham oʻtadi. Ikkinchisi sezadi.", "Первый тест проходит, даже если сервер отвечает 500. Второй заметит."),
        code: `test("weak", async () => {
  await fetch(baseUrl + "/orders");
});

test("strong", async () => {
  const response = await fetch(baseUrl + "/orders");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
});`,
      },
    ],
    recap: [
      tr("Export createApp and start it inside the test with listen(0).", "createApp’ni eksport qiling va test ichida listen(0) bilan ishga tushiring.", "Экспортируйте createApp и запускайте его в тесте через listen(0)."),
      tr("Check status and body, for success and for errors.", "Muvaffaqiyat va xatolar uchun status hamda body’ni tekshiring.", "Проверяйте статус и тело и для успеха, и для ошибок."),
      tr("A test is good only if it can fail.", "Test yiqila olsagina yaxshi test.", "Тест хорош, только если может упасть."),
    ],
  },
  {
    number: 85,
    title: tr("Task Management REST API", "Task Management REST API", "Task Management REST API"),
    summary: tr(
      "The final project: a complete task API in four stages, from the first route to configuration, error handling and your own tests.",
      "Yakuniy loyiha: toʻrt bosqichda toʻliq task API, birinchi marshrutdan sozlamalar, xatolarni qayta ishlash va oʻz testlaringizgacha.",
      "Итоговый проект: полный API задач в четыре этапа, от первого маршрута до конфигурации, обработки ошибок и собственных тестов.",
    ),
    objectives: [
      tr("Combine routing, middleware, CRUD and validation in one API.", "Routing, middleware, CRUD va validatsiyani bitta API’da birlashtirish.", "Объединить маршруты, middleware, CRUD и валидацию в одном API."),
      tr("Protect and configure it with environment variables.", "Uni environment variable’lar bilan himoyalash va sozlash.", "Защитить и настроить его через переменные окружения."),
      tr("Prove that it works with tests.", "Ishlashini testlar bilan isbotlash.", "Доказать тестами, что он работает."),
    ],
    sections: [
      {
        heading: tr("What you are building", "Nima quryapsiz", "Что вы строите"),
        body: tr(
          "A task has an id, a title, a status and nothing hidden: { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }. The status is todo, in-progress or done.\nThe project has four stages. Each one starts from a working version of the previous stage, so you always build on solid ground.\n- Stage 1: server, logger, router, create and read;\n- Stage 2: update, delete, filter and validation;\n- Stage 3: configuration, API key and error handling;\n- Stage 4: createApp and your own tests.",
          "Task’da id, title va status bor: { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }. Status todo, in-progress yoki done boʻladi.\nLoyiha toʻrt bosqichdan iborat. Har biri oldingi bosqichning ishlaydigan versiyasidan boshlanadi, shuning uchun doim mustahkam poydevor ustiga qurasiz.\n- 1-bosqich: server, logger, router, yaratish va oʻqish;\n- 2-bosqich: yangilash, oʻchirish, filtr va validatsiya;\n- 3-bosqich: sozlamalar, API key va xatolarni qayta ishlash;\n- 4-bosqich: createApp va oʻz testlaringiz.",
          "У задачи есть id, title и status: { \"id\": 1, \"title\": \"Learn Express\", \"status\": \"todo\" }. Статус — todo, in-progress или done.\nВ проекте четыре этапа. Каждый начинается с рабочей версии предыдущего, поэтому вы всегда строите на прочной основе.\n- Этап 1: сервер, логгер, роутер, создание и чтение;\n- Этап 2: обновление, удаление, фильтр и валидация;\n- Этап 3: конфигурация, API-ключ и обработка ошибок;\n- Этап 4: createApp и собственные тесты.",
        ),
      },
      {
        heading: tr("The contract", "Kelishuv", "Контракт"),
        body: tr(
          "Write the table before the code. A frontend developer could start working from this table today, while you are still writing the server.",
          "Koddan oldin jadvalni yozing. Siz hali serverni yozayotganingizda frontend dasturchi shu jadval asosida bugunoq ish boshlay oladi.",
          "Сначала таблица, потом код. По ней фронтенд-разработчик может начать работу уже сегодня, пока вы ещё пишете сервер.",
        ),
        code: `GET    /api/tasks          200        ?status=todo filters
GET    /api/tasks/:id      200, 404
POST   /api/tasks          201, 400, 401
PATCH  /api/tasks/:id      200, 400, 401, 404
DELETE /api/tasks/:id      204, 401, 404
GET    /health             200`,
      },
      {
        heading: tr("The order inside the app", "Ilova ichidagi tartib", "Порядок внутри приложения"),
        body: tr(
          "Everything you learned about order meets here:\n- 1. express.json() and the logger;\n- 2. open routes such as /health;\n- 3. the API key guard for requests that change data;\n- 4. the tasks router;\n- 5. the 404 answer;\n- 6. the error middleware.\nIf something behaves strangely, check this list first.",
          "Tartib haqida oʻrganganlaringizning hammasi shu yerda uchrashadi:\n- 1. express.json() va logger;\n- 2. /health kabi ochiq marshrutlar;\n- 3. maʼlumotni oʻzgartiradigan soʻrovlar uchun API key qoʻriqchisi;\n- 4. tasks router;\n- 5. 404 javobi;\n- 6. xato middleware’i.\nBiror narsa gʻalati ishlasa, avval shu roʻyxatni tekshiring.",
          "Всё, что вы узнали о порядке, встречается здесь:\n- 1. express.json() и логгер;\n- 2. открытые маршруты вроде /health;\n- 3. проверка API-ключа для запросов, меняющих данные;\n- 4. роутер задач;\n- 5. ответ 404;\n- 6. middleware ошибок.\nЕсли что-то ведёт себя странно, сначала проверьте этот список.",
        ),
      },
    ],
    examples: [
      {
        title: tr("Using the finished API", "Tayyor API’dan foydalanish", "Работа с готовым API"),
        body: tr("A short session with curl.", "curl bilan qisqa seans.", "Короткая сессия с curl."),
        code: `$ curl -X POST http://localhost:3000/api/tasks \\
    -H "Content-Type: application/json" -H "X-Api-Key: practice-key" \\
    -d '{"title":"Write tests"}'
{"id":1,"title":"Write tests","status":"todo"}

$ curl "http://localhost:3000/api/tasks?status=done"
[]`,
      },
    ],
    recap: [
      tr("Plan the contract, then build in small working stages.", "Kelishuvni rejalang, keyin kichik ishlaydigan bosqichlarda quring.", "Спланируйте контракт, затем стройте малыми рабочими этапами."),
      tr("Parsers, open routes, guards, routers, 404, errors: in this order.", "Parserlar, ochiq marshrutlar, qoʻriqchilar, routerlar, 404, xatolar: shu tartibda.", "Парсеры, открытые маршруты, охранники, роутеры, 404, ошибки: в этом порядке."),
      tr("Next steps after this project: a database, sign-in and deployment.", "Bu loyihadan keyingi qadamlar: maʼlumotlar bazasi, autentifikatsiya va deploy.", "Следующие шаги после проекта: база данных, вход пользователей и деплой."),
    ],
  },
];
