import { argv, c, hidden, line, output, q, type BackendChallengeSource } from "./types.js";

/** Challenges of lessons 62–65. */
export const BACKEND_CHALLENGES_1: BackendChallengeSource[] = [
  // ─── 62. What is Node.js? ───
  // Five short coding tasks for the very first steps; they replaced the lesson's quiz (node-what-is-node, now inactive).
  {
    code: "node-hello-print",
    lesson: 62,
    kind: "CODE",
    title: { en: "Your first Node.js program", uz: "Birinchi Node.js dasturi", ru: "Первая программа на Node.js" },
    description: { en: "Print one line of text with console.log.", uz: "console.log yordamida bitta qator matn chiqaring.", ru: "Выведите одну строку текста с помощью console.log." },
    learningObjective: { en: "Run a program in Node.js and print text to the terminal.", uz: "Node.js’da dastur ishga tushirish va terminalga matn chiqarish.", ru: "Запускать программу в Node.js и выводить текст в терминал." },
    instructions: {
      en: "Use console.log() to print this text:\n- Salom, Node.js!\nIt must be exactly this line: the same letters, comma and exclamation mark.",
      uz: "console.log() yordamida quyidagi matnni chiqaring:\n- Salom, Node.js!\nQator aynan shunday boʻlsin: harflar, vergul va undov belgisi bir xil.",
      ru: "С помощью console.log() выведите этот текст:\n- Salom, Node.js!\nСтрока должна быть именно такой: те же буквы, запятая и восклицательный знак.",
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 3,
    starterJs: "// Print the text with console.log()\n",
    checks: [
      c.run(
        "prints",
        { en: "The program prints Salom, Node.js!", uz: "Dastur Salom, Node.js! ni chiqaradi", ru: "Программа выводит Salom, Node.js!" },
        { en: 'Write console.log("Salom, Node.js!"); and check the spelling.', uz: 'console.log("Salom, Node.js!"); deb yozing va imloni tekshiring.', ru: 'Напишите console.log("Salom, Node.js!"); и проверьте написание.' },
        output(["Salom, Node.js!"]),
      ),
      c.source(
        "uses-log",
        { en: "The text is printed with console.log()", uz: "Matn console.log() bilan chiqariladi", ru: "Текст выводится через console.log()" },
        { en: "Use console.log(...) to print: it writes a line to the terminal.", uz: "Chiqarish uchun console.log(...) dan foydalaning: u terminalga qator yozadi.", ru: "Для вывода используйте console.log(...): он пишет строку в терминал." },
        { uses: ["\\bconsole\\.log\\s*\\("] },
      ),
    ],
  },
  {
    code: "node-variable-greeting",
    lesson: 62,
    kind: "CODE",
    title: { en: "Variables", uz: "Oʻzgaruvchilar", ru: "Переменные" },
    description: { en: "Keep a name in a variable and greet it.", uz: "Ismni oʻzgaruvchida saqlang va unga salom bering.", ru: "Сохраните имя в переменной и поприветствуйте его." },
    learningObjective: { en: "Declare a variable and use its value inside a message.", uz: "Oʻzgaruvchi eʼlon qilish va uning qiymatini xabar ichida ishlatish.", ru: "Объявлять переменную и использовать её значение в сообщении." },
    instructions: {
      en: 'Create a variable called name with the value "Ali" and print:\n- Salom, Ali!\nBuild the message from the variable: "Salom, " + name + "!" or `Salom, ${name}!`. Do not type Ali into the message by hand.',
      uz: 'name nomli oʻzgaruvchi yarating, unga "Ali" qiymatini bering va quyidagini chiqaring:\n- Salom, Ali!\nXabarni oʻzgaruvchidan tuzing: "Salom, " + name + "!" yoki `Salom, ${name}!`. Xabarga Ali ni qoʻlda yozmang.',
      ru: 'Создайте переменную name со значением "Ali" и выведите:\n- Salom, Ali!\nСоберите сообщение из переменной: "Salom, " + name + "!" или `Salom, ${name}!`. Не вписывайте Ali в сообщение вручную.',
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 4,
    starterJs: "// 1. Create the variable name\n\n// 2. Print the greeting\n",
    checks: [
      c.run(
        "variable",
        { en: 'The variable name holds "Ali"', uz: 'name oʻzgaruvchisida "Ali" turadi', ru: 'В переменной name лежит "Ali"' },
        { en: 'Declare it at the top: const name = "Ali";', uz: 'Uni boshida eʼlon qiling: const name = "Ali";', ru: 'Объявите её в начале: const name = "Ali";' },
        hidden('return typeof name === "undefined" ? null : name;', "Ali"),
      ),
      c.source(
        "declared",
        { en: "name is declared with const or let", uz: "name const yoki let bilan eʼlon qilingan", ru: "name объявлена через const или let" },
        { en: 'Start the line with const (or let): const name = "Ali";', uz: 'Qatorni const (yoki let) bilan boshlang: const name = "Ali";', ru: 'Начните строку с const (или let): const name = "Ali";' },
        { uses: ["\\b(const|let|var)\\s+name\\s*="] },
      ),
      c.run(
        "prints",
        { en: "The program prints Salom, Ali!", uz: "Dastur Salom, Ali! ni chiqaradi", ru: "Программа выводит Salom, Ali!" },
        { en: 'Print the greeting: console.log("Salom, " + name + "!");', uz: 'Salomni chiqaring: console.log("Salom, " + name + "!");', ru: 'Выведите приветствие: console.log("Salom, " + name + "!");' },
        output(["Salom, Ali!"]),
      ),
      c.source(
        "uses-variable",
        { en: "The message is built from the variable name", uz: "Xabar name oʻzgaruvchisidan tuzilgan", ru: "Сообщение собрано из переменной name" },
        { en: "Put the variable into console.log(...): \"Salom, \" + name + \"!\" or `Salom, ${name}!`.", uz: "Oʻzgaruvchini console.log(...) ichiga qoʻying: \"Salom, \" + name + \"!\" yoki `Salom, ${name}!`.", ru: "Передайте переменную в console.log(...): \"Salom, \" + name + \"!\" или `Salom, ${name}!`." },
        { uses: ["\\bconsole\\.log\\s*\\([^;]*\\bname\\b"] },
      ),
    ],
  },
  {
    code: "node-simple-sum",
    lesson: 62,
    kind: "CODE",
    title: { en: "A simple calculation", uz: "Oddiy hisoblash", ru: "Простое вычисление" },
    description: { en: "Add two numbers kept in variables.", uz: "Oʻzgaruvchilardagi ikki sonni qoʻshing.", ru: "Сложите два числа из переменных." },
    learningObjective: { en: "Store numbers in variables and print the result of an expression.", uz: "Sonlarni oʻzgaruvchilarda saqlash va ifoda natijasini chiqarish.", ru: "Хранить числа в переменных и выводить результат выражения." },
    instructions: {
      en: "Create two variables: a = 10 and b = 5. Print their sum with console.log().\n- Expected output: 15\nLet the program calculate it with a + b: do not print the number 15 yourself.",
      uz: "Ikkita oʻzgaruvchi yarating: a = 10 va b = 5. Ularning yigʻindisini console.log() orqali chiqaring.\n- Kutilgan natija: 15\nUni dastur a + b bilan hisoblasin: 15 sonini oʻzingiz yozmang.",
      ru: "Создайте две переменные: a = 10 и b = 5. Выведите их сумму через console.log().\n- Ожидаемый вывод: 15\nПусть программа посчитает это через a + b: не печатайте число 15 сами.",
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 4,
    starterJs: "// Create a and b, then print a + b\n",
    checks: [
      c.run(
        "values",
        { en: "a is 10 and b is 5", uz: "a — 10, b — 5", ru: "a равно 10, b равно 5" },
        { en: "Declare both as numbers: const a = 10; const b = 5; (no quotes).", uz: "Ikkalasini son sifatida eʼlon qiling: const a = 10; const b = 5; (qoʻshtirnoqsiz).", ru: "Объявите обе как числа: const a = 10; const b = 5; (без кавычек)." },
        hidden('return [typeof a === "undefined" ? null : a, typeof b === "undefined" ? null : b];', [10, 5]),
      ),
      c.run(
        "prints",
        { en: "The program prints 15", uz: "Dastur 15 ni chiqaradi", ru: "Программа выводит 15" },
        { en: "Print the sum: console.log(a + b);", uz: "Yigʻindini chiqaring: console.log(a + b);", ru: "Выведите сумму: console.log(a + b);" },
        output(["15"]),
      ),
      c.source(
        "calculated",
        { en: "The sum is calculated with a + b", uz: "Yigʻindi a + b bilan hisoblanadi", ru: "Сумма вычисляется через a + b" },
        { en: "Write a + b in the code instead of the number 15.", uz: "Kodda 15 soni oʻrniga a + b ni yozing.", ru: "Напишите в коде a + b вместо числа 15." },
        { uses: ["\\ba\\s*\\+\\s*b\\b"], avoids: ["\\bconsole\\.log\\s*\\(\\s*15\\s*\\)"] },
      ),
    ],
  },
  {
    code: "node-greet-function",
    lesson: 62,
    kind: "CODE",
    title: { en: "Your first function", uz: "Birinchi funksiya", ru: "Первая функция" },
    description: { en: "Write a function that greets any name.", uz: "Istalgan ismga salom beradigan funksiya yozing.", ru: "Напишите функцию, которая приветствует любое имя." },
    learningObjective: { en: "Declare a function with a parameter and use the parameter in its result.", uz: "Parametrli funksiya eʼlon qilish va parametrni natijada ishlatish.", ru: "Объявлять функцию с параметром и использовать параметр в результате." },
    instructions: {
      en: 'Create a function called greet. It takes a name and returns (or prints) Salom, [name]!\n- greet("Ali") gives Salom, Ali!\n- greet("Vali") gives Salom, Vali!\nThe checker calls greet with other names too, so use the parameter, not a fixed name.',
      uz: 'greet nomli funksiya yarating. U ism qabul qilsin va Salom, [ism]! ni qaytarsin (yoki chiqarsin).\n- greet("Ali") — Salom, Ali!\n- greet("Vali") — Salom, Vali!\nTekshiruvchi greet’ni boshqa ismlar bilan ham chaqiradi, shuning uchun aniq bir ismni emas, parametrni ishlating.',
      ru: 'Создайте функцию greet. Она принимает имя и возвращает (или выводит) Salom, [имя]!\n- greet("Ali") даёт Salom, Ali!\n- greet("Vali") даёт Salom, Vali!\nПроверка вызывает greet и с другими именами, поэтому используйте параметр, а не одно имя.',
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 5,
    starterJs: "function greet(name) {\n  // Return the greeting for name\n}\n\nconsole.log(greet(\"Ali\"));\n",
    checks: [
      c.run(
        "is-function",
        { en: "greet is a function", uz: "greet — funksiya", ru: "greet — это функция" },
        { en: "Declare it like this: function greet(name) { ... }", uz: "Uni shunday eʼlon qiling: function greet(name) { ... }", ru: "Объявите её так: function greet(name) { ... }" },
        hidden('return typeof greet === "function";', true),
      ),
      c.source(
        "declared",
        { en: "greet is declared in the code", uz: "greet kodda eʼlon qilingan", ru: "greet объявлена в коде" },
        { en: "Write function greet(name) { ... } or const greet = (name) => ...", uz: "function greet(name) { ... } yoki const greet = (name) => ... deb yozing.", ru: "Напишите function greet(name) { ... } или const greet = (name) => ..." },
        { uses: ["\\bfunction\\s+greet\\s*\\(|\\bgreet\\s*=\\s*(function\\b|\\(|[A-Za-z_$][\\w$]*\\s*=>)"] },
      ),
      c.run(
        "greets",
        { en: "greet greets every name it is given", uz: "greet berilgan har qanday ismga salom beradi", ru: "greet приветствует любое переданное имя" },
        { en: 'Use the parameter: return "Salom, " + name + "!"; (or print it with console.log).', uz: 'Parametrdan foydalaning: return "Salom, " + name + "!"; (yoki console.log bilan chiqaring).', ru: 'Используйте параметр: return "Salom, " + name + "!"; (или выведите через console.log).' },
        ...["Vali", "Madina", "Ali"].map((who) =>
          hidden(`if (typeof greet !== "function") return false; t.clear(); const result = greet(${JSON.stringify(who)}); return result === "Salom, ${who}!" || t.output().includes("Salom, ${who}!");`, true),
        ),
      ),
    ],
  },
  {
    code: "node-set-timeout",
    lesson: 62,
    kind: "CODE",
    title: { en: "Working with setTimeout", uz: "setTimeout bilan ishlash", ru: "Работа с setTimeout" },
    description: { en: "Print one line now and another one after a second.", uz: "Bitta qatorni hozir, boshqasini bir soniyadan keyin chiqaring.", ru: "Выведите одну строку сразу, а другую через секунду." },
    learningObjective: { en: "Run code later with setTimeout and see that the program does not wait for it.", uz: "setTimeout bilan kodni keyinroq ishga tushirish va dastur uni kutib turmasligini koʻrish.", ru: "Запускать код позже через setTimeout и видеть, что программа его не ждёт." },
    instructions: {
      en: 'Print Boshlanish right away with console.log("Boshlanish").\nThen, with setTimeout(), print Tugadi after 1 second (1000 milliseconds).\n- Output: Boshlanish, then a second later Tugadi',
      uz: 'console.log("Boshlanish") bilan darhol Boshlanish ni chiqaring.\nKeyin setTimeout() orqali 1 soniyadan (1000 millisekund) keyin Tugadi ni chiqaring.\n- Natija: Boshlanish, bir soniyadan keyin esa Tugadi',
      ru: 'Сразу выведите Boshlanish через console.log("Boshlanish").\nЗатем с помощью setTimeout() выведите Tugadi через 1 секунду (1000 миллисекунд).\n- Вывод: Boshlanish, а через секунду Tugadi',
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 5,
    starterJs: 'console.log("Boshlanish");\n\n// Print "Tugadi" after 1 second with setTimeout\n',
    checks: [
      c.run(
        "starts",
        { en: "Boshlanish is printed right away, and only it", uz: "Darhol faqat Boshlanish chiqariladi", ru: "Сразу выводится только Boshlanish" },
        { en: 'Keep console.log("Boshlanish") at the top, and put the Tugadi line inside setTimeout.', uz: 'console.log("Boshlanish") ni tepada qoldiring, Tugadi qatorini esa setTimeout ichiga qoʻying.', ru: 'Оставьте console.log("Boshlanish") в начале, а строку с Tugadi поместите внутрь setTimeout.' },
        output(["Boshlanish"]),
      ),
      c.run(
        "not-early",
        { en: "Tugadi does not appear before 1 second", uz: "Tugadi 1 soniyadan oldin chiqmaydi", ru: "Tugadi не появляется раньше 1 секунды" },
        { en: "Give setTimeout the delay 1000: setTimeout(() => { ... }, 1000);", uz: "setTimeout’ga 1000 kechikishini bering: setTimeout(() => { ... }, 1000);", ru: "Передайте setTimeout задержку 1000: setTimeout(() => { ... }, 1000);" },
        hidden("await t.tick(999); return t.output();", ["Boshlanish"]),
      ),
      c.run(
        "after-second",
        { en: "Tugadi is printed after 1 second", uz: "Tugadi 1 soniyadan keyin chiqariladi", ru: "Tugadi выводится через 1 секунду" },
        { en: 'Inside setTimeout print it: setTimeout(() => console.log("Tugadi"), 1000);', uz: 'setTimeout ichida chiqaring: setTimeout(() => console.log("Tugadi"), 1000);', ru: 'Выведите его внутри setTimeout: setTimeout(() => console.log("Tugadi"), 1000);' },
        hidden("await t.tick(1000); return t.output();", ["Boshlanish", "Tugadi"]),
      ),
      c.source(
        "uses-timeout",
        { en: "The program uses setTimeout()", uz: "Dastur setTimeout() dan foydalanadi", ru: "Программа использует setTimeout()" },
        { en: "Call setTimeout(callback, 1000): the callback runs once the time is up.", uz: "setTimeout(callback, 1000) ni chaqiring: vaqt tugagach callback bajariladi.", ru: "Вызовите setTimeout(callback, 1000): колбэк выполнится, когда время выйдет." },
        { uses: ["\\bsetTimeout\\s*\\("] },
      ),
    ],
  },
  {
    code: "node-first-script",
    lesson: 62,
    kind: "CODE",
    title: { en: "Your first Node.js script", uz: "Birinchi Node.js skriptingiz", ru: "Ваш первый скрипт на Node.js" },
    description: { en: "Print a greeting, the Node.js version and a calculation.", uz: "Salomlashuv, Node.js versiyasi va hisob-kitobni chiqaring.", ru: "Выведите приветствие, версию Node.js и вычисление." },
    learningObjective: { en: "Run JavaScript in Node.js and read information from process.", uz: "JavaScriptni Node.js’da ishga tushirish va process’dan maʼlumot oʻqish.", ru: "Запускать JavaScript в Node.js и читать данные из process." },
    instructions: {
      en: "Write index.js so that node index.js prints exactly three lines:\n- Hello from Node.js!\n- Node version: followed by process.version (for example Node version: v22.12.0)\n- 2 + 3 = 5, where 5 is calculated from two variables a and b, not typed by hand.",
      uz: "index.js’ni shunday yozingki, node index.js aynan uchta qator chiqarsin:\n- Hello from Node.js!\n- Node version: va undan keyin process.version (masalan, Node version: v22.12.0)\n- 2 + 3 = 5, bunda 5 qoʻlda yozilmaydi, a va b oʻzgaruvchilardan hisoblanadi.",
      ru: "Напишите index.js так, чтобы node index.js вывел ровно три строки:\n- Hello from Node.js!\n- Node version: и затем process.version (например, Node version: v22.12.0)\n- 2 + 3 = 5, где 5 вычисляется из двух переменных a и b, а не набрано вручную.",
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 10,
    starterJs: "// Print three lines with console.log\n",
    checks: [
      c.run("hello", { en: "Line 1 is Hello from Node.js!", uz: "1-qator — Hello from Node.js!", ru: "Строка 1 — Hello from Node.js!" }, { en: 'Start with console.log("Hello from Node.js!");', uz: 'console.log("Hello from Node.js!"); bilan boshlang.', ru: 'Начните с console.log("Hello from Node.js!");' }, line(1, "Hello from Node.js!")),
      c.run(
        "version",
        { en: "Line 2 shows the real Node.js version from process.version", uz: "2-qator process.version’dagi haqiqiy Node.js versiyasini koʻrsatadi", ru: "Строка 2 показывает настоящую версию Node.js из process.version" },
        { en: 'Print "Node version: " + process.version (or a template literal). Do not type the version by hand.', uz: '"Node version: " + process.version ni chiqaring (yoki template literal). Versiyani qoʻlda yozmang.', ru: 'Выведите "Node version: " + process.version (или шаблонную строку). Не вписывайте версию вручную.' },
        hidden('return t.output()[1] === "Node version: " + process.version;', true),
      ),
      c.run("sum", { en: "Line 3 is 2 + 3 = 5", uz: "3-qator — 2 + 3 = 5", ru: "Строка 3 — 2 + 3 = 5" }, { en: "Declare a = 2 and b = 3 and print `${a} + ${b} = ${a + b}`.", uz: "a = 2 va b = 3 ni eʼlon qiling va `${a} + ${b} = ${a + b}` ni chiqaring.", ru: "Объявите a = 2 и b = 3 и выведите `${a} + ${b} = ${a + b}`." }, line(3, "2 + 3 = 5")),
      c.source("calculated", { en: "The sum is calculated with a + b", uz: "Yigʻindi a + b bilan hisoblanadi", ru: "Сумма вычисляется через a + b" }, { en: "Use the variables: a + b, not the number 5.", uz: "Oʻzgaruvchilardan foydalaning: 5 sonini emas, a + b ni yozing.", ru: "Используйте переменные: a + b, а не число 5." }, { uses: ["\\ba\\s*\\+\\s*b\\b"] }),
    ],
  },
  {
    code: "node-browser-to-node",
    lesson: 62,
    kind: "DEBUG",
    title: { en: "From the browser to Node.js", uz: "Brauzerdan Node.js’ga", ru: "Из браузера в Node.js" },
    description: { en: "This code was copied from a web page and crashes in Node.js. Fix it.", uz: "Bu kod veb-sahifadan koʻchirilgan va Node.js’da qulaydi. Uni tuzating.", ru: "Этот код скопирован с веб-страницы и падает в Node.js. Исправьте его." },
    learningObjective: { en: "Recognise browser-only APIs and replace them with console output.", uz: "Faqat brauzerga xos API’larni tanish va ularni konsol chiqishi bilan almashtirish.", ru: "Распознавать API, существующие только в браузере, и заменять их выводом в консоль." },
    instructions: {
      en: "Run the code in your head: document and alert do not exist in Node.js, so it stops with a ReferenceError.\n- Print Welcome, Aziza! instead of changing the page heading.\n- Print You have 120 points instead of the alert.\n- Keep using the user object: do not type the name and the points by hand.",
      uz: "Kodni xayolan ishga tushiring: Node.js’da document va alert yoʻq, shuning uchun u ReferenceError bilan toʻxtaydi.\n- Sahifa sarlavhasini oʻzgartirish oʻrniga Welcome, Aziza! ni chiqaring.\n- alert oʻrniga You have 120 points ni chiqaring.\n- user obyektidan foydalanishda davom eting: ism va ballarni qoʻlda yozmang.",
      ru: "Выполните код мысленно: в Node.js нет document и alert, поэтому он останавливается с ReferenceError.\n- Вместо изменения заголовка страницы выведите Welcome, Aziza!\n- Вместо alert выведите You have 120 points\n- Продолжайте использовать объект user: не вписывайте имя и баллы вручную.",
    },
    difficulty: "EASY",
    estimatedMinutes: 10,
    starterJs: `// Copied from a web page. Make it work in Node.js.
const user = { name: "Aziza", points: 120 };

const title = document.querySelector("h1");
title.textContent = "Welcome, " + user.name + "!";
alert("You have " + user.points + " points");
`,
    checks: [
      c.run("welcome", { en: "Prints Welcome, Aziza!", uz: "Welcome, Aziza! chiqariladi", ru: "Выводится Welcome, Aziza!" }, { en: "Replace the two document lines with console.log(\"Welcome, \" + user.name + \"!\").", uz: "Ikkita document qatorini console.log(\"Welcome, \" + user.name + \"!\") bilan almashtiring.", ru: "Замените две строки с document на console.log(\"Welcome, \" + user.name + \"!\")." }, line(1, "Welcome, Aziza!")),
      c.run("points", { en: "Prints You have 120 points", uz: "You have 120 points chiqariladi", ru: "Выводится You have 120 points" }, { en: "Replace alert(...) with console.log(...).", uz: "alert(...) ni console.log(...) bilan almashtiring.", ru: "Замените alert(...) на console.log(...)." }, line(2, "You have 120 points")),
      c.source("no-browser", { en: "No document, window or alert left", uz: "document, window va alert qolmagan", ru: "Не осталось document, window и alert" }, { en: "Node.js has no page: remove every use of document, window and alert.", uz: "Node.js’da sahifa yoʻq: document, window va alert’ning barcha ishlatilishini olib tashlang.", ru: "В Node.js нет страницы: уберите все document, window и alert." }, { avoids: ["\\bdocument\\b", "\\bwindow\\b", "\\balert\\s*\\("] }),
      c.source("uses-user", { en: "The text comes from the user object", uz: "Matn user obyektidan olinadi", ru: "Текст берётся из объекта user" }, { en: "Use user.name and user.points in the messages.", uz: "Xabarlarda user.name va user.points dan foydalaning.", ru: "Используйте user.name и user.points в сообщениях." }, { uses: ["user\\.name", "user\\.points"] }),
    ],
  },

  // ─── 63. Development environment ───
  {
    code: "node-environment-quiz",
    lesson: 63,
    kind: "QUIZ",
    title: { en: "Setting up the environment", uz: "Muhitni sozlash", ru: "Настройка окружения" },
    description: { en: "Versions, commands and where settings belong.", uz: "Versiyalar, buyruqlar va sozlamalar qayerda turishi.", ru: "Версии, команды и где хранить настройки." },
    learningObjective: { en: "Choose the right Node.js version and keep settings and secrets out of the code.", uz: "Toʻgʻri Node.js versiyasini tanlash va sozlamalar hamda maxfiy maʼlumotlarni koddan tashqarida saqlash.", ru: "Выбирать правильную версию Node.js и держать настройки и секреты вне кода." },
    instructions: { en: "Answer every question.", uz: "Har bir savolga javob bering.", ru: "Ответьте на все вопросы." },
    difficulty: "BEGINNER",
    estimatedMinutes: 5,
    checks: [
      q.choice(
        "lts",
        { en: "Which Node.js version should you install for learning and for work?", uz: "Oʻqish va ish uchun Node.js’ning qaysi versiyasini oʻrnatish kerak?", ru: "Какую версию Node.js устанавливать для учёбы и работы?" },
        [
          { en: "The newest Current version", uz: "Eng yangi Current versiya", ru: "Самую новую Current" },
          { en: "The LTS version", uz: "LTS versiya", ru: "Версию LTS" },
          { en: "The oldest version that still installs", uz: "Hali oʻrnatiladigan eng eski versiya", ru: "Самую старую, которая ещё ставится" },
          { en: "Any nightly build", uz: "Istalgan nightly build", ru: "Любую ночную сборку" },
        ],
        1,
        { en: "LTS (Long Term Support) versions get fixes for years; companies run them.", uz: "LTS (Long Term Support) versiyalari yillar davomida tuzatishlar oladi; kompaniyalar ulardan foydalanadi.", ru: "Версии LTS (Long Term Support) годами получают исправления; на них работают компании." },
      ),
      q.answer("node-version", { en: "Which command prints the installed Node.js version?", uz: "Qaysi buyruq oʻrnatilgan Node.js versiyasini chiqaradi?", ru: "Какая команда печатает установленную версию Node.js?" }, ["node (-v|--version)"], { en: "node -v (or node --version).", uz: "node -v (yoki node --version).", ru: "node -v (или node --version)." }),
      q.answer("npm-version", { en: "And the npm version?", uz: "npm versiyasi-chi?", ru: "А версию npm?" }, ["npm (-v|--version)"], { en: "npm -v (or npm --version).", uz: "npm -v (yoki npm --version).", ru: "npm -v (или npm --version)." }),
      q.choice(
        "secrets",
        { en: "Where does a database password belong?", uz: "Maʼlumotlar bazasi paroli qayerda turishi kerak?", ru: "Где хранить пароль от базы данных?" },
        [
          { en: "In index.js, as a constant", uz: "index.js’da, konstanta sifatida", ru: "В index.js, константой" },
          { en: "In a .env file that is never committed", uz: "Hech qachon commit qilinmaydigan .env faylida", ru: "В файле .env, который никогда не коммитят" },
          { en: "In package.json", uz: "package.json’da", ru: "В package.json" },
          { en: "In the README", uz: "README’da", ru: "В README" },
        ],
        1,
        { en: "Secrets live in environment variables (a .env file locally), listed in .gitignore.", uz: "Maxfiy maʼlumotlar muhit oʻzgaruvchilarida turadi (lokalda .env faylida), u .gitignore’da yozilgan boʻladi.", ru: "Секреты хранятся в переменных окружения (локально — в файле .env), который указан в .gitignore." },
      ),
      q.choice(
        "env-type",
        { en: "The program starts with PORT=3000. What is typeof process.env.PORT?", uz: "Dastur PORT=3000 bilan ishga tushdi. typeof process.env.PORT nima?", ru: "Программа запущена с PORT=3000. Чему равно typeof process.env.PORT?" },
        ['"number"', '"string"', '"boolean"', '"undefined"'],
        1,
        { en: "Environment variables are always strings: convert with Number(process.env.PORT).", uz: "Muhit oʻzgaruvchilari har doim satr: Number(process.env.PORT) bilan oʻgiring.", ru: "Переменные окружения — всегда строки: преобразуйте через Number(process.env.PORT)." },
      ),
    ],
  },
  {
    code: "node-version-check",
    lesson: 63,
    kind: "CODE",
    title: { en: "Is this Node.js new enough?", uz: "Bu Node.js yetarlicha yangimi?", ru: "Достаточно ли свежий Node.js?" },
    description: { en: "Compare version strings correctly and read the mode from the environment.", uz: "Versiya satrlarini toʻgʻri solishtiring va rejimni muhitdan oʻqing.", ru: "Правильно сравните строки версий и прочитайте режим из окружения." },
    learningObjective: { en: "Turn a version string into a number and give an environment variable a default.", uz: "Versiya satrini songa aylantirish va muhit oʻzgaruvchisiga default qiymat berish.", ru: "Превращать строку версии в число и задавать переменной окружения значение по умолчанию." },
    instructions: {
      en: "Teams write a small check like this so nobody runs the project on an old Node.js.\n- isSupported(version) takes a string such as \"v22.12.0\" and returns true when the major version (the first number) is 20 or more.\n- Careful: \"v9.0.0\" > \"v20.0.0\" is true for strings. Convert the major part to a number.\n- getMode() returns process.env.NODE_ENV, or \"development\" when it is not set.\n- When the file runs, print Node v22.12.0: supported (with the real process.version, and \"too old\" instead of \"supported\" when it is not).",
      uz: "Jamoalar hech kim loyihani eski Node.js’da ishga tushirmasligi uchun shunday kichik tekshiruv yozadi.\n- isSupported(version) \"v22.12.0\" kabi satrni oladi va asosiy versiya (birinchi son) 20 yoki undan katta boʻlsa true qaytaradi.\n- Ehtiyot boʻling: satrlar uchun \"v9.0.0\" > \"v20.0.0\" — true. Asosiy qismni songa aylantiring.\n- getMode() process.env.NODE_ENV ni, u berilmagan boʻlsa \"development\" ni qaytaradi.\n- Fayl ishga tushganda Node v22.12.0: supported ni chiqaring (haqiqiy process.version bilan; mos kelmasa, \"supported\" oʻrniga \"too old\").",
      ru: "Команды пишут такую проверку, чтобы никто не запускал проект на старом Node.js.\n- isSupported(version) принимает строку вида \"v22.12.0\" и возвращает true, если основная версия (первое число) 20 или больше.\n- Осторожно: для строк \"v9.0.0\" > \"v20.0.0\" — true. Преобразуйте основную часть в число.\n- getMode() возвращает process.env.NODE_ENV или \"development\", если переменная не задана.\n- При запуске файла выведите Node v22.12.0: supported (с настоящим process.version, и \"too old\" вместо \"supported\", если версия не подходит).",
    },
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: `function isSupported(version) {
  // "v22.12.0" -> 22
}

function getMode() {
  // NODE_ENV or "development"
}

// Print: Node <version>: supported | too old
`,
    checks: [
      c.run(
        "supported",
        { en: "isSupported accepts versions 20 and newer", uz: "isSupported 20 va undan yangi versiyalarni qabul qiladi", ru: "isSupported принимает версии 20 и новее" },
        { en: "Take the part between \"v\" and the first dot and compare Number(major) >= 20.", uz: "\"v\" va birinchi nuqta orasidagi qismni oling va Number(major) >= 20 ni solishtiring.", ru: "Возьмите часть между \"v\" и первой точкой и сравните Number(major) >= 20." },
        hidden('return [isSupported("v22.12.0"), isSupported("v20.0.0"), isSupported("v24.1.3")];', [true, true, true]),
      ),
      c.run(
        "too-old",
        { en: "isSupported rejects older versions, including v9", uz: "isSupported eski versiyalarni, jumladan v9’ni rad etadi", ru: "isSupported отклоняет старые версии, включая v9" },
        { en: "Compare numbers, not strings: as text, \"v9\" looks bigger than \"v20\".", uz: "Satrlarni emas, sonlarni solishtiring: matn sifatida \"v9\" \"v20\" dan katta koʻrinadi.", ru: "Сравнивайте числа, а не строки: как текст \"v9\" кажется больше, чем \"v20\"." },
        hidden('return [isSupported("v18.19.1"), isSupported("v9.11.2"), isSupported("v19.9.0")];', [false, false, false]),
      ),
      c.run(
        "mode",
        { en: "getMode reads NODE_ENV and defaults to development", uz: "getMode NODE_ENV ni oʻqiydi, default qiymati development", ru: "getMode читает NODE_ENV, по умолчанию development" },
        { en: 'return process.env.NODE_ENV || "development";', uz: 'return process.env.NODE_ENV || "development";', ru: 'return process.env.NODE_ENV || "development";' },
        hidden('const a = getMode(); process.env.NODE_ENV = "production"; const b = getMode(); delete process.env.NODE_ENV; return [a, b, getMode()];', ["development", "production", "development"]),
      ),
      c.run(
        "printed",
        { en: "Prints Node <version>: supported", uz: "Node <versiya>: supported chiqariladi", ru: "Выводится Node <версия>: supported" },
        { en: "Print `Node ${process.version}: ${isSupported(process.version) ? \"supported\" : \"too old\"}`.", uz: "`Node ${process.version}: ${isSupported(process.version) ? \"supported\" : \"too old\"}` ni chiqaring.", ru: "Выведите `Node ${process.version}: ${isSupported(process.version) ? \"supported\" : \"too old\"}`." },
        hidden('return t.output()[0] === "Node " + process.version + ": supported";', true),
      ),
    ],
  },

  // ─── 64. Terminal, CLI and npm ───
  {
    code: "node-terminal-commands",
    lesson: 64,
    kind: "TERMINAL",
    title: { en: "Start a project from the terminal", uz: "Loyihani terminaldan boshlang", ru: "Начните проект из терминала" },
    description: { en: "Type the commands that create a Node.js project step by step.", uz: "Node.js loyihasini bosqichma-bosqich yaratadigan buyruqlarni yozing.", ru: "Напишите команды, которые шаг за шагом создают проект Node.js." },
    learningObjective: { en: "Use the terminal and npm to create and run a project.", uz: "Loyiha yaratish va ishga tushirish uchun terminal va npm’dan foydalanish.", ru: "Создавать и запускать проект с помощью терминала и npm." },
    instructions: {
      en: "You are in your home folder. Write the one command for each step, exactly as you would type it in the terminal.",
      uz: "Siz uy papkangizdasiz. Har bir qadam uchun terminalda qanday yozsangiz, aynan shunday bitta buyruq yozing.",
      ru: "Вы в домашней папке. Для каждого шага напишите одну команду — ровно так, как набрали бы её в терминале.",
    },
    difficulty: "BEGINNER",
    estimatedMinutes: 10,
    checks: [
      q.answer("mkdir", { en: "1. Create a folder called shop.", uz: "1. shop nomli papka yarating.", ru: "1. Создайте папку shop." }, ["mkdir shop"], { en: "mkdir creates a folder: mkdir shop.", uz: "mkdir papka yaratadi: mkdir shop.", ru: "mkdir создаёт папку: mkdir shop." }),
      q.answer("cd", { en: "2. Go into the shop folder.", uz: "2. shop papkasiga kiring.", ru: "2. Перейдите в папку shop." }, ["cd shop/?"], { en: "cd changes the current folder: cd shop.", uz: "cd joriy papkani almashtiradi: cd shop.", ru: "cd меняет текущую папку: cd shop." }),
      q.answer("init", { en: "3. Create package.json with all default answers.", uz: "3. Barcha standart javoblar bilan package.json yarating.", ru: "3. Создайте package.json со всеми ответами по умолчанию." }, ["npm init (-y|--yes)"], { en: "npm init -y answers every question with the default.", uz: "npm init -y har bir savolga standart javob beradi.", ru: "npm init -y отвечает на все вопросы значениями по умолчанию." }),
      q.answer("install", { en: "4. Install the express package as a dependency.", uz: "4. express paketini bogʻliqlik (dependency) sifatida oʻrnating.", ru: "4. Установите пакет express как зависимость." }, ["npm (i|install|add) express"], { en: "npm install express (or npm i express).", uz: "npm install express (yoki npm i express).", ru: "npm install express (или npm i express)." }),
      q.answer(
        "install-dev",
        { en: "5. Install nodemon only for development.", uz: "5. nodemon’ni faqat development uchun oʻrnating.", ru: "5. Установите nodemon только для разработки." },
        ["npm (i|install|add) (-D|--save-dev) nodemon", "npm (i|install|add) nodemon (-D|--save-dev)"],
        { en: "-D (--save-dev) puts it into devDependencies: npm install -D nodemon.", uz: "-D (--save-dev) uni devDependencies’ga yozadi: npm install -D nodemon.", ru: "-D (--save-dev) записывает его в devDependencies: npm install -D nodemon." },
      ),
      q.answer("run-dev", { en: "6. Run the script called dev from package.json.", uz: "6. package.json’dagi dev nomli skriptni ishga tushiring.", ru: "6. Запустите скрипт dev из package.json." }, ["npm run dev"], { en: "Scripts other than start and test run with npm run name: npm run dev.", uz: "start va test’dan boshqa skriptlar npm run nom bilan ishga tushiriladi: npm run dev.", ru: "Скрипты, кроме start и test, запускаются через npm run имя: npm run dev." }),
      q.choice(
        "ignore",
        { en: "Which folder must never be committed to Git?", uz: "Qaysi papka hech qachon Git’ga commit qilinmasligi kerak?", ru: "Какую папку никогда не коммитят в Git?" },
        ["src", "node_modules", "public", "test"],
        1,
        { en: "node_modules is recreated by npm install from package.json and package-lock.json.", uz: "node_modules package.json va package-lock.json asosida npm install bilan qayta yaratiladi.", ru: "node_modules заново создаётся командой npm install по package.json и package-lock.json." },
      ),
    ],
  },
  {
    code: "node-greet-cli",
    lesson: 64,
    kind: "CODE",
    title: { en: "A greeting CLI", uz: "Salomlashuvchi CLI", ru: "CLI-приветствие" },
    description: { en: "Read a name from the command line, or explain how to use the tool.", uz: "Ismni buyruqlar satridan oʻqing yoki vositadan qanday foydalanishni tushuntiring.", ru: "Прочитайте имя из командной строки или объясните, как пользоваться инструментом." },
    learningObjective: { en: "Read process.argv and end with an error code when the input is missing.", uz: "process.argv’ni oʻqish va kiritish yoʻq boʻlsa xato kodi bilan tugatish.", ru: "Читать process.argv и завершаться с кодом ошибки, если ввода нет." },
    instructions: {
      en: "Make index.js a small command-line tool.\n- node index.js Ali prints Salom, Ali!\n- Several words form one name: node index.js Ali Valiyev prints Salom, Ali Valiyev!\n- Without a name it prints Usage: node index.js <name> with console.error and ends with process.exit(1). Nothing is printed with console.log then.",
      uz: "index.js’ni kichik buyruqlar satri vositasiga aylantiring.\n- node index.js Ali — Salom, Ali! chiqaradi.\n- Bir nechta soʻz bitta ism boʻladi: node index.js Ali Valiyev — Salom, Ali Valiyev! chiqaradi.\n- Ism boʻlmasa, console.error bilan Usage: node index.js <name> ni chiqaradi va process.exit(1) bilan tugaydi. Bunda console.log bilan hech narsa chiqmaydi.",
      ru: "Превратите index.js в небольшой инструмент командной строки.\n- node index.js Ali выводит Salom, Ali!\n- Несколько слов — одно имя: node index.js Ali Valiyev выводит Salom, Ali Valiyev!\n- Без имени выводит Usage: node index.js <name> через console.error и завершается process.exit(1). Через console.log тогда ничего не выводится.",
    },
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: "// Your arguments start at process.argv[2]\nconst args = process.argv;\n",
    checks: [
      c.run("one", { en: "node index.js Ali prints Salom, Ali!", uz: "node index.js Ali — Salom, Ali! chiqaradi", ru: "node index.js Ali выводит Salom, Ali!" }, { en: "Use process.argv.slice(2) and print `Salom, ${name}!`.", uz: "process.argv.slice(2) dan foydalaning va `Salom, ${name}!` ni chiqaring.", ru: "Используйте process.argv.slice(2) и выведите `Salom, ${name}!`." }, output(["Salom, Ali!"], argv("Ali"))),
      c.run("many", { en: "Several words form one name", uz: "Bir nechta soʻz bitta ism boʻladi", ru: "Несколько слов — одно имя" }, { en: "Join the arguments with a space: args.join(\" \").", uz: "Argumentlarni boʻsh joy bilan birlashtiring: args.join(\" \").", ru: "Соедините аргументы пробелом: args.join(\" \")." }, output(["Salom, Ali Valiyev!"], argv("Ali", "Valiyev"))),
      c.run(
        "usage",
        { en: "Without a name: usage on stderr and exit code 1", uz: "Ismsiz: stderr’da foydalanish matni va exit code 1", ru: "Без имени: строка использования в stderr и код выхода 1" },
        { en: 'if (name === "") { console.error("Usage: node index.js <name>"); process.exit(1); }', uz: 'if (name === "") { console.error("Usage: node index.js <name>"); process.exit(1); }', ru: 'if (name === "") { console.error("Usage: node index.js <name>"); process.exit(1); }' },
        hidden("return [t.output(), t.errors(), t.exitCode()];", [[], ["Usage: node index.js <name>"], 1]),
      ),
    ],
  },
  {
    code: "node-calculator-cli",
    lesson: 64,
    kind: "CODE",
    title: { en: "A calculator CLI", uz: "Kalkulyator CLI", ru: "CLI-калькулятор" },
    description: { en: "add, sub, mul and div from the command line, with clear errors.", uz: "Buyruqlar satridan add, sub, mul va div, aniq xatolar bilan.", ru: "add, sub, mul и div из командной строки, с понятными ошибками." },
    learningObjective: { en: "Convert string arguments to numbers and validate every input.", uz: "Satr argumentlarini songa aylantirish va har bir kiritishni tekshirish.", ru: "Преобразовывать строковые аргументы в числа и проверять каждый ввод." },
    instructions: {
      en: "node index.js <operation> <a> <b> prints the result.\n- Operations: add, sub, mul, div. Example: node index.js div 7 2 prints 3.5.\n- Unknown operation: print Unknown operation: pow (with the name given) on stderr.\n- a or b is not a number: print Both arguments must be numbers on stderr.\n- div with b = 0: print Cannot divide by zero on stderr.\n- Every error ends with exit code 1.",
      uz: "node index.js <amal> <a> <b> natijani chiqaradi.\n- Amallar: add, sub, mul, div. Misol: node index.js div 7 2 — 3.5 chiqaradi.\n- Nomaʼlum amal: stderr’ga Unknown operation: pow (berilgan nom bilan) chiqaring.\n- a yoki b son emas: stderr’ga Both arguments must be numbers chiqaring.\n- b = 0 bilan div: stderr’ga Cannot divide by zero chiqaring.\n- Har bir xato exit code 1 bilan tugaydi.",
      ru: "node index.js <операция> <a> <b> выводит результат.\n- Операции: add, sub, mul, div. Пример: node index.js div 7 2 выводит 3.5.\n- Неизвестная операция: выведите в stderr Unknown operation: pow (с переданным именем).\n- a или b не число: выведите в stderr Both arguments must be numbers.\n- div при b = 0: выведите в stderr Cannot divide by zero.\n- Каждая ошибка завершается кодом выхода 1.",
    },
    difficulty: "INTERMEDIATE",
    estimatedMinutes: 20,
    starterJs: "const [operation, a, b] = process.argv.slice(2);\n\n// Calculate and print the result\n",
    checks: [
      c.run(
        "operations",
        { en: "add, sub, mul and div print the right result", uz: "add, sub, mul va div toʻgʻri natija chiqaradi", ru: "add, sub, mul и div выводят верный результат" },
        { en: "Convert with Number(a) and Number(b) before calculating: \"2\" + \"3\" is \"23\".", uz: "Hisoblashdan oldin Number(a) va Number(b) bilan oʻgiring: \"2\" + \"3\" — \"23\".", ru: "Перед вычислением преобразуйте Number(a) и Number(b): \"2\" + \"3\" — это \"23\"." },
        output(["5"], argv("add", "2", "3")),
        output(["-4"], argv("sub", "6", "10")),
        output(["12.5"], argv("mul", "2.5", "5")),
        output(["3.5"], argv("div", "7", "2")),
      ),
      c.run(
        "unknown",
        { en: "An unknown operation is an error", uz: "Nomaʼlum amal — xato", ru: "Неизвестная операция — ошибка" },
        { en: "Print `Unknown operation: ${operation}` with console.error and call process.exit(1).", uz: "console.error bilan `Unknown operation: ${operation}` ni chiqaring va process.exit(1) ni chaqiring.", ru: "Выведите `Unknown operation: ${operation}` через console.error и вызовите process.exit(1)." },
        hidden("return [t.output(), t.errors(), t.exitCode()];", [[], ["Unknown operation: pow"], 1], argv("pow", "2", "3")),
      ),
      c.run(
        "numbers",
        { en: "Arguments that are not numbers are an error", uz: "Son boʻlmagan argumentlar — xato", ru: "Аргументы-не-числа — ошибка" },
        { en: "Check Number.isNaN(x) || Number.isNaN(y), and that both are given.", uz: "Number.isNaN(x) || Number.isNaN(y) ni va ikkalasi ham berilganini tekshiring.", ru: "Проверьте Number.isNaN(x) || Number.isNaN(y) и что оба аргумента переданы." },
        hidden("return [t.output(), t.errors(), t.exitCode()];", [[], ["Both arguments must be numbers"], 1], argv("add", "two", "3")),
        hidden("return [t.output(), t.errors(), t.exitCode()];", [[], ["Both arguments must be numbers"], 1], argv("add", "2")),
      ),
      c.run(
        "zero",
        { en: "Division by zero is an error", uz: "Nolga boʻlish — xato", ru: "Деление на ноль — ошибка" },
        { en: "Before dividing, check whether b is 0.", uz: "Boʻlishdan oldin b 0 ga tengligini tekshiring.", ru: "Перед делением проверьте, не равно ли b нулю." },
        hidden("return [t.output(), t.errors(), t.exitCode()];", [[], ["Cannot divide by zero"], 1], argv("div", "5", "0")),
      ),
    ],
  },

  // ─── 65. Modules ───
  {
    code: "node-modules-quiz",
    lesson: 65,
    kind: "QUIZ",
    title: { en: "How modules behave", uz: "Modullar qanday ishlaydi", ru: "Как ведут себя модули" },
    description: { en: "exports, require, caching and ES modules.", uz: "exports, require, keshlash va ES modullar.", ru: "exports, require, кэширование и ES-модули." },
    learningObjective: { en: "Predict what a module exports and how often its code runs.", uz: "Modul nimani eksport qilishini va kodi necha marta ishlashini oldindan aytish.", ru: "Предсказывать, что экспортирует модуль и сколько раз выполняется его код." },
    instructions: { en: "Read each snippet carefully and answer.", uz: "Har bir kod parchasini diqqat bilan oʻqing va javob bering.", ru: "Внимательно прочитайте каждый фрагмент и ответьте." },
    difficulty: "EASY",
    estimatedMinutes: 8,
    checks: [
      q.choice(
        "exports-trap",
        { en: "What does index.js print?", uz: "index.js nimani chiqaradi?", ru: "Что выведет index.js?" },
        ["[Function: add]", "undefined", { en: "Error: Cannot find module", uz: "Error: Cannot find module", ru: "Error: Cannot find module" }, "5"],
        1,
        { en: "exports = { … } only changes the local variable; module.exports stays an empty object, so math.add is undefined.", uz: "exports = { … } faqat lokal oʻzgaruvchini oʻzgartiradi; module.exports boʻsh obyekt boʻlib qoladi, shuning uchun math.add — undefined.", ru: "exports = { … } меняет только локальную переменную; module.exports остаётся пустым объектом, поэтому math.add — undefined." },
        '// math.js\nexports = { add: (a, b) => a + b };\n\n// index.js\nconst math = require("./math");\nconsole.log(math.add);',
      ),
      q.choice(
        "cache",
        { en: "counter.js is required twice. What is printed?", uz: "counter.js ikki marta require qilingan. Nima chiqadi?", ru: "counter.js подключён дважды. Что выведется?" },
        ["1", "3", "2", { en: "An error", uz: "Xato", ru: "Ошибка" }],
        1,
        { en: "require caches a module: a and b are the same function sharing one count, so the third call returns 3.", uz: "require modulni keshlaydi: a va b — bitta count’ni boʻlishuvchi bir xil funksiya, shuning uchun uchinchi chaqiruv 3 qaytaradi.", ru: "require кэширует модуль: a и b — одна и та же функция с общим count, поэтому третий вызов возвращает 3." },
        '// counter.js\nlet count = 0;\nmodule.exports = () => ++count;\n\n// index.js\nconst a = require("./counter");\nconst b = require("./counter");\na();\na();\nconsole.log(b());',
      ),
      q.choice(
        "relative",
        { en: "Where does require(\"./utils\") look for the file?", uz: "require(\"./utils\") faylni qayerdan qidiradi?", ru: "Где require(\"./utils\") ищет файл?" },
        [
          { en: "In node_modules", uz: "node_modules ichida", ru: "В node_modules" },
          { en: "Next to the file that calls require, trying utils.js", uz: "require chaqirgan fayl yonida, utils.js ni sinab", ru: "Рядом с файлом, который вызывает require, пробуя utils.js" },
          { en: "In the folder the terminal is in", uz: "Terminal turgan papkada", ru: "В папке, где находится терминал" },
          { en: "On npmjs.com", uz: "npmjs.com’da", ru: "На npmjs.com" },
        ],
        1,
        { en: "./ means \"relative to this file\". Names without ./ are looked up in node_modules or among built-ins.", uz: "./ «shu faylga nisbatan» degani. ./ siz nomlar node_modules yoki oʻrnatilgan modullar orasidan qidiriladi.", ru: "./ значит «относительно этого файла». Имена без ./ ищутся в node_modules или среди встроенных модулей." },
      ),
      q.choice(
        "esm-dirname",
        { en: "In an ES module, what replaces __dirname?", uz: "ES modulda __dirname oʻrniga nima ishlatiladi?", ru: "Что заменяет __dirname в ES-модуле?" },
        ["process.cwd()", "import.meta.dirname", "module.dirname", { en: "__dirname works the same", uz: "__dirname xuddi shunday ishlaydi", ru: "__dirname работает так же" }],
        1,
        { en: "ES modules have no __dirname; Node.js 20.11+ offers import.meta.dirname.", uz: "ES modullarda __dirname yoʻq; Node.js 20.11+ import.meta.dirname’ni taklif qiladi.", ru: "В ES-модулях нет __dirname; Node.js 20.11+ предлагает import.meta.dirname." },
      ),
      q.answer(
        "builtin",
        { en: "Complete the line so it loads readFile from the built-in fs module, with the node: prefix.", uz: "Qatorni toʻldiring: u oʻrnatilgan fs modulidan readFile’ni node: prefiksi bilan yuklasin.", ru: "Допишите строку, чтобы она загрузила readFile из встроенного модуля fs с префиксом node:." },
        ["require\\(\\s*[\"']node:fs[\"']\\s*\\);?"],
        { en: 'require("node:fs") — the node: prefix marks a built-in module.', uz: 'require("node:fs") — node: prefiksi oʻrnatilgan modulni bildiradi.', ru: 'require("node:fs") — префикс node: обозначает встроенный модуль.' },
        { code: "const { readFile } = ______;", placeholder: "require(…)" },
      ),
    ],
  },
  {
    code: "node-math-module",
    lesson: 65,
    kind: "CODE",
    title: { en: "A math module", uz: "Matematika moduli", ru: "Модуль математики" },
    description: { en: "Write a module other files can require.", uz: "Boshqa fayllar require qila oladigan modul yozing.", ru: "Напишите модуль, который могут подключать другие файлы." },
    learningObjective: { en: "Export several functions and a constant with module.exports.", uz: "module.exports bilan bir nechta funksiya va konstantani eksport qilish.", ru: "Экспортировать несколько функций и константу через module.exports." },
    instructions: {
      en: "index.js is a module; another file will load it with require(\"./index\").\n- Write add, subtract, multiply and divide, each taking two numbers.\n- divide throws new Error(\"Cannot divide by zero\") when the second number is 0.\n- Export the four functions and a constant PI_ROUNDED = 3.14 in one object: module.exports = { … }.\n- Export nothing else.",
      uz: "index.js — modul; boshqa fayl uni require(\"./index\") bilan yuklaydi.\n- Har biri ikkita son oladigan add, subtract, multiply va divide funksiyalarini yozing.\n- Ikkinchi son 0 boʻlsa, divide new Error(\"Cannot divide by zero\") tashlaydi.\n- Toʻrtta funksiya va PI_ROUNDED = 3.14 konstantasini bitta obyektda eksport qiling: module.exports = { … }.\n- Boshqa hech narsani eksport qilmang.",
      ru: "index.js — модуль; другой файл загрузит его через require(\"./index\").\n- Напишите add, subtract, multiply и divide, каждая принимает два числа.\n- divide бросает new Error(\"Cannot divide by zero\"), если второе число 0.\n- Экспортируйте четыре функции и константу PI_ROUNDED = 3.14 одним объектом: module.exports = { … }.\n- Больше ничего не экспортируйте.",
    },
    difficulty: "EASY",
    estimatedMinutes: 15,
    starterJs: "// math functions\n\nmodule.exports = {};\n",
    checks: [
      c.run(
        "names",
        { en: "Exports exactly add, divide, multiply, PI_ROUNDED and subtract", uz: "Aynan add, divide, multiply, PI_ROUNDED va subtract eksport qilingan", ru: "Экспортированы ровно add, divide, multiply, PI_ROUNDED и subtract" },
        { en: "module.exports = { add, subtract, multiply, divide, PI_ROUNDED };", uz: "module.exports = { add, subtract, multiply, divide, PI_ROUNDED };", ru: "module.exports = { add, subtract, multiply, divide, PI_ROUNDED };" },
        hidden("return Object.keys(t.exports()).sort();", ["PI_ROUNDED", "add", "divide", "multiply", "subtract"]),
      ),
      c.run(
        "math",
        { en: "The functions calculate correctly", uz: "Funksiyalar toʻgʻri hisoblaydi", ru: "Функции считают правильно" },
        { en: "Each function returns its result with return.", uz: "Har bir funksiya natijasini return bilan qaytaradi.", ru: "Каждая функция возвращает результат через return." },
        hidden("const m = t.exports(); return [m.add(2, 3), m.subtract(10, 4), m.multiply(6, 7), m.divide(10, 4), m.PI_ROUNDED];", [5, 6, 42, 2.5, 3.14]),
      ),
      c.run(
        "zero",
        { en: "divide(1, 0) throws Cannot divide by zero", uz: "divide(1, 0) Cannot divide by zero xatosini tashlaydi", ru: "divide(1, 0) бросает Cannot divide by zero" },
        { en: 'if (b === 0) throw new Error("Cannot divide by zero");', uz: 'if (b === 0) throw new Error("Cannot divide by zero");', ru: 'if (b === 0) throw new Error("Cannot divide by zero");' },
        hidden("try { t.exports().divide(1, 0); return \"no error\"; } catch (e) { return e.message; }", "Cannot divide by zero"),
      ),
    ],
  },
  {
    code: "node-exports-bug",
    lesson: 65,
    kind: "DEBUG",
    title: { en: "The empty module", uz: "Boʻsh modul", ru: "Пустой модуль" },
    description: { en: "Every file that requires these helpers gets an empty object. Find out why.", uz: "Bu yordamchilarni require qilgan har bir fayl boʻsh obyekt oladi. Sababini toping.", ru: "Каждый файл, подключающий эти помощники, получает пустой объект. Выясните почему." },
    learningObjective: { en: "Understand the difference between exports and module.exports, and guard against empty input.", uz: "exports va module.exports farqini tushunish hamda boʻsh kiritishdan himoyalanish.", ru: "Понимать разницу между exports и module.exports и защищаться от пустого ввода." },
    instructions: {
      en: "Two bugs hide here.\n- The module exports nothing: fix the last line.\n- capitalize(\"\") crashes with a TypeError: it must return \"\" for an empty string.\nslugify(\"  Hello World \") must give hello-world.",
      uz: "Bu yerda ikkita xato yashiringan.\n- Modul hech narsa eksport qilmaydi: oxirgi qatorni tuzating.\n- capitalize(\"\") TypeError bilan qulaydi: boʻsh satr uchun \"\" qaytarishi kerak.\nslugify(\"  Hello World \") hello-world berishi kerak.",
      ru: "Здесь спрятаны две ошибки.\n- Модуль ничего не экспортирует: исправьте последнюю строку.\n- capitalize(\"\") падает с TypeError: для пустой строки должна вернуть \"\".\nslugify(\"  Hello World \") должна вернуть hello-world.",
    },
    difficulty: "EASY",
    estimatedMinutes: 10,
    starterJs: `// utils — helpers for other files
function capitalize(word) {
  return word[0].toUpperCase() + word.slice(1);
}

function slugify(text) {
  return text.toLowerCase().trim().replace(/\\s+/g, "-");
}

exports = { capitalize, slugify };
`,
    checks: [
      c.run(
        "exported",
        { en: "The module exports capitalize and slugify", uz: "Modul capitalize va slugify’ni eksport qiladi", ru: "Модуль экспортирует capitalize и slugify" },
        { en: "exports = { … } replaces only the local name. Assign to module.exports instead.", uz: "exports = { … } faqat lokal nomni almashtiradi. Buning oʻrniga module.exports’ga tayinlang.", ru: "exports = { … } заменяет только локальное имя. Присвойте module.exports." },
        hidden("const m = t.exports(); return [typeof m.capitalize, typeof m.slugify];", ["function", "function"]),
      ),
      c.run(
        "works",
        { en: "capitalize and slugify give the right text", uz: "capitalize va slugify toʻgʻri matn beradi", ru: "capitalize и slugify дают правильный текст" },
        { en: "Check the exported functions with a few words.", uz: "Eksport qilingan funksiyalarni bir nechta soʻz bilan tekshiring.", ru: "Проверьте экспортированные функции на нескольких словах." },
        hidden('const m = t.exports(); return [m.capitalize("node"), m.slugify("  Hello World "), m.slugify("Learn Node JS")];', ["Node", "hello-world", "learn-node-js"]),
      ),
      c.run(
        "empty",
        { en: "capitalize(\"\") returns an empty string", uz: "capitalize(\"\") boʻsh satr qaytaradi", ru: "capitalize(\"\") возвращает пустую строку" },
        { en: 'word[0] is undefined for "". Return "" first when the word is empty.', uz: '"" uchun word[0] — undefined. Soʻz boʻsh boʻlsa, avval "" qaytaring.', ru: 'Для "" word[0] — undefined. Сначала верните "", если слово пустое.' },
        hidden('try { return t.exports().capitalize(""); } catch (e) { return e.name; }', ""),
      ),
    ],
  },
];
