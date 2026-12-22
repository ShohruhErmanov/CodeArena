import { argv, c, hidden, q, type BackendChallengeSource } from "./types.js";

/** Shell commands of the file manager cases: files are prepared with fs before index.js runs. */
const prepare = (files: Record<string, string>, dirs: string[] = []): string =>
  `const fs = require("fs"); ${dirs.map((d) => `fs.mkdirSync(${JSON.stringify(d)}, { recursive: true });`).join(" ")} ${Object.entries(files)
    .map(([name, text]) => `fs.writeFileSync(${JSON.stringify(name)}, ${JSON.stringify(text)});`)
    .join(" ")}`;
const cli = (args: string[], files: Record<string, string> = {}, dirs: string[] = []): string => `${prepare(files, dirs)} ${argv(...args)}`;
const RESULT = "return [t.output(), t.errors(), t.exitCode()];";

/** Challenges of lessons 70–73. */
export const BACKEND_CHALLENGES_3: BackendChallengeSource[] = [
  // ─── 70. Buffers and streams ───
  {
    code: "node-streams-quiz",
    lesson: 70,
    kind: "QUIZ",
    title: { en: "Bytes and streams", uz: "Baytlar va stream’lar", ru: "Байты и потоки" },
    description: { en: "Buffer sizes, chunk sizes and kinds of streams.", uz: "Buffer hajmlari, boʻlak hajmlari va stream turlari.", ru: "Размеры буферов, размеры кусков и виды потоков." },
    learningObjective: { en: "Count bytes correctly and choose the right kind of stream.", uz: "Baytlarni toʻgʻri sanash va toʻgʻri stream turini tanlash.", ru: "Правильно считать байты и выбирать нужный вид потока." },
    instructions: { en: "Answer every question.", uz: "Har bir savolga javob bering.", ru: "Ответьте на все вопросы." },
    difficulty: "EASY",
    estimatedMinutes: 8,
    checks: [
      q.answer(
        "bytes",
        { en: "What does this print? Write both numbers separated by a space.", uz: "Bu nimani chiqaradi? Ikkala sonni boʻsh joy bilan ajratib yozing.", ru: "Что это выведет? Напишите оба числа через пробел." },
        ["1[ ,]+2"],
        { en: "\"я\" is one character but two bytes in UTF-8: 1 2.", uz: "\"я\" bitta belgi, lekin UTF-8’da ikki bayt: 1 2.", ru: "\"я\" — один символ, но два байта в UTF-8: 1 2." },
        { code: 'console.log("я".length, Buffer.byteLength("я"));', placeholder: "0 0" },
      ),
      q.answer("base64", { en: "What does this print?", uz: "Bu nimani chiqaradi?", ru: "Что это выведет?" }, ["Hi!"], { en: "SGkh is base64 for the bytes of Hi!.", uz: "SGkh — Hi! baytlarining base64 koʻrinishi.", ru: "SGkh — это base64 для байтов Hi!." }, { code: 'console.log(Buffer.from("SGkh", "base64").toString("utf8"));' }),
      q.choice(
        "chunk",
        { en: "How big are the chunks of fs.createReadStream by default?", uz: "fs.createReadStream boʻlaklari standart boʻyicha qancha?", ru: "Какого размера по умолчанию куски fs.createReadStream?" },
        ["1 KB", "64 KB", "1 MB", { en: "The whole file", uz: "Butun fayl", ru: "Весь файл" }],
        1,
        { en: "The default highWaterMark of file streams is 64 KB.", uz: "Fayl stream’larining standart highWaterMark qiymati — 64 KB.", ru: "highWaterMark файловых потоков по умолчанию — 64 КБ." },
      ),
      q.choice("transform", { en: "Which kind of stream changes data while it passes through?", uz: "Qaysi stream turi maʼlumotni oʻtayotganda oʻzgartiradi?", ru: "Какой вид потока меняет данные на ходу?" }, ["Readable", "Writable", "Transform", "Buffer"], 2, { en: "A Transform is both readable and writable and changes each chunk.", uz: "Transform ham oʻqiladigan, ham yoziladigan boʻlib, har bir boʻlakni oʻzgartiradi.", ru: "Transform одновременно читаемый и записываемый и меняет каждый кусок." }),
      q.choice(
        "pipeline",
        { en: "Why use pipeline instead of a.pipe(b).pipe(c)?", uz: "Nega a.pipe(b).pipe(c) oʻrniga pipeline ishlatiladi?", ru: "Зачем pipeline вместо a.pipe(b).pipe(c)?" },
        [
          { en: "It is always faster", uz: "U har doim tezroq", ru: "Он всегда быстрее" },
          { en: "It forwards errors from every stream and closes them all", uz: "U har bir stream xatosini uzatadi va hammasini yopadi", ru: "Он передаёт ошибки любого потока и закрывает все" },
          { en: "It works without streams", uz: "U stream’larsiz ishlaydi", ru: "Он работает без потоков" },
          { en: "pipe does not exist any more", uz: "pipe endi mavjud emas", ru: "pipe больше не существует" },
        ],
        1,
        { en: "pipe does not forward errors; pipeline rejects on any error and cleans up every stream.", uz: "pipe xatolarni uzatmaydi; pipeline har qanday xatoda reject boʻladi va hamma stream’larni tozalaydi.", ru: "pipe не передаёт ошибки; pipeline отклоняется при любой ошибке и закрывает все потоки." },
      ),
    ],
  },
  {
    code: "node-buffer-tools",
    lesson: 70,
    kind: "CODE",
    title: { en: "Encoding helpers", uz: "Kodlash yordamchilari", ru: "Помощники кодирования" },
    description: { en: "Convert text to base64 and hex and count its bytes.", uz: "Matnni base64 va hex’ga oʻgiring va uning baytlarini sanang.", ru: "Переводите текст в base64 и hex и считайте его байты." },
    learningObjective: { en: "Create Buffers from text and read them in different encodings.", uz: "Matndan Buffer yaratish va ularni turli kodlashlarda oʻqish.", ru: "Создавать Buffer из текста и читать его в разных кодировках." },
    instructions: {
      en: "Write four functions with Buffer.\n- toBase64(text) and fromBase64(encoded): \"Salom\" ↔ \"U2Fsb20=\".\n- toHex(text): \"Hi\" → \"4869\".\n- byteCount(text): the number of UTF-8 bytes, which is not always text.length: byteCount(\"Привет\") is 12.",
      uz: "Buffer bilan toʻrtta funksiya yozing.\n- toBase64(text) va fromBase64(encoded): \"Salom\" ↔ \"U2Fsb20=\".\n- toHex(text): \"Hi\" → \"4869\".\n- byteCount(text): UTF-8 baytlari soni, u har doim ham text.length emas: byteCount(\"Привет\") — 12.",
      ru: "Напишите четыре функции с Buffer.\n- toBase64(text) и fromBase64(encoded): \"Salom\" ↔ \"U2Fsb20=\".\n- toHex(text): \"Hi\" → \"4869\".\n- byteCount(text): число байтов UTF-8, которое не всегда равно text.length: byteCount(\"Привет\") — 12.",
    },
    difficulty: "EASY",
    estimatedMinutes: 12,
    starterJs: "function toBase64(text) {}\n\nfunction fromBase64(encoded) {}\n\nfunction toHex(text) {}\n\nfunction byteCount(text) {}\n",
    checks: [
      c.run(
        "base64",
        { en: "toBase64 and fromBase64 convert both ways", uz: "toBase64 va fromBase64 ikki tomonga oʻgiradi", ru: "toBase64 и fromBase64 переводят в обе стороны" },
        { en: 'Buffer.from(text).toString("base64") and Buffer.from(encoded, "base64").toString("utf8").', uz: 'Buffer.from(text).toString("base64") va Buffer.from(encoded, "base64").toString("utf8").', ru: 'Buffer.from(text).toString("base64") и Buffer.from(encoded, "base64").toString("utf8").' },
        hidden('return [toBase64("Salom"), fromBase64("U2Fsb20="), fromBase64(toBase64("Oʻzbekiston 2026"))];', ["U2Fsb20=", "Salom", "Oʻzbekiston 2026"]),
      ),
      c.run("hex", { en: "toHex returns the bytes in hex", uz: "toHex baytlarni hex’da qaytaradi", ru: "toHex возвращает байты в hex" }, { en: 'Buffer.from(text).toString("hex").', uz: 'Buffer.from(text).toString("hex").', ru: 'Buffer.from(text).toString("hex").' }, hidden('return [toHex("Hi"), toHex("я")];', ["4869", "d18f"])),
      c.run("bytes", { en: "byteCount counts bytes, not letters", uz: "byteCount harflarni emas, baytlarni sanaydi", ru: "byteCount считает байты, а не буквы" }, { en: "Buffer.byteLength(text) (or Buffer.from(text).length).", uz: "Buffer.byteLength(text) (yoki Buffer.from(text).length).", ru: "Buffer.byteLength(text) (или Buffer.from(text).length)." }, hidden('return [byteCount("Salom"), byteCount("Привет"), byteCount("oʻ"), byteCount("")];', [5, 12, 3, 0])),
    ],
  },
  {
    code: "node-stream-files",
    lesson: 70,
    kind: "CODE",
    title: { en: "Streaming files", uz: "Fayllarni stream qilish", ru: "Потоковая обработка файлов" },
    description: { en: "Copy a file with progress and upper-case another with a Transform stream.", uz: "Faylni jarayonini koʻrsatib nusxalang va boshqasini Transform stream bilan katta harflarga oʻtkazing.", ru: "Скопируйте файл с подсчётом прогресса и переведите другой в верхний регистр Transform-потоком." },
    learningObjective: { en: "Process files chunk by chunk with createReadStream, a Transform and pipeline.", uz: "Fayllarni createReadStream, Transform va pipeline bilan boʻlakma-boʻlak qayta ishlash.", ru: "Обрабатывать файлы по кускам через createReadStream, Transform и pipeline." },
    instructions: {
      en: "Use streams, not readFile: the files may be large.\n- copyWithProgress(src, dest) copies src to dest and resolves with the number of bytes copied (count the length of every chunk).\n- upperCaseFile(src, dest) writes src in upper case to dest, through a Transform stream connected with pipeline from node:stream/promises. It resolves when dest is complete.\n- Both reject when src does not exist.",
      uz: "readFile emas, stream’lardan foydalaning: fayllar katta boʻlishi mumkin.\n- copyWithProgress(src, dest) src’ni dest’ga nusxalaydi va nusxalangan baytlar soni bilan resolve boʻladi (har bir boʻlak uzunligini sanang).\n- upperCaseFile(src, dest) src’ni katta harflarda dest’ga yozadi, node:stream/promises’dagi pipeline bilan ulangan Transform stream orqali. dest tayyor boʻlganda resolve boʻladi.\n- src mavjud boʻlmasa, ikkalasi ham reject boʻladi.",
      ru: "Используйте потоки, а не readFile: файлы могут быть большими.\n- copyWithProgress(src, dest) копирует src в dest и резолвится числом скопированных байтов (суммируйте длину каждого куска).\n- upperCaseFile(src, dest) записывает src в верхнем регистре в dest через Transform-поток, соединённый pipeline из node:stream/promises. Резолвится, когда dest готов.\n- Обе отклоняются, если src не существует.",
    },
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: 'const fs = require("node:fs");\nconst { Transform } = require("node:stream");\nconst { pipeline } = require("node:stream/promises");\n\nfunction copyWithProgress(src, dest) {}\n\nfunction upperCaseFile(src, dest) {}\n',
    checks: [
      c.run(
        "copy",
        { en: "copyWithProgress copies the file and reports its bytes", uz: "copyWithProgress faylni nusxalaydi va uning baytlarini bildiradi", ru: "copyWithProgress копирует файл и сообщает его байты" },
        { en: "Listen to \"data\" on the read stream to add chunk.length, pipe into fs.createWriteStream(dest), resolve on \"finish\".", uz: "Oʻqish stream’ida \"data\"ni tinglab chunk.length’ni qoʻshing, fs.createWriteStream(dest) ga pipe qiling, \"finish\"da resolve qiling.", ru: "Слушайте \"data\" у потока чтения и суммируйте chunk.length, направьте в fs.createWriteStream(dest), резолвитесь на \"finish\"." },
        hidden('const n = await copyWithProgress("/app/big.txt", "/app/copy.txt"); return [n, t.read("/app/copy.txt") === t.read("/app/big.txt")];', [200000, true], 'require("fs").writeFileSync("/app/big.txt", "x".repeat(200000));'),
      ),
      c.run(
        "upper",
        { en: "upperCaseFile writes the text in upper case", uz: "upperCaseFile matnni katta harflarda yozadi", ru: "upperCaseFile записывает текст в верхнем регистре" },
        { en: "new Transform({ transform(chunk, enc, cb) { cb(null, chunk.toString().toUpperCase()); } }) inside await pipeline(read, upper, write).", uz: "await pipeline(read, upper, write) ichida new Transform({ transform(chunk, enc, cb) { cb(null, chunk.toString().toUpperCase()); } }).", ru: "new Transform({ transform(chunk, enc, cb) { cb(null, chunk.toString().toUpperCase()); } }) внутри await pipeline(read, upper, write)." },
        hidden('await upperCaseFile("/app/quiet.txt", "/app/loud.txt"); return t.read("/app/loud.txt");', "HELLO, NODE.JS STREAMS!\nSECOND LINE", 'require("fs").writeFileSync("/app/quiet.txt", "Hello, Node.js streams!\\nsecond line");'),
      ),
      c.run(
        "missing",
        { en: "Both functions reject when the source is missing", uz: "Manba yoʻq boʻlsa, ikkala funksiya ham reject boʻladi", ru: "Обе функции отклоняются, если источника нет" },
        { en: "Reject on the read stream's \"error\" event; pipeline does it for you.", uz: "Oʻqish stream’ining \"error\" hodisasida reject qiling; pipeline buni oʻzi qiladi.", ru: "Отклоняйтесь на событии \"error\" потока чтения; pipeline делает это сам." },
        hidden('const codes = []; for (const fn of [copyWithProgress, upperCaseFile]) { try { await fn("/app/nope.txt", "/app/out.txt"); codes.push("ok"); } catch (e) { codes.push(e.code); } } return codes;', ["ENOENT", "ENOENT"]),
      ),
      c.source("streams", { en: "Uses createReadStream and pipeline, not readFile", uz: "readFile emas, createReadStream va pipeline ishlatiladi", ru: "Используются createReadStream и pipeline, а не readFile" }, { en: "Read with fs.createReadStream and connect the Transform with pipeline.", uz: "fs.createReadStream bilan oʻqing va Transform’ni pipeline bilan ulang.", ru: "Читайте через fs.createReadStream и подключайте Transform через pipeline." }, { uses: ["createReadStream\\(", "pipeline\\(", "new\\s+Transform\\("], avoids: ["readFile(Sync)?\\("] }),
    ],
  },

  // ─── 71. HTTP module ───
  {
    code: "node-http-quiz",
    lesson: 71,
    kind: "QUIZ",
    title: { en: "Speaking HTTP", uz: "HTTP tilida gaplashish", ru: "Говорим на HTTP" },
    description: { en: "Methods, status codes and headers.", uz: "Metodlar, status kodlari va headerlar.", ru: "Методы, коды состояния и заголовки." },
    learningObjective: { en: "Pick the right method, status code and Content-Type for an answer.", uz: "Javob uchun toʻgʻri metod, status kodi va Content-Type’ni tanlash.", ru: "Выбирать правильный метод, код состояния и Content-Type для ответа." },
    instructions: { en: "Answer every question.", uz: "Har bir savolga javob bering.", ru: "Ответьте на все вопросы." },
    difficulty: "EASY",
    estimatedMinutes: 8,
    checks: [
      q.choice("created", { en: "A POST request created a new product. Which status code fits?", uz: "POST soʻrovi yangi mahsulot yaratdi. Qaysi status kodi mos?", ru: "POST-запрос создал новый товар. Какой код подходит?" }, ["200", "201", "204", "302"], 1, { en: "201 Created: something new exists now.", uz: "201 Created: endi yangi narsa mavjud.", ru: "201 Created: появилось что-то новое." }),
      q.choice("not-found", { en: "GET /api/products/999, and there is no such product. Which status?", uz: "GET /api/products/999, bunday mahsulot yoʻq. Qaysi status?", ru: "GET /api/products/999, а такого товара нет. Какой статус?" }, ["400", "401", "404", "500"], 2, { en: "404 Not Found: the address is valid, the resource is not there.", uz: "404 Not Found: manzil toʻgʻri, lekin resurs yoʻq.", ru: "404 Not Found: адрес правильный, а ресурса нет." }),
      q.answer("json-type", { en: "Which Content-Type value says that the body is JSON?", uz: "Qaysi Content-Type qiymati body JSON ekanini bildiradi?", ru: "Какое значение Content-Type говорит, что тело — JSON?" }, ["application/json(; ?charset=utf-8)?"], { en: "application/json.", uz: "application/json.", ru: "application/json." }),
      q.choice(
        "no-end",
        { en: "The handler never calls res.end(). What happens?", uz: "Handler hech qachon res.end() ni chaqirmaydi. Nima boʻladi?", ru: "Обработчик не вызывает res.end(). Что происходит?" },
        [
          { en: "The server crashes", uz: "Server qulaydi", ru: "Сервер падает" },
          { en: "The client waits until it gives up", uz: "Mijoz voz kechguncha kutadi", ru: "Клиент ждёт, пока не сдастся" },
          { en: "An empty 200 is sent", uz: "Boʻsh 200 yuboriladi", ru: "Отправляется пустой 200" },
          { en: "A 404 is sent", uz: "404 yuboriladi", ru: "Отправляется 404" },
        ],
        1,
        { en: "The response is never finished, so the browser keeps waiting for it.", uz: "Javob hech qachon yakunlanmaydi, shuning uchun brauzer uni kutishda davom etadi.", ru: "Ответ так и не завершается, поэтому браузер продолжает его ждать." },
      ),
      q.choice("method", { en: "Which method creates a new resource?", uz: "Qaysi metod yangi resurs yaratadi?", ru: "Какой метод создаёт новый ресурс?" }, ["GET", "POST", "DELETE", "HEAD"], 1, { en: "POST creates; GET reads; DELETE removes.", uz: "POST yaratadi; GET oʻqiydi; DELETE oʻchiradi.", ru: "POST создаёт; GET читает; DELETE удаляет." }),
    ],
  },
  {
    code: "node-hello-server",
    lesson: 71,
    kind: "CODE",
    title: { en: "Hello, server", uz: "Salom, server", ru: "Привет, сервер" },
    description: { en: "Your first HTTP server: one page of text, and a 404 for everything else.", uz: "Birinchi HTTP serveringiz: bitta matnli sahifa va qolgan hamma narsa uchun 404.", ru: "Ваш первый HTTP-сервер: одна текстовая страница и 404 для всего остального." },
    learningObjective: { en: "Create a server, set the status and Content-Type, and finish every response.", uz: "Server yaratish, status va Content-Type’ni belgilash hamda har bir javobni yakunlash.", ru: "Создавать сервер, задавать статус и Content-Type и завершать каждый ответ." },
    instructions: {
      en: "- Create a server with http.createServer and listen on port 3000. When it starts, print Server running at http://localhost:3000.\n- GET / answers 200 with Content-Type text/plain and the body Hello from Node.js server!\n- Any other path answers 404 with text/plain and the body Not found.\nThe checker sends the requests itself: there is no real network in the sandbox.",
      uz: "- http.createServer bilan server yarating va 3000-portni tinglang. U ishga tushganda Server running at http://localhost:3000 ni chiqaring.\n- GET / text/plain Content-Type va Hello from Node.js server! body bilan 200 javob beradi.\n- Boshqa har qanday yoʻl text/plain va Not found body bilan 404 javob beradi.\nSoʻrovlarni tekshiruvchining oʻzi yuboradi: sandboxda haqiqiy tarmoq yoʻq.",
      ru: "- Создайте сервер через http.createServer и слушайте порт 3000. При запуске выведите Server running at http://localhost:3000.\n- GET / отвечает 200 с Content-Type text/plain и телом Hello from Node.js server!\n- Любой другой путь отвечает 404 с text/plain и телом Not found.\nЗапросы отправляет сама проверяющая система: настоящей сети в песочнице нет.",
    },
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: 'const http = require("node:http");\n\n// Create the server here\n',
    checks: [
      c.run("listening", { en: "The server listens and prints its address", uz: "Server tinglaydi va manzilini chiqaradi", ru: "Сервер слушает порт и печатает адрес" }, { en: 'server.listen(3000, () => console.log("Server running at http://localhost:3000"));', uz: 'server.listen(3000, () => console.log("Server running at http://localhost:3000"));', ru: 'server.listen(3000, () => console.log("Server running at http://localhost:3000"));' }, hidden("return t.output();", ["Server running at http://localhost:3000"])),
      c.run(
        "home",
        { en: "GET / answers 200 with the greeting as text", uz: "GET / salomlashuv matni bilan 200 javob beradi", ru: "GET / отвечает 200 с приветствием текстом" },
        { en: 'res.writeHead(200, { "Content-Type": "text/plain" }); res.end("Hello from Node.js server!");', uz: 'res.writeHead(200, { "Content-Type": "text/plain" }); res.end("Hello from Node.js server!");', ru: 'res.writeHead(200, { "Content-Type": "text/plain" }); res.end("Hello from Node.js server!");' },
        hidden('const r = await t.get("/"); return [r.status, String(r.headers["content-type"]).split(";")[0], r.body];', [200, "text/plain", "Hello from Node.js server!"]),
      ),
      c.run(
        "not-found",
        { en: "Other paths answer 404 Not found", uz: "Boshqa yoʻllar 404 Not found javob beradi", ru: "Другие пути отвечают 404 Not found" },
        { en: "Check req.url; return after answering /, then answer 404.", uz: "req.url’ni tekshiring; / ga javob bergach return qiling, keyin 404 javob bering.", ru: "Проверьте req.url; после ответа на / сделайте return, затем ответьте 404." },
        hidden('const r = await t.get("/about"); const s = await t.request("POST", "/"); return [r.status, r.body, String(r.headers["content-type"]).split(";")[0], s.status];', [404, "Not found", "text/plain", 404]),
      ),
    ],
  },
  {
    code: "node-json-api",
    lesson: 71,
    kind: "CODE",
    title: { en: "A JSON API for courses", uz: "Kurslar uchun JSON API", ru: "JSON API для курсов" },
    description: { en: "Answer with JSON: a status, a list, one item and JSON errors.", uz: "JSON bilan javob bering: status, roʻyxat, bitta element va JSON xatolar.", ru: "Отвечайте JSON: статус, список, один элемент и ошибки в JSON." },
    learningObjective: { en: "Send JSON with the right Content-Type and status codes, including for errors.", uz: "JSON’ni toʻgʻri Content-Type va status kodlari bilan, jumladan xatolarda ham yuborish.", ru: "Отправлять JSON с правильным Content-Type и кодами, в том числе при ошибках." },
    instructions: {
      en: "The courses are given. Every answer has Content-Type application/json.\n- GET /api/status → 200 { \"status\": \"ok\" }\n- GET /api/courses → 200 and the array of courses\n- GET /api/courses/2 → 200 and the course with id 2; an unknown id → 404 { \"error\": \"Course not found\" }\n- anything else → 404 { \"error\": \"Not found\" }\nListen on port 3000.",
      uz: "Kurslar berilgan. Har bir javobda Content-Type application/json boʻladi.\n- GET /api/status → 200 { \"status\": \"ok\" }\n- GET /api/courses → 200 va kurslar massivi\n- GET /api/courses/2 → 200 va id’si 2 boʻlgan kurs; nomaʼlum id → 404 { \"error\": \"Course not found\" }\n- boshqa har qanday narsa → 404 { \"error\": \"Not found\" }\n3000-portni tinglang.",
      ru: "Курсы даны. У каждого ответа Content-Type application/json.\n- GET /api/status → 200 { \"status\": \"ok\" }\n- GET /api/courses → 200 и массив курсов\n- GET /api/courses/2 → 200 и курс с id 2; неизвестный id → 404 { \"error\": \"Course not found\" }\n- всё остальное → 404 { \"error\": \"Not found\" }\nСлушайте порт 3000.",
    },
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 25,
    starterJs: `const http = require("node:http");

const courses = [
  { id: 1, title: "HTML & CSS", lessons: 23 },
  { id: 2, title: "JavaScript", lessons: 18 },
  { id: 3, title: "Node.js", lessons: 12 },
];

function sendJson(res, status, data) {
  // Set the status and the JSON Content-Type, then send the data
}

const server = http.createServer((req, res) => {
  // Routes
});

server.listen(3000);
`,
    checks: [
      c.run(
        "status",
        { en: "GET /api/status answers JSON { status: \"ok\" }", uz: "GET /api/status JSON { status: \"ok\" } javob beradi", ru: "GET /api/status отвечает JSON { status: \"ok\" }" },
        { en: 'res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data));', uz: 'res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data));', ru: 'res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(data));' },
        hidden('const r = await t.get("/api/status"); return [r.status, String(r.headers["content-type"]).split(";")[0], JSON.parse(r.body)];', [200, "application/json", { status: "ok" }]),
      ),
      c.run(
        "list",
        { en: "GET /api/courses answers the whole list", uz: "GET /api/courses butun roʻyxatni qaytaradi", ru: "GET /api/courses отвечает всем списком" },
        { en: "sendJson(res, 200, courses).", uz: "sendJson(res, 200, courses).", ru: "sendJson(res, 200, courses)." },
        hidden('const r = await t.get("/api/courses"); return [r.status, JSON.parse(r.body).map((c) => c.id)];', [200, [1, 2, 3]]),
      ),
      c.run(
        "one",
        { en: "GET /api/courses/<id> answers one course or 404", uz: "GET /api/courses/<id> bitta kurs yoki 404 qaytaradi", ru: "GET /api/courses/<id> отвечает одним курсом или 404" },
        { en: "Take the id from the path, convert it with Number() and find the course.", uz: "id’ni yoʻldan oling, Number() bilan oʻgiring va kursni toping.", ru: "Возьмите id из пути, преобразуйте Number() и найдите курс." },
        hidden('const a = await t.get("/api/courses/2"); const b = await t.get("/api/courses/42"); return [a.status, JSON.parse(a.body), b.status, JSON.parse(b.body), String(b.headers["content-type"]).split(";")[0]];', [200, { id: 2, title: "JavaScript", lessons: 18 }, 404, { error: "Course not found" }, "application/json"]),
      ),
      c.run(
        "fallback",
        { en: "Unknown paths answer 404 { error: \"Not found\" }", uz: "Nomaʼlum yoʻllar 404 { error: \"Not found\" } javob beradi", ru: "Неизвестные пути отвечают 404 { error: \"Not found\" }" },
        { en: "End the handler with sendJson(res, 404, { error: \"Not found\" }) and return after every earlier answer.", uz: "Handler’ni sendJson(res, 404, { error: \"Not found\" }) bilan tugating va oldingi har bir javobdan keyin return qiling.", ru: "Завершите обработчик sendJson(res, 404, { error: \"Not found\" }) и делайте return после каждого предыдущего ответа." },
        hidden('const r = await t.get("/api/teachers"); return [r.status, JSON.parse(r.body)];', [404, { error: "Not found" }]),
      ),
    ],
  },

  // ─── 72. Web server ───
  {
    code: "node-server-quiz",
    lesson: 72,
    kind: "QUIZ",
    title: { en: "Routing and request bodies", uz: "Routing va soʻrov body’lari", ru: "Маршруты и тела запросов" },
    description: { en: "URLs, query strings, double answers and validation.", uz: "URL’lar, query satrlari, ikki marta javob berish va validatsiya.", ru: "URL, строки запроса, двойные ответы и валидация." },
    learningObjective: { en: "Read URLs correctly and choose safe answers to bad input.", uz: "URL’larni toʻgʻri oʻqish va notoʻgʻri kiritishga xavfsiz javob tanlash.", ru: "Правильно читать URL и выбирать безопасные ответы на плохой ввод." },
    instructions: { en: "Answer every question.", uz: "Har bir savolga javob bering.", ru: "Ответьте на все вопросы." },
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 8,
    checks: [
      q.answer("query", { en: "What does this return?", uz: "Bu nima qaytaradi?", ru: "Что это вернёт?" }, ["\"?2\"?"], { en: "searchParams.get returns the value as a string: \"2\".", uz: "searchParams.get qiymatni satr sifatida qaytaradi: \"2\".", ru: "searchParams.get возвращает значение строкой: \"2\"." }, { code: 'new URL("/search?q=node&page=2", "http://localhost").searchParams.get("page")' }),
      q.answer("pathname", { en: "And this?", uz: "Bu-chi?", ru: "А это?" }, ["/search"], { en: "pathname is the path without the query: /search.", uz: "pathname — query’siz yoʻl: /search.", ru: "pathname — путь без query: /search." }, { code: 'new URL("/search?q=node&page=2", "http://localhost").pathname' }),
      q.choice(
        "twice",
        { en: "A handler calls res.end() for a 404 and then, without return, res.writeHead(200). What happens?", uz: "Handler 404 uchun res.end() ni chaqiradi, keyin return’siz res.writeHead(200) ni. Nima boʻladi?", ru: "Обработчик вызывает res.end() для 404, а затем без return — res.writeHead(200). Что произойдёт?" },
        [
          { en: "The client gets 200", uz: "Mijoz 200 oladi", ru: "Клиент получит 200" },
          { en: "An ERR_HTTP_HEADERS_SENT error: headers cannot be set after they are sent", uz: "ERR_HTTP_HEADERS_SENT xatosi: headerlar yuborilgandan keyin ularni oʻrnatib boʻlmaydi", ru: "Ошибка ERR_HTTP_HEADERS_SENT: заголовки нельзя задать после отправки" },
          { en: "The client gets both answers", uz: "Mijoz ikkala javobni ham oladi", ru: "Клиент получит оба ответа" },
          { en: "Nothing", uz: "Hech narsa", ru: "Ничего" },
        ],
        1,
        { en: "A response is sent once. Always return after answering.", uz: "Javob bir marta yuboriladi. Javob bergach, har doim return qiling.", ru: "Ответ отправляется один раз. Всегда делайте return после ответа." },
      ),
      q.choice("invalid-json", { en: "The body of a POST is not valid JSON. Which status do you answer?", uz: "POST body’si toʻgʻri JSON emas. Qaysi status bilan javob berasiz?", ru: "Тело POST — невалидный JSON. Каким статусом ответить?" }, ["200", "201", "400", "500"], 2, { en: "400 Bad Request: the client sent something the server cannot use.", uz: "400 Bad Request: mijoz server foydalana olmaydigan narsa yubordi.", ru: "400 Bad Request: клиент прислал то, что сервер не может использовать." }),
      q.choice(
        "limit",
        { en: "Why limit the size of a request body?", uz: "Nega soʻrov body’si hajmini cheklash kerak?", ru: "Зачем ограничивать размер тела запроса?" },
        [
          { en: "JSON cannot be longer than 1 MB", uz: "JSON 1 MB’dan uzun boʻla olmaydi", ru: "JSON не может быть длиннее 1 МБ" },
          { en: "So nobody can fill the server's memory with a huge body", uz: "Hech kim ulkan body bilan server xotirasini toʻldira olmasligi uchun", ru: "Чтобы никто не забил память сервера огромным телом" },
          { en: "Browsers require it", uz: "Brauzerlar buni talab qiladi", ru: "Этого требуют браузеры" },
          { en: "It makes JSON.parse faster", uz: "Bu JSON.parse’ni tezlashtiradi", ru: "Это ускоряет JSON.parse" },
        ],
        1,
        { en: "Collecting an unlimited body is an easy way to crash a server: stop reading above a limit.", uz: "Cheksiz body’ni yigʻish — serverni qulatishning oson yoʻli: chegaradan oshganda oʻqishni toʻxtating.", ru: "Сбор тела без ограничений — простой способ уронить сервер: прекращайте чтение выше лимита." },
      ),
    ],
  },
  {
    code: "node-products-api",
    lesson: 72,
    kind: "PROJECT",
    title: { en: "A products REST API", uz: "Mahsulotlar REST API", ru: "REST API товаров" },
    description: { en: "List with a filter, get one, create with validation: a real small API.", uz: "Filtrli roʻyxat, bittasini olish, validatsiya bilan yaratish: haqiqiy kichik API.", ru: "Список с фильтром, один элемент, создание с валидацией: настоящий небольшой API." },
    learningObjective: { en: "Route by method and path, read a JSON body and answer with the right status codes.", uz: "Metod va yoʻl boʻyicha yoʻnaltirish, JSON body’ni oʻqish va toʻgʻri status kodlari bilan javob berish.", ru: "Маршрутизировать по методу и пути, читать JSON-тело и отвечать правильными кодами." },
    instructions: {
      en: "All answers are JSON (use the given sendJson). Listen on port 3000.\n- GET /api/products → 200, the products. With ?minPrice=100 only products with price >= 100.\n- GET /api/products/<id> → 200 and the product, or 404 { \"error\": \"Product not found\" }.\n- POST /api/products with a JSON body { name, price }: name a non-empty string (trim it), price a number above 0. Answer 201 with the new product { id, name, price } (id = biggest id + 1) and add it to the list.\n- A body that is not JSON → 400 { \"error\": \"Invalid JSON\" }; wrong fields → 400 { \"error\": \"name and a positive price are required\" }.\n- Anything else → 404 { \"error\": \"Not found\" }.",
      uz: "Barcha javoblar JSON (berilgan sendJson’dan foydalaning). 3000-portni tinglang.\n- GET /api/products → 200, mahsulotlar. ?minPrice=100 bilan faqat price >= 100 boʻlgan mahsulotlar.\n- GET /api/products/<id> → 200 va mahsulot yoki 404 { \"error\": \"Product not found\" }.\n- JSON body { name, price } bilan POST /api/products: name — boʻsh boʻlmagan satr (trim qiling), price — 0 dan katta son. Yangi mahsulot { id, name, price } bilan 201 javob bering (id = eng katta id + 1) va uni roʻyxatga qoʻshing.\n- JSON boʻlmagan body → 400 { \"error\": \"Invalid JSON\" }; notoʻgʻri maydonlar → 400 { \"error\": \"name and a positive price are required\" }.\n- Boshqa har qanday narsa → 404 { \"error\": \"Not found\" }.",
      ru: "Все ответы — JSON (используйте данную sendJson). Слушайте порт 3000.\n- GET /api/products → 200, товары. С ?minPrice=100 — только товары с price >= 100.\n- GET /api/products/<id> → 200 и товар или 404 { \"error\": \"Product not found\" }.\n- POST /api/products с JSON-телом { name, price }: name — непустая строка (обрежьте пробелы), price — число больше 0. Ответьте 201 с новым товаром { id, name, price } (id = наибольший id + 1) и добавьте его в список.\n- Тело не JSON → 400 { \"error\": \"Invalid JSON\" }; неверные поля → 400 { \"error\": \"name and a positive price are required\" }.\n- Всё остальное → 404 { \"error\": \"Not found\" }.",
    },
    difficulty: "ADVANCED",
    estimatedMinutes: 40,
    starterJs: `const http = require("node:http");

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
  // Collect the body and JSON.parse it
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  // Routes
});

server.listen(3000);
`,
    checks: [
      c.run(
        "list",
        { en: "GET /api/products lists products, filtered by minPrice", uz: "GET /api/products mahsulotlarni minPrice boʻyicha filtrlab chiqaradi", ru: "GET /api/products выдаёт товары с фильтром minPrice" },
        { en: 'const min = Number(url.searchParams.get("minPrice") ?? 0); products.filter((p) => p.price >= min).', uz: 'const min = Number(url.searchParams.get("minPrice") ?? 0); products.filter((p) => p.price >= min).', ru: 'const min = Number(url.searchParams.get("minPrice") ?? 0); products.filter((p) => p.price >= min).' },
        hidden('const a = await t.get("/api/products"); const b = await t.get("/api/products?minPrice=100"); return [a.status, JSON.parse(a.body).length, b.status, JSON.parse(b.body).map((p) => p.name)];', [200, 3, 200, ["Laptop", "Monitor"]]),
      ),
      c.run(
        "one",
        { en: "GET /api/products/<id> finds one product or answers 404", uz: "GET /api/products/<id> bitta mahsulotni topadi yoki 404 javob beradi", ru: "GET /api/products/<id> находит товар или отвечает 404" },
        { en: "Match /^\\/api\\/products\\/(\\d+)$/ and compare Number(id).", uz: "/^\\/api\\/products\\/(\\d+)$/ bilan solishtiring va Number(id) ni taqqoslang.", ru: "Сопоставьте с /^\\/api\\/products\\/(\\d+)$/ и сравните Number(id)." },
        hidden('const a = await t.get("/api/products/3"); const b = await t.get("/api/products/77"); return [a.status, JSON.parse(a.body), b.status, JSON.parse(b.body)];', [200, { id: 3, name: "Monitor", price: 240 }, 404, { error: "Product not found" }]),
      ),
      c.run(
        "create",
        { en: "POST /api/products creates a product and answers 201", uz: "POST /api/products mahsulot yaratadi va 201 javob beradi", ru: "POST /api/products создаёт товар и отвечает 201" },
        { en: "await readJson(req), validate, push { id, name: name.trim(), price } and sendJson(res, 201, product).", uz: "await readJson(req), tekshiring, { id, name: name.trim(), price } ni push qiling va sendJson(res, 201, product).", ru: "await readJson(req), проверьте, добавьте { id, name: name.trim(), price } и sendJson(res, 201, product)." },
        hidden('const a = await t.request("POST", "/api/products", { body: { name: "  Keyboard ", price: 45 } }); const list = await t.get("/api/products"); return [a.status, JSON.parse(a.body), JSON.parse(list.body).length];', [201, { id: 4, name: "Keyboard", price: 45 }, 4]),
      ),
      c.run(
        "invalid-json",
        { en: "A body that is not JSON answers 400 Invalid JSON", uz: "JSON boʻlmagan body 400 Invalid JSON javob beradi", ru: "Тело не в JSON — ответ 400 Invalid JSON" },
        { en: "Wrap JSON.parse in try/catch inside readJson and answer 400 when it fails.", uz: "readJson ichida JSON.parse’ni try/catch’ga oling va muvaffaqiyatsiz boʻlsa 400 javob bering.", ru: "Оберните JSON.parse в try/catch внутри readJson и отвечайте 400 при ошибке." },
        hidden('const r = await t.request("POST", "/api/products", { body: "{ name: Pen", headers: { "Content-Type": "application/json" } }); return [r.status, JSON.parse(r.body)];', [400, { error: "Invalid JSON" }]),
      ),
      c.run(
        "invalid-fields",
        { en: "Missing or wrong fields answer 400 and add nothing", uz: "Yoʻq yoki notoʻgʻri maydonlar 400 javob beradi va hech narsa qoʻshmaydi", ru: "Нет полей или они неверные — 400, и ничего не добавляется" },
        { en: 'typeof name === "string" && name.trim() !== "" && typeof price === "number" && price > 0.', uz: 'typeof name === "string" && name.trim() !== "" && typeof price === "number" && price > 0.', ru: 'typeof name === "string" && name.trim() !== "" && typeof price === "number" && price > 0.' },
        hidden('const bodies = [{ name: "Pen" }, { name: "  ", price: 5 }, { name: "Pen", price: -1 }, { name: "Pen", price: "5" }]; const out = []; for (const body of bodies) { const r = await t.request("POST", "/api/products", { body }); out.push(r.status + " " + JSON.parse(r.body).error); } const list = await t.get("/api/products"); out.push(JSON.parse(list.body).length); return out;', [
          "400 name and a positive price are required",
          "400 name and a positive price are required",
          "400 name and a positive price are required",
          "400 name and a positive price are required",
          3,
        ]),
      ),
      c.run("fallback", { en: "Other routes answer 404 Not found", uz: "Boshqa marshrutlar 404 Not found javob beradi", ru: "Другие маршруты отвечают 404 Not found" }, { en: "Finish with sendJson(res, 404, { error: \"Not found\" }).", uz: "sendJson(res, 404, { error: \"Not found\" }) bilan tugating.", ru: "Завершите sendJson(res, 404, { error: \"Not found\" })." }, hidden('const a = await t.request("DELETE", "/api/products/1"); const b = await t.get("/"); return [a.status, JSON.parse(a.body), b.status];', [404, { error: "Not found" }, 404])),
    ],
  },
  {
    code: "node-server-bugs",
    lesson: 72,
    kind: "DEBUG",
    title: { en: "The server that answers twice", uz: "Ikki marta javob beradigan server", ru: "Сервер, который отвечает дважды" },
    description: { en: "A books server with five bugs. Find and fix them all.", uz: "Beshta xatosi bor kitoblar serveri. Hammasini toping va tuzating.", ru: "Сервер книг с пятью ошибками. Найдите и исправьте все." },
    learningObjective: { en: "Debug the classic server mistakes: missing return, wrong Content-Type, unserialised data, string ids.", uz: "Klassik server xatolarini tuzatish: return yoʻqligi, notoʻgʻri Content-Type, serializatsiya qilinmagan maʼlumot, satr id’lar.", ru: "Исправлять типичные ошибки сервера: нет return, неверный Content-Type, несериализованные данные, id-строки." },
    instructions: {
      en: "Expected behaviour:\n- GET /books → 200, application/json, the array of books.\n- GET /books/2 → 200, application/json, the book with id 2.\n- GET /books/9 → 404, application/json, { \"error\": \"Book not found\" }.\n- Any other path → 404 with the text Not found.\nRead each line and ask: what does it send, and does the code go on after it?",
      uz: "Kutilgan xatti-harakat:\n- GET /books → 200, application/json, kitoblar massivi.\n- GET /books/2 → 200, application/json, id’si 2 boʻlgan kitob.\n- GET /books/9 → 404, application/json, { \"error\": \"Book not found\" }.\n- Boshqa har qanday yoʻl → Not found matni bilan 404.\nHar bir qatorni oʻqing va soʻrang: u nima yuboradi va undan keyin kod davom etadimi?",
      ru: "Ожидаемое поведение:\n- GET /books → 200, application/json, массив книг.\n- GET /books/2 → 200, application/json, книга с id 2.\n- GET /books/9 → 404, application/json, { \"error\": \"Book not found\" }.\n- Любой другой путь → 404 с текстом Not found.\nЧитайте каждую строку и спрашивайте: что она отправляет и продолжается ли код после неё?",
    },
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: `const http = require("node:http");

const books = [
  { id: 1, title: "Clean Code" },
  { id: 2, title: "You Don't Know JS" },
];

const server = http.createServer((req, res) => {
  if (req.url === "/books") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end(JSON.stringify(books));
  }
  if (req.url.startsWith("/books/")) {
    const id = req.url.split("/")[2];
    const book = books.find((b) => b.id === id);
    if (!book) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Book not found" }));
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(book));
  }
  res.writeHead(404);
  res.end("Not found");
});

server.listen(3000);
`,
    checks: [
      c.run(
        "list",
        { en: "GET /books answers the books as JSON", uz: "GET /books kitoblarni JSON sifatida qaytaradi", ru: "GET /books отвечает книгами в JSON" },
        { en: "The Content-Type must be application/json, and the code must stop after answering.", uz: "Content-Type application/json boʻlishi va javobdan keyin kod toʻxtashi kerak.", ru: "Content-Type должен быть application/json, а код должен останавливаться после ответа." },
        hidden('const r = await t.get("/books"); return [r.status, String(r.headers["content-type"]).split(";")[0], JSON.parse(r.body)];', [200, "application/json", [{ id: 1, title: "Clean Code" }, { id: 2, title: "You Don't Know JS" }]]),
      ),
      c.run(
        "one",
        { en: "GET /books/2 finds the book", uz: "GET /books/2 kitobni topadi", ru: "GET /books/2 находит книгу" },
        { en: "The id from the URL is a string; the ids in the array are numbers. Convert with Number(id).", uz: "URL’dagi id — satr; massivdagi id’lar — son. Number(id) bilan oʻgiring.", ru: "id из URL — строка; id в массиве — числа. Преобразуйте Number(id)." },
        hidden('const r = await t.get("/books/2"); return [r.status, JSON.parse(r.body)];', [200, { id: 2, title: "You Don't Know JS" }]),
      ),
      c.run(
        "missing",
        { en: "GET /books/9 answers 404 Book not found only once", uz: "GET /books/9 faqat bir marta 404 Book not found javob beradi", ru: "GET /books/9 отвечает 404 Book not found только один раз" },
        { en: "Add return after the 404 answer so the 200 lines do not run.", uz: "200 qatorlari ishlamasligi uchun 404 javobidan keyin return qoʻshing.", ru: "Добавьте return после ответа 404, чтобы строки с 200 не выполнялись." },
        hidden('const r = await t.get("/books/9"); return [r.status, JSON.parse(r.body)];', [404, { error: "Book not found" }]),
      ),
      c.run(
        "other",
        { en: "Other paths answer 404 Not found", uz: "Boshqa yoʻllar 404 Not found javob beradi", ru: "Другие пути отвечают 404 Not found" },
        { en: "The last two lines must run only when nothing answered before.", uz: "Oxirgi ikki qator faqat oldin hech narsa javob bermaganda ishlashi kerak.", ru: "Последние две строки должны выполняться, только если раньше никто не ответил." },
        hidden('const r = await t.get("/authors"); return [r.status, r.body];', [404, "Not found"]),
      ),
    ],
  },

  // ─── 73. Project: CLI file manager ───
  {
    code: "node-file-manager",
    lesson: 73,
    kind: "PROJECT",
    title: { en: "CLI file manager", uz: "CLI fayl menejeri", ru: "CLI-файловый менеджер" },
    description: { en: "The month's project: eight commands that manage files from the terminal.", uz: "Oy loyihasi: fayllarni terminaldan boshqaradigan sakkizta buyruq.", ru: "Проект месяца: восемь команд для управления файлами из терминала." },
    learningObjective: { en: "Combine process.argv, fs, path and error handling into a complete tool.", uz: "process.argv, fs, path va xatolarni qayta ishlashni toʻliq vositaga birlashtirish.", ru: "Объединить process.argv, fs, path и обработку ошибок в готовый инструмент." },
    instructions: {
      en: "node index.js <command> [arguments], working in the current folder. Messages exactly as below; <x> is the argument given.\n- list [folder]: names in alphabetical order, one per line, folders ending with /. An empty folder prints (empty).\n- create <file> [words…]: writes the words joined by spaces plus \\n (an empty file without words) and prints Created <file>. An existing file is an error: Already exists: <file>.\n- read <file>: prints the content without its final line break.\n- append <file> <words…>: adds the words and \\n, prints Appended to <file>.\n- rename <old> <new>: prints Renamed <old> to <new>; an existing <new> is Already exists: <new>.\n- delete <file>: prints Deleted <file>; a folder is an error: Is a folder: <file>.\n- mkdir <folder>: creates it with its parents, prints Created folder <folder>; an existing one is Already exists: <folder>.\n- info <path>: prints <path>: file, <n> bytes or <path>: folder.\n- A missing file or folder is Not found: <x>.\n- No command, an unknown command or missing arguments: print Usage: node index.js <command> [arguments] on stderr.\nEvery error goes to stderr and ends with exit code 1.",
      uz: "node index.js <buyruq> [argumentlar], joriy papkada ishlaydi. Xabarlar aynan quyidagicha; <x> — berilgan argument.\n- list [papka]: nomlar alifbo tartibida, har biri alohida qatorda, papkalar / bilan tugaydi. Boʻsh papka uchun (empty) chiqadi.\n- create <fayl> [soʻzlar…]: soʻzlarni boʻsh joy bilan birlashtirib, oxiriga \\n qoʻshib yozadi (soʻzlarsiz — boʻsh fayl) va Created <fayl> ni chiqaradi. Mavjud fayl — xato: Already exists: <fayl>.\n- read <fayl>: mazmunni oxirgi qator uzilishisiz chiqaradi.\n- append <fayl> <soʻzlar…>: soʻzlar va \\n ni qoʻshadi, Appended to <fayl> ni chiqaradi.\n- rename <eski> <yangi>: Renamed <eski> to <yangi> ni chiqaradi; <yangi> mavjud boʻlsa — Already exists: <yangi>.\n- delete <fayl>: Deleted <fayl> ni chiqaradi; papka — xato: Is a folder: <fayl>.\n- mkdir <papka>: uni ota papkalari bilan yaratadi, Created folder <papka> ni chiqaradi; mavjud boʻlsa — Already exists: <papka>.\n- info <yoʻl>: <yoʻl>: file, <n> bytes yoki <yoʻl>: folder ni chiqaradi.\n- Mavjud boʻlmagan fayl yoki papka — Not found: <x>.\n- Buyruq yoʻq, nomaʼlum buyruq yoki argumentlar yetishmaydi: stderr’ga Usage: node index.js <command> [arguments] ni chiqaring.\nHar bir xato stderr’ga boradi va exit code 1 bilan tugaydi.",
      ru: "node index.js <команда> [аргументы], работает в текущей папке. Сообщения ровно такие, как ниже; <x> — переданный аргумент.\n- list [папка]: имена по алфавиту, по одному на строку, папки заканчиваются на /. Пустая папка печатает (empty).\n- create <файл> [слова…]: записывает слова через пробел и \\n (без слов — пустой файл) и печатает Created <файл>. Существующий файл — ошибка: Already exists: <файл>.\n- read <файл>: печатает содержимое без последнего перевода строки.\n- append <файл> <слова…>: дописывает слова и \\n, печатает Appended to <файл>.\n- rename <старое> <новое>: печатает Renamed <старое> to <новое>; существующее <новое> — Already exists: <новое>.\n- delete <файл>: печатает Deleted <файл>; папка — ошибка: Is a folder: <файл>.\n- mkdir <папка>: создаёт её вместе с родителями, печатает Created folder <папка>; существующая — Already exists: <папка>.\n- info <путь>: печатает <путь>: file, <n> bytes или <путь>: folder.\n- Отсутствующий файл или папка — Not found: <x>.\n- Нет команды, неизвестная команда или не хватает аргументов: выведите в stderr Usage: node index.js <command> [arguments].\nКаждая ошибка идёт в stderr и завершается кодом выхода 1.",
    },
    difficulty: "ADVANCED",
    estimatedMinutes: 60,
    starterJs: `const fs = require("node:fs");
const path = require("node:path");

const USAGE = "Usage: node index.js <command> [arguments]";

const commands = {
  // list(folder = ".") { ... },
};

const [command, ...args] = process.argv.slice(2);
// Find the command, run it, and turn errors into clear messages
`,
    checks: [
      c.run(
        "list",
        { en: "list shows names in order, folders with /, and (empty)", uz: "list nomlarni tartib bilan, papkalarni / bilan va (empty) ni koʻrsatadi", ru: "list показывает имена по порядку, папки с / и (empty)" },
        { en: "fs.readdirSync(folder, { withFileTypes: true }), sort by name, add / to entry.isDirectory().", uz: "fs.readdirSync(folder, { withFileTypes: true }), nom boʻyicha saralang, entry.isDirectory() ga / qoʻshing.", ru: "fs.readdirSync(folder, { withFileTypes: true }), сортировка по имени, / для entry.isDirectory()." },
        hidden(RESULT, [["b.txt", "docs/", "notes.md"], [], null], cli(["list"], { "notes.md": "x", "b.txt": "y" }, ["docs/old"])),
        hidden(RESULT, [["old/"], [], null], cli(["list", "docs"], {}, ["docs/old"])),
        hidden(RESULT, [["(empty)"], [], null], cli(["list", "empty"], {}, ["empty"])),
      ),
      c.run(
        "create-read",
        { en: "create writes a file and read prints it", uz: "create faylni yozadi, read esa uni chiqaradi", ru: "create записывает файл, а read печатает его" },
        { en: 'create: fs.writeFileSync(file, words.join(" ") + "\\n", { flag: "wx" }) refuses existing files; read: content.replace(/\\n$/, "").', uz: 'create: fs.writeFileSync(file, words.join(" ") + "\\n", { flag: "wx" }) mavjud fayllarni rad etadi; read: content.replace(/\\n$/, "").', ru: 'create: fs.writeFileSync(file, words.join(" ") + "\\n", { flag: "wx" }) не перезаписывает файлы; read: content.replace(/\\n$/, "").' },
        hidden('return [t.output(), t.read("todo.txt")];', [["Created todo.txt"], "Buy milk\n"], cli(["create", "todo.txt", "Buy", "milk"])),
        hidden('return [t.output(), t.read("empty.txt")];', [["Created empty.txt"], ""], cli(["create", "empty.txt"])),
        hidden(RESULT, [[], ["Already exists: todo.txt"], 1], cli(["create", "todo.txt", "x"], { "todo.txt": "keep\n" })),
        hidden(RESULT, [["Buy milk", "Learn streams"], [], null], cli(["read", "todo.txt"], { "todo.txt": "Buy milk\nLearn streams\n" })),
      ),
      c.run(
        "append",
        { en: "append adds a line", uz: "append qator qoʻshadi", ru: "append добавляет строку" },
        { en: 'Check that the file exists, then fs.appendFileSync(file, words.join(" ") + "\\n").', uz: 'Fayl mavjudligini tekshiring, keyin fs.appendFileSync(file, words.join(" ") + "\\n").', ru: 'Проверьте, что файл существует, затем fs.appendFileSync(file, words.join(" ") + "\\n").' },
        hidden('return [t.output(), t.read("todo.txt")];', [["Appended to todo.txt"], "Buy milk\nLearn streams\n"], cli(["append", "todo.txt", "Learn", "streams"], { "todo.txt": "Buy milk\n" })),
        hidden(RESULT, [[], ["Not found: nope.txt"], 1], cli(["append", "nope.txt", "x"])),
      ),
      c.run(
        "rename-delete",
        { en: "rename and delete work and refuse what they must", uz: "rename va delete ishlaydi va kerakli holatlarni rad etadi", ru: "rename и delete работают и отказывают где нужно" },
        { en: "rename: check the old name exists and the new one does not; delete: refuse folders with Is a folder.", uz: "rename: eski nom mavjud, yangisi esa mavjud emasligini tekshiring; delete: papkalarni Is a folder bilan rad eting.", ru: "rename: проверьте, что старое имя есть, а нового нет; delete: отказывайте папкам с Is a folder." },
        hidden('return [t.output(), t.exists("a.txt"), t.read("b.txt")];', [["Renamed a.txt to b.txt"], false, "A\n"], cli(["rename", "a.txt", "b.txt"], { "a.txt": "A\n" })),
        hidden(RESULT, [[], ["Already exists: b.txt"], 1], cli(["rename", "a.txt", "b.txt"], { "a.txt": "A\n", "b.txt": "B\n" })),
        hidden('return [t.output(), t.exists("old.txt")];', [["Deleted old.txt"], false], cli(["delete", "old.txt"], { "old.txt": "x" })),
        hidden(RESULT, [[], ["Is a folder: docs"], 1], cli(["delete", "docs"], {}, ["docs"])),
        hidden(RESULT, [[], ["Not found: ghost.txt"], 1], cli(["delete", "ghost.txt"])),
      ),
      c.run(
        "mkdir-info",
        { en: "mkdir creates folders and info describes paths", uz: "mkdir papkalar yaratadi, info esa yoʻllarni tavsiflaydi", ru: "mkdir создаёт папки, info описывает пути" },
        { en: "mkdir: refuse an existing path, else fs.mkdirSync(folder, { recursive: true }); info: fs.statSync(p).isDirectory() and .size.", uz: "mkdir: mavjud yoʻlni rad eting, aks holda fs.mkdirSync(folder, { recursive: true }); info: fs.statSync(p).isDirectory() va .size.", ru: "mkdir: откажите для существующего пути, иначе fs.mkdirSync(folder, { recursive: true }); info: fs.statSync(p).isDirectory() и .size." },
        hidden('return [t.output(), t.isDir("notes/2026")];', [["Created folder notes/2026"], true], cli(["mkdir", "notes/2026"])),
        hidden(RESULT, [[], ["Already exists: notes"], 1], cli(["mkdir", "notes"], {}, ["notes"])),
        hidden(RESULT, [["hello.txt: file, 12 bytes"], [], null], cli(["info", "hello.txt"], { "hello.txt": "Hello, world" })),
        hidden(RESULT, [["docs: folder"], [], null], cli(["info", "docs"], {}, ["docs"])),
        hidden(RESULT, [[], ["Not found: nothing"], 1], cli(["info", "nothing"])),
      ),
      c.run(
        "usage",
        { en: "No, unknown or incomplete commands print the usage with exit code 1", uz: "Buyruq yoʻq, nomaʼlum yoki toʻliq boʻlmasa, foydalanish matni exit code 1 bilan chiqadi", ru: "Без команды, с неизвестной или неполной командой печатается использование с кодом 1" },
        { en: "Check the command name and the number of arguments before running it.", uz: "Ishga tushirishdan oldin buyruq nomi va argumentlar sonini tekshiring.", ru: "Проверьте имя команды и количество аргументов перед запуском." },
        hidden(RESULT, [[], ["Usage: node index.js <command> [arguments]"], 1]),
        hidden(RESULT, [[], ["Usage: node index.js <command> [arguments]"], 1], argv("copy", "a", "b")),
        hidden(RESULT, [[], ["Usage: node index.js <command> [arguments]"], 1], argv("rename", "a.txt")),
      ),
    ],
  },
  {
    code: "node-file-manager-safe",
    lesson: 73,
    kind: "PROJECT",
    title: { en: "A safe file manager with search", uz: "Qidiruvli xavfsiz fayl menejeri", ru: "Безопасный файловый менеджер с поиском" },
    description: { en: "Block path traversal and add a search command.", uz: "Path traversal’ni bloklang va search buyrugʻini qoʻshing.", ru: "Заблокируйте path traversal и добавьте команду search." },
    learningObjective: { en: "Keep user paths inside a base folder and search files recursively.", uz: "Foydalanuvchi yoʻllarini asosiy papka ichida saqlash va fayllarni rekursiv qidirish.", ru: "Держать пользовательские пути внутри базовой папки и рекурсивно искать по файлам." },
    instructions: {
      en: "The given file manager has read, create and list. Make it safe and add search.\n- Every path from the user must stay inside the folder the tool runs in (process.cwd()). A path outside, such as ../secret.txt or /etc/passwd, prints Access denied: <path> on stderr with exit code 1, and nothing is read or written.\n- search <word> looks through every file in the folder and its subfolders and prints the relative path (with /) of each file whose text contains the word, ignoring case, in alphabetical order. No file → No matches.\n- read, create and list keep working as before.",
      uz: "Berilgan fayl menejerida read, create va list bor. Uni xavfsiz qiling va search qoʻshing.\n- Foydalanuvchidan kelgan har bir yoʻl vosita ishlayotgan papka (process.cwd()) ichida qolishi kerak. ../secret.txt yoki /etc/passwd kabi tashqaridagi yoʻl stderr’ga Access denied: <yoʻl> ni exit code 1 bilan chiqaradi va hech narsa oʻqilmaydi yoki yozilmaydi.\n- search <soʻz> papka va uning ichki papkalaridagi har bir faylni koʻrib chiqadi hamda matnida shu soʻz (katta-kichik harfga qaramay) bor har bir faylning nisbiy yoʻlini (/ bilan) alifbo tartibida chiqaradi. Hech qaysi faylda boʻlmasa → No matches.\n- read, create va list avvalgidek ishlashda davom etadi.",
      ru: "В данном файловом менеджере есть read, create и list. Сделайте его безопасным и добавьте search.\n- Каждый путь от пользователя должен оставаться внутри папки, в которой работает инструмент (process.cwd()). Путь снаружи, например ../secret.txt или /etc/passwd, печатает в stderr Access denied: <путь> с кодом выхода 1, и ничего не читается и не записывается.\n- search <слово> просматривает все файлы в папке и подпапках и печатает относительный путь (через /) каждого файла, в тексте которого есть слово без учёта регистра, по алфавиту. Нет совпадений → No matches.\n- read, create и list продолжают работать как раньше.",
    },
    difficulty: "ADVANCED",
    estimatedMinutes: 45,
    starterJs: `const fs = require("node:fs");
const path = require("node:path");

const BASE = process.cwd();
const USAGE = "Usage: node index.js <command> [arguments]";

const commands = {
  read(file) {
    console.log(fs.readFileSync(file, "utf8").replace(/\\n$/, ""));
  },
  create(file, ...words) {
    fs.writeFileSync(file, words.length > 0 ? words.join(" ") + "\\n" : "", { flag: "wx" });
    console.log(\`Created \${file}\`);
  },
  list(folder = ".") {
    const names = fs.readdirSync(folder, { withFileTypes: true }).map((e) => (e.isDirectory() ? e.name + "/" : e.name)).sort();
    console.log(names.length > 0 ? names.join("\\n") : "(empty)");
  },
};

const [command, ...args] = process.argv.slice(2);
if (!(command in commands)) {
  console.error(USAGE);
  process.exit(1);
}
try {
  commands[command](...args);
} catch (err) {
  const target = args[0];
  if (err.code === "ENOENT") console.error(\`Not found: \${target}\`);
  else if (err.code === "EEXIST") console.error(\`Already exists: \${target}\`);
  else console.error(err.message);
  process.exitCode = 1;
}
`,
    checks: [
      c.run(
        "still-works",
        { en: "read, create and list still work inside the folder", uz: "read, create va list papka ichida hali ham ishlaydi", ru: "read, create и list по-прежнему работают внутри папки" },
        { en: "Run every path through one safePath() helper before using it.", uz: "Har bir yoʻlni ishlatishdan oldin bitta safePath() yordamchisidan oʻtkazing.", ru: "Пропускайте каждый путь через один помощник safePath() перед использованием." },
        hidden(RESULT, [["Hello"], [], null], cli(["read", "notes/a.txt"], { "notes/a.txt": "Hello\n" }, ["notes"])),
        hidden('return [t.output(), t.read("b.txt")];', [["Created b.txt"], "Hi there\n"], cli(["create", "b.txt", "Hi", "there"])),
        hidden(RESULT, [["a.txt"], [], null], cli(["list", "./notes/../notes"], { "notes/a.txt": "x" }, ["notes"])),
      ),
      c.run(
        "denied",
        { en: "Paths outside the folder are denied", uz: "Papkadan tashqaridagi yoʻllar rad etiladi", ru: "Пути за пределами папки запрещены" },
        { en: "const target = path.resolve(BASE, p); allow only target === BASE or target.startsWith(BASE + path.sep).", uz: "const target = path.resolve(BASE, p); faqat target === BASE yoki target.startsWith(BASE + path.sep) boʻlsa ruxsat bering.", ru: "const target = path.resolve(BASE, p); разрешайте только target === BASE или target.startsWith(BASE + path.sep)." },
        hidden(RESULT, [[], ["Access denied: ../secret.txt"], 1], cli(["read", "../secret.txt"], { "/secret.txt": "password" })),
        hidden(RESULT, [[], ["Access denied: /etc/passwd"], 1], cli(["read", "/etc/passwd"], { "/etc/passwd": "root" }, ["/etc"])),
        hidden(RESULT, [[], ["Access denied: ../"], 1], argv("list", "../")),
        hidden('return [t.errors(), t.exitCode(), t.exists("/evil.txt")];', [["Access denied: ../evil.txt"], 1, false], argv("create", "../evil.txt", "x")),
        hidden(RESULT, [[], ["Access denied: /app-copy/a.txt"], 1], cli(["read", "/app-copy/a.txt"], { "/app-copy/a.txt": "x" }, ["/app-copy"])),
      ),
      c.run(
        "search",
        { en: "search finds the word in every file, in order", uz: "search soʻzni har bir faylda topadi, tartib bilan", ru: "search находит слово во всех файлах по порядку" },
        { en: "Walk folders recursively with readdirSync({ withFileTypes: true }), compare text.toLowerCase().includes(word.toLowerCase()), print path.relative(BASE, file) sorted.", uz: "Papkalarni readdirSync({ withFileTypes: true }) bilan rekursiv aylanib chiqing, text.toLowerCase().includes(word.toLowerCase()) ni solishtiring, path.relative(BASE, file) ni saralab chiqaring.", ru: "Обходите папки рекурсивно через readdirSync({ withFileTypes: true }), сравнивайте text.toLowerCase().includes(word.toLowerCase()), печатайте path.relative(BASE, file) по порядку." },
        hidden(RESULT, [["b.txt", "notes/2026/plan.md", "notes/todo.txt"], [], null], cli(["search", "node"], { "b.txt": "I like Node.js", "a.txt": "nothing here", "notes/todo.txt": "learn NODE", "notes/2026/plan.md": "node streams", "notes/2026/x.md": "no" }, ["notes/2026"])),
        hidden(RESULT, [["No matches"], [], null], cli(["search", "python"], { "a.txt": "node" })),
        hidden(RESULT, [[], ["Usage: node index.js <command> [arguments]"], 1], argv("search")),
      ),
    ],
  },
];
