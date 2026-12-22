import type { BackendLessonSource } from "./types.js";

/** Month 1, lessons 62–65: what Node.js is, the tools, the terminal and npm, modules. */
export const BACKEND_LESSONS_1: BackendLessonSource[] = [
  {
    number: 62,
    title: { en: "What Is Node.js?", uz: "Node.js nima?", ru: "Что такое Node.js?" },
    summary: {
      en: "JavaScript outside the browser: the V8 engine, the runtime, non-blocking I/O and your first script.",
      uz: "Brauzerdan tashqaridagi JavaScript: V8 dvigateli, runtime, bloklanmaydigan I/O va birinchi skriptingiz.",
      ru: "JavaScript вне браузера: движок V8, среда выполнения, неблокирующий ввод-вывод и ваш первый скрипт.",
    },
    objectives: [
      { en: "Explain what Node.js is and how it differs from JavaScript in the browser.", uz: "Node.js nima ekanini va u brauzerdagi JavaScriptdan nimasi bilan farq qilishini tushuntirish.", ru: "Объяснять, что такое Node.js и чем он отличается от JavaScript в браузере." },
      { en: "Describe non-blocking I/O and the event loop in simple words.", uz: "Bloklanmaydigan I/O va event loopni oddiy soʻzlar bilan tushuntirish.", ru: "Простыми словами описывать неблокирующий ввод-вывод и цикл событий (event loop)." },
      { en: "Run JavaScript with the node command and in the REPL.", uz: "JavaScriptni node buyrugʻi va REPL orqali ishga tushirish.", ru: "Запускать JavaScript командой node и в REPL." },
    ],
    sections: [
      {
        heading: { en: "A runtime for JavaScript", uz: "JavaScript uchun runtime", ru: "Среда выполнения для JavaScript" },
        body: {
          en: "Node.js is a runtime: a program that runs JavaScript outside the browser, on a computer or a server. It was created by Ryan Dahl in 2009.\nInside it works the V8 engine (the same one as in Google Chrome), which turns JavaScript into machine code, and the libuv library, which talks to files, the network and timers.\n- Node.js is not a language and not a framework: the language is still JavaScript.\n- With Node.js you write web servers and APIs, command-line tools, scripts that work with files, and real-time apps (chats, games).\n- npm, Vite, ESLint and many tools you already used are themselves written in Node.js.",
          uz: "Node.js — bu runtime: JavaScriptni brauzerdan tashqarida, kompyuter yoki serverda ishga tushiradigan dastur. Uni 2009-yilda Rayan Dal (Ryan Dahl) yaratgan.\nUning ichida V8 dvigateli (Google Chrome’dagi bilan bir xil) JavaScriptni mashina kodiga aylantiradi, libuv kutubxonasi esa fayllar, tarmoq va taymerlar bilan ishlaydi.\n- Node.js til ham, framework ham emas: til baribir JavaScript.\n- Node.js bilan veb-serverlar va API, buyruqlar satri (CLI) vositalari, fayllar bilan ishlovchi skriptlar va real vaqt ilovalari (chat, oʻyinlar) yoziladi.\n- Siz ishlatgan npm, Vite, ESLint kabi koʻplab vositalarning oʻzi Node.js’da yozilgan.",
          ru: "Node.js — это среда выполнения (runtime): программа, которая запускает JavaScript вне браузера, на компьютере или сервере. Её создал Райан Дал (Ryan Dahl) в 2009 году.\nВнутри работает движок V8 (тот же, что в Google Chrome), который превращает JavaScript в машинный код, и библиотека libuv, которая работает с файлами, сетью и таймерами.\n- Node.js — не язык и не фреймворк: язык по-прежнему JavaScript.\n- На Node.js пишут веб-серверы и API, инструменты командной строки, скрипты для работы с файлами и приложения реального времени (чаты, игры).\n- npm, Vite, ESLint и многие знакомые вам инструменты сами написаны на Node.js.",
        },
      },
      {
        heading: { en: "Browser JavaScript and Node.js", uz: "Brauzerdagi JavaScript va Node.js", ru: "JavaScript в браузере и Node.js" },
        body: {
          en: "The language is the same, but the environment gives different tools.\n- The browser has window, document, the DOM, alert and localStorage. Node.js has none of them.\n- Node.js has what a page must never have: the file system (fs), the process (process), the operating system (os) and network servers (http).\n- In the browser the user opens your code; in Node.js you start it yourself with node file.js.\nSo console.log works everywhere, but document.getElementById only works in the browser.",
          uz: "Til bir xil, ammo muhit turli vositalar beradi.\n- Brauzerda window, document, DOM, alert va localStorage bor. Node.js’da ularning hech biri yoʻq.\n- Node.js’da esa sahifada boʻlishi mumkin boʻlmagan narsalar bor: fayl tizimi (fs), jarayon (process), operatsion tizim (os) va tarmoq serverlari (http).\n- Brauzerda kodingizni foydalanuvchi ochadi; Node.js’da uni oʻzingiz node fayl.js bilan ishga tushirasiz.\nShuning uchun console.log hamma joyda ishlaydi, document.getElementById esa faqat brauzerda.",
          ru: "Язык тот же, но среда даёт разные инструменты.\n- В браузере есть window, document, DOM, alert и localStorage. В Node.js ничего этого нет.\n- Зато в Node.js есть то, чего у страницы быть не должно: файловая система (fs), процесс (process), операционная система (os) и сетевые серверы (http).\n- В браузере ваш код открывает пользователь; в Node.js вы запускаете его сами командой node file.js.\nПоэтому console.log работает везде, а document.getElementById — только в браузере.",
        },
        code: `// Works in both places
console.log("Hello!");

// Node.js only
console.log(process.platform); // "linux", "darwin" or "win32"

// Browser only: in Node.js this throws
// ReferenceError: document is not defined
// document.getElementById("app");`,
      },
      {
        heading: { en: "Non-blocking I/O and the event loop", uz: "Bloklanmaydigan I/O va event loop", ru: "Неблокирующий ввод-вывод и event loop" },
        body: {
          en: "I/O means input and output: reading a file, answering a request, waiting for a database. These things are slow compared with the processor.\nNode.js does not wait for them. It starts the work, goes on with the next lines, and when the work is done, the event loop calls your callback. One thread can therefore serve thousands of users.\n- Synchronous code runs first, line by line.\n- Callbacks of timers, files and requests run later, when their result is ready.\n- Long calculations (a loop of a billion steps) block everything: keep them out of a server.",
          uz: "I/O — kiritish va chiqarish: fayl oʻqish, soʻrovga javob berish, maʼlumotlar bazasini kutish. Bular protsessorga nisbatan sekin ishlar.\nNode.js ularni kutib turmaydi. U ishni boshlaydi, keyingi qatorlarga oʻtadi, ish tugagach esa event loop sizning callback funksiyangizni chaqiradi. Shu sababli bitta oqim (thread) minglab foydalanuvchiga xizmat qila oladi.\n- Sinxron kod birinchi boʻlib, qatorma-qator bajariladi.\n- Taymer, fayl va soʻrov callbacklari keyinroq, natijasi tayyor boʻlganda ishlaydi.\n- Uzoq hisob-kitoblar (milliard qadamli sikl) hamma narsani bloklaydi: ularni serverda ishlatmang.",
          ru: "I/O — это ввод и вывод: чтение файла, ответ на запрос, ожидание базы данных. По сравнению с процессором это медленно.\nNode.js их не ждёт. Он запускает работу, переходит к следующим строкам, а когда работа готова, event loop вызывает ваш колбэк. Поэтому один поток может обслуживать тысячи пользователей.\n- Синхронный код выполняется первым, строка за строкой.\n- Колбэки таймеров, файлов и запросов выполняются позже, когда готов результат.\n- Долгие вычисления (цикл на миллиард шагов) блокируют всё: не держите их в сервере.",
        },
        code: `console.log("1. Start");

setTimeout(() => {
  console.log("3. Timer finished");
}, 0);

console.log("2. End of the file");`,
      },
      {
        heading: { en: "Running your code", uz: "Kodni ishga tushirish", ru: "Запуск кода" },
        body: {
          en: "There are two ways to run JavaScript with Node.js.\n- The REPL: type node in the terminal and press Enter. Each line runs at once; .exit (or Ctrl + C twice) leaves it. Good for trying small things.\n- A file: save the code as index.js and run node index.js. This is how real programs run.\nIn CodeArena the checker runs your index.js in an isolated sandbox with Node.js 22 and compares what it does with the task.",
          uz: "JavaScriptni Node.js bilan ishga tushirishning ikki yoʻli bor.\n- REPL: terminalda node deb yozing va Enter bosing. Har bir qator darhol bajariladi; .exit (yoki ikki marta Ctrl + C) bilan chiqiladi. Kichik narsalarni sinash uchun qulay.\n- Fayl: kodni index.js sifatida saqlang va node index.js ni ishga tushiring. Haqiqiy dasturlar shunday ishlaydi.\nCodeArenada tekshiruvchi index.js faylingizni Node.js 22 oʻrnatilgan alohida sandboxda ishga tushiradi va natijani topshiriq bilan solishtiradi.",
          ru: "Запустить JavaScript в Node.js можно двумя способами.\n- REPL: наберите node в терминале и нажмите Enter. Каждая строка выполняется сразу; выход — .exit (или дважды Ctrl + C). Удобно, чтобы пробовать мелочи.\n- Файл: сохраните код как index.js и выполните node index.js. Так работают настоящие программы.\nВ CodeArena проверяющая система запускает ваш index.js в изолированной песочнице с Node.js 22 и сравнивает результат с заданием.",
        },
        code: `$ node -v
v22.12.0
$ node
> 2 + 3
5
> .exit
$ node index.js
Hello from Node.js!`,
      },
    ],
    examples: [
      {
        title: { en: "Your first Node.js script", uz: "Birinchi Node.js skriptingiz", ru: "Ваш первый скрипт на Node.js" },
        body: { en: "Save it as index.js and run node index.js.", uz: "Uni index.js sifatida saqlang va node index.js ni ishga tushiring.", ru: "Сохраните как index.js и запустите node index.js." },
        code: `const name = "CodeArena";
const year = 2026;

console.log(\`Hello from Node.js, \${name}!\`);
console.log("Node version:", process.version);
console.log("Next year:", year + 1);`,
        output: "Hello from Node.js, CodeArena!\nNode version: v22.12.0\nNext year: 2027",
      },
      {
        title: { en: "Order of execution", uz: "Bajarilish tartibi", ru: "Порядок выполнения" },
        body: { en: "Synchronous lines first, then the callbacks the event loop calls.", uz: "Avval sinxron qatorlar, keyin event loop chaqiradigan callbacklar.", ru: "Сначала синхронные строки, затем колбэки, которые вызывает event loop." },
        code: `setTimeout(() => console.log("timeout"), 0);
Promise.resolve().then(() => console.log("promise"));
console.log("sync");`,
        output: "sync\npromise\ntimeout",
      },
    ],
    recap: [
      { en: "Node.js runs JavaScript outside the browser using the V8 engine and libuv.", uz: "Node.js JavaScriptni brauzerdan tashqarida V8 dvigateli va libuv yordamida ishga tushiradi.", ru: "Node.js запускает JavaScript вне браузера с помощью движка V8 и libuv." },
      { en: "There is no DOM in Node.js, but there are fs, process, os and http.", uz: "Node.js’da DOM yoʻq, lekin fs, process, os va http bor.", ru: "В Node.js нет DOM, зато есть fs, process, os и http." },
      { en: "I/O is non-blocking: callbacks run when results are ready, after the synchronous code.", uz: "I/O bloklanmaydi: callbacklar natija tayyor boʻlganda, sinxron koddan keyin ishlaydi.", ru: "Ввод-вывод неблокирующий: колбэки выполняются, когда готов результат, после синхронного кода." },
      { en: "node file.js runs a file; node alone opens the REPL.", uz: "node fayl.js faylni ishga tushiradi; yolgʻiz node esa REPLni ochadi.", ru: "node file.js запускает файл; просто node открывает REPL." },
    ],
  },
  {
    number: 63,
    title: { en: "Development Environment", uz: "Development Environment (ishchi muhit)", ru: "Среда разработки" },
    summary: {
      en: "Installing Node.js LTS, checking versions, VS Code, project folders and environment variables.",
      uz: "Node.js LTS’ni oʻrnatish, versiyalarni tekshirish, VS Code, loyiha papkalari va muhit oʻzgaruvchilari.",
      ru: "Установка Node.js LTS, проверка версий, VS Code, папки проектов и переменные окружения.",
    },
    objectives: [
      { en: "Install the LTS version of Node.js and check node and npm versions.", uz: "Node.js’ning LTS versiyasini oʻrnatish hamda node va npm versiyalarini tekshirish.", ru: "Устанавливать LTS-версию Node.js и проверять версии node и npm." },
      { en: "Set up VS Code and a clean project folder.", uz: "VS Code va toza loyiha papkasini sozlash.", ru: "Настраивать VS Code и чистую папку проекта." },
      { en: "Read settings from environment variables with a safe default.", uz: "Sozlamalarni muhit oʻzgaruvchilaridan xavfsiz default qiymat bilan oʻqish.", ru: "Читать настройки из переменных окружения с безопасным значением по умолчанию." },
    ],
    sections: [
      {
        heading: { en: "Installing Node.js", uz: "Node.js’ni oʻrnatish", ru: "Установка Node.js" },
        body: {
          en: "Download Node.js from nodejs.org and choose the LTS version (Long Term Support): it gets fixes for about three years and is what companies use. The Current version has the newest features but changes often.\n- The installer adds two commands: node (runs JavaScript) and npm (installs packages).\n- Check them in a new terminal: node -v and npm -v.\n- Developers who switch between projects use a version manager: nvm (macOS, Linux) or nvm-windows, fnm. With it, nvm install --lts and nvm use 22 change the version per project.",
          uz: "Node.js’ni nodejs.org saytidan yuklab oling va LTS (Long Term Support) versiyasini tanlang: u taxminan uch yil davomida tuzatishlar oladi va kompaniyalar aynan undan foydalanadi. Current versiyada eng yangi imkoniyatlar bor, lekin u tez-tez oʻzgaradi.\n- Oʻrnatuvchi ikkita buyruq qoʻshadi: node (JavaScriptni ishga tushiradi) va npm (paketlarni oʻrnatadi).\n- Ularni yangi terminalda tekshiring: node -v va npm -v.\n- Loyihalar orasida almashadigan dasturchilar versiya menejeridan foydalanadi: nvm (macOS, Linux) yoki nvm-windows, fnm. U bilan nvm install --lts va nvm use 22 har bir loyiha uchun versiyani almashtiradi.",
          ru: "Скачайте Node.js с nodejs.org и выберите версию LTS (Long Term Support): она получает исправления около трёх лет, и именно её используют компании. Версия Current содержит новейшие возможности, но часто меняется.\n- Установщик добавляет две команды: node (запускает JavaScript) и npm (устанавливает пакеты).\n- Проверьте их в новом терминале: node -v и npm -v.\n- Разработчики, которые переключаются между проектами, используют менеджер версий: nvm (macOS, Linux) или nvm-windows, fnm. С ним nvm install --lts и nvm use 22 меняют версию для проекта.",
        },
        code: `$ node -v
v22.12.0
$ npm -v
10.9.0
$ nvm install --lts   # optional: with a version manager
$ nvm use 22`,
      },
      {
        heading: { en: "Editor and project folder", uz: "Muharrir va loyiha papkasi", ru: "Редактор и папка проекта" },
        body: {
          en: "VS Code is the most common editor for Node.js. Useful extensions: ESLint (finds mistakes), Prettier (formats code) and the built-in debugger (Run and Debug).\nKeep every project in its own folder, with a clear structure from the first day:\n- index.js or src/index.js: where the program starts;\n- package.json: the project's name, scripts and dependencies (next lesson);\n- node_modules/: installed packages, never edited by hand and never committed;\n- .gitignore: lists node_modules and .env so Git skips them.\nThe integrated terminal (Ctrl + `) opens in the project folder, so node index.js works at once.",
          uz: "VS Code — Node.js uchun eng koʻp ishlatiladigan muharrir. Foydali kengaytmalar: ESLint (xatolarni topadi), Prettier (kodni formatlaydi) va oʻrnatilgan debugger (Run and Debug).\nHar bir loyihani alohida papkada, birinchi kundan aniq tuzilma bilan saqlang:\n- index.js yoki src/index.js: dastur shu yerdan boshlanadi;\n- package.json: loyiha nomi, skriptlari va bogʻliqliklari (keyingi dars);\n- node_modules/: oʻrnatilgan paketlar, qoʻlda oʻzgartirilmaydi va commit qilinmaydi;\n- .gitignore: Git oʻtkazib yuborishi uchun node_modules va .env shu yerda yoziladi.\nIchki terminal (Ctrl + `) loyiha papkasida ochiladi, shuning uchun node index.js darhol ishlaydi.",
          ru: "VS Code — самый популярный редактор для Node.js. Полезные расширения: ESLint (находит ошибки), Prettier (форматирует код) и встроенный отладчик (Run and Debug).\nДержите каждый проект в своей папке с понятной структурой с первого дня:\n- index.js или src/index.js: отсюда начинается программа;\n- package.json: имя проекта, скрипты и зависимости (следующий урок);\n- node_modules/: установленные пакеты, их не правят вручную и не коммитят;\n- .gitignore: здесь указаны node_modules и .env, чтобы Git их пропускал.\nВстроенный терминал (Ctrl + `) открывается в папке проекта, поэтому node index.js работает сразу.",
        },
        code: `my-first-app/
├── index.js
├── package.json
├── .gitignore      # node_modules  and  .env
└── node_modules/   # created by npm install`,
      },
      {
        heading: { en: "Environment variables", uz: "Muhit oʻzgaruvchilari (environment variables)", ru: "Переменные окружения" },
        body: {
          en: "The same code runs on your laptop and on a server, but with different settings: the port, the database address, the mode. These settings live outside the code, in environment variables, and Node.js reads them from process.env.\n- Every value in process.env is a string or undefined: convert numbers with Number().\n- Always give a default for development: process.env.PORT ?? \"3000\".\n- NODE_ENV is usually development, test or production.\n- Secrets (passwords, keys) go in a .env file that is never committed. Node.js 20+ loads it with node --env-file=.env index.js.",
          uz: "Bitta kod noutbukingizda ham, serverda ham ishlaydi, lekin sozlamalari turlicha: port, maʼlumotlar bazasi manzili, rejim. Bu sozlamalar koddan tashqarida, muhit oʻzgaruvchilarida saqlanadi va Node.js ularni process.env’dan oʻqiydi.\n- process.env’dagi har bir qiymat satr (string) yoki undefined: sonlarni Number() bilan oʻgiring.\n- Development uchun har doim default qiymat bering: process.env.PORT ?? \"3000\".\n- NODE_ENV odatda development, test yoki production boʻladi.\n- Maxfiy maʼlumotlar (parollar, kalitlar) hech qachon commit qilinmaydigan .env faylida turadi. Node.js 20+ uni node --env-file=.env index.js bilan yuklaydi.",
          ru: "Один и тот же код работает на ноутбуке и на сервере, но с разными настройками: порт, адрес базы данных, режим. Эти настройки живут вне кода, в переменных окружения, и Node.js читает их из process.env.\n- Каждое значение в process.env — строка или undefined: числа преобразуйте через Number().\n- Всегда задавайте значение по умолчанию для разработки: process.env.PORT ?? \"3000\".\n- NODE_ENV обычно равен development, test или production.\n- Секреты (пароли, ключи) хранятся в файле .env, который никогда не коммитят. Node.js 20+ загружает его командой node --env-file=.env index.js.",
        },
        code: `const port = Number(process.env.PORT ?? "3000");
const mode = process.env.NODE_ENV || "development";

console.log(\`Mode: \${mode}, port: \${port}\`);`,
      },
    ],
    examples: [
      {
        title: { en: "Checking the environment", uz: "Muhitni tekshirish", ru: "Проверка окружения" },
        body: { en: "A small script that prints what a new teammate needs to know.", uz: "Yangi jamoadoshga kerakli maʼlumotni chiqaradigan kichik skript.", ru: "Небольшой скрипт, который печатает то, что нужно знать новому участнику команды." },
        code: `const major = Number(process.versions.node.split(".")[0]);

console.log("Node.js:", process.version);
console.log("Platform:", process.platform);
console.log(major >= 20 ? "Version OK" : "Please install Node.js 20 or newer");`,
        output: "Node.js: v22.12.0\nPlatform: linux\nVersion OK",
      },
    ],
    recap: [
      { en: "Install the LTS version; check it with node -v and npm -v.", uz: "LTS versiyasini oʻrnating; uni node -v va npm -v bilan tekshiring.", ru: "Устанавливайте LTS-версию; проверяйте её командами node -v и npm -v." },
      { en: "One folder per project; node_modules and .env are never committed.", uz: "Har bir loyiha uchun bitta papka; node_modules va .env hech qachon commit qilinmaydi.", ru: "Одна папка на проект; node_modules и .env никогда не коммитят." },
      { en: "Settings come from process.env as strings, always with a default.", uz: "Sozlamalar process.env’dan satr sifatida, har doim default qiymat bilan olinadi.", ru: "Настройки берутся из process.env как строки, всегда со значением по умолчанию." },
    ],
  },
  {
    number: 64,
    title: { en: "Terminal, CLI and npm", uz: "Terminal, CLI va NPM", ru: "Терминал, CLI и npm" },
    summary: {
      en: "Terminal commands, command-line arguments, package.json, npm scripts and installing packages.",
      uz: "Terminal buyruqlari, buyruqlar satri argumentlari, package.json, npm skriptlari va paket oʻrnatish.",
      ru: "Команды терминала, аргументы командной строки, package.json, скрипты npm и установка пакетов.",
    },
    objectives: [
      { en: "Move around folders and create files with terminal commands.", uz: "Terminal buyruqlari bilan papkalar boʻylab yurish va fayllar yaratish.", ru: "Перемещаться по папкам и создавать файлы командами терминала." },
      { en: "Create package.json, add scripts and install dependencies with npm.", uz: "package.json yaratish, skriptlar qoʻshish va npm bilan bogʻliqliklarni oʻrnatish.", ru: "Создавать package.json, добавлять скрипты и устанавливать зависимости через npm." },
      { en: "Read command-line arguments from process.argv and report errors with an exit code.", uz: "Buyruqlar satri argumentlarini process.argv’dan oʻqish va xatolarni exit code bilan bildirish.", ru: "Читать аргументы командной строки из process.argv и сообщать об ошибках кодом выхода." },
    ],
    sections: [
      {
        heading: { en: "Terminal basics", uz: "Terminal asoslari", ru: "Основы терминала" },
        body: {
          en: "The terminal (command line) is a text window where you type commands. A CLI (command-line interface) is a program you use there, like node, npm or git.\n- pwd: shows the current folder; ls (dir on Windows): lists files.\n- cd folder: goes into a folder; cd ..: one level up.\n- mkdir name: creates a folder; touch file (or New-Item on Windows): creates a file.\n- rm file: deletes a file. Careful: there is no recycle bin.\n- clear: cleans the screen; the Up arrow repeats the previous command; Tab completes names.",
          uz: "Terminal (buyruqlar satri) — buyruqlar yoziladigan matnli oyna. CLI (command-line interface) — shu yerda ishlatiladigan dastur, masalan node, npm yoki git.\n- pwd: joriy papkani koʻrsatadi; ls (Windows’da dir): fayllar roʻyxati.\n- cd papka: papkaga kiradi; cd ..: bir daraja yuqoriga.\n- mkdir nom: papka yaratadi; touch fayl (Windows’da New-Item): fayl yaratadi.\n- rm fayl: faylni oʻchiradi. Ehtiyot boʻling: savatcha yoʻq.\n- clear: ekranni tozalaydi; yuqori strelka oldingi buyruqni qaytaradi; Tab nomlarni toʻldiradi.",
          ru: "Терминал (командная строка) — текстовое окно, где вводят команды. CLI (интерфейс командной строки) — программа, которой там пользуются, например node, npm или git.\n- pwd: показывает текущую папку; ls (dir в Windows): список файлов.\n- cd папка: перейти в папку; cd ..: на уровень вверх.\n- mkdir имя: создать папку; touch файл (New-Item в Windows): создать файл.\n- rm файл: удалить файл. Осторожно: корзины нет.\n- clear: очистить экран; стрелка вверх повторяет прошлую команду; Tab дополняет имена.",
        },
        code: `$ mkdir todo-cli
$ cd todo-cli
$ touch index.js
$ ls
index.js
$ node index.js`,
      },
      {
        heading: { en: "npm and package.json", uz: "npm va package.json", ru: "npm и package.json" },
        body: {
          en: "npm (Node Package Manager) installs code written by other developers (packages) from npmjs.com and runs your project's scripts.\n- npm init -y creates package.json with default answers.\n- npm install express (npm i express) adds a dependency: it goes to node_modules and to \"dependencies\" in package.json.\n- npm install -D nodemon adds a development-only tool to \"devDependencies\".\n- package-lock.json records the exact versions; commit it.\n- On a new computer, npm install installs everything package.json lists.\n- Scripts: \"start\" runs with npm start; any other script runs with npm run name, for example npm run dev.",
          uz: "npm (Node Package Manager) boshqa dasturchilar yozgan kodni (paketlarni) npmjs.com’dan oʻrnatadi va loyihangiz skriptlarini ishga tushiradi.\n- npm init -y standart javoblar bilan package.json yaratadi.\n- npm install express (npm i express) bogʻliqlik qoʻshadi: u node_modules’ga va package.json’dagi \"dependencies\"ga yoziladi.\n- npm install -D nodemon faqat development uchun vositani \"devDependencies\"ga qoʻshadi.\n- package-lock.json aniq versiyalarni yozib qoʻyadi; uni commit qiling.\n- Yangi kompyuterda npm install package.json’dagi hamma narsani oʻrnatadi.\n- Skriptlar: \"start\" npm start bilan ishlaydi; boshqa har qanday skript npm run nom bilan, masalan npm run dev.",
          ru: "npm (Node Package Manager) устанавливает код других разработчиков (пакеты) с npmjs.com и запускает скрипты вашего проекта.\n- npm init -y создаёт package.json с ответами по умолчанию.\n- npm install express (npm i express) добавляет зависимость: она попадает в node_modules и в \"dependencies\" в package.json.\n- npm install -D nodemon добавляет инструмент только для разработки в \"devDependencies\".\n- package-lock.json фиксирует точные версии; его коммитят.\n- На новом компьютере npm install ставит всё, что перечислено в package.json.\n- Скрипты: \"start\" запускается через npm start; любой другой — через npm run имя, например npm run dev.",
        },
        code: `{
  "name": "todo-cli",
  "version": "1.0.0",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "dev": "node --watch index.js"
  },
  "dependencies": {
    "express": "^5.1.0"
  },
  "devDependencies": {
    "nodemon": "^3.1.9"
  }
}`,
      },
      {
        heading: { en: "Command-line arguments", uz: "Buyruqlar satri argumentlari", ru: "Аргументы командной строки" },
        body: {
          en: "When you run node index.js add 2 3, Node.js puts the words into the array process.argv:\n- process.argv[0] is the path of node, process.argv[1] the path of your file;\n- your own arguments start at index 2, so use process.argv.slice(2).\nArguments are always strings: \"2\" + \"3\" is \"23\", so convert with Number().\nA good CLI explains how to use it when the input is wrong: print a usage line with console.error and end with process.exit(1). Exit code 0 means success, anything else means an error; scripts and CI read it.",
          uz: "node index.js add 2 3 ni ishga tushirsangiz, Node.js soʻzlarni process.argv massiviga joylaydi:\n- process.argv[0] — node’ning yoʻli, process.argv[1] — faylingiz yoʻli;\n- sizning argumentlaringiz 2-indeksdan boshlanadi, shuning uchun process.argv.slice(2) dan foydalaning.\nArgumentlar har doim satr: \"2\" + \"3\" — \"23\", shuning uchun Number() bilan oʻgiring.\nYaxshi CLI notoʻgʻri kiritilganda qanday ishlatishni tushuntiradi: console.error bilan foydalanish qatorini chiqaring va process.exit(1) bilan tugating. 0 exit code muvaffaqiyatni, boshqasi xatoni bildiradi; skriptlar va CI uni oʻqiydi.",
          ru: "Когда вы запускаете node index.js add 2 3, Node.js кладёт слова в массив process.argv:\n- process.argv[0] — путь к node, process.argv[1] — путь к вашему файлу;\n- ваши аргументы начинаются с индекса 2, поэтому используйте process.argv.slice(2).\nАргументы всегда строки: \"2\" + \"3\" — это \"23\", поэтому преобразуйте их через Number().\nХороший CLI объясняет, как им пользоваться, если ввод неверный: выведите строку использования через console.error и завершите process.exit(1). Код выхода 0 означает успех, любой другой — ошибку; его читают скрипты и CI.",
        },
        code: `// node index.js Ali
const [name] = process.argv.slice(2);

if (!name) {
  console.error("Usage: node index.js <name>");
  process.exit(1);
}

console.log(\`Hello, \${name}!\`);`,
      },
    ],
    examples: [
      {
        title: { en: "A tiny calculator CLI", uz: "Kichik kalkulyator CLI", ru: "Маленький CLI-калькулятор" },
        body: { en: "Run node index.js mul 4 5.", uz: "node index.js mul 4 5 ni ishga tushiring.", ru: "Запустите node index.js mul 4 5." },
        code: `const [op, a, b] = process.argv.slice(2);
const x = Number(a);
const y = Number(b);
const ops = { add: x + y, sub: x - y, mul: x * y };

if (!(op in ops) || Number.isNaN(x) || Number.isNaN(y)) {
  console.error("Usage: node index.js <add|sub|mul> <a> <b>");
  process.exit(1);
}
console.log(ops[op]);`,
        output: "20",
      },
    ],
    recap: [
      { en: "cd, ls, mkdir and pwd move around and create folders.", uz: "cd, ls, mkdir va pwd papkalar boʻylab yurish va ularni yaratish uchun.", ru: "cd, ls, mkdir и pwd — чтобы перемещаться по папкам и создавать их." },
      { en: "npm init -y, npm install, npm install -D and npm run manage a project.", uz: "npm init -y, npm install, npm install -D va npm run loyihani boshqaradi.", ru: "npm init -y, npm install, npm install -D и npm run управляют проектом." },
      { en: "Your arguments are process.argv.slice(2), always strings.", uz: "Sizning argumentlaringiz — process.argv.slice(2), har doim satr.", ru: "Ваши аргументы — process.argv.slice(2), всегда строки." },
      { en: "Wrong input: a usage line on stderr and process.exit(1).", uz: "Notoʻgʻri kiritish: stderr’ga foydalanish qatori va process.exit(1).", ru: "Неверный ввод: строка использования в stderr и process.exit(1)." },
    ],
  },
  {
    number: 65,
    title: { en: "Node.js Modules", uz: "Node.js modullari", ru: "Модули Node.js" },
    summary: {
      en: "Splitting code into files: CommonJS require and module.exports, ES modules, and built-in modules.",
      uz: "Kodni fayllarga boʻlish: CommonJS require va module.exports, ES modullar va oʻrnatilgan modullar.",
      ru: "Разделение кода на файлы: CommonJS require и module.exports, ES-модули и встроенные модули.",
    },
    objectives: [
      { en: "Export functions with module.exports and load them with require.", uz: "Funksiyalarni module.exports bilan eksport qilish va require bilan yuklash.", ru: "Экспортировать функции через module.exports и загружать их через require." },
      { en: "Tell CommonJS and ES modules apart and know when each is used.", uz: "CommonJS va ES modullarni farqlash va har biri qachon ishlatilishini bilish.", ru: "Различать CommonJS и ES-модули и знать, когда используется каждый." },
      { en: "Use built-in modules with the node: prefix.", uz: "Oʻrnatilgan modullarni node: prefiksi bilan ishlatish.", ru: "Использовать встроенные модули с префиксом node:." },
    ],
    sections: [
      {
        heading: { en: "Why modules", uz: "Nega modullar kerak", ru: "Зачем нужны модули" },
        body: {
          en: "A module is one file with its own scope: its variables are private unless the file exports them. Modules keep code small, reusable and testable.\nThere are three kinds:\n- built-in modules that come with Node.js: fs, path, os, events, http…;\n- your own modules: files of your project, loaded with a relative path such as ./math;\n- packages from npm, installed into node_modules, loaded by name: require(\"express\").",
          uz: "Modul — oʻz scope’iga ega bitta fayl: fayl eksport qilmasa, uning oʻzgaruvchilari yopiq qoladi. Modullar kodni kichik, qayta ishlatiladigan va test qilinadigan qiladi.\nUch turi bor:\n- Node.js bilan birga keladigan oʻrnatilgan modullar: fs, path, os, events, http…;\n- oʻzingizning modullaringiz: loyiha fayllari, ./math kabi nisbiy yoʻl bilan yuklanadi;\n- npm paketlari: node_modules’ga oʻrnatiladi va nomi bilan yuklanadi: require(\"express\").",
          ru: "Модуль — это один файл со своей областью видимости: его переменные закрыты, пока файл их не экспортирует. Модули делают код небольшим, переиспользуемым и тестируемым.\nЕсть три вида:\n- встроенные модули, которые идут с Node.js: fs, path, os, events, http…;\n- ваши модули: файлы проекта, загружаются по относительному пути, например ./math;\n- пакеты из npm: ставятся в node_modules и загружаются по имени: require(\"express\").",
        },
      },
      {
        heading: { en: "CommonJS: require and module.exports", uz: "CommonJS: require va module.exports", ru: "CommonJS: require и module.exports" },
        body: {
          en: "CommonJS is Node.js's original module system and still the default for .js files without \"type\": \"module\".\n- module.exports is what a file gives to others: an object, a function or a class.\n- exports is a shortcut to the same object: exports.add = … works, but exports = { … } breaks the link and exports nothing. Prefer module.exports.\n- require(\"./math\") runs the file once, caches it and returns its module.exports. The .js extension may be left out.\n- Destructure what you need: const { add } = require(\"./math\");",
          uz: "CommonJS — Node.js’ning dastlabki modul tizimi va \"type\": \"module\" boʻlmagan .js fayllar uchun hali ham standart.\n- module.exports — faylning boshqalarga beradigan narsasi: obyekt, funksiya yoki class.\n- exports — oʻsha obyektga qisqa havola: exports.add = … ishlaydi, lekin exports = { … } bogʻlanishni uzadi va hech narsa eksport qilinmaydi. module.exports’ni afzal koʻring.\n- require(\"./math\") faylni bir marta ishga tushiradi, keshlaydi va uning module.exports’ini qaytaradi. .js kengaytmasini yozmasa ham boʻladi.\n- Keraklisini destrukturizatsiya qiling: const { add } = require(\"./math\");",
          ru: "CommonJS — исходная система модулей Node.js и до сих пор вариант по умолчанию для .js-файлов без \"type\": \"module\".\n- module.exports — то, что файл отдаёт другим: объект, функция или класс.\n- exports — короткая ссылка на тот же объект: exports.add = … работает, а exports = { … } разрывает связь и ничего не экспортирует. Предпочитайте module.exports.\n- require(\"./math\") выполняет файл один раз, кэширует его и возвращает его module.exports. Расширение .js можно не писать.\n- Берите нужное деструктуризацией: const { add } = require(\"./math\");",
        },
        code: `// math.js
function add(a, b) {
  return a + b;
}
function multiply(a, b) {
  return a * b;
}
module.exports = { add, multiply };

// index.js
const { add, multiply } = require("./math");
console.log(add(2, 3));      // 5
console.log(multiply(4, 5)); // 20`,
      },
      {
        heading: { en: "ES modules: import and export", uz: "ES modullar: import va export", ru: "ES-модули: import и export" },
        body: {
          en: "ES modules (ESM) are the standard module system of JavaScript, the same as in React and the browser. Node.js uses them for .mjs files, or for .js files when package.json has \"type\": \"module\".\n- export function add() {} and export default App; then import { add } from \"./math.js\"; (the extension is required).\n- import is static and hoisted; await can be used at the top level.\n- __dirname does not exist in ESM: use import.meta.dirname (Node.js 20.11+).\nNew projects usually choose ESM; many existing projects and tutorials use CommonJS, so you must read both. The CodeArena checker runs index.js as CommonJS, so write require and module.exports in the challenges.",
          uz: "ES modullar (ESM) — JavaScript’ning standart modul tizimi, React va brauzerdagi bilan bir xil. Node.js ularni .mjs fayllar uchun yoki package.json’da \"type\": \"module\" boʻlsa .js fayllar uchun ishlatadi.\n- export function add() {} va export default App; keyin import { add } from \"./math.js\"; (kengaytma majburiy).\n- import statik va yuqoriga koʻtariladi; await’ni yuqori darajada ishlatish mumkin.\n- ESM’da __dirname yoʻq: import.meta.dirname’dan foydalaning (Node.js 20.11+).\nYangi loyihalar odatda ESM’ni tanlaydi; koʻp mavjud loyihalar va darsliklar CommonJS’da, shuning uchun ikkalasini ham oʻqiy olishingiz kerak. CodeArena tekshiruvchisi index.js’ni CommonJS sifatida ishga tushiradi, shuning uchun topshiriqlarda require va module.exports yozing.",
          ru: "ES-модули (ESM) — стандартная система модулей JavaScript, та же, что в React и браузере. Node.js использует их для файлов .mjs или для .js, если в package.json указано \"type\": \"module\".\n- export function add() {} и export default App; затем import { add } from \"./math.js\"; (расширение обязательно).\n- import статичен и поднимается; await можно использовать на верхнем уровне.\n- В ESM нет __dirname: используйте import.meta.dirname (Node.js 20.11+).\nНовые проекты обычно выбирают ESM; многие существующие проекты и учебники используют CommonJS, поэтому нужно читать оба варианта. Проверяющая система CodeArena запускает index.js как CommonJS, поэтому в заданиях пишите require и module.exports.",
        },
        code: `// math.mjs  (or math.js with "type": "module")
export function add(a, b) {
  return a + b;
}
export default function square(n) {
  return n * n;
}

// index.mjs
import square, { add } from "./math.mjs";
console.log(add(2, 3), square(4)); // 5 16`,
      },
      {
        heading: { en: "Built-in modules", uz: "Oʻrnatilgan modullar", ru: "Встроенные модули" },
        body: {
          en: "Built-in modules need no installation. Write them with the node: prefix, which makes clear that the module comes from Node.js and not from npm.\n- node:fs — files and folders; node:path — paths; node:os — the operating system;\n- node:events — EventEmitter; node:http — web servers; node:crypto — random ids and hashes;\n- node:util — helpers such as util.format and util.promisify.",
          uz: "Oʻrnatilgan modullarni oʻrnatish shart emas. Ularni node: prefiksi bilan yozing: bu modul npm’dan emas, Node.js’ning oʻzidan ekanini aniq koʻrsatadi.\n- node:fs — fayl va papkalar; node:path — yoʻllar; node:os — operatsion tizim;\n- node:events — EventEmitter; node:http — veb-serverlar; node:crypto — tasodifiy id va xeshlar;\n- node:util — util.format va util.promisify kabi yordamchilar.",
          ru: "Встроенные модули не нужно устанавливать. Пишите их с префиксом node: — так видно, что модуль из самого Node.js, а не из npm.\n- node:fs — файлы и папки; node:path — пути; node:os — операционная система;\n- node:events — EventEmitter; node:http — веб-серверы; node:crypto — случайные id и хеши;\n- node:util — помощники вроде util.format и util.promisify.",
        },
        code: `const os = require("node:os");
const { randomUUID } = require("node:crypto");

console.log(os.platform()); // "linux"
console.log(randomUUID());  // e.g. "3b241101-e2bb-4255-8caf-4136c566a962"`,
      },
    ],
    examples: [
      {
        title: { en: "A greeting module", uz: "Salomlashish moduli", ru: "Модуль приветствия" },
        body: { en: "One file exports a function and a constant, another uses them.", uz: "Bir fayl funksiya va konstantani eksport qiladi, boshqasi ulardan foydalanadi.", ru: "Один файл экспортирует функцию и константу, другой их использует." },
        code: `// greet.js
const DEFAULT_NAME = "student";
function greet(name = DEFAULT_NAME) {
  return \`Salom, \${name}!\`;
}
module.exports = { greet, DEFAULT_NAME };

// index.js
const { greet } = require("./greet");
console.log(greet("Aziza"));
console.log(greet());`,
        output: "Salom, Aziza!\nSalom, student!",
      },
    ],
    recap: [
      { en: "A file is a module; nothing leaves it unless it is exported.", uz: "Fayl — modul; eksport qilinmagan hech narsa undan chiqmaydi.", ru: "Файл — это модуль; ничего не выходит из него без экспорта." },
      { en: "CommonJS: module.exports = { … } and require(\"./file\").", uz: "CommonJS: module.exports = { … } va require(\"./fayl\").", ru: "CommonJS: module.exports = { … } и require(\"./file\")." },
      { en: "Never write exports = { … }: it exports nothing.", uz: "Hech qachon exports = { … } deb yozmang: u hech narsa eksport qilmaydi.", ru: "Никогда не пишите exports = { … }: так ничего не экспортируется." },
      { en: "ESM uses import/export and \"type\": \"module\"; built-ins use the node: prefix.", uz: "ESM import/export va \"type\": \"module\"dan foydalanadi; oʻrnatilgan modullar node: prefiksi bilan yoziladi.", ru: "ESM использует import/export и \"type\": \"module\"; встроенные модули пишутся с префиксом node:." },
    ],
  },
];
