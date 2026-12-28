import type { JsonValue } from "../../practice/domain/checks.js";
import { exchange, gives, run, statuses, steps, tr, type Task } from "./types.js";

const INTRO = tr("A small task like those of the first weeks. The server is begun, you finish index.js.", "Birinchi haftalardagi ishlarga oʻxshash kichik vazifa. Server boshlab qoʻyilgan, siz index.js’ni tugatasiz.", "Небольшая задача, как в первые недели работы. Сервер начат, вы заканчиваете index.js.");
/** Requests that must all be refused with a status and a text in `error`. */
const refused = (status: number, requests: [string, JsonValue][]) =>
  steps(
    `const seen = [];
for (const [line, body] of ${JSON.stringify(requests)}) {
  const [method, path] = line.split(" ");
  const r = await t.request(method, path, { body, headers: {} });
  let error = null;
  try { error = JSON.parse(r.body).error; } catch {}
  seen.push(r.status === ${status} && typeof error === "string" && error.length > 0);
}
return seen;`,
    requests.map(() => true),
  );
const book = (roomId: number, from: JsonValue, to: JsonValue): [string, JsonValue] => ["POST /bookings", { roomId, from, to }];

export const BACKEND_TASKS: readonly Task[] = [
  {
    code: "be-rooms", role: "BACKEND", kind: "ASSESSMENT", skill: "rest-api-design",
    title: tr("Booking of meeting rooms", "Majlis xonalarini band qilish", "Бронирование переговорных"),
    intro: INTRO,
    parts: [{
      title: tr("The API of bookings", "Bandlovlar API’si", "API бронирований"),
      instructions: tr(
        "Rooms are given. Bookings are whole hours of one day, kept in memory.\n- GET /rooms answers all rooms.\n- POST /bookings with { roomId, from, to } creates a booking and answers 201 with { id, roomId, from, to }. The first id is 1.\n- from and to are whole numbers from 8 to 20, from is smaller. Otherwise 400.\n- An unknown room: 404. Hours that are already taken in that room: 409. A booking may begin when another ends.\n- GET /bookings answers all bookings, GET /bookings?roomId=2 those of one room.\n- DELETE /bookings/:id removes one and answers 204; an unknown one 404.\nEvery refusal is JSON with a text: { \"error\": \"…\" }",
        "Xonalar berilgan. Bandlovlar bir kunning butun soatlari boʻlib, xotirada saqlanadi.\n- GET /rooms hamma xonani qaytaradi.\n- POST /bookings { roomId, from, to } bilan bandlov yaratadi va 201 bilan { id, roomId, from, to } qaytaradi. Birinchi id 1.\n- from va to 8 dan 20 gacha butun son, from kichikroq. Aks holda 400.\n- Nomaʼlum xona: 404. Shu xonada soat band boʻlsa: 409. Bandlov boshqasi tugagan paytda boshlanishi mumkin.\n- GET /bookings hamma bandlovni, GET /bookings?roomId=2 bitta xonanikini qaytaradi.\n- DELETE /bookings/:id bittasini oʻchirib, 204 qaytaradi; nomaʼlumi uchun 404.\nHar bir rad javobi matnli JSON: { \"error\": \"…\" }",
        "Комнаты заданы. Брони это целые часы одного дня, хранятся в памяти.\n- GET /rooms отдаёт все комнаты.\n- POST /bookings с { roomId, from, to } создаёт бронь и отвечает 201 с { id, roomId, from, to }. Первый id равен 1.\n- from и to целые числа от 8 до 20, from меньше. Иначе 400.\n- Неизвестная комната: 404. Часы в этой комнате уже заняты: 409. Бронь может начинаться, когда заканчивается другая.\n- GET /bookings отдаёт все брони, GET /bookings?roomId=2 брони одной комнаты.\n- DELETE /bookings/:id удаляет одну и отвечает 204; для неизвестной 404.\nКаждый отказ это JSON с текстом: { \"error\": \"…\" }",
      ),
      environment: "EXPRESS",
      starter: `const express = require("express");
const app = express();
app.use(express.json());

const rooms = [
  { id: 1, name: "Registan" },
  { id: 2, name: "Chorsu" },
];
const bookings = [];

app.get("/rooms", (req, res) => res.json(rooms));

// Write the bookings here

app.listen(3000);
`,
      checks: [
        run("rooms", tr("GET /rooms answers the rooms", "GET /rooms xonalarni qaytaradi", "GET /rooms отдаёт комнаты"), exchange(["GET /rooms"], [[200, [{ id: 1, name: "Registan" }, { id: 2, name: "Chorsu" }]]])),
        run("create", tr("A booking is created and listed", "Bandlov yaratiladi va roʻyxatda chiqadi", "Бронь создаётся и видна в списке"), exchange([book(1, 9, 11), book(2, 9, 10), "GET /bookings"], [[201, { id: 1, roomId: 1, from: 9, to: 11 }], [201, { id: 2, roomId: 2, from: 9, to: 10 }], [200, [{ id: 1, roomId: 1, from: 9, to: 11 }, { id: 2, roomId: 2, from: 9, to: 10 }]]])),
        run("invalid", tr("Wrong hours are refused with 400", "Notoʻgʻri soatlar 400 bilan rad etiladi", "Неверные часы отклоняются с 400"), refused(400, [book(1, 11, 11), book(1, 12, 10), book(1, 7, 9), book(1, 19, 21), book(1, 9.5, 11), book(1, "9", 11), ["POST /bookings", { roomId: 1, from: 9 }]])),
        run("unknown", tr("An unknown room is 404", "Nomaʼlum xona 404", "Неизвестная комната даёт 404"), refused(404, [book(9, 9, 11)])),
        run("overlap", tr("Taken hours are 409, the hour after is free", "Band soatlar 409, undan keyingi soat boʻsh", "Занятые часы дают 409, следующий час свободен"), statuses([book(1, 10, 12), book(1, 11, 13), book(1, 9, 11), book(1, 8, 20), book(1, 12, 13), book(1, 9, 10), book(2, 10, 12)], [201, 409, 409, 409, 201, 201, 201])),
        run("filter", tr("Bookings of one room can be asked for", "Bitta xona bandlovlarini soʻrash mumkin", "Можно запросить брони одной комнаты"), exchange([book(1, 9, 10), book(2, 9, 10), "GET /bookings?roomId=2"], [[201, { id: 1, roomId: 1, from: 9, to: 10 }], [201, { id: 2, roomId: 2, from: 9, to: 10 }], [200, [{ id: 2, roomId: 2, from: 9, to: 10 }]]])),
        run("delete", tr("A removed booking frees its hours", "Oʻchirilgan bandlov soatlarini boʻshatadi", "Удалённая бронь освобождает часы"), statuses([book(1, 9, 10), "DELETE /bookings/1", "DELETE /bookings/1", book(1, 9, 10)], [201, 204, 404, 201])),
      ],
    }],
    explain: [
      { code: "be-rooms-overlap", skill: "problem-solving", text: tr("In your bookings: when do the hours a–b and c–d overlap?", "Bandlovlaringizda: a–b va c–d soatlari qachon ustma-ust tushadi?", "В ваших бронях: когда пересекаются часы a–b и c–d?"),
        ask: { type: "choose", answer: 2, options: [tr("When a equals c", "a va c teng boʻlganda", "Когда a равно c"), tr("When a < c", "a < c boʻlganda", "Когда a < c"), tr("When a < d and c < b", "a < d va c < b boʻlganda", "Когда a < d и c < b"), tr("When b equals c", "b va c teng boʻlganda", "Когда b равно c")] } },
      { code: "be-rooms-memory", skill: "sql-fundamentals", text: tr("The real API keeps bookings in PostgreSQL and two servers run at once. Your check for free hours is no longer enough. Why?", "Haqiqiy API bandlovlarni PostgreSQL’da saqlaydi va ikkita server birga ishlaydi. Boʻsh soat tekshiruvingiz endi yetarli emas. Nega?", "Настоящий API хранит брони в PostgreSQL, и работают сразу два сервера. Вашей проверки свободных часов уже мало. Почему?"),
        ask: { type: "choose", answer: 0, options: [tr("Two requests can both see a free hour before either writes: the database has to refuse the second", "Ikki soʻrov hali hech biri yozmasdan soatni boʻsh deb koʻrishi mumkin: ikkinchisini baza rad etishi kerak", "Два запроса могут увидеть час свободным, пока ни один не записал: второй должна отклонить база"), tr("PostgreSQL cannot compare hours", "PostgreSQL soatlarni solishtira olmaydi", "PostgreSQL не умеет сравнивать часы"), tr("Two servers need two tables", "Ikki serverga ikkita jadval kerak", "Двум серверам нужны две таблицы"), tr("It is enough, nothing changes", "Yetarli, hech narsa oʻzgarmaydi", "Её достаточно, ничего не меняется")] } },
    ],
  },
  {
    code: "be-contracts", role: "BACKEND", kind: "ASSESSMENT", skill: "rest-api-design",
    title: tr("Contracts and their state", "Shartnomalar va ularning holati", "Договоры и их состояние"),
    intro: INTRO,
    parts: [{
      title: tr("The API of contracts", "Shartnomalar API’si", "API договоров"),
      instructions: tr(
        "Contracts are kept in memory. One looks so: { id, client, endsOn, status }.\n- POST /contracts with { client, endsOn } creates one with the status draft and answers 201 with it. The first id is 1.\n- client is a text that is not empty after trimming, and is stored trimmed. endsOn has the form 2027-03-31. Otherwise 400.\n- GET /contracts answers all, the one that ends first comes first. GET /contracts?status=signed answers those of one status.\n- GET /contracts/:id answers one, an unknown one is 404.\n- POST /contracts/:id/sign turns a draft into signed and answers it. A contract that is not a draft: 409.\nEvery refusal is JSON with a text: { \"error\": \"…\" }",
        "Shartnomalar xotirada saqlanadi. Bittasi shunday koʻrinadi: { id, client, endsOn, status }.\n- POST /contracts { client, endsOn } bilan draft statusli shartnoma yaratadi va uni 201 bilan qaytaradi. Birinchi id 1.\n- client chetidagi boʻsh joylar olib tashlangach boʻsh boʻlmagan matn, shu holda saqlanadi. endsOn 2027-03-31 koʻrinishida. Aks holda 400.\n- GET /contracts hammasini qaytaradi, birinchi tugaydigani birinchi turadi. GET /contracts?status=signed bitta statusdagilarni qaytaradi.\n- GET /contracts/:id bittasini qaytaradi, nomaʼlumi 404.\n- POST /contracts/:id/sign draft’ni signed qiladi va uni qaytaradi. Draft boʻlmagan shartnoma: 409.\nHar bir rad javobi matnli JSON: { \"error\": \"…\" }",
        "Договоры хранятся в памяти. Один выглядит так: { id, client, endsOn, status }.\n- POST /contracts с { client, endsOn } создаёт договор со статусом draft и отвечает 201 с ним. Первый id равен 1.\n- client это текст, не пустой после обрезки пробелов, и хранится обрезанным. endsOn имеет вид 2027-03-31. Иначе 400.\n- GET /contracts отдаёт все, первым тот, что раньше заканчивается. GET /contracts?status=signed отдаёт договоры одного статуса.\n- GET /contracts/:id отдаёт один, для неизвестного 404.\n- POST /contracts/:id/sign превращает draft в signed и отдаёт договор. Если это не draft: 409.\nКаждый отказ это JSON с текстом: { \"error\": \"…\" }",
      ),
      environment: "EXPRESS",
      starter: `const express = require("express");
const app = express();
app.use(express.json());

const contracts = [];

// Write the routes here

app.listen(3000);
`,
      checks: [
        run("create", tr("A contract is created as a draft", "Shartnoma draft sifatida yaratiladi", "Договор создаётся как draft"), exchange([["POST /contracts", { client: "  Nur Savdo ", endsOn: "2027-03-31" }], "GET /contracts/1"], [[201, { id: 1, client: "Nur Savdo", endsOn: "2027-03-31", status: "draft" }], [200, { id: 1, client: "Nur Savdo", endsOn: "2027-03-31", status: "draft" }]])),
        run("invalid", tr("Wrong data is refused with 400", "Notoʻgʻri maʼlumot 400 bilan rad etiladi", "Неверные данные отклоняются с 400"), refused(400, [["POST /contracts", {}], ["POST /contracts", { client: "   ", endsOn: "2027-03-31" }], ["POST /contracts", { client: "A", endsOn: "31.03.2027" }], ["POST /contracts", { client: 5, endsOn: "2027-03-31" }], ["POST /contracts", { client: "A" }]])),
        run("unknown", tr("Unknown contracts are 404", "Nomaʼlum shartnomalar 404", "Неизвестные договоры дают 404"), statuses(["GET /contracts/5", ["POST /contracts/5/sign", {}]], [404, 404])),
        run("sorted", tr("The one that ends first comes first", "Birinchi tugaydigani birinchi turadi", "Первым идёт тот, что раньше заканчивается"), steps('const names = []; for (const [client, endsOn] of [["B", "2027-05-01"], ["C", "2028-01-01"], ["A", "2027-01-15"]]) await t.request("POST", "/contracts", { body: { client, endsOn }, headers: {} }); for (const c of JSON.parse((await t.request("GET", "/contracts")).body)) names.push(c.client); return names;', ["A", "B", "C"])),
        run("sign", tr("A draft is signed once", "Draft bir marta imzolanadi", "Черновик подписывается один раз"), exchange([["POST /contracts", { client: "A", endsOn: "2027-01-01" }], ["POST /contracts/1/sign", {}], "GET /contracts/1"], [[201, { id: 1, client: "A", endsOn: "2027-01-01", status: "draft" }], [200, { id: 1, client: "A", endsOn: "2027-01-01", status: "signed" }], [200, { id: 1, client: "A", endsOn: "2027-01-01", status: "signed" }]]), statuses([["POST /contracts", { client: "A", endsOn: "2027-01-01" }], ["POST /contracts/1/sign", {}], ["POST /contracts/1/sign", {}]], [201, 200, 409])),
        run("filter", tr("One status can be asked for", "Bitta statusni soʻrash mumkin", "Можно запросить один статус"), steps('for (const client of ["A", "B"]) await t.request("POST", "/contracts", { body: { client, endsOn: "2027-01-01" }, headers: {} }); await t.request("POST", "/contracts/2/sign", { body: {}, headers: {} }); const ask = async (s) => JSON.parse((await t.request("GET", "/contracts?status=" + s)).body).map((c) => c.client); return [await ask("signed"), await ask("draft")];', [["B"], ["A"]])),
      ],
    }],
    explain: [
      { code: "be-contracts-date", skill: "problem-solving", text: tr("In your list: why can dates like 2027-03-31 be sorted as plain text?", "Roʻyxatingizda: nega 2027-03-31 kabi sanalarni oddiy matn sifatida saralash mumkin?", "В вашем списке: почему даты вида 2027-03-31 можно сортировать как обычный текст?"),
        ask: { type: "choose", answer: 1, options: [tr("JavaScript recognises every date by itself", "JavaScript har qanday sanani oʻzi taniydi", "JavaScript сам распознаёт любую дату"), tr("Year, month and day stand from large to small, always with the same number of digits", "Yil, oy va kun kattadan kichikka, doim bir xil xonada yozilgan", "Год, месяц и день идут от большего к меньшему и всегда с одинаковым числом цифр"), tr("They cannot, it works by chance", "Mumkin emas, tasodifan ishlaydi", "Нельзя, это работает случайно"), tr("Because of the hyphens", "Chiziqchalar tufayli", "Из-за дефисов")] } },
      { code: "be-contracts-409", skill: "rest-api-design", text: tr("In your API: why is signing a second time 409 and not 400?", "API’ingizda: nega ikkinchi marta imzolash 400 emas, 409?", "В вашем API: почему повторная подпись это 409, а не 400?"),
        ask: { type: "choose", answer: 3, options: [tr("400 is only for GET", "400 faqat GET uchun", "400 только для GET"), tr("409 is shown in red", "409 qizil rangda koʻrinadi", "409 показывается красным"), tr("There is no difference", "Farqi yoʻq", "Разницы нет"), tr("The request is well formed, but it conflicts with the present state", "Soʻrov toʻgʻri tuzilgan, lekin hozirgi holatga zid", "Запрос составлен верно, но противоречит текущему состоянию")] } },
    ],
  },
  {
    code: "be-pair-payments", role: "BACKEND", kind: "PAIRING", skill: "problem-solving",
    title: tr("A payment that arrives twice", "Ikki marta kelgan toʻlov", "Платёж, пришедший дважды"),
    intro: tr("An hour of programming together, in three steps. The requirement grows, as it does in real work. You may ask for one hint per step.", "Uch qadamda birga dasturlash. Haqiqiy ishdagidek, talab oʻsib boradi. Har qadamda bitta maslahat soʻrash mumkin.", "Совместное программирование в три шага. Требование растёт, как в настоящей работе. На каждом шаге можно попросить одну подсказку."),
    parts: [
      {
        title: tr("The balance", "Balans", "Баланс"),
        instructions: tr("A payment looks so: { id, type, amount }. Write balance(payments), which returns the balance after all payments.\n- type \"in\" adds the amount, type \"out\" takes it away.\n- Without payments the balance is 0.", "Toʻlov shunday koʻrinadi: { id, type, amount }. balance(payments) funksiyasini yozing, u hamma toʻlovdan keyingi balansni qaytaradi.\n- type \"in\" summani qoʻshadi, type \"out\" ayiradi.\n- Toʻlov boʻlmasa, balans 0.", "Платёж выглядит так: { id, type, amount }. Напишите balance(payments), которая возвращает баланс после всех платежей.\n- type \"in\" прибавляет сумму, type \"out\" вычитает.\n- Без платежей баланс равен 0."),
        environment: "JS",
        starter: 'function balance(payments) {\n  \n}\n\nconsole.log(balance([{ id: "a", type: "in", amount: 500 }, { id: "b", type: "out", amount: 200 }]));\n',
        hint: tr("Begin with 0 and go through the payments once, for example with for…of.", "0 dan boshlab, toʻlovlarni bir marta aylanib chiqing, masalan for…of bilan.", "Начните с 0 и пройдите по платежам один раз, например через for…of."),
        checks: [
          run("sum", tr("In and out are counted", "Kirim va chiqim hisoblanadi", "Приход и расход учтены"), gives('balance([{ id: "a", type: "in", amount: 500 }, { id: "b", type: "out", amount: 200 }, { id: "c", type: "in", amount: 50 }])', 350)),
          run("empty", tr("Without payments it is 0", "Toʻlovsiz 0", "Без платежей 0"), gives("balance([])", 0)),
        ],
      },
      {
        title: tr("Repeats", "Takrorlar", "Повторы"),
        instructions: tr("The bank sometimes sends the same payment again, with the same id. Change balance so that every id counts once, the first time it comes.\n- Two payments with equal amounts and different ids are two payments.", "Bank baʼzan bitta toʻlovni oʻsha id bilan yana yuboradi. balance’ni oʻzgartiring: har bir id faqat birinchi kelganida hisoblansin.\n- Summasi teng, id’si har xil ikki toʻlov ikkita toʻlovdir.", "Банк иногда присылает тот же платёж снова, с тем же id. Измените balance так, чтобы каждый id учитывался один раз, при первом появлении.\n- Два платежа с равными суммами и разными id это два платежа."),
        environment: "JS",
        starter: "",
        hint: tr("A Set remembers which ids you have seen: seen.has(id), seen.add(id).", "Set koʻrilgan id’larni eslab qoladi: seen.has(id), seen.add(id).", "Set помнит, какие id уже были: seen.has(id), seen.add(id)."),
        checks: [
          run("repeat", tr("A repeated id counts once", "Takror id bir marta hisoblanadi", "Повторный id учтён один раз"), gives('balance([{ id: "a", type: "in", amount: 500 }, { id: "a", type: "in", amount: 500 }, { id: "b", type: "out", amount: 100 }, { id: "a", type: "in", amount: 500 }])', 400)),
          run("equal", tr("Equal amounts are not repeats", "Teng summalar takror emas", "Равные суммы не повторы"), gives('balance([{ id: "a", type: "in", amount: 100 }, { id: "b", type: "in", amount: 100 }])', 200)),
        ],
      },
      {
        title: tr("Refused payments", "Rad etilgan toʻlovlar", "Отклонённые платежи"),
        instructions: tr("Now the balance must never fall below 0. Write settle(payments), which returns { balance, refused }.\n- An \"out\" larger than the balance at that moment is not carried out; its id goes into refused.\n- An amount that is not a whole number above 0 is refused too.\n- Repeats count once, also in refused.", "Endi balans hech qachon 0 dan tushmasligi kerak. settle(payments) funksiyasini yozing, u { balance, refused } qaytaradi.\n- Shu paytdagi balansdan katta \"out\" bajarilmaydi, id’si refused’ga tushadi.\n- 0 dan katta butun son boʻlmagan summa ham rad etiladi.\n- Takrorlar bir marta hisoblanadi, refused’da ham.", "Теперь баланс не должен опускаться ниже 0. Напишите settle(payments), которая возвращает { balance, refused }.\n- \"out\" больше баланса на этот момент не проводится, его id попадает в refused.\n- Сумма, которая не целое число больше 0, тоже отклоняется.\n- Повторы учитываются один раз, в том числе в refused."),
        environment: "JS",
        starter: "",
        hint: tr("Go through the payments once and ask in this order: seen before, valid amount, enough money.", "Toʻlovlarni bir marta aylanib, shu tartibda tekshiring: avval kelganmi, summa toʻgʻrimi, pul yetarlimi.", "Пройдите по платежам один раз и проверяйте по порядку: был ли раньше, верна ли сумма, хватает ли денег."),
        checks: [
          run("refuse", tr("Too large an “out” is refused, later ones go on", "Katta “out” rad etiladi, keyingilari davom etadi", "Слишком большой «out» отклонён, следующие идут дальше"), gives('settle([{ id: "a", type: "in", amount: 100 }, { id: "b", type: "out", amount: 150 }, { id: "c", type: "out", amount: 100 }])', { balance: 0, refused: ["b"] })),
          run("amount", tr("Wrong amounts are refused", "Notoʻgʻri summalar rad etiladi", "Неверные суммы отклонены"), gives('settle([{ id: "a", type: "in", amount: -5 }, { id: "b", type: "in", amount: 1.5 }, { id: "c", type: "in", amount: "7" }, { id: "d", type: "in", amount: 7 }])', { balance: 7, refused: ["a", "b", "c"] })),
          run("once", tr("A repeat is refused once", "Takror bir marta rad etiladi", "Повтор отклонён один раз"), gives('settle([{ id: "x", type: "out", amount: 5 }, { id: "x", type: "out", amount: 5 }, { id: "y", type: "in", amount: 5 }, { id: "x", type: "out", amount: 5 }])', { balance: 5, refused: ["x"] })),
        ],
      },
    ],
    explain: [],
  },
];
