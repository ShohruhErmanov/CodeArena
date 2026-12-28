import { exchange, gives, page, run, statuses, steps, tr, type Task } from "./types.js";

const CSS = "body { font-family: system-ui, sans-serif; margin: 2rem; }\nlabel { display: block; margin-bottom: 0.75rem; }\n[role=alert] { color: #b91c1c; }\n";
const INTRO = tr("Two short parts: first the server, then the page. A full-stack developer moves between both.", "Ikki qisqa qism: avval server, keyin sahifa. Full-stack dasturchi ikkalasi orasida ishlaydi.", "Две короткие части: сначала сервер, потом страница. Full-stack-разработчик работает по обе стороны.");
const SERVER = tr("The server", "Server", "Сервер");
const PAGE = tr("The page", "Sahifa", "Страница");

export const FULLSTACK_TASKS: readonly Task[] = [
  {
    code: "fs-stock", role: "FULLSTACK", kind: "ASSESSMENT", skill: "nodejs",
    title: tr("The stock of a workshop", "Ustaxona zaxirasi", "Остатки мастерской"), intro: INTRO,
    parts: [
      {
        title: SERVER,
        instructions: tr(
          "Products are given and kept in memory.\n- GET /products answers all of them.\n- PATCH /products/:id with { stock } changes the stock and answers the product.\n- stock is a whole number from 0. Otherwise 400 with { \"error\": \"…\" }, and nothing changes.\n- An unknown product: 404.",
          "Mahsulotlar berilgan va xotirada saqlanadi.\n- GET /products hammasini qaytaradi.\n- PATCH /products/:id { stock } bilan zaxirani oʻzgartiradi va mahsulotni qaytaradi.\n- stock 0 dan boshlab butun son. Aks holda { \"error\": \"…\" } bilan 400, hech narsa oʻzgarmaydi.\n- Nomaʼlum mahsulot: 404.",
          "Товары заданы и хранятся в памяти.\n- GET /products отдаёт все.\n- PATCH /products/:id с { stock } меняет остаток и отдаёт товар.\n- stock это целое число от 0. Иначе 400 с { \"error\": \"…\" }, и ничего не меняется.\n- Неизвестный товар: 404.",
        ),
        environment: "EXPRESS",
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const products = [
  { id: 1, name: "Teapot", stock: 4 },
  { id: 2, name: "Bowl", stock: 0 },
];

// Write the routes here

app.listen(3000);
`,
        checks: [
          run("list", tr("GET /products answers the products", "GET /products mahsulotlarni qaytaradi", "GET /products отдаёт товары"), exchange(["GET /products"], [[200, [{ id: 1, name: "Teapot", stock: 4 }, { id: 2, name: "Bowl", stock: 0 }]]])),
          run("change", tr("The stock changes and stays changed", "Zaxira oʻzgaradi va shunday qoladi", "Остаток меняется и сохраняется"), exchange([["PATCH /products/2", { stock: 7 }], ["PATCH /products/1", { stock: 0 }], "GET /products"], [[200, { id: 2, name: "Bowl", stock: 7 }], [200, { id: 1, name: "Teapot", stock: 0 }], [200, [{ id: 1, name: "Teapot", stock: 0 }, { id: 2, name: "Bowl", stock: 7 }]]])),
          run("invalid", tr("A wrong stock is refused with 400", "Notoʻgʻri zaxira 400 bilan rad etiladi", "Неверный остаток отклоняется с 400"), statuses([["PATCH /products/1", { stock: -1 }], ["PATCH /products/1", { stock: 1.5 }], ["PATCH /products/1", { stock: "3" }], ["PATCH /products/1", {}]], [400, 400, 400, 400])),
          run("unknown", tr("An unknown product is 404", "Nomaʼlum mahsulot 404", "Неизвестный товар даёт 404"), statuses([["PATCH /products/9", { stock: 1 }]], [404])),
        ],
      },
      {
        title: PAGE,
        instructions: tr(
          "The form adds a product to the list on the page. Write app.js.\n- Sending the form must not reload the page.\n- The name must not be empty after trimming, the price is a whole number above 0. Otherwise write a message into #error and add nothing.\n- A good product becomes one <li> at the end of #products with the text: Teapot, 45000\n- Then the message disappears and both fields are empty.\nShow the name as text, never as HTML.",
          "Forma sahifadagi roʻyxatga mahsulot qoʻshadi. app.js yozing.\n- Forma yuborilganda sahifa yangilanmasligi kerak.\n- Nom chetidagi boʻsh joylarsiz boʻsh boʻlmasin, narx 0 dan katta butun son boʻlsin. Aks holda #error’ga xabar yozing va hech narsa qoʻshmang.\n- Toʻgʻri mahsulot #products oxirida bitta <li> boʻladi, matni: Teapot, 45000\n- Shundan keyin xabar yoʻqoladi va ikkala maydon boʻshaydi.\nNomni HTML emas, matn qilib koʻrsating.",
          "Форма добавляет товар в список на странице. Напишите app.js.\n- Отправка формы не должна перезагружать страницу.\n- Название не пустое после обрезки пробелов, цена целое число больше 0. Иначе запишите сообщение в #error и ничего не добавляйте.\n- Верный товар становится одним <li> в конце #products с текстом: Teapot, 45000\n- Затем сообщение исчезает, и оба поля пусты.\nПоказывайте название как текст, не как HTML.",
        ),
        environment: "DOM",
        page: page("Products", `  <h1>Products</h1>
  <form id="form" novalidate>
    <label>Name <input id="name" type="text"></label>
    <label>Price <input id="price" type="text" inputmode="numeric"></label>
    <button type="submit">Add</button>
    <p id="error" role="alert"></p>
  </form>
  <ul id="products"></ul>`),
        css: CSS,
        starter: 'const form = document.querySelector("#form");\nconst products = document.querySelector("#products");\n\n// Check the fields and add the product\n',
        checks: [
          run("add", tr("A good product is added and the fields are emptied", "Toʻgʻri mahsulot qoʻshiladi, maydonlar boʻshaydi", "Верный товар добавлен, поля очищены"), steps('t.type("#name", " Teapot "); t.type("#price", "45000"); const stopped = t.submit("#form"); return [stopped, t.texts("#products li"), t.$("#name").value, t.$("#price").value];', [true, ["Teapot, 45000"], "", ""])),
          run("refuse", tr("Wrong fields give a message and add nothing", "Notoʻgʻri maydonlar xabar beradi, hech narsa qoʻshilmaydi", "Неверные поля дают сообщение и ничего не добавляют"), steps('const seen = []; for (const [n, p] of [["  ", "5"], ["Bowl", ""], ["Bowl", "0"], ["Bowl", "-3"], ["Bowl", "2.5"], ["Bowl", "abc"]]) { t.type("#name", n); t.type("#price", p); t.submit("#form"); seen.push(t.text("#error").length > 0 && t.count("#products li") === 0); } return seen;', [true, true, true, true, true, true])),
          run("clear", tr("The message disappears after a good product", "Toʻgʻri mahsulotdan keyin xabar yoʻqoladi", "После верного товара сообщение исчезает"), steps('t.submit("#form"); t.type("#name", "A"); t.type("#price", "1"); t.submit("#form"); t.type("#name", "B"); t.type("#price", "2"); t.submit("#form"); return [t.text("#error"), t.texts("#products li")];', ["", ["A, 1", "B, 2"]])),
          run("text", tr("The name is shown as text", "Nom matn sifatida koʻrsatiladi", "Название показано как текст"), steps('t.type("#name", "<b>x</b>"); t.type("#price", "1"); t.submit("#form"); return [t.count("#products b"), t.texts("#products li")];', [0, ["<b>x</b>, 1"]])),
        ],
      },
    ],
    explain: [
      { code: "fs-stock-both", skill: "web-security-fundamentals", text: tr("Your page checks the price, your server checks the stock. The page is going to send products to the server. Where does the check of the price belong?", "Sahifangiz narxni, serveringiz zaxirani tekshiradi. Endi sahifa mahsulotni serverga yuboradi. Narx tekshiruvi qayerda boʻlishi kerak?", "Ваша страница проверяет цену, сервер проверяет остаток. Теперь страница будет отправлять товары на сервер. Где место проверки цены?"),
        ask: { type: "choose", answer: 2, options: [tr("Only in the page, as now", "Hozirgidek faqat sahifada", "Только на странице, как сейчас"), tr("Only in the server, the page needs none", "Faqat serverda, sahifaga kerak emas", "Только на сервере, странице не нужна"), tr("In both: the server decides, the page answers sooner", "Ikkalasida: server hal qiladi, sahifa tezroq javob beradi", "И там и там: решает сервер, страница отвечает быстрее"), tr("In the database’s name", "Baza nomida", "В имени базы данных")] } },
      { code: "fs-stock-patch", skill: "rest-api-design", text: tr("In your server: why is PATCH right here and not GET?", "Serveringizda: nega bu yerda GET emas, PATCH toʻgʻri?", "В вашем сервере: почему здесь верен PATCH, а не GET?"),
        ask: { type: "choose", answer: 0, options: [tr("The request changes data, and GET may be repeated or stored by anything in between", "Soʻrov maʼlumotni oʻzgartiradi, GET’ni esa oradagi istalgan narsa takrorlashi yoki saqlab qoʻyishi mumkin", "Запрос меняет данные, а GET может повторить или закешировать кто угодно по пути"), tr("PATCH is faster", "PATCH tezroq", "PATCH быстрее"), tr("GET cannot have an address with an id", "GET manzilida id boʻla olmaydi", "У GET не может быть адреса с id"), tr("PATCH needs no server", "PATCH’ga server kerak emas", "PATCH не нужен сервер")] } },
    ],
  },
  {
    code: "fs-feedback", role: "FULLSTACK", kind: "ASSESSMENT", skill: "nodejs",
    title: tr("Feedback about a delivery", "Yetkazib berish haqida fikr", "Отзыв о доставке"), intro: INTRO,
    parts: [
      {
        title: SERVER,
        instructions: tr(
          "Feedback is kept in memory.\n- POST /feedback with { stars, text } stores it and answers 201 with { id, stars, text }. The first id is 1.\n- stars is a whole number from 1 to 5. text may be missing (then it is \"\") and has at most 200 characters. Otherwise 400 with { \"error\": \"…\" }.\n- GET /feedback/summary answers { count, average }: the average is rounded to one decimal, and null while there is none.",
          "Fikrlar xotirada saqlanadi.\n- POST /feedback { stars, text } bilan saqlaydi va 201 bilan { id, stars, text } qaytaradi. Birinchi id 1.\n- stars 1 dan 5 gacha butun son. text boʻlmasligi mumkin (unda \"\") va koʻpi bilan 200 belgi. Aks holda { \"error\": \"…\" } bilan 400.\n- GET /feedback/summary { count, average } qaytaradi: oʻrtacha bitta oʻnlik xonagacha yaxlitlanadi, fikr yoʻq paytda null.",
          "Отзывы хранятся в памяти.\n- POST /feedback с { stars, text } сохраняет отзыв и отвечает 201 с { id, stars, text }. Первый id равен 1.\n- stars целое число от 1 до 5. text может отсутствовать (тогда \"\") и не длиннее 200 символов. Иначе 400 с { \"error\": \"…\" }.\n- GET /feedback/summary отдаёт { count, average }: среднее округлено до одного знака, а пока отзывов нет, это null.",
        ),
        environment: "EXPRESS",
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const feedback = [];

// Write the routes here

app.listen(3000);
`,
        checks: [
          run("create", tr("Feedback is stored", "Fikr saqlanadi", "Отзыв сохраняется"), exchange([["POST /feedback", { stars: 5, text: "Fast" }], ["POST /feedback", { stars: 3 }]], [[201, { id: 1, stars: 5, text: "Fast" }], [201, { id: 2, stars: 3, text: "" }]])),
          run("invalid", tr("Wrong feedback is refused with 400", "Notoʻgʻri fikr 400 bilan rad etiladi", "Неверный отзыв отклоняется с 400"), statuses([["POST /feedback", { stars: 0 }], ["POST /feedback", { stars: 6 }], ["POST /feedback", { stars: "5" }], ["POST /feedback", {}], ["POST /feedback", { stars: 4, text: "a".repeat(201) }], ["POST /feedback", { stars: 4, text: "a".repeat(200) }]], [400, 400, 400, 400, 400, 201])),
          run("summary", tr("The summary counts and rounds", "Xulosa sanaydi va yaxlitlaydi", "Сводка считает и округляет"), steps('for (const stars of [5, 4, 4]) await t.request("POST", "/feedback", { body: { stars }, headers: {} }); return JSON.parse((await t.request("GET", "/feedback/summary")).body);', { count: 3, average: 4.3 })),
          run("none", tr("Without feedback the average is null", "Fikr boʻlmasa, oʻrtacha null", "Без отзывов среднее равно null"), exchange(["GET /feedback/summary"], [[200, { count: 0, average: null }]])),
        ],
      },
      {
        title: PAGE,
        instructions: tr(
          "The page asks for stars and a text. Write app.js.\n- A click on a star button chooses it: aria-pressed becomes \"true\" on this button and \"false\" on the others.\n- #left shows how many of the 200 characters are left, also when the page opens.\n- #send is disabled until a star is chosen, and also while the text is longer than 200 characters.",
          "Sahifa yulduz va matn soʻraydi. app.js yozing.\n- Yulduz tugmasi bosilsa, u tanlanadi: shu tugmada aria-pressed \"true\", qolganlarida \"false\" boʻladi.\n- #left 200 belgidan nechtasi qolganini koʻrsatadi, sahifa ochilganda ham.\n- #send yulduz tanlanmaguncha va matn 200 belgidan uzun paytda ham oʻchiq turadi.",
          "Страница просит звёзды и текст. Напишите app.js.\n- Клик по кнопке со звездой выбирает её: aria-pressed становится \"true\" у этой кнопки и \"false\" у остальных.\n- #left показывает, сколько из 200 символов осталось, в том числе при открытии страницы.\n- #send отключена, пока не выбрана звезда, а также пока текст длиннее 200 символов.",
        ),
        environment: "DOM",
        page: page("Feedback", `  <h1>How was the delivery?</h1>
  <div id="stars">
    ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-stars="${n}" aria-pressed="false">${n}</button>`).join("\n    ")}
  </div>
  <label>Your words <textarea id="text"></textarea></label>
  <p>Characters left: <span id="left"></span></p>
  <button id="send" type="button">Send</button>`),
        css: `${CSS}[aria-pressed=true] { background: #2563eb; color: white; }\n`,
        starter: 'const stars = document.querySelectorAll("#stars button");\nconst text = document.querySelector("#text");\nconst send = document.querySelector("#send");\n\n// Bring the page to life\n',
        checks: [
          run("start", tr("At the start 200 are left and sending is off", "Boshida 200 qolgan va yuborish oʻchiq", "В начале осталось 200 и отправка отключена"), steps('return [t.text("#left"), t.$("#send").disabled];', ["200", true])),
          run("choose", tr("One star is chosen at a time", "Bir vaqtda bitta yulduz tanlanadi", "Выбрана всегда одна звезда"), steps('t.click("#stars button:nth-child(2)"); t.click("#stars button:nth-child(4)"); return [t.attrs("#stars button", "aria-pressed"), t.$("#send").disabled];', [["false", "false", "false", "true", "false"], false])),
          run("left", tr("The remaining characters follow the text", "Qolgan belgilar matnga qarab oʻzgaradi", "Остаток символов следует за текстом"), steps('t.type("#text", "Hello"); const some = t.text("#left"); t.type("#text", ""); return [some, t.text("#left")];', ["195", "200"])),
          run("long", tr("Too long a text cannot be sent", "Juda uzun matnni yuborib boʻlmaydi", "Слишком длинный текст нельзя отправить"), steps('t.click("#stars button:nth-child(1)"); t.type("#text", "a".repeat(201)); const long = t.$("#send").disabled; t.type("#text", "a".repeat(200)); return [long, t.$("#send").disabled, t.text("#left")];', [true, false, "0"])),
        ],
      },
    ],
    explain: [
      { code: "fs-feedback-average", skill: "problem-solving", text: tr("In your summary: why does the empty list need its own answer?", "Xulosangizda: nega boʻsh roʻyxatga alohida javob kerak?", "В вашей сводке: зачем пустому списку отдельный ответ?"),
        ask: { type: "choose", answer: 1, options: [tr("Empty arrays cannot be sent", "Boʻsh massivni yuborib boʻlmaydi", "Пустые массивы нельзя отправить"), tr("0 divided by 0 is NaN, and that becomes null or nonsense in the page", "0 ni 0 ga boʻlish NaN beradi, sahifada bu maʼnosiz koʻrinadi", "0 делить на 0 это NaN, на странице это выглядит бессмыслицей"), tr("reduce is forbidden for short arrays", "Qisqa massivda reduce taqiqlangan", "reduce запрещён для коротких массивов"), tr("It does not, the check can be removed", "Kerak emas, tekshiruvni olib tashlash mumkin", "Не нужен, проверку можно убрать")] } },
      { code: "fs-feedback-disabled", skill: "web-security-fundamentals", text: tr("Your page switches the button off for a long text. Does the server still need its limit?", "Sahifangiz uzun matnda tugmani oʻchiradi. Serverga baribir cheklov kerakmi?", "Ваша страница отключает кнопку при длинном тексте. Нужен ли серверу свой предел?"),
        ask: { type: "choose", answer: 3, options: [tr("No, the button is off", "Yoʻq, tugma oʻchiq-ku", "Нет, кнопка ведь отключена"), tr("Only on telephones", "Faqat telefonlarda", "Только на телефонах"), tr("Only until the release", "Faqat relizgacha", "Только до релиза"), tr("Yes, a request can come without this page", "Ha, soʻrov bu sahifasiz ham kelishi mumkin", "Да, запрос может прийти и без этой страницы")] } },
    ],
  },
  {
    code: "fs-pair-form", role: "FULLSTACK", kind: "PAIRING", skill: "problem-solving",
    title: tr("What a workshop typed", "Ustaxona nima yozdi", "Что ввела мастерская"),
    intro: tr("An hour of programming together, in three steps. The requirement grows, as it does in real work. You may ask for one hint per step.", "Uch qadamda birga dasturlash. Haqiqiy ishdagidek, talab oʻsib boradi. Har qadamda bitta maslahat soʻrash mumkin.", "Совместное программирование в три шага. Требование растёт, как в настоящей работе. На каждом шаге можно попросить одну подсказку."),
    parts: [
      {
        title: tr("Read a price", "Narxni oʻqish", "Прочитать цену"),
        instructions: tr("People type prices with spaces: \"45 000\". Write parsePrice(text), which returns a whole number.\n- Spaces anywhere do not count.\n- Everything that is not digits only, or is 0, gives null: \"\", \"12a\", \"-5\", \"1.5\".", "Odamlar narxni boʻsh joy bilan yozadi: \"45 000\". parsePrice(text) funksiyasini yozing, u butun son qaytaradi.\n- Boʻsh joylar hisobga olinmaydi.\n- Faqat raqamdan iborat boʻlmagan yoki 0 boʻlgan hamma narsa null beradi: \"\", \"12a\", \"-5\", \"1.5\".", "Люди вводят цены с пробелами: \"45 000\". Напишите parsePrice(text), которая возвращает целое число.\n- Пробелы нигде не учитываются.\n- Всё, что состоит не только из цифр, или равно 0, даёт null: \"\", \"12a\", \"-5\", \"1.5\"."),
        environment: "JS",
        starter: 'function parsePrice(text) {\n  \n}\n\nconsole.log(parsePrice("45 000"));\n',
        hint: tr("Take the spaces out with replaceAll, then ask /^\\d+$/.test(…).", "replaceAll bilan boʻsh joylarni olib tashlang, keyin /^\\d+$/.test(…) bilan tekshiring.", "Уберите пробелы через replaceAll, затем проверьте /^\\d+$/.test(…)."),
        checks: [
          run("good", tr("Prices with spaces are read", "Boʻsh joyli narxlar oʻqiladi", "Цены с пробелами читаются"), gives('[parsePrice("45 000"), parsePrice(" 7 "), parsePrice("1 250 000")]', [45000, 7, 1250000])),
          run("bad", tr("Everything else gives null", "Qolgan hammasi null beradi", "Всё остальное даёт null"), gives('[parsePrice(""), parsePrice("12a"), parsePrice("-5"), parsePrice("1.5"), parsePrice("0")]', [null, null, null, null, null])),
        ],
      },
      {
        title: tr("Check a product", "Mahsulotni tekshirish", "Проверить товар"),
        instructions: tr("Write check(input) for { name, price } as typed. It returns an object with one text per wrong field, and {} when all is well.\n- name is wrong when it is empty after trimming or longer than 60 characters.\n- price is wrong when parsePrice gives null.\n- A field may be missing altogether.", "Yozilgan { name, price } uchun check(input) funksiyasini yozing. U har bir notoʻgʻri maydon uchun bitta matnli obyekt, hammasi joyida boʻlsa {} qaytaradi.\n- name chetidagi boʻsh joylarsiz boʻsh yoki 60 belgidan uzun boʻlsa, notoʻgʻri.\n- parsePrice null bersa, price notoʻgʻri.\n- Maydon umuman boʻlmasligi ham mumkin.", "Напишите check(input) для введённых { name, price }. Она возвращает объект с одним текстом на каждое неверное поле и {}, если всё в порядке.\n- name неверно, если пусто после обрезки пробелов или длиннее 60 символов.\n- price неверна, если parsePrice даёт null.\n- Поля может не быть совсем."),
        environment: "JS",
        starter: "",
        hint: tr("Use input.name ?? \"\" so that a missing field behaves like an empty one.", "Yoʻq maydon boʻsh maydondek ishlashi uchun input.name ?? \"\" yozing.", "Пишите input.name ?? \"\", чтобы отсутствующее поле вело себя как пустое."),
        checks: [
          run("fine", tr("A good product has no errors", "Toʻgʻri mahsulotda xato yoʻq", "У верного товара нет ошибок"), gives('check({ name: "Teapot", price: "45 000" })', {})),
          run("fields", tr("Each wrong field has a text", "Har bir notoʻgʻri maydonning matni bor", "У каждого неверного поля есть текст"), steps('const names = (o) => Object.keys(o).filter((k) => typeof o[k] === "string" && o[k] !== "").sort(); return [names(check({ name: "  ", price: "5" })), names(check({ name: "A", price: "x" })), names(check({ name: "a".repeat(61), price: "" }))];', [["name"], ["price"], ["name", "price"]])),
          run("missing", tr("Missing fields are errors, not a crash", "Yoʻq maydonlar xato boʻladi, dastur yiqilmaydi", "Отсутствующие поля это ошибки, а не падение"), steps("return Object.keys(check({})).sort();", ["name", "price"])),
        ],
      },
      {
        title: tr("Only what changed", "Faqat oʻzgargani", "Только изменения"),
        instructions: tr("The page should send only what changed. Write changes(before, after), which returns an object with the fields of after that differ from before.\n- A field that is new in after counts as changed.\n- Fields that only before has are left out.\n- Nothing changed: {}. Neither object may be altered.", "Sahifa faqat oʻzgargan narsani yuborishi kerak. changes(before, after) funksiyasini yozing, u after’ning before’dan farq qiladigan maydonlarini qaytaradi.\n- after’da yangi paydo boʻlgan maydon oʻzgargan hisoblanadi.\n- Faqat before’da bor maydonlar kirmaydi.\n- Hech narsa oʻzgarmasa: {}. Ikkala obyektga ham tegmang.", "Страница должна отправлять только изменения. Напишите changes(before, after), которая возвращает объект с полями after, отличающимися от before.\n- Новое поле в after считается изменённым.\n- Поля, которые есть только в before, не входят.\n- Ничего не изменилось: {}. Оба объекта нельзя менять."),
        environment: "JS",
        starter: "",
        hint: tr("Object.entries(after).filter(…) and Object.fromEntries(…) do it in one line.", "Object.entries(after).filter(…) va Object.fromEntries(…) buni bir qatorda bajaradi.", "Object.entries(after).filter(…) и Object.fromEntries(…) делают это в одну строку."),
        checks: [
          run("changed", tr("Only differing fields are returned", "Faqat farqli maydonlar qaytadi", "Возвращаются только отличия"), gives('changes({ name: "A", price: 5, old: 1 }, { name: "A", price: 7, stock: 0 })', { price: 7, stock: 0 })),
          run("same", tr("Nothing changed gives {}", "Oʻzgarish boʻlmasa {}", "Без изменений {}"), gives("changes({ a: 1 }, { a: 1 })", {})),
          run("untouched", tr("The given objects stay as they were", "Berilgan obyektlar oʻzgarmaydi", "Переданные объекты не меняются"), steps("const a = { x: 1, y: 2 }, b = { x: 3 }; const found = changes(a, b); return [a, b, found];", [{ x: 1, y: 2 }, { x: 3 }, { x: 3 }])),
        ],
      },
    ],
    explain: [],
  },
];
