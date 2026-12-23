import type { L } from "./types.js";

/** Makes an item of a student checklist tickable: a stable code, and the lesson that teaches it. */
export interface ChecklistCheck {
  code: string;
  lesson: number;
}

/** Course-level study material of a backend track: stored in practice_materials, not lessons or challenges. */
export interface MaterialSource {
  code: string;
  kind: "OVERVIEW" | "TEACHER_GUIDE" | "STUDENT_CHECKLIST";
  title: L;
  intro: L;
  /** `checks`, when given, has one entry per item, in the same order. */
  sections: Array<{ heading: L; items: L[]; checks?: ChecklistCheck[] }>;
}

export const BACKEND_MATERIALS: MaterialSource[] = [
  {
    code: "backend-month-1-overview",
    kind: "OVERVIEW",
    title: { en: "Month 1 overview: Node.js foundations", uz: "1-oy overview: Node.js asoslari", ru: "Обзор 1-го месяца: основы Node.js" },
    intro: {
      en: "In the first month you learn how JavaScript runs on a computer and a server, and finish with a command-line file manager. Twelve lessons, each with theory, examples and graded challenges.",
      uz: "Birinchi oyda JavaScript kompyuter va serverda qanday ishlashini oʻrganasiz va buyruqlar satri fayl menejeri bilan yakunlaysiz. Oʻn ikki dars, har birida nazariya, misollar va baholanadigan topshiriqlar bor.",
      ru: "В первый месяц вы узнаете, как JavaScript работает на компьютере и сервере, и закончите файловым менеджером командной строки. Двенадцать уроков, в каждом — теория, примеры и проверяемые задания.",
    },
    sections: [
      {
        heading: { en: "Week 1: the runtime and the tools", uz: "1-hafta: runtime va vositalar", ru: "Неделя 1: среда выполнения и инструменты" },
        items: [
          { en: "1. What is Node.js? — V8, the event loop, the first script.", uz: "1. Node.js nima? — V8, event loop, birinchi skript.", ru: "1. Что такое Node.js? — V8, event loop, первый скрипт." },
          { en: "2. Development environment — LTS, VS Code, environment variables.", uz: "2. Development Environment — LTS, VS Code, muhit oʻzgaruvchilari.", ru: "2. Среда разработки — LTS, VS Code, переменные окружения." },
          { en: "3. Terminal, CLI and npm — commands, package.json, scripts, argv.", uz: "3. Terminal, CLI va NPM — buyruqlar, package.json, skriptlar, argv.", ru: "3. Терминал, CLI и npm — команды, package.json, скрипты, argv." },
        ],
      },
      {
        heading: { en: "Week 2: modules and the system", uz: "2-hafta: modullar va tizim", ru: "Неделя 2: модули и система" },
        items: [
          { en: "4. Node.js modules — require, module.exports, ES modules.", uz: "4. Node.js modullari — require, module.exports, ES modullar.", ru: "4. Модули Node.js — require, module.exports, ES-модули." },
          { en: "5. The global object and process — argv, env, exit codes.", uz: "5. Global obyekt va Process — argv, env, exit code’lar.", ru: "5. Глобальный объект и process — argv, env, коды выхода." },
          { en: "6. Path and OS modules — safe paths, system information.", uz: "6. Path va OS modullari — xavfsiz yoʻllar, tizim maʼlumotlari.", ru: "6. Модули path и os — безопасные пути, сведения о системе." },
        ],
      },
      {
        heading: { en: "Week 3: files, events and data", uz: "3-hafta: fayllar, hodisalar va maʼlumotlar", ru: "Неделя 3: файлы, события и данные" },
        items: [
          { en: "7. File system — read, write, JSON, errors.", uz: "7. File System — oʻqish, yozish, JSON, xatolar.", ru: "7. Файловая система — чтение, запись, JSON, ошибки." },
          { en: "8. Events and EventEmitter — on, once, emit, custom emitters.", uz: "8. Events va EventEmitter — on, once, emit, oʻz emitterlaringiz.", ru: "8. События и EventEmitter — on, once, emit, свои эмиттеры." },
          { en: "9. Buffers and streams — bytes, pipeline, Transform.", uz: "9. Buffer va Stream’lar — baytlar, pipeline, Transform.", ru: "9. Буферы и потоки — байты, pipeline, Transform." },
        ],
      },
      {
        heading: { en: "Week 4: the web and the project", uz: "4-hafta: veb va loyiha", ru: "Неделя 4: веб и проект" },
        items: [
          { en: "10. The HTTP module — requests, responses, status codes, JSON.", uz: "10. HTTP moduli — soʻrovlar, javoblar, status kodlari, JSON.", ru: "10. Модуль HTTP — запросы, ответы, коды состояния, JSON." },
          { en: "11. A Node.js web server — routing, request bodies, a REST API.", uz: "11. Node.js veb-server — routing, soʻrov body’si, REST API.", ru: "11. Веб-сервер на Node.js — маршруты, тело запроса, REST API." },
          { en: "12. Project: CLI file manager — everything together, safely.", uz: "12. Loyiha: CLI fayl menejeri — hammasi birgalikda, xavfsiz.", ru: "12. Проект: CLI-файловый менеджер — всё вместе и безопасно." },
        ],
      },
      {
        heading: { en: "How the practice works", uz: "Amaliyot qanday ishlaydi", ru: "Как устроена практика" },
        items: [
          { en: "Each lesson opens after the previous one is completed; challenges inside a lesson open one after another.", uz: "Har bir dars oldingisi tugagach ochiladi; dars ichidagi topshiriqlar ketma-ket ochiladi.", ru: "Каждый урок открывается после завершения предыдущего; задания внутри урока открываются по очереди." },
          { en: "Quizzes are checked on the server; code runs in an isolated Node.js 22 sandbox with a virtual file system and no network.", uz: "Quizlar serverda tekshiriladi; kod virtual fayl tizimi va tarmoqsiz alohida Node.js 22 sandboxida ishlaydi.", ru: "Тесты проверяются на сервере; код выполняется в изолированной песочнице Node.js 22 с виртуальной файловой системой и без сети." },
          { en: "XP is given once per challenge, on the first passing answer; every attempt is kept in your history.", uz: "XP har bir topshiriq uchun bir marta, birinchi toʻgʻri javobda beriladi; har bir urinish tarixingizda saqlanadi.", ru: "XP начисляется один раз за задание, при первом верном ответе; каждая попытка сохраняется в истории." },
        ],
      },
    ],
  },
  {
    code: "backend-month-1-teacher",
    kind: "TEACHER_GUIDE",
    title: { en: "Recommendations for the teacher", uz: "Oʻqituvchi uchun tavsiyalar", ru: "Рекомендации для преподавателя" },
    intro: {
      en: "Students arrive knowing browser JavaScript. The goal of the month is that they feel at home in the terminal and understand what happens between a request and a response.",
      uz: "Talabalar brauzerdagi JavaScriptni bilgan holda keladi. Oyning maqsadi — ular terminalda oʻzini erkin his qilishi va soʻrov bilan javob orasida nima sodir boʻlishini tushunishi.",
      ru: "Студенты приходят, зная JavaScript в браузере. Цель месяца — чтобы они чувствовали себя в терминале как дома и понимали, что происходит между запросом и ответом.",
    },
    sections: [
      {
        heading: { en: "Running the lessons", uz: "Darslarni oʻtkazish", ru: "Проведение уроков" },
        items: [
          { en: "Live-code every example in the terminal; let students type the commands themselves, never only copy them.", uz: "Har bir misolni terminalda jonli yozing; talabalar buyruqlarni oʻzlari yozsin, faqat nusxa koʻchirmasin.", ru: "Пишите каждый пример вживую в терминале; пусть студенты набирают команды сами, а не только копируют." },
          { en: "Spend the first lesson on the difference between browser and Node.js: what is missing (DOM) and what is new (fs, process).", uz: "Birinchi darsni brauzer va Node.js farqiga bagʻishlang: nima yoʻq (DOM) va nima yangi (fs, process).", ru: "Посвятите первый урок разнице между браузером и Node.js: чего нет (DOM) и что появилось (fs, process)." },
          { en: "Draw the event loop on the board with the setTimeout / Promise / console.log order example before any async code.", uz: "Har qanday async koddan oldin setTimeout / Promise / console.log tartibi misoli bilan event loopni doskada chizing.", ru: "До любого асинхронного кода нарисуйте event loop на доске на примере порядка setTimeout / Promise / console.log." },
          { en: "Introduce fs/promises with async/await as the default style; show callbacks so students can read old code.", uz: "fs/promises’ni async/await bilan asosiy uslub sifatida tanishtiring; eski kodni oʻqiy olishlari uchun callbacklarni ham koʻrsating.", ru: "Вводите fs/promises с async/await как основной стиль; колбэки покажите, чтобы студенты могли читать старый код." },
        ],
      },
      {
        heading: { en: "Common mistakes to watch for", uz: "Eʼtibor berish kerak boʻlgan keng tarqalgan xatolar", ru: "Типичные ошибки" },
        items: [
          { en: "exports = { … } instead of module.exports — the module exports nothing.", uz: "module.exports oʻrniga exports = { … } — modul hech narsa eksport qilmaydi.", ru: "exports = { … } вместо module.exports — модуль ничего не экспортирует." },
          { en: "Using a value from readFile outside its callback, before it exists.", uz: "readFile qiymatidan callbackdan tashqarida, u hali mavjud boʻlmasdan foydalanish.", ru: "Использование значения из readFile вне колбэка, когда его ещё нет." },
          { en: "Forgetting that process.argv and process.env values are strings.", uz: "process.argv va process.env qiymatlari satr ekanini unutish.", ru: "Забывают, что значения process.argv и process.env — строки." },
          { en: "Answering twice in a server (no return after res.end) and forgetting res.end entirely.", uz: "Serverda ikki marta javob berish (res.end’dan keyin return yoʻq) yoki res.end’ni umuman unutish.", ru: "Двойной ответ в сервере (нет return после res.end) или забытый res.end." },
          { en: "Building paths with + \"/\" instead of path.join.", uz: "Yoʻllarni path.join oʻrniga + \"/\" bilan tuzish.", ru: "Сборка путей через + \"/\" вместо path.join." },
        ],
      },
      {
        heading: { en: "Assessment", uz: "Baholash", ru: "Оценивание" },
        items: [
          { en: "Use the CodeArena challenges as homework: they are graded automatically, and their history shows how many attempts a student needed.", uz: "CodeArena topshiriqlarini uy vazifasi sifatida ishlating: ular avtomatik baholanadi, tarixi esa talabaga nechta urinish kerak boʻlganini koʻrsatadi.", ru: "Используйте задания CodeArena как домашнюю работу: они проверяются автоматически, а история показывает, сколько попыток понадобилось студенту." },
          { en: "Review the final file manager in person: ask the student to add one new command in front of you.", uz: "Yakuniy fayl menejerini yuzma-yuz tekshiring: talabadan sizning oldingizda bitta yangi buyruq qoʻshishni soʻrang.", ru: "Проверяйте итоговый файловый менеджер лично: попросите студента добавить одну новую команду при вас." },
          { en: "Pair weaker students for lessons 7–9 (files, events, streams): explaining to each other closes most gaps.", uz: "7–9-darslarda (fayllar, hodisalar, stream’lar) kuchsizroq talabalarni juftlang: bir-biriga tushuntirish koʻp boʻshliqlarni yopadi.", ru: "На уроках 7–9 (файлы, события, потоки) объединяйте слабых студентов в пары: объяснение друг другу закрывает большинство пробелов." },
        ],
      },
    ],
  },
  {
    code: "backend-month-1-checklist",
    kind: "STUDENT_CHECKLIST",
    title: { en: "Student checklist", uz: "Student checklist", ru: "Чек-лист студента" },
    intro: {
      en: "At the end of the month you should be able to say yes to every line. If one is still a no, go back to its lesson.",
      uz: "Oy oxirida har bir qatorga «ha» deya olishingiz kerak. Agar birortasi hali «yoʻq» boʻlsa, uning darsiga qayting.",
      ru: "К концу месяца вы должны ответить «да» на каждую строку. Если где-то ещё «нет», вернитесь к этому уроку.",
    },
    sections: [
      {
        heading: { en: "Tools", uz: "Vositalar", ru: "Инструменты" },
        items: [
          { en: "I can install Node.js LTS and check node -v and npm -v.", uz: "Node.js LTS’ni oʻrnata olaman va node -v hamda npm -v ni tekshira olaman.", ru: "Я умею устанавливать Node.js LTS и проверять node -v и npm -v." },
          { en: "I move around folders with cd, ls, mkdir and pwd without thinking.", uz: "cd, ls, mkdir va pwd bilan papkalar boʻylab bemalol harakatlanaman.", ru: "Я свободно перемещаюсь по папкам с помощью cd, ls, mkdir и pwd." },
          { en: "I can create package.json, add a script and install a package.", uz: "package.json yarata olaman, skript qoʻsha olaman va paket oʻrnata olaman.", ru: "Я умею создавать package.json, добавлять скрипт и устанавливать пакет." },
        ],
      },
      {
        heading: { en: "Language and runtime", uz: "Til va runtime", ru: "Язык и среда выполнения" },
        items: [
          { en: "I can explain the event loop and predict the order of sync code, promises and timers.", uz: "Event loopni tushuntira olaman va sinxron kod, promise va taymerlar tartibini oldindan ayta olaman.", ru: "Я могу объяснить event loop и предсказать порядок синхронного кода, промисов и таймеров." },
          { en: "I split code into modules with module.exports and require.", uz: "Kodni module.exports va require bilan modullarga ajrataman.", ru: "Я разделяю код на модули через module.exports и require." },
          { en: "I read arguments from process.argv and settings from process.env with defaults.", uz: "Argumentlarni process.argv’dan, sozlamalarni esa default qiymatlar bilan process.env’dan oʻqiyman.", ru: "Я читаю аргументы из process.argv, а настройки — из process.env со значениями по умолчанию." },
        ],
      },
      {
        heading: { en: "Files, events, streams", uz: "Fayllar, hodisalar, stream’lar", ru: "Файлы, события, потоки" },
        items: [
          { en: "I build paths with path.join and path.resolve.", uz: "Yoʻllarni path.join va path.resolve bilan tuzaman.", ru: "Я собираю пути через path.join и path.resolve." },
          { en: "I read and write text and JSON files with fs/promises and handle ENOENT.", uz: "fs/promises bilan matn va JSON fayllarni oʻqiyman-yozaman hamda ENOENT’ni qayta ishlayman.", ru: "Я читаю и пишу текстовые и JSON-файлы через fs/promises и обрабатываю ENOENT." },
          { en: "I can write a class that extends EventEmitter and listens for errors.", uz: "EventEmitter’dan meros oladigan va xatolarni tinglaydigan class yoza olaman.", ru: "Я умею писать класс, наследующий EventEmitter и слушающий ошибки." },
          { en: "I know when to use a stream instead of readFile and can connect streams with pipeline.", uz: "readFile oʻrniga qachon stream ishlatishni bilaman va stream’larni pipeline bilan ulay olaman.", ru: "Я знаю, когда использовать поток вместо readFile, и умею соединять потоки через pipeline." },
        ],
      },
      {
        heading: { en: "Web and project", uz: "Veb va loyiha", ru: "Веб и проект" },
        items: [
          { en: "I can name the parts of an HTTP request and response and the common status codes.", uz: "HTTP soʻrov va javobining qismlarini hamda keng tarqalgan status kodlarini ayta olaman.", ru: "Я могу назвать части HTTP-запроса и ответа и основные коды состояния." },
          { en: "I can write a server with routes, a JSON API, a request body and a 404.", uz: "Marshrutlar, JSON API, soʻrov body’si va 404 bilan server yoza olaman.", ru: "Я умею писать сервер с маршрутами, JSON API, телом запроса и 404." },
          { en: "My CLI file manager works, prints clear errors and refuses paths outside its folder.", uz: "CLI fayl menejerim ishlaydi, aniq xatolarni chiqaradi va papkasidan tashqaridagi yoʻllarni rad etadi.", ru: "Мой CLI-файловый менеджер работает, выводит понятные ошибки и отклоняет пути за пределами своей папки." },
        ],
      },
    ],
  },
];
