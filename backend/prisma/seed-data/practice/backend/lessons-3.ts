import type { BackendLessonSource } from "./types.js";

/** Month 1, lessons 70–73: buffers and streams, the http module, a web server, the CLI file manager project. */
export const BACKEND_LESSONS_3: BackendLessonSource[] = [
  {
    number: 70,
    title: { en: "Buffers and Streams", uz: "Buffer va Stream’lar", ru: "Буферы и потоки" },
    summary: {
      en: "Binary data in Buffers, encodings, and processing big data piece by piece with readable, writable and transform streams.",
      uz: "Buffer’dagi ikkilik maʼlumotlar, kodlashlar va katta maʼlumotni readable, writable va transform stream’lar bilan boʻlakma-boʻlak qayta ishlash.",
      ru: "Двоичные данные в Buffer, кодировки и обработка больших данных по частям с помощью readable, writable и transform потоков.",
    },
    objectives: [
      { en: "Create Buffers and convert between text, hex and base64.", uz: "Buffer yaratish va matn, hex hamda base64 oʻrtasida oʻgirish.", ru: "Создавать Buffer и переводить между текстом, hex и base64." },
      { en: "Read and write files as streams and connect them with pipeline.", uz: "Fayllarni stream sifatida oʻqish-yozish va ularni pipeline bilan ulash.", ru: "Читать и писать файлы потоками и соединять их через pipeline." },
      { en: "Write a Transform stream that changes data on the way.", uz: "Maʼlumotni yoʻl-yoʻlakay oʻzgartiradigan Transform stream yozish.", ru: "Писать Transform-поток, который меняет данные по пути." },
    ],
    sections: [
      {
        heading: { en: "Buffers: bytes in memory", uz: "Buffer: xotiradagi baytlar", ru: "Buffer: байты в памяти" },
        body: {
          en: "Computers store everything as bytes (numbers 0–255). A Buffer is a fixed-size piece of memory holding bytes: the contents of an image, a zip file or text before it is decoded.\n- Buffer.from(\"Salom\") — bytes of a text in UTF-8; Buffer.alloc(10) — ten zero bytes;\n- buf.toString(\"utf8\" | \"hex\" | \"base64\") — turn bytes back into text in an encoding;\n- buf.length is the number of BYTES, not letters: \"oʻ\" or \"я\" take more than one byte. Buffer.byteLength(text) counts them without creating a Buffer;\n- Buffer.concat([a, b]) joins buffers; buf.subarray(0, 4) takes a part.",
          uz: "Kompyuterlar hamma narsani bayt (0–255 sonlar) sifatida saqlaydi. Buffer — baytlarni saqlovchi belgilangan oʻlchamdagi xotira boʻlagi: rasm, zip fayl yoki hali dekodlanmagan matn mazmuni.\n- Buffer.from(\"Salom\") — matnning UTF-8 baytlari; Buffer.alloc(10) — oʻnta nol bayt;\n- buf.toString(\"utf8\" | \"hex\" | \"base64\") — baytlarni kerakli kodlashdagi matnga qaytaradi;\n- buf.length — HARFLAR emas, BAYTLAR soni: \"oʻ\" yoki \"я\" bir baytdan koʻp joy egallaydi. Buffer.byteLength(matn) ularni Buffer yaratmasdan sanaydi;\n- Buffer.concat([a, b]) bufferlarni birlashtiradi; buf.subarray(0, 4) bir qismini oladi.",
          ru: "Компьютеры хранят всё в виде байтов (чисел 0–255). Buffer — участок памяти фиксированного размера с байтами: содержимое картинки, zip-файла или текста до декодирования.\n- Buffer.from(\"Salom\") — байты текста в UTF-8; Buffer.alloc(10) — десять нулевых байтов;\n- buf.toString(\"utf8\" | \"hex\" | \"base64\") — превращает байты обратно в текст в нужной кодировке;\n- buf.length — число БАЙТОВ, а не букв: \"oʻ\" или \"я\" занимают больше одного байта. Buffer.byteLength(текст) считает их без создания Buffer;\n- Buffer.concat([a, b]) соединяет буферы; buf.subarray(0, 4) берёт часть.",
        },
        code: `const buf = Buffer.from("Hi!");
console.log(buf);                     // <Buffer 48 69 21>
console.log(buf.toString("hex"));     // 486921
console.log(buf.toString("base64"));  // SGkh
console.log(Buffer.from("SGkh", "base64").toString()); // Hi!
console.log("Привет".length, Buffer.byteLength("Привет")); // 6 12`,
      },
      {
        heading: { en: "Why streams", uz: "Nega stream’lar", ru: "Зачем нужны потоки" },
        body: {
          en: "readFile loads a whole file into memory. For a 2 GB video that means 2 GB of memory per user, and nothing happens until the last byte arrives.\nA stream moves data in small chunks (64 KB by default): the first chunk can be processed, sent or saved while the rest is still being read. Memory stays small and work starts at once.\nFour kinds:\n- Readable — a source: fs.createReadStream, an http request;\n- Writable — a destination: fs.createWriteStream, an http response, process.stdout;\n- Duplex — both (a network socket);\n- Transform — a Duplex that changes data on the way (compression, upper-casing, parsing).",
          uz: "readFile butun faylni xotiraga yuklaydi. 2 GB videoda bu har bir foydalanuvchi uchun 2 GB xotira degani va oxirgi bayt kelmaguncha hech narsa boʻlmaydi.\nStream maʼlumotni kichik boʻlaklarda (standart boʻyicha 64 KB) uzatadi: qolgan qismi hali oʻqilayotganda birinchi boʻlakni qayta ishlash, yuborish yoki saqlash mumkin. Xotira kam sarflanadi va ish darhol boshlanadi.\nToʻrt turi bor:\n- Readable — manba: fs.createReadStream, http soʻrovi;\n- Writable — manzil: fs.createWriteStream, http javobi, process.stdout;\n- Duplex — ikkalasi ham (tarmoq soketi);\n- Transform — maʼlumotni yoʻl-yoʻlakay oʻzgartiradigan Duplex (siqish, katta harfga oʻtkazish, parsing).",
          ru: "readFile загружает весь файл в память. Для видео на 2 ГБ это 2 ГБ памяти на каждого пользователя, и ничего не происходит, пока не придёт последний байт.\nПоток передаёт данные небольшими кусками (по умолчанию 64 КБ): первый кусок можно обработать, отправить или сохранить, пока остальное ещё читается. Памяти нужно мало, работа начинается сразу.\nЧетыре вида:\n- Readable — источник: fs.createReadStream, http-запрос;\n- Writable — приёмник: fs.createWriteStream, http-ответ, process.stdout;\n- Duplex — и то и другое (сетевой сокет);\n- Transform — Duplex, который меняет данные по пути (сжатие, перевод в верхний регистр, парсинг).",
        },
        code: `const fs = require("node:fs");

const input = fs.createReadStream("big.log", { encoding: "utf8" });
let chunks = 0;

input.on("data", (chunk) => {
  chunks++;
  console.log(\`chunk \${chunks}: \${chunk.length} characters\`);
});
input.on("end", () => console.log("Done"));
input.on("error", (err) => console.error("Cannot read:", err.message));`,
      },
      {
        heading: { en: "pipe, pipeline and Transform", uz: "pipe, pipeline va Transform", ru: "pipe, pipeline и Transform" },
        body: {
          en: "readable.pipe(writable) sends every chunk on and handles backpressure: when the destination is slow, the source waits.\npipeline from node:stream/promises connects any number of streams, forwards errors from every one of them and closes them all — prefer it to pipe in real code.\nA Transform gets each chunk in transform(chunk, encoding, callback) and passes on the result with callback(null, result) (or this.push). Errors go to callback(error).",
          uz: "readable.pipe(writable) har bir boʻlakni uzatadi va backpressure’ni boshqaradi: manzil sekin boʻlsa, manba kutib turadi.\nnode:stream/promises’dagi pipeline istalgan sondagi stream’larni ulaydi, ularning har biridagi xatoni uzatadi va hammasini yopadi — haqiqiy kodda uni pipe’dan afzal koʻring.\nTransform har bir boʻlakni transform(chunk, encoding, callback) ichida oladi va natijani callback(null, natija) (yoki this.push) bilan uzatadi. Xatolar callback(error) ga beriladi.",
          ru: "readable.pipe(writable) передаёт каждый кусок дальше и учитывает backpressure: если приёмник медленный, источник ждёт.\npipeline из node:stream/promises соединяет любое количество потоков, передаёт ошибки любого из них и закрывает все — в реальном коде предпочитайте его вместо pipe.\nTransform получает каждый кусок в transform(chunk, encoding, callback) и передаёт результат через callback(null, result) (или this.push). Ошибки — через callback(error).",
        },
        code: `const fs = require("node:fs");
const { Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");

const upper = new Transform({
  transform(chunk, encoding, callback) {
    callback(null, chunk.toString().toUpperCase());
  },
});

async function shout(src, dest) {
  await pipeline(fs.createReadStream(src), upper, fs.createWriteStream(dest));
  console.log(\`\${dest} is ready\`);
}

shout("quiet.txt", "loud.txt").catch((err) => console.error(err.message));`,
      },
    ],
    examples: [
      {
        title: { en: "Counting lines of a big file", uz: "Katta fayl qatorlarini sanash", ru: "Подсчёт строк большого файла" },
        body: { en: "Memory stays the same whatever the file size: only one chunk is held at a time.", uz: "Fayl hajmi qanday boʻlmasin, xotira bir xil qoladi: bir vaqtda faqat bitta boʻlak saqlanadi.", ru: "Память не растёт с размером файла: в каждый момент хранится один кусок." },
        code: `const fs = require("node:fs");

function countLines(file) {
  return new Promise((resolve, reject) => {
    let lines = 0;
    fs.createReadStream(file, { encoding: "utf8" })
      .on("data", (chunk) => {
        for (const ch of chunk) if (ch === "\\n") lines++;
      })
      .on("end", () => resolve(lines))
      .on("error", reject);
  });
}

countLines("access.log").then((n) => console.log(\`\${n} lines\`));`,
      },
    ],
    recap: [
      { en: "A Buffer holds bytes; toString(encoding) and Buffer.from(text, encoding) convert.", uz: "Buffer baytlarni saqlaydi; toString(kodlash) va Buffer.from(matn, kodlash) oʻgiradi.", ru: "Buffer хранит байты; toString(кодировка) и Buffer.from(текст, кодировка) преобразуют." },
      { en: "Streams process data chunk by chunk: little memory, early results.", uz: "Stream’lar maʼlumotni boʻlakma-boʻlak qayta ishlaydi: kam xotira, tez natija.", ru: "Потоки обрабатывают данные по кускам: мало памяти, ранний результат." },
      { en: "Use pipeline to connect streams; a Transform changes data on the way.", uz: "Stream’larni ulash uchun pipeline’dan foydalaning; Transform maʼlumotni yoʻlda oʻzgartiradi.", ru: "Соединяйте потоки через pipeline; Transform меняет данные по пути." },
    ],
  },
  {
    number: 71,
    title: { en: "The HTTP Module", uz: "HTTP moduli", ru: "Модуль HTTP" },
    summary: {
      en: "How HTTP works: requests, responses, methods, status codes and headers, and the first server with node:http.",
      uz: "HTTP qanday ishlaydi: soʻrovlar, javoblar, metodlar, status kodlari va headerlar hamda node:http bilan birinchi server.",
      ru: "Как устроен HTTP: запросы, ответы, методы, коды состояния и заголовки, и первый сервер на node:http.",
    },
    objectives: [
      { en: "Describe an HTTP request and response: method, URL, status, headers, body.", uz: "HTTP soʻrov va javobini tavsiflash: metod, URL, status, headerlar, body.", ru: "Описывать HTTP-запрос и ответ: метод, URL, статус, заголовки, тело." },
      { en: "Create a server with http.createServer and answer with text and JSON.", uz: "http.createServer bilan server yaratish va matn hamda JSON bilan javob berish.", ru: "Создавать сервер через http.createServer и отвечать текстом и JSON." },
      { en: "Choose the right status code and Content-Type.", uz: "Toʻgʻri status kodi va Content-Type’ni tanlash.", ru: "Выбирать правильный код состояния и Content-Type." },
    ],
    sections: [
      {
        heading: { en: "Requests and responses", uz: "Soʻrov va javoblar", ru: "Запросы и ответы" },
        body: {
          en: "HTTP is the language browsers and servers speak. The client sends a request, the server sends back exactly one response.\nA request has a method, a URL (path and query: /api/products?page=2), headers and sometimes a body.\n- GET reads, POST creates, PUT and PATCH change, DELETE removes.\nA response has a status code, headers and a body.\n- 2xx success: 200 OK, 201 Created, 204 No Content;\n- 3xx redirect: 301, 302; 4xx the client's mistake: 400 Bad Request, 401, 403, 404 Not Found;\n- 5xx the server's fault: 500 Internal Server Error.\nThe Content-Type header says what the body is: text/plain, text/html, application/json.",
          uz: "HTTP — brauzerlar va serverlar gaplashadigan til. Mijoz (client) soʻrov yuboradi, server esa aynan bitta javob qaytaradi.\nSoʻrovda metod, URL (yoʻl va query: /api/products?page=2), headerlar va baʼzan body boʻladi.\n- GET oʻqiydi, POST yaratadi, PUT va PATCH oʻzgartiradi, DELETE oʻchiradi.\nJavobda status kodi, headerlar va body boʻladi.\n- 2xx muvaffaqiyat: 200 OK, 201 Created, 204 No Content;\n- 3xx yoʻnaltirish: 301, 302; 4xx mijoz xatosi: 400 Bad Request, 401, 403, 404 Not Found;\n- 5xx server aybi: 500 Internal Server Error.\nContent-Type headeri body nima ekanini aytadi: text/plain, text/html, application/json.",
          ru: "HTTP — язык, на котором говорят браузеры и серверы. Клиент отправляет запрос, сервер возвращает ровно один ответ.\nУ запроса есть метод, URL (путь и параметры: /api/products?page=2), заголовки и иногда тело.\n- GET читает, POST создаёт, PUT и PATCH изменяют, DELETE удаляет.\nУ ответа есть код состояния, заголовки и тело.\n- 2xx успех: 200 OK, 201 Created, 204 No Content;\n- 3xx перенаправление: 301, 302; 4xx ошибка клиента: 400 Bad Request, 401, 403, 404 Not Found;\n- 5xx вина сервера: 500 Internal Server Error.\nЗаголовок Content-Type говорит, что в теле: text/plain, text/html, application/json.",
        },
        code: `GET /api/products?page=2 HTTP/1.1
Host: localhost:3000
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json

[{"id":1,"name":"Laptop"}]`,
      },
      {
        heading: { en: "The first server", uz: "Birinchi server", ru: "Первый сервер" },
        body: {
          en: "http.createServer(handler) creates a server; the handler runs for every request with two objects:\n- req (IncomingMessage) — req.method, req.url, req.headers; the body arrives as a stream;\n- res (ServerResponse) — res.statusCode, res.setHeader(name, value) or res.writeHead(status, headers), res.write(chunk), and res.end(body), which finishes the response.\nserver.listen(3000, callback) starts listening on a port; open http://localhost:3000 in the browser or use curl. Forgetting res.end() leaves the browser waiting forever.",
          uz: "http.createServer(handler) server yaratadi; handler har bir soʻrov uchun ikki obyekt bilan ishlaydi:\n- req (IncomingMessage) — req.method, req.url, req.headers; body stream sifatida keladi;\n- res (ServerResponse) — res.statusCode, res.setHeader(nom, qiymat) yoki res.writeHead(status, headerlar), res.write(boʻlak) va javobni yakunlovchi res.end(body).\nserver.listen(3000, callback) portni tinglashni boshlaydi; brauzerda http://localhost:3000 ni oching yoki curl’dan foydalaning. res.end() ni unutsangiz, brauzer abadiy kutib qoladi.",
          ru: "http.createServer(handler) создаёт сервер; обработчик вызывается для каждого запроса с двумя объектами:\n- req (IncomingMessage) — req.method, req.url, req.headers; тело приходит потоком;\n- res (ServerResponse) — res.statusCode, res.setHeader(имя, значение) или res.writeHead(статус, заголовки), res.write(кусок) и res.end(тело), который завершает ответ.\nserver.listen(3000, callback) начинает слушать порт; откройте http://localhost:3000 в браузере или используйте curl. Если забыть res.end(), браузер будет ждать вечно.",
        },
        code: `const http = require("node:http");

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(\`You asked for \${req.method} \${req.url}\`);
});

server.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});`,
      },
      {
        heading: { en: "Sending JSON", uz: "JSON yuborish", ru: "Отправка JSON" },
        body: {
          en: "An API answers with JSON: set Content-Type to application/json and send JSON.stringify(data). The client turns it back into an object with JSON.parse or response.json().\nSend the right status even for errors: a missing product is 404 with a JSON body such as { \"error\": \"Product not found\" }, not 200 with an error message inside.\nTest from the terminal with curl: curl -i http://localhost:3000/api/status shows the status line, the headers and the body.",
          uz: "API JSON bilan javob beradi: Content-Type’ni application/json qilib, JSON.stringify(data) ni yuboring. Mijoz uni JSON.parse yoki response.json() bilan yana obyektga aylantiradi.\nXatolarda ham toʻgʻri statusni yuboring: topilmagan mahsulot — bu ichida xato xabari boʻlgan 200 emas, { \"error\": \"Product not found\" } kabi JSON body bilan 404.\nTerminaldan curl bilan sinang: curl -i http://localhost:3000/api/status status qatori, headerlar va body’ni koʻrsatadi.",
          ru: "API отвечает в JSON: установите Content-Type application/json и отправьте JSON.stringify(data). Клиент превращает его обратно в объект через JSON.parse или response.json().\nОтправляйте правильный статус и при ошибках: отсутствующий товар — это 404 с JSON-телом вроде { \"error\": \"Product not found\" }, а не 200 с сообщением об ошибке внутри.\nПроверяйте из терминала через curl: curl -i http://localhost:3000/api/status покажет строку статуса, заголовки и тело.",
        },
        code: `const http = require("node:http");

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

http
  .createServer((req, res) => {
    if (req.method === "GET" && req.url === "/api/status") {
      return sendJson(res, 200, { status: "ok", uptime: process.uptime() });
    }
    sendJson(res, 404, { error: "Not found" });
  })
  .listen(3000);`,
      },
    ],
    examples: [
      {
        title: { en: "Testing with curl", uz: "curl bilan sinash", ru: "Проверка через curl" },
        body: { en: "What the server above answers.", uz: "Yuqoridagi server nima javob berishi.", ru: "Что отвечает сервер выше." },
        code: `$ curl -i http://localhost:3000/api/status
HTTP/1.1 200 OK
Content-Type: application/json

{"status":"ok","uptime":12.5}

$ curl -i http://localhost:3000/nothing
HTTP/1.1 404 Not Found
Content-Type: application/json

{"error":"Not found"}`,
      },
    ],
    recap: [
      { en: "A request has a method and URL; a response has a status, headers and a body.", uz: "Soʻrovda metod va URL; javobda status, headerlar va body boʻladi.", ru: "У запроса — метод и URL; у ответа — статус, заголовки и тело." },
      { en: "createServer((req, res) => …) and listen(port) make a server; res.end finishes each answer.", uz: "createServer((req, res) => …) va listen(port) server yaratadi; res.end har bir javobni yakunlaydi.", ru: "createServer((req, res) => …) и listen(port) создают сервер; res.end завершает каждый ответ." },
      { en: "JSON needs Content-Type: application/json and JSON.stringify; errors need 4xx/5xx codes.", uz: "JSON uchun Content-Type: application/json va JSON.stringify kerak; xatolar uchun 4xx/5xx kodlar.", ru: "Для JSON нужны Content-Type: application/json и JSON.stringify; для ошибок — коды 4xx/5xx." },
    ],
  },
  {
    number: 72,
    title: { en: "A Node.js Web Server", uz: "Node.js veb-server", ru: "Веб-сервер на Node.js" },
    summary: {
      en: "Routing by method and path, query strings, reading a JSON body, validation, and a small REST API with pages.",
      uz: "Metod va yoʻl boʻyicha routing, query satrlari, JSON body’ni oʻqish, validatsiya hamda sahifali kichik REST API.",
      ru: "Маршрутизация по методу и пути, строка запроса, чтение JSON-тела, валидация и небольшой REST API со страницами.",
    },
    objectives: [
      { en: "Route requests by method and path and parse the query with URL.", uz: "Soʻrovlarni metod va yoʻl boʻyicha yoʻnaltirish hamda query’ni URL bilan ajratish.", ru: "Маршрутизировать запросы по методу и пути и разбирать query через URL." },
      { en: "Read a JSON body from the request stream and validate it.", uz: "Soʻrov stream’idan JSON body’ni oʻqish va uni tekshirish.", ru: "Читать JSON-тело из потока запроса и проверять его." },
      { en: "Build a small REST API: list, get one, create, with correct status codes.", uz: "Kichik REST API qurish: roʻyxat, bittasini olish, yaratish — toʻgʻri status kodlari bilan.", ru: "Строить небольшой REST API: список, один элемент, создание — с правильными кодами." },
    ],
    sections: [
      {
        heading: { en: "Routing", uz: "Routing (marshrutlash)", ru: "Маршрутизация" },
        body: {
          en: "A real server answers differently for each address. Parse the URL once with new URL(req.url, \"http://localhost\"): url.pathname is the path, url.searchParams.get(\"q\") reads the query.\nThen decide by method and pathname. Keep each route in its own function and put the 404 at the end. return after answering, so the code does not go on and answer twice (that throws \"write after end\" or ERR_HTTP_HEADERS_SENT).\nFor dynamic paths such as /api/products/7, match with a regular expression or split the path: pathname.split(\"/\") → [\"\", \"api\", \"products\", \"7\"].",
          uz: "Haqiqiy server har bir manzil uchun turlicha javob beradi. URL’ni bir marta new URL(req.url, \"http://localhost\") bilan ajrating: url.pathname — yoʻl, url.searchParams.get(\"q\") query’ni oʻqiydi.\nKeyin metod va pathname boʻyicha qaror qiling. Har bir marshrutni alohida funksiyada saqlang va 404’ni oxiriga qoʻying. Javob bergandan keyin return qiling, aks holda kod davom etib, ikki marta javob beradi (bu \"write after end\" yoki ERR_HTTP_HEADERS_SENT xatosini beradi).\n/api/products/7 kabi dinamik yoʻllar uchun regular expression bilan solishtiring yoki yoʻlni boʻling: pathname.split(\"/\") → [\"\", \"api\", \"products\", \"7\"].",
          ru: "Настоящий сервер отвечает по-разному на каждый адрес. Разберите URL один раз через new URL(req.url, \"http://localhost\"): url.pathname — путь, url.searchParams.get(\"q\") читает параметр.\nЗатем решайте по методу и pathname. Держите каждый маршрут в своей функции, а 404 — в конце. Делайте return после ответа, иначе код пойдёт дальше и ответит дважды (это даёт ошибку \"write after end\" или ERR_HTTP_HEADERS_SENT).\nДля динамических путей вроде /api/products/7 используйте регулярное выражение или разбейте путь: pathname.split(\"/\") → [\"\", \"api\", \"products\", \"7\"].",
        },
        code: `const http = require("node:http");

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return res.end("<h1>Home</h1>");
  }
  if (req.method === "GET" && url.pathname === "/search") {
    const q = url.searchParams.get("q") ?? "";
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end(\`You searched for: \${q}\`);
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Page not found");
});

server.listen(3000);`,
      },
      {
        heading: { en: "Reading a request body", uz: "Soʻrov body’sini oʻqish", ru: "Чтение тела запроса" },
        body: {
          en: "req is a Readable stream: the body arrives in chunks. Collect them, join them on \"end\", then JSON.parse. Wrap it in a function that returns a Promise, so routes can await it.\nNever trust the body: it may be empty, not JSON, or have wrong fields.\n- Invalid JSON → 400 { \"error\": \"Invalid JSON\" };\n- missing or wrong fields → 400 with a message that says what is wrong;\n- success of POST → 201 Created with the new object;\n- limit the size (for example 1 MB) so nobody can fill your memory.",
          uz: "req — Readable stream: body boʻlaklarda keladi. Ularni yigʻing, \"end\" hodisasida birlashtiring, keyin JSON.parse qiling. Buni Promise qaytaradigan funksiyaga oʻrang, shunda marshrutlar uni await qila oladi.\nBody’ga hech qachon ishonmang: u boʻsh, JSON boʻlmagan yoki maydonlari notoʻgʻri boʻlishi mumkin.\n- Notoʻgʻri JSON → 400 { \"error\": \"Invalid JSON\" };\n- yetishmayotgan yoki notoʻgʻri maydonlar → nima notoʻgʻriligini aytadigan xabar bilan 400;\n- POST muvaffaqiyatli → yangi obyekt bilan 201 Created;\n- hajmni cheklang (masalan, 1 MB), shunda hech kim xotirangizni toʻldira olmaydi.",
          ru: "req — Readable-поток: тело приходит кусками. Соберите их, склейте по событию \"end\", затем JSON.parse. Оберните это в функцию, возвращающую Promise, чтобы маршруты могли делать await.\nНикогда не доверяйте телу: оно может быть пустым, не JSON или с неправильными полями.\n- Неверный JSON → 400 { \"error\": \"Invalid JSON\" };\n- нет полей или они неверные → 400 с сообщением, что не так;\n- успешный POST → 201 Created с новым объектом;\n- ограничьте размер (например, 1 МБ), чтобы никто не забил вашу память.",
        },
        code: `function readJson(req, limit = 1_000_000) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > limit) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try {
        resolve(body === "" ? {} : JSON.parse(body));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}`,
      },
      {
        heading: { en: "A small REST API", uz: "Kichik REST API", ru: "Небольшой REST API" },
        body: {
          en: "REST organises an API around resources: /api/products is the collection, /api/products/7 one item.\n- GET /api/products → 200 and the list;\n- GET /api/products/7 → 200 and the item, or 404;\n- POST /api/products with a JSON body → 201 and the created item, or 400.\nKeep the data in an array for now (it is lost on restart); the next months replace it with a database and the routing with Express, which does the same work with less code.\nAn async handler must catch its own errors and answer 500, otherwise the request hangs.",
          uz: "REST API’ni resurslar atrofida tashkil qiladi: /api/products — toʻplam, /api/products/7 — bitta element.\n- GET /api/products → 200 va roʻyxat;\n- GET /api/products/7 → 200 va element yoki 404;\n- JSON body bilan POST /api/products → 201 va yaratilgan element yoki 400.\nHozircha maʼlumotni massivda saqlang (qayta ishga tushirganda yoʻqoladi); keyingi oylarda uning oʻrnini maʼlumotlar bazasi, routing’ni esa xuddi shu ishni kamroq kod bilan bajaradigan Express egallaydi.\nAsync handler oʻz xatolarini ushlab, 500 bilan javob berishi kerak, aks holda soʻrov osilib qoladi.",
          ru: "REST строит API вокруг ресурсов: /api/products — коллекция, /api/products/7 — один элемент.\n- GET /api/products → 200 и список;\n- GET /api/products/7 → 200 и элемент или 404;\n- POST /api/products с JSON-телом → 201 и созданный элемент или 400.\nПока храните данные в массиве (при перезапуске они теряются); в следующие месяцы его заменит база данных, а маршрутизацию — Express, который делает то же меньшим кодом.\nАсинхронный обработчик должен ловить свои ошибки и отвечать 500, иначе запрос зависнет.",
        },
        code: `const products = [{ id: 1, name: "Laptop", price: 900 }];

async function createProduct(req, res) {
  let data;
  try {
    data = await readJson(req);
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }
  if (typeof data.name !== "string" || data.name.trim() === "" || !(data.price > 0)) {
    return sendJson(res, 400, { error: "name and a positive price are required" });
  }
  const product = { id: products.length + 1, name: data.name.trim(), price: data.price };
  products.push(product);
  sendJson(res, 201, product);
}`,
      },
    ],
    examples: [
      {
        title: { en: "Calling the API", uz: "API’ni chaqirish", ru: "Вызов API" },
        body: { en: "curl sends a POST with a JSON body.", uz: "curl JSON body bilan POST yuboradi.", ru: "curl отправляет POST с JSON-телом." },
        code: `$ curl -X POST http://localhost:3000/api/products \\
    -H "Content-Type: application/json" \\
    -d '{"name":"Mouse","price":25}'
{"id":2,"name":"Mouse","price":25}

$ curl http://localhost:3000/api/products/9
{"error":"Product not found"}`,
      },
    ],
    recap: [
      { en: "Parse new URL(req.url, base) once; route by method and pathname; 404 last.", uz: "new URL(req.url, base) ni bir marta ajrating; metod va pathname boʻyicha yoʻnaltiring; 404 oxirida.", ru: "Разбирайте new URL(req.url, base) один раз; маршрутизируйте по методу и pathname; 404 в конце." },
      { en: "return after every answer: a response can be sent only once.", uz: "Har bir javobdan keyin return: javobni faqat bir marta yuborish mumkin.", ru: "return после каждого ответа: ответ можно отправить только один раз." },
      { en: "Read the body as a stream, JSON.parse it in try/catch, validate, answer 201 or 400.", uz: "Body’ni stream sifatida oʻqing, try/catch ichida JSON.parse qiling, tekshiring, 201 yoki 400 bilan javob bering.", ru: "Читайте тело как поток, JSON.parse в try/catch, проверяйте, отвечайте 201 или 400." },
    ],
  },
  {
    number: 73,
    title: { en: "Project: CLI File Manager", uz: "Loyiha: CLI fayl menejeri", ru: "Проект: CLI-файловый менеджер" },
    summary: {
      en: "The month's final project: a command-line file manager built from process.argv, fs, path and clear error handling.",
      uz: "Oyning yakuniy loyihasi: process.argv, fs, path va aniq xatolarni qayta ishlashdan qurilgan buyruqlar satri fayl menejeri.",
      ru: "Итоговый проект месяца: файловый менеджер командной строки на process.argv, fs, path и понятной обработке ошибок.",
    },
    objectives: [
      { en: "Plan a CLI: commands, arguments, outputs and exit codes.", uz: "CLI’ni rejalashtirish: buyruqlar, argumentlar, natijalar va exit code’lar.", ru: "Планировать CLI: команды, аргументы, вывод и коды выхода." },
      { en: "Combine process.argv, fs, path and error codes in one program.", uz: "process.argv, fs, path va xato kodlarini bitta dasturda birlashtirish.", ru: "Объединять process.argv, fs, path и коды ошибок в одной программе." },
      { en: "Keep a tool safe: stay inside its folder and never crash on bad input.", uz: "Vositani xavfsiz saqlash: oʻz papkasidan chiqmaslik va notoʻgʻri kiritishda qulamaslik.", ru: "Делать инструмент безопасным: не выходить за свою папку и не падать на плохом вводе." },
    ],
    sections: [
      {
        heading: { en: "The plan", uz: "Reja", ru: "План" },
        body: {
          en: "Before code, write down what the tool does. Our file manager works inside the folder it is started in:\n- node index.js list [folder] — lists files and folders, folders marked with a /;\n- create <file> [text] — creates a file (refuses to overwrite);\n- read <file> — prints the content; append <file> <text> — adds a line;\n- rename <old> <new>, delete <file>, mkdir <folder>;\n- info <file> — size and type;\n- anything else — a usage text and exit code 1.\nEvery command prints one clear line on success and one clear error otherwise.",
          uz: "Kod yozishdan oldin vosita nima qilishini yozib chiqing. Bizning fayl menejerimiz ishga tushirilgan papkasi ichida ishlaydi:\n- node index.js list [papka] — fayl va papkalar roʻyxati, papkalar / bilan belgilanadi;\n- create <fayl> [matn] — fayl yaratadi (ustidan yozishni rad etadi);\n- read <fayl> — mazmunini chiqaradi; append <fayl> <matn> — qator qoʻshadi;\n- rename <eski> <yangi>, delete <fayl>, mkdir <papka>;\n- info <fayl> — hajmi va turi;\n- boshqa har qanday buyruq — foydalanish matni va exit code 1.\nHar bir buyruq muvaffaqiyatda bitta aniq qator, aks holda bitta aniq xato chiqaradi.",
          ru: "Прежде чем писать код, запишите, что делает инструмент. Наш файловый менеджер работает внутри папки, в которой его запустили:\n- node index.js list [папка] — список файлов и папок, папки помечены /;\n- create <файл> [текст] — создаёт файл (не перезаписывает существующий);\n- read <файл> — печатает содержимое; append <файл> <текст> — добавляет строку;\n- rename <старое> <новое>, delete <файл>, mkdir <папка>;\n- info <файл> — размер и тип;\n- всё остальное — текст использования и код выхода 1.\nКаждая команда при успехе печатает одну понятную строку, иначе — одну понятную ошибку.",
        },
      },
      {
        heading: { en: "Structure: one function per command", uz: "Tuzilma: har bir buyruq uchun bitta funksiya", ru: "Структура: по функции на команду" },
        body: {
          en: "Map command names to functions in an object. The main part only reads argv, finds the function and handles errors; each command stays small and easy to test.\nTurn known fs errors into friendly messages: ENOENT → \"Not found: notes.txt\", EEXIST → \"Already exists: notes.txt\". Unknown errors are printed with their message. Errors go to stderr (console.error) and set the exit code to 1.",
          uz: "Buyruq nomlarini obyektda funksiyalarga bogʻlang. Asosiy qism faqat argv’ni oʻqiydi, funksiyani topadi va xatolarni qayta ishlaydi; har bir buyruq kichik va test qilish oson boʻlib qoladi.\nMaʼlum fs xatolarini tushunarli xabarlarga aylantiring: ENOENT → \"Not found: notes.txt\", EEXIST → \"Already exists: notes.txt\". Nomaʼlum xatolar oʻz xabari bilan chiqariladi. Xatolar stderr’ga (console.error) boradi va exit code’ni 1 qiladi.",
          ru: "Свяжите имена команд с функциями в объекте. Главная часть только читает argv, находит функцию и обрабатывает ошибки; каждая команда остаётся маленькой и легко тестируется.\nПревращайте известные ошибки fs в понятные сообщения: ENOENT → \"Not found: notes.txt\", EEXIST → \"Already exists: notes.txt\". Неизвестные ошибки печатаются с их сообщением. Ошибки идут в stderr (console.error) и ставят код выхода 1.",
        },
        code: `const fs = require("node:fs");
const path = require("node:path");

const commands = {
  list(folder = ".") {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      console.log(entry.isDirectory() ? entry.name + "/" : entry.name);
    }
  },
  read(file) {
    console.log(fs.readFileSync(file, "utf8"));
  },
};

const [command, ...args] = process.argv.slice(2);
if (!(command in commands)) {
  console.error("Usage: node index.js <list|read> [args]");
  process.exit(1);
}
try {
  commands[command](...args);
} catch (err) {
  console.error(err.code === "ENOENT" ? \`Not found: \${args[0]}\` : err.message);
  process.exitCode = 1;
}`,
      },
      {
        heading: { en: "Safety: stay inside the folder", uz: "Xavfsizlik: papka ichida qolish", ru: "Безопасность: оставаться внутри папки" },
        body: {
          en: "A user (or an attacker) can pass ../../etc/passwd as a file name. That is path traversal, one of the most common security bugs in servers and tools.\nResolve every path against the base folder and refuse it when the result is outside:\n- const target = path.resolve(base, userPath);\n- allowed when target === base or target.startsWith(base + path.sep).\nThe same check protects web servers that serve files, upload folders and backups.",
          uz: "Foydalanuvchi (yoki hujumchi) fayl nomi sifatida ../../etc/passwd ni berishi mumkin. Bu path traversal — serverlar va vositalardagi eng keng tarqalgan xavfsizlik xatolaridan biri.\nHar bir yoʻlni asosiy papkaga nisbatan resolve qiling va natija tashqarida boʻlsa, rad eting:\n- const target = path.resolve(base, userPath);\n- target === base yoki target.startsWith(base + path.sep) boʻlsa ruxsat beriladi.\nXuddi shu tekshiruv fayl tarqatuvchi veb-serverlarni, yuklash papkalari va zaxira nusxalarni himoya qiladi.",
          ru: "Пользователь (или злоумышленник) может передать ../../etc/passwd как имя файла. Это path traversal — одна из самых частых уязвимостей серверов и инструментов.\nРазрешайте каждый путь относительно базовой папки и отказывайте, если результат снаружи:\n- const target = path.resolve(base, userPath);\n- разрешено, если target === base или target.startsWith(base + path.sep).\nТа же проверка защищает веб-серверы, раздающие файлы, папки загрузок и резервные копии.",
        },
        code: `const path = require("node:path");
const BASE = process.cwd();

function safePath(userPath) {
  const target = path.resolve(BASE, userPath);
  if (target !== BASE && !target.startsWith(BASE + path.sep)) {
    throw new Error(\`Access denied: \${userPath}\`);
  }
  return target;
}

console.log(safePath("notes/today.txt")); // /app/notes/today.txt
safePath("../../etc/passwd");             // Error: Access denied`,
      },
    ],
    examples: [
      {
        title: { en: "A session with the finished tool", uz: "Tayyor vosita bilan ishlash", ru: "Работа с готовым инструментом" },
        body: { en: "What the project must do, command by command.", uz: "Loyiha buyruqma-buyruq nima qilishi kerak.", ru: "Что должен делать проект, команда за командой." },
        code: `$ node index.js mkdir notes
Created folder notes
$ node index.js create notes/todo.txt "Buy milk"
Created notes/todo.txt
$ node index.js append notes/todo.txt "Learn streams"
Appended to notes/todo.txt
$ node index.js read notes/todo.txt
Buy milk
Learn streams
$ node index.js list notes
todo.txt
$ node index.js delete notes/todo.txt
Deleted notes/todo.txt
$ node index.js read nothing.txt
Not found: nothing.txt`,
      },
    ],
    recap: [
      { en: "Plan commands, outputs and exit codes before writing code.", uz: "Kod yozishdan oldin buyruqlar, natijalar va exit code’larni rejalashtiring.", ru: "Планируйте команды, вывод и коды выхода до написания кода." },
      { en: "One function per command; one place that handles errors.", uz: "Har bir buyruq uchun bitta funksiya; xatolarni qayta ishlaydigan bitta joy.", ru: "Одна функция на команду; одно место для обработки ошибок." },
      { en: "Resolve user paths against the base folder and refuse anything outside it.", uz: "Foydalanuvchi yoʻllarini asosiy papkaga nisbatan resolve qiling va undan tashqaridagi hamma narsani rad eting.", ru: "Разрешайте пользовательские пути относительно базовой папки и отклоняйте всё, что снаружи." },
    ],
  },
];
