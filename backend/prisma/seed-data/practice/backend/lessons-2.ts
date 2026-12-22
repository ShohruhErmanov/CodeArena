import type { BackendLessonSource } from "./types.js";

/** Month 1, lessons 66–69: globals and process, path and os, the file system, events. */
export const BACKEND_LESSONS_2: BackendLessonSource[] = [
  {
    number: 66,
    title: { en: "The Global Object and Process", uz: "Global obyekt va Process", ru: "Глобальный объект и process" },
    summary: {
      en: "globalThis, __dirname and __filename, and the process object: argv, env, cwd, exit codes and memory.",
      uz: "globalThis, __dirname va __filename hamda process obyekti: argv, env, cwd, exit code va xotira.",
      ru: "globalThis, __dirname и __filename, а также объект process: argv, env, cwd, коды выхода и память.",
    },
    objectives: [
      { en: "Know which names are global in Node.js and which belong to one module.", uz: "Node.js’da qaysi nomlar global, qaysilari bitta modulga tegishli ekanini bilish.", ru: "Знать, какие имена в Node.js глобальные, а какие принадлежат одному модулю." },
      { en: "Read information about the running program from process.", uz: "Ishlayotgan dastur haqidagi maʼlumotni process’dan oʻqish.", ru: "Получать сведения о запущенной программе из process." },
      { en: "Build a configuration object from environment variables.", uz: "Muhit oʻzgaruvchilaridan konfiguratsiya obyektini tuzish.", ru: "Собирать объект конфигурации из переменных окружения." },
    ],
    sections: [
      {
        heading: { en: "Global names", uz: "Global nomlar", ru: "Глобальные имена" },
        body: {
          en: "In the browser the global object is window; in Node.js it is global, and globalThis is the standard name that works everywhere.\nAlways available without require: console, setTimeout and setInterval, setImmediate, queueMicrotask, structuredClone, URL, Buffer, process, fetch (Node.js 18+).\nA variable declared at the top of a file is NOT global in Node.js: every file is a module with its own scope. That is good: two files can both have a variable called count without a conflict.\nAvoid creating real globals (globalThis.x = …): pass values through exports instead.",
          uz: "Brauzerda global obyekt — window; Node.js’da esa global, globalThis esa hamma joyda ishlaydigan standart nom.\nrequire’siz har doim mavjud: console, setTimeout va setInterval, setImmediate, queueMicrotask, structuredClone, URL, Buffer, process, fetch (Node.js 18+).\nFayl boshida eʼlon qilingan oʻzgaruvchi Node.js’da global EMAS: har bir fayl oʻz scope’iga ega modul. Bu yaxshi: ikkita faylda count nomli oʻzgaruvchi boʻlsa ham ziddiyat boʻlmaydi.\nHaqiqiy global yaratishdan (globalThis.x = …) qoching: qiymatlarni exports orqali uzating.",
          ru: "В браузере глобальный объект — window; в Node.js — global, а globalThis — стандартное имя, которое работает везде.\nВсегда доступны без require: console, setTimeout и setInterval, setImmediate, queueMicrotask, structuredClone, URL, Buffer, process, fetch (Node.js 18+).\nПеременная, объявленная в начале файла, в Node.js НЕ глобальная: каждый файл — модуль со своей областью видимости. Это хорошо: в двух файлах может быть переменная count без конфликта.\nНе создавайте настоящие глобальные переменные (globalThis.x = …): передавайте значения через exports.",
        },
        code: `console.log(typeof globalThis); // "object"
console.log(globalThis === global); // true in Node.js

const count = 1;           // belongs to this file only
console.log(globalThis.count); // undefined`,
      },
      {
        heading: { en: "__dirname and __filename", uz: "__dirname va __filename", ru: "__dirname и __filename" },
        body: {
          en: "In CommonJS every module also gets __dirname (the folder of the current file) and __filename (its full path). They look global, but each file has its own values.\nUse them to find files next to your code, no matter from which folder the program was started: path.join(__dirname, \"data\", \"users.json\").\nprocess.cwd() is different: it is the folder the terminal was in when you ran node. A path like \"data.json\" is resolved from process.cwd(), which is why scripts break when they are started from another folder.",
          uz: "CommonJS’da har bir modul __dirname (joriy fayl papkasi) va __filename (uning toʻliq yoʻli)ni ham oladi. Ular global koʻrinadi, lekin har bir faylda oʻz qiymatlari bor.\nUlardan kodingiz yonidagi fayllarni topish uchun foydalaning, dastur qaysi papkadan ishga tushirilganidan qatʼi nazar: path.join(__dirname, \"data\", \"users.json\").\nprocess.cwd() boshqa narsa: u node’ni ishga tushirganingizda terminal turgan papka. \"data.json\" kabi yoʻl process.cwd()’dan hisoblanadi, shuning uchun skriptlar boshqa papkadan ishga tushirilganda buziladi.",
          ru: "В CommonJS каждый модуль также получает __dirname (папку текущего файла) и __filename (его полный путь). Они выглядят глобальными, но у каждого файла свои значения.\nИспользуйте их, чтобы находить файлы рядом с кодом, из какой бы папки ни запустили программу: path.join(__dirname, \"data\", \"users.json\").\nprocess.cwd() — другое: это папка, в которой был терминал при запуске node. Путь вида \"data.json\" вычисляется от process.cwd(), поэтому скрипты ломаются при запуске из другой папки.",
        },
        code: `// /home/ali/app/src/index.js, started from /home/ali
console.log(__filename);    // /home/ali/app/src/index.js
console.log(__dirname);     // /home/ali/app/src
console.log(process.cwd()); // /home/ali`,
      },
      {
        heading: { en: "The process object", uz: "process obyekti", ru: "Объект process" },
        body: {
          en: "process describes the running program and lets it talk to the outside world.\n- process.argv — command-line arguments; process.env — environment variables.\n- process.version, process.platform, process.arch — Node.js version, operating system, processor.\n- process.pid — the process id; process.uptime() — seconds since start.\n- process.memoryUsage().heapUsed — memory used by JavaScript objects, in bytes.\n- process.exit(code) ends the program now; setting process.exitCode = 1 ends it with an error code after the remaining work.\n- process.on(\"exit\", …) and process.on(\"uncaughtException\", …) react to the end of the program and to errors nobody caught.",
          uz: "process ishlayotgan dasturni tavsiflaydi va unga tashqi dunyo bilan aloqa qilish imkonini beradi.\n- process.argv — buyruqlar satri argumentlari; process.env — muhit oʻzgaruvchilari.\n- process.version, process.platform, process.arch — Node.js versiyasi, operatsion tizim, protsessor.\n- process.pid — jarayon id’si; process.uptime() — boshlanganidan beri oʻtgan soniyalar.\n- process.memoryUsage().heapUsed — JavaScript obyektlari egallagan xotira, baytlarda.\n- process.exit(code) dasturni darhol tugatadi; process.exitCode = 1 esa qolgan ish tugagach xato kodi bilan tugatadi.\n- process.on(\"exit\", …) va process.on(\"uncaughtException\", …) dastur tugashiga va hech kim ushlamagan xatolarga javob beradi.",
          ru: "process описывает запущенную программу и позволяет ей общаться с внешним миром.\n- process.argv — аргументы командной строки; process.env — переменные окружения.\n- process.version, process.platform, process.arch — версия Node.js, операционная система, процессор.\n- process.pid — идентификатор процесса; process.uptime() — секунды с момента запуска.\n- process.memoryUsage().heapUsed — память JavaScript-объектов в байтах.\n- process.exit(code) завершает программу сразу; process.exitCode = 1 завершает её с кодом ошибки после оставшейся работы.\n- process.on(\"exit\", …) и process.on(\"uncaughtException\", …) реагируют на завершение программы и на непойманные ошибки.",
        },
        code: `const mb = (bytes) => (bytes / 1024 / 1024).toFixed(1) + " MB";

console.log("Node:", process.version);
console.log("OS:", process.platform, process.arch);
console.log("PID:", process.pid);
console.log("Memory:", mb(process.memoryUsage().heapUsed));

process.on("exit", (code) => {
  console.log("Exiting with code", code);
});`,
      },
    ],
    examples: [
      {
        title: { en: "Configuration from the environment", uz: "Muhitdan konfiguratsiya", ru: "Конфигурация из окружения" },
        body: {
          en: "Every value is converted once, in one place, with a default. Run it as PORT=8080 DEBUG=true node index.js.",
          uz: "Har bir qiymat bir marta, bir joyda, default qiymat bilan oʻgiriladi. PORT=8080 DEBUG=true node index.js deb ishga tushiring.",
          ru: "Каждое значение преобразуется один раз, в одном месте, со значением по умолчанию. Запуск: PORT=8080 DEBUG=true node index.js.",
        },
        code: `const config = {
  port: Number(process.env.PORT ?? 3000),
  env: process.env.NODE_ENV ?? "development",
  debug: process.env.DEBUG === "true",
};

console.log(config);`,
        output: "{ port: 8080, env: 'development', debug: true }",
      },
    ],
    recap: [
      { en: "globalThis is the global object; top-level variables of a file stay in that file.", uz: "globalThis — global obyekt; faylning yuqori darajadagi oʻzgaruvchilari shu faylda qoladi.", ru: "globalThis — глобальный объект; переменные верхнего уровня файла остаются в этом файле." },
      { en: "__dirname is the file's folder; process.cwd() is where node was started.", uz: "__dirname — fayl papkasi; process.cwd() — node ishga tushirilgan joy.", ru: "__dirname — папка файла; process.cwd() — место, откуда запущен node." },
      { en: "process gives argv, env, version, platform, memory and exit codes.", uz: "process argv, env, versiya, platforma, xotira va exit code’larni beradi.", ru: "process даёт argv, env, версию, платформу, память и коды выхода." },
    ],
  },
  {
    number: 67,
    title: { en: "Path and OS Modules", uz: "Path va OS modullari", ru: "Модули path и os" },
    summary: {
      en: "Building and taking apart file paths safely, and reading information about the computer.",
      uz: "Fayl yoʻllarini xavfsiz tuzish va qismlarga ajratish hamda kompyuter haqidagi maʼlumotni oʻqish.",
      ru: "Безопасная сборка и разбор путей к файлам и получение сведений о компьютере.",
    },
    objectives: [
      { en: "Join, resolve and normalize paths with node:path instead of string concatenation.", uz: "Yoʻllarni satrlarni qoʻshish oʻrniga node:path bilan birlashtirish, resolve va normalize qilish.", ru: "Соединять, разрешать и нормализовать пути через node:path вместо склейки строк." },
      { en: "Take a path apart: folder, file name and extension.", uz: "Yoʻlni qismlarga ajratish: papka, fayl nomi va kengaytma.", ru: "Разбирать путь на части: папка, имя файла и расширение." },
      { en: "Report the system's memory, processors and platform with node:os.", uz: "node:os bilan tizim xotirasi, protsessorlari va platformasi haqida hisobot berish.", ru: "Выводить память, процессоры и платформу системы через node:os." },
    ],
    sections: [
      {
        heading: { en: "Why not just join strings?", uz: "Nega satrlarni shunchaki qoʻshmaslik kerak?", ru: "Почему не склеивать строки?" },
        body: {
          en: "Windows separates folders with \\, macOS and Linux with /. \"data\" + \"/\" + file works on one system and breaks on another, and double slashes or ../ creep in easily.\nnode:path knows the rules of the current system:\n- path.join(\"data\", \"users\", \"ali.json\") → data/users/ali.json — joins and normalizes;\n- path.resolve(\"data\", \"a.txt\") → an absolute path, starting from process.cwd();\n- path.normalize(\"/app//data/../logs\") → /app/logs;\n- path.sep is the separator, path.isAbsolute(p) tells whether a path is absolute.",
          uz: "Windows papkalarni \\ bilan, macOS va Linux esa / bilan ajratadi. \"data\" + \"/\" + fayl bir tizimda ishlaydi, boshqasida buziladi, ikki marta slash yoki ../ ham oson kirib qoladi.\nnode:path joriy tizim qoidalarini biladi:\n- path.join(\"data\", \"users\", \"ali.json\") → data/users/ali.json — birlashtiradi va normallashtiradi;\n- path.resolve(\"data\", \"a.txt\") → process.cwd()’dan boshlanadigan absolyut yoʻl;\n- path.normalize(\"/app//data/../logs\") → /app/logs;\n- path.sep — ajratuvchi belgi, path.isAbsolute(p) yoʻl absolyut ekanini aytadi.",
          ru: "Windows разделяет папки символом \\, macOS и Linux — символом /. \"data\" + \"/\" + file работает в одной системе и ломается в другой, а двойные слэши и ../ легко пробираются в путь.\nnode:path знает правила текущей системы:\n- path.join(\"data\", \"users\", \"ali.json\") → data/users/ali.json — соединяет и нормализует;\n- path.resolve(\"data\", \"a.txt\") → абсолютный путь, начиная от process.cwd();\n- path.normalize(\"/app//data/../logs\") → /app/logs;\n- path.sep — разделитель, path.isAbsolute(p) сообщает, абсолютный ли путь.",
        },
        code: `const path = require("node:path");

console.log(path.join("data", "users", "ali.json")); // data/users/ali.json
console.log(path.join("/app", "data", "..", "logs")); // /app/logs
console.log(path.resolve("/app", "public", "index.html")); // /app/public/index.html
console.log(path.join(__dirname, "config.json")); // next to this file`,
      },
      {
        heading: { en: "Taking a path apart", uz: "Yoʻlni qismlarga ajratish", ru: "Разбор пути" },
        body: {
          en: "- path.basename(\"/app/docs/report.pdf\") → report.pdf; with a second argument \".pdf\" → report;\n- path.dirname(…) → /app/docs;\n- path.extname(…) → .pdf (with the dot; \"\" when there is none);\n- path.parse(…) → { root: \"/\", dir: \"/app/docs\", base: \"report.pdf\", ext: \".pdf\", name: \"report\" };\n- path.format(object) does the reverse.\n- path.relative(\"/app/src\", \"/app/public/logo.png\") → ../public/logo.png.",
          uz: "- path.basename(\"/app/docs/report.pdf\") → report.pdf; ikkinchi argument \".pdf\" bilan → report;\n- path.dirname(…) → /app/docs;\n- path.extname(…) → .pdf (nuqta bilan; boʻlmasa \"\");\n- path.parse(…) → { root: \"/\", dir: \"/app/docs\", base: \"report.pdf\", ext: \".pdf\", name: \"report\" };\n- path.format(obyekt) teskarisini bajaradi.\n- path.relative(\"/app/src\", \"/app/public/logo.png\") → ../public/logo.png.",
          ru: "- path.basename(\"/app/docs/report.pdf\") → report.pdf; со вторым аргументом \".pdf\" → report;\n- path.dirname(…) → /app/docs;\n- path.extname(…) → .pdf (с точкой; \"\", если расширения нет);\n- path.parse(…) → { root: \"/\", dir: \"/app/docs\", base: \"report.pdf\", ext: \".pdf\", name: \"report\" };\n- path.format(объект) делает обратное.\n- path.relative(\"/app/src\", \"/app/public/logo.png\") → ../public/logo.png.",
        },
        code: `const path = require("node:path");
const file = "/app/uploads/photo.final.JPG";

console.log(path.basename(file));        // photo.final.JPG
console.log(path.extname(file));         // .JPG
console.log(path.parse(file).name);      // photo.final
console.log(path.extname(file).toLowerCase() === ".jpg"); // true`,
      },
      {
        heading: { en: "The os module", uz: "os moduli", ru: "Модуль os" },
        body: {
          en: "node:os describes the computer the program runs on. Servers use it for health pages and logs.\n- os.platform() and os.type() — \"linux\" / \"Linux\", \"darwin\", \"win32\";\n- os.arch() — \"x64\", \"arm64\"; os.hostname(); os.homedir(); os.tmpdir();\n- os.cpus() — an array, one entry per processor core: os.cpus().length;\n- os.totalmem() and os.freemem() — memory in bytes; divide by 1024 three times for GB;\n- os.uptime() — seconds since the computer started; os.EOL — the line ending (\"\\n\" or \"\\r\\n\").",
          uz: "node:os dastur ishlayotgan kompyuterni tavsiflaydi. Serverlar undan holat sahifalari va loglar uchun foydalanadi.\n- os.platform() va os.type() — \"linux\" / \"Linux\", \"darwin\", \"win32\";\n- os.arch() — \"x64\", \"arm64\"; os.hostname(); os.homedir(); os.tmpdir();\n- os.cpus() — massiv, har bir protsessor yadrosi uchun bitta element: os.cpus().length;\n- os.totalmem() va os.freemem() — baytlardagi xotira; GB uchun uch marta 1024 ga boʻling;\n- os.uptime() — kompyuter yonganidan beri soniyalar; os.EOL — qator oxiri belgisi (\"\\n\" yoki \"\\r\\n\").",
          ru: "node:os описывает компьютер, на котором работает программа. Серверы используют его для страниц состояния и логов.\n- os.platform() и os.type() — \"linux\" / \"Linux\", \"darwin\", \"win32\";\n- os.arch() — \"x64\", \"arm64\"; os.hostname(); os.homedir(); os.tmpdir();\n- os.cpus() — массив, по элементу на ядро процессора: os.cpus().length;\n- os.totalmem() и os.freemem() — память в байтах; для ГБ трижды делите на 1024;\n- os.uptime() — секунды с запуска компьютера; os.EOL — символ конца строки (\"\\n\" или \"\\r\\n\").",
        },
        code: `const os = require("node:os");
const gb = (bytes) => (bytes / 1024 ** 3).toFixed(1);

console.log(\`\${os.type()} \${os.arch()}, \${os.cpus().length} cores\`);
console.log(\`Memory: \${gb(os.freemem())} GB free of \${gb(os.totalmem())} GB\`);
console.log("Home:", os.homedir());`,
      },
    ],
    examples: [
      {
        title: { en: "Readable file sizes", uz: "Oʻqilishi oson fayl hajmlari", ru: "Понятные размеры файлов" },
        body: { en: "A helper used by file managers and dashboards.", uz: "Fayl menejerlari va dashboardlarda ishlatiladigan yordamchi funksiya.", ru: "Помощник, который используют файловые менеджеры и панели." },
        code: `function formatBytes(bytes) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return unit === 0 ? \`\${value} B\` : \`\${value.toFixed(1)} \${units[unit]}\`;
}

console.log(formatBytes(500));        // 500 B
console.log(formatBytes(1536));       // 1.5 KB
console.log(formatBytes(8589934592)); // 8.0 GB`,
        output: "500 B\n1.5 KB\n8.0 GB",
      },
    ],
    recap: [
      { en: "Build paths with path.join and path.resolve, never with + and \"/\".", uz: "Yoʻllarni + va \"/\" bilan emas, path.join va path.resolve bilan tuzing.", ru: "Собирайте пути через path.join и path.resolve, а не через + и \"/\"." },
      { en: "basename, dirname, extname and parse take a path apart.", uz: "basename, dirname, extname va parse yoʻlni qismlarga ajratadi.", ru: "basename, dirname, extname и parse разбирают путь на части." },
      { en: "os reports the platform, processors, memory and home folder.", uz: "os platforma, protsessorlar, xotira va uy papkasi haqida xabar beradi.", ru: "os сообщает платформу, процессоры, память и домашнюю папку." },
    ],
  },
  {
    number: 68,
    title: { en: "File System", uz: "Fayl tizimi (File System)", ru: "Файловая система" },
    summary: {
      en: "Reading, writing, appending and deleting files and folders with node:fs: sync, callback and promise styles.",
      uz: "node:fs bilan fayl va papkalarni oʻqish, yozish, qoʻshish va oʻchirish: sinxron, callback va promise uslublari.",
      ru: "Чтение, запись, дополнение и удаление файлов и папок через node:fs: синхронный стиль, колбэки и промисы.",
    },
    objectives: [
      { en: "Read and write text and JSON files.", uz: "Matn va JSON fayllarni oʻqish va yozish.", ru: "Читать и записывать текстовые и JSON-файлы." },
      { en: "Choose between the sync, callback and promise APIs.", uz: "Sinxron, callback va promise API’lari orasidan tanlash.", ru: "Выбирать между синхронным API, колбэками и промисами." },
      { en: "Handle errors such as ENOENT instead of letting the program crash.", uz: "Dasturni qulatish oʻrniga ENOENT kabi xatolarni qayta ishlash.", ru: "Обрабатывать ошибки вроде ENOENT, а не давать программе упасть." },
    ],
    sections: [
      {
        heading: { en: "Three styles of the same API", uz: "Bitta API’ning uch uslubi", ru: "Три стиля одного API" },
        body: {
          en: "node:fs offers every operation three times:\n- synchronous: fs.readFileSync — simple, but blocks the program until the disk answers. Fine for scripts and start-up, wrong inside a server;\n- callback: fs.readFile(path, \"utf8\", (err, data) => { … }) — the original non-blocking style; the first argument of the callback is the error;\n- promises: require(\"node:fs/promises\") with async/await — non-blocking and easy to read. Use it in new code.\nWithout an encoding (\"utf8\") you get a Buffer of bytes, not text.",
          uz: "node:fs har bir amalni uch xil taklif qiladi:\n- sinxron: fs.readFileSync — oddiy, lekin disk javob bermaguncha dasturni bloklaydi. Skriptlar va ishga tushish uchun maʼqul, server ichida notoʻgʻri;\n- callback: fs.readFile(yoʻl, \"utf8\", (err, data) => { … }) — bloklanmaydigan dastlabki uslub; callbackning birinchi argumenti — xato;\n- promise: require(\"node:fs/promises\") async/await bilan — bloklanmaydi va oʻqish oson. Yangi kodda shundan foydalaning.\nKodlashsiz (\"utf8\") matn emas, baytlardan iborat Buffer olasiz.",
          ru: "node:fs предлагает каждую операцию трижды:\n- синхронно: fs.readFileSync — просто, но блокирует программу, пока диск не ответит. Подходит для скриптов и запуска, не подходит внутри сервера;\n- колбэк: fs.readFile(path, \"utf8\", (err, data) => { … }) — исходный неблокирующий стиль; первый аргумент колбэка — ошибка;\n- промисы: require(\"node:fs/promises\") с async/await — неблокирующе и легко читается. Используйте в новом коде.\nБез кодировки (\"utf8\") вы получите Buffer с байтами, а не текст.",
        },
        code: `const fs = require("node:fs");
const fsp = require("node:fs/promises");

// 1. sync
const a = fs.readFileSync("notes.txt", "utf8");

// 2. callback
fs.readFile("notes.txt", "utf8", (err, b) => {
  if (err) return console.error("Cannot read:", err.message);
  console.log(b);
});

// 3. promises
async function main() {
  const c = await fsp.readFile("notes.txt", "utf8");
  console.log(c);
}
main();`,
      },
      {
        heading: { en: "Writing, appending and folders", uz: "Yozish, qoʻshish va papkalar", ru: "Запись, дополнение и папки" },
        body: {
          en: "- writeFile replaces the whole file (and creates it); appendFile adds to the end.\n- mkdir(\"logs/2026\", { recursive: true }) creates the missing folders and does not fail if they exist.\n- readdir(folder) lists names; with { withFileTypes: true } you can ask isFile() / isDirectory().\n- stat(path) gives size and dates; rename moves or renames; unlink deletes a file; rm(folder, { recursive: true, force: true }) deletes a folder.\n- existsSync(path) is fine for a quick check, but it is better to try the operation and handle the error.",
          uz: "- writeFile butun faylni almashtiradi (va yaratadi); appendFile oxiriga qoʻshadi.\n- mkdir(\"logs/2026\", { recursive: true }) yetishmayotgan papkalarni yaratadi va ular mavjud boʻlsa xato bermaydi.\n- readdir(papka) nomlar roʻyxatini beradi; { withFileTypes: true } bilan isFile() / isDirectory() ni soʻrash mumkin.\n- stat(yoʻl) hajm va sanalarni beradi; rename koʻchiradi yoki nomini oʻzgartiradi; unlink faylni oʻchiradi; rm(papka, { recursive: true, force: true }) papkani oʻchiradi.\n- existsSync(yoʻl) tezkor tekshiruv uchun maʼqul, lekin amalni bajarib, xatoni qayta ishlash yaxshiroq.",
          ru: "- writeFile заменяет весь файл (и создаёт его); appendFile дописывает в конец.\n- mkdir(\"logs/2026\", { recursive: true }) создаёт недостающие папки и не падает, если они уже есть.\n- readdir(папка) возвращает имена; с { withFileTypes: true } можно спросить isFile() / isDirectory().\n- stat(путь) даёт размер и даты; rename перемещает или переименовывает; unlink удаляет файл; rm(папка, { recursive: true, force: true }) удаляет папку.\n- existsSync(путь) годится для быстрой проверки, но лучше выполнить операцию и обработать ошибку.",
        },
        code: `const fsp = require("node:fs/promises");
const path = require("node:path");

async function saveLog(message) {
  const dir = path.join(__dirname, "logs");
  await fsp.mkdir(dir, { recursive: true });
  await fsp.appendFile(path.join(dir, "app.log"), message + "\\n");
}

saveLog("Server started").then(() => console.log("Saved"));`,
      },
      {
        heading: { en: "JSON files and errors", uz: "JSON fayllar va xatolar", ru: "JSON-файлы и ошибки" },
        body: {
          en: "A JSON file is text: read it, then JSON.parse; to save, JSON.stringify(data, null, 2) and write it.\nFile operations fail for normal reasons, and every error has a code:\n- ENOENT — no such file or folder; EEXIST — already exists; EISDIR — a folder where a file was expected; EACCES — no permission.\nCatch them with try/catch around await, check err.code, and answer with a clear message or a default value. A JSON.parse of a broken file throws a SyntaxError: catch that too.",
          uz: "JSON fayl — matn: uni oʻqing, keyin JSON.parse qiling; saqlash uchun JSON.stringify(data, null, 2) qilib yozing.\nFayl amallari oddiy sabablarga koʻra muvaffaqiyatsiz boʻladi va har bir xatoning kodi bor:\n- ENOENT — bunday fayl yoki papka yoʻq; EEXIST — allaqachon mavjud; EISDIR — fayl kutilgan joyda papka; EACCES — ruxsat yoʻq.\nUlarni await atrofidagi try/catch bilan ushlang, err.code’ni tekshiring va aniq xabar yoki default qiymat bilan javob bering. Buzilgan faylni JSON.parse qilish SyntaxError beradi: uni ham ushlang.",
          ru: "JSON-файл — это текст: прочитайте его, затем JSON.parse; чтобы сохранить — JSON.stringify(data, null, 2) и запишите.\nФайловые операции падают по обычным причинам, и у каждой ошибки есть код:\n- ENOENT — нет такого файла или папки; EEXIST — уже существует; EISDIR — папка там, где ждали файл; EACCES — нет прав.\nЛовите их через try/catch вокруг await, проверяйте err.code и отвечайте понятным сообщением или значением по умолчанию. JSON.parse испорченного файла бросает SyntaxError — ловите и её.",
        },
        code: `const fsp = require("node:fs/promises");

async function loadUsers() {
  try {
    const text = await fsp.readFile("users.json", "utf8");
    return JSON.parse(text);
  } catch (err) {
    if (err.code === "ENOENT") return []; // no file yet: start empty
    throw err; // anything else is a real problem
  }
}

async function saveUsers(users) {
  await fsp.writeFile("users.json", JSON.stringify(users, null, 2));
}`,
      },
    ],
    examples: [
      {
        title: { en: "A to-do list stored in a file", uz: "Faylda saqlanadigan vazifalar roʻyxati", ru: "Список дел в файле" },
        body: { en: "Load, change and save: the pattern of every small data tool.", uz: "Yuklash, oʻzgartirish va saqlash: har bir kichik maʼlumot vositasining andozasi.", ru: "Загрузить, изменить, сохранить: схема любого небольшого инструмента с данными." },
        code: `const fs = require("node:fs");
const FILE = "todos.json";

function load() {
  return fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : [];
}
function add(title) {
  const todos = load();
  todos.push({ id: todos.length + 1, title, done: false });
  fs.writeFileSync(FILE, JSON.stringify(todos, null, 2));
  return todos.length;
}

add("Learn fs");
console.log(load());`,
        output: "[ { id: 1, title: 'Learn fs', done: false } ]",
      },
    ],
    recap: [
      { en: "Use fs/promises with async/await in programs that serve users.", uz: "Foydalanuvchilarga xizmat qiluvchi dasturlarda fs/promises’ni async/await bilan ishlating.", ru: "В программах, обслуживающих пользователей, используйте fs/promises с async/await." },
      { en: "\"utf8\" turns bytes into text; JSON needs parse and stringify.", uz: "\"utf8\" baytlarni matnga aylantiradi; JSON uchun parse va stringify kerak.", ru: "\"utf8\" превращает байты в текст; для JSON нужны parse и stringify." },
      { en: "writeFile replaces, appendFile adds, mkdir needs { recursive: true }.", uz: "writeFile almashtiradi, appendFile qoʻshadi, mkdir’ga { recursive: true } kerak.", ru: "writeFile заменяет, appendFile дописывает, mkdir нужен { recursive: true }." },
      { en: "Check err.code (ENOENT, EEXIST) and answer clearly.", uz: "err.code’ni (ENOENT, EEXIST) tekshiring va aniq javob bering.", ru: "Проверяйте err.code (ENOENT, EEXIST) и отвечайте понятно." },
    ],
  },
  {
    number: 69,
    title: { en: "Events and EventEmitter", uz: "Events va EventEmitter", ru: "События и EventEmitter" },
    summary: {
      en: "Event-driven code: on, once, emit and off, custom emitters, the error event and the order listeners run in.",
      uz: "Hodisalarga asoslangan kod: on, once, emit va off, oʻz emitterlaringiz, error hodisasi va tinglovchilar tartibi.",
      ru: "Событийный код: on, once, emit и off, свои эмиттеры, событие error и порядок вызова слушателей.",
    },
    objectives: [
      { en: "Subscribe to events and emit them with data.", uz: "Hodisalarga obuna boʻlish va ularni maʼlumot bilan emit qilish.", ru: "Подписываться на события и генерировать их с данными." },
      { en: "Write a class that extends EventEmitter.", uz: "EventEmitter’dan meros oladigan class yozish.", ru: "Писать класс, наследующий EventEmitter." },
      { en: "Know that listeners run synchronously, in order, and that error events need a listener.", uz: "Tinglovchilar sinxron, tartib bilan ishlashini va error hodisasiga tinglovchi kerakligini bilish.", ru: "Знать, что слушатели вызываются синхронно и по порядку, а событию error нужен слушатель." },
    ],
    sections: [
      {
        heading: { en: "What an event is", uz: "Hodisa nima", ru: "Что такое событие" },
        body: {
          en: "An event is a message that something happened: a user connected, an order was paid, a file finished loading. One part of the program emits it, other parts listen and react, and neither has to know the other.\nMuch of Node.js works this way: an http server emits \"request\", a stream emits \"data\" and \"end\", process emits \"exit\". They all inherit from EventEmitter in node:events.",
          uz: "Hodisa — nimadir sodir boʻlgani haqidagi xabar: foydalanuvchi ulandi, buyurtma toʻlandi, fayl yuklab boʻlindi. Dasturning bir qismi uni emit qiladi, boshqa qismlari tinglaydi va javob beradi, hech biri boshqasini bilishi shart emas.\nNode.js’ning katta qismi shunday ishlaydi: http server \"request\", stream \"data\" va \"end\", process \"exit\" hodisalarini chiqaradi. Ularning hammasi node:events’dagi EventEmitter’dan meros oladi.",
          ru: "Событие — это сообщение о том, что что-то произошло: пользователь подключился, заказ оплачен, файл загрузился. Одна часть программы его генерирует, другие слушают и реагируют, и ни одной не нужно знать о другой.\nБольшая часть Node.js работает так: http-сервер генерирует \"request\", поток — \"data\" и \"end\", process — \"exit\". Все они наследуют EventEmitter из node:events.",
        },
      },
      {
        heading: { en: "on, once, emit, off", uz: "on, once, emit, off", ru: "on, once, emit, off" },
        body: {
          en: "- emitter.on(name, listener) — listen every time (addListener is the same);\n- emitter.once(name, listener) — listen only the first time;\n- emitter.emit(name, ...data) — call every listener of that name with the data; returns true if there was any;\n- emitter.off(name, listener) — stop listening (you need the same function, so keep it in a variable);\n- emitter.listenerCount(name) — how many listeners there are.\nListeners run synchronously and in the order they were added: emit returns only after all of them have finished.",
          uz: "- emitter.on(nom, tinglovchi) — har safar tinglash (addListener ham xuddi shunday);\n- emitter.once(nom, tinglovchi) — faqat birinchi marta tinglash;\n- emitter.emit(nom, ...maʼlumot) — shu nomdagi har bir tinglovchini maʼlumot bilan chaqiradi; birorta boʻlsa true qaytaradi;\n- emitter.off(nom, tinglovchi) — tinglashni toʻxtatadi (aynan oʻsha funksiya kerak, shuning uchun uni oʻzgaruvchida saqlang);\n- emitter.listenerCount(nom) — tinglovchilar soni.\nTinglovchilar sinxron va qoʻshilgan tartibda ishlaydi: emit ularning hammasi tugagandan keyingina qaytadi.",
          ru: "- emitter.on(имя, слушатель) — слушать каждый раз (addListener — то же самое);\n- emitter.once(имя, слушатель) — слушать только первый раз;\n- emitter.emit(имя, ...данные) — вызвать каждого слушателя с этим именем и данными; возвращает true, если слушатели были;\n- emitter.off(имя, слушатель) — перестать слушать (нужна та же функция, поэтому храните её в переменной);\n- emitter.listenerCount(имя) — сколько слушателей.\nСлушатели вызываются синхронно и в порядке добавления: emit возвращается только после того, как все они закончили.",
        },
        code: `const EventEmitter = require("node:events");
const chat = new EventEmitter();

const welcome = (name) => console.log(\`Welcome, \${name}!\`);
chat.on("join", welcome);
chat.once("join", () => console.log("First visitor today"));

chat.emit("join", "Ali");
chat.emit("join", "Vali");
chat.off("join", welcome);
console.log(chat.emit("join", "Sami")); // false: nobody listens`,
      },
      {
        heading: { en: "Your own emitter class and the error event", uz: "Oʻz emitter classingiz va error hodisasi", ru: "Свой класс-эмиттер и событие error" },
        body: {
          en: "Extend EventEmitter to give your own objects events. Call super() in the constructor, then this.emit(…) inside the methods.\nThe name \"error\" is special: emitting \"error\" without any listener throws the error and can crash the program. Every emitter that can fail should have an error listener.\nGood event names describe what happened, in the past tense or as noun:verb: \"order:placed\", \"user:joined\", \"done\".",
          uz: "Oʻz obyektlaringizga hodisalar berish uchun EventEmitter’dan meros oling. Konstruktorda super() ni chaqiring, keyin metodlar ichida this.emit(…) dan foydalaning.\n\"error\" nomi maxsus: tinglovchisiz \"error\" emit qilinsa, xato tashlanadi va dastur qulashi mumkin. Xato berishi mumkin boʻlgan har bir emitterda error tinglovchisi boʻlishi kerak.\nYaxshi hodisa nomlari nima boʻlganini oʻtgan zamonda yoki ot:feʼl koʻrinishida tasvirlaydi: \"order:placed\", \"user:joined\", \"done\".",
          ru: "Наследуйте EventEmitter, чтобы дать события своим объектам. Вызовите super() в конструкторе, затем this.emit(…) внутри методов.\nИмя \"error\" особое: если сгенерировать \"error\" без слушателя, ошибка будет выброшена и может уронить программу. У каждого эмиттера, который может сломаться, должен быть слушатель error.\nХорошие имена событий описывают произошедшее: в прошедшем времени или как существительное:глагол — \"order:placed\", \"user:joined\", \"done\".",
        },
        code: `const EventEmitter = require("node:events");

class Downloader extends EventEmitter {
  download(file) {
    if (!file.endsWith(".zip")) {
      this.emit("error", new Error(\`Unsupported file: \${file}\`));
      return;
    }
    this.emit("start", file);
    this.emit("done", file, 42);
  }
}

const d = new Downloader();
d.on("start", (file) => console.log("Downloading", file));
d.on("done", (file, mb) => console.log(\`\${file}: \${mb} MB\`));
d.on("error", (err) => console.error(err.message));

d.download("photos.zip");
d.download("movie.exe");`,
      },
    ],
    examples: [
      {
        title: { en: "Order of listeners", uz: "Tinglovchilar tartibi", ru: "Порядок слушателей" },
        body: { en: "emit is synchronous: the line after it runs last.", uz: "emit sinxron: undan keyingi qator oxirida bajariladi.", ru: "emit синхронный: строка после него выполняется последней." },
        code: `const EventEmitter = require("node:events");
const e = new EventEmitter();

e.on("ping", () => console.log("A"));
e.prependListener("ping", () => console.log("first"));
e.on("ping", () => console.log("B"));

e.emit("ping");
console.log("after emit");`,
        output: "first\nA\nB\nafter emit",
      },
    ],
    recap: [
      { en: "on listens always, once listens one time, off stops listening.", uz: "on doim tinglaydi, once bir marta tinglaydi, off tinglashni toʻxtatadi.", ru: "on слушает всегда, once — один раз, off прекращает слушать." },
      { en: "emit calls the listeners synchronously, in order, with its data.", uz: "emit tinglovchilarni sinxron, tartib bilan, oʻz maʼlumoti bilan chaqiradi.", ru: "emit вызывает слушателей синхронно, по порядку, со своими данными." },
      { en: "class X extends EventEmitter gives your objects events; always listen for \"error\".", uz: "class X extends EventEmitter obyektlaringizga hodisalar beradi; \"error\"ni doim tinglang.", ru: "class X extends EventEmitter даёт вашим объектам события; всегда слушайте \"error\"." },
    ],
  },
];
