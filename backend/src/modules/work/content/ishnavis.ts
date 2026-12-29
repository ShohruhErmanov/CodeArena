import { ISHNAVIS_HIGHER } from "./ishnavis-higher.js";
import { exchange, gives, must, page, steps, tr, type Project } from "./types.js";

const CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; max-width: 40rem; }
li { margin-bottom: 0.5rem; }
label { display: block; margin-bottom: 0.75rem; }
[hidden] { display: none; }
.error { color: #b3261e; }
`;
const ALL = ["FRONTEND", "BACKEND"] as const;

const DAYS_LEFT = `const daysLeft = (today, due) => Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000);
`;
const MAY_OPEN = `function mayOpen(user, doc) {
  if (!user.active || user.firm !== doc.firm) return false;
  if (user.role === "owner") return true;
  if (user.role === "accountant") return doc.type !== "contract";
  return user.role === "trainee" && doc.sharedWith.includes(user.id);
}
`;

const REMINDERS = 'window.today = "2027-01-15"; window.saved = []; window.save = (reminder) => { window.saved.push(reminder); };';
const fill = (title: string, date: string, note = "") => `t.type("#title", ${JSON.stringify(title)}); t.type("#date", ${JSON.stringify(date)}); t.type("#note", ${JSON.stringify(note)}); t.submit("#reminder"); await t.tick();`;
const INVOICE = { number: "A-17", customer: "Nihol", total: 450000 };
const LOADER = 'window.calls = 0; window.loadDocuments = () => { window.calls++; return new Promise((resolve, reject) => { window.arrive = resolve; window.fail = () => reject(new Error("no network")); }); }; window.user = { id: 3, firm: 1, role: "accountant", active: true };';
const DOCS = [
  { id: 1, name: "Invoice A-17", firm: 1, type: "invoice", sharedWith: [] },
  { id: 2, name: "Contract with Nihol", firm: 1, type: "contract", sharedWith: [] },
];
const arrive = (docs: unknown) => `window.arrive(${JSON.stringify(docs)}); await t.tick();`;
const user = (role: string, more: object = {}) => JSON.stringify({ id: 3, firm: 1, role, active: true, ...more });
const doc = (type: string, more: object = {}) => JSON.stringify({ id: 1, firm: 1, type, sharedWith: [], ...more });

export const ISHNAVIS: Project = {
  name: tr("Documents and reminders", "Hujjatlar va eslatmalar", "Документы и напоминания"),
  about: tr(
    "The part of Ishnavis that small firms open every morning: which paper is due, who may see it, and the API through which accounting programs talk to us.",
    "Kichik firmalar har kuni ertalab ochadigan qism: qaysi hujjatning muddati yaqin, uni kim koʻrishi mumkin va buxgalteriya dasturlari biz bilan gaplashadigan API.",
    "Та часть Ishnavis, которую небольшие фирмы открывают каждое утро: какой документ скоро нужен, кому можно его видеть, и API, через который с нами общаются бухгалтерские программы.",
  ),
  reviewer: "malika",
  qa: "bekzod",
  tickets: [
    {
      code: "ishnavis-reminder-form", level: "JUNIOR", roles: ["FRONTEND"], difficulty: 1, skills: ["javascript", "html-css"], needs: [],
      title: tr("The reminder form forgets", "Eslatma formasi unutib qoʻyadi", "Форма напоминания забывает"),
      why: tr(
        "If the date is wrong, the form empties itself and the accountant types everything again. Lola saw it happen four times in one hour.",
        "Sana notoʻgʻri boʻlsa, forma tozalanib ketadi va buxgalter hammasini qaytadan yozadi. Lola bir soatda buni toʻrt marta koʻrdi.",
        "Если дата неверна, форма очищается, и бухгалтер вводит всё заново. Лола видела это четыре раза за час.",
      ),
      files: [{
        file: "app/reminder-form.js", environment: "DOM", css: CSS,
        about: tr(
          "save({ title, date, note }) is given and keeps the reminder. today is given as text like 2027-01-15; dates of this form can be compared as text. A date before today is wrong. #date-error is an empty place beside the date.",
          "save({ title, date, note }) berilgan va eslatmani saqlaydi. today 2027-01-15 kabi matn; bunday sanalarni matn sifatida solishtirish mumkin. Bugundan oldingi sana notoʻgʻri. #date-error sana yonidagi boʻsh joy.",
          "save({ title, date, note }) дана и сохраняет напоминание. today это текст вида 2027-01-15; такие даты можно сравнивать как текст. Дата раньше сегодняшней неверна. #date-error это пустое место рядом с датой.",
        ),
        page: page("New reminder", `  <h1>New reminder</h1>
  <form id="reminder" novalidate>
    <label>What <input id="title"></label>
    <label>Date <input id="date" type="date" aria-describedby="date-error"></label>
    <p id="date-error" class="error" role="alert"></p>
    <label>Note <textarea id="note"></textarea></label>
    <button>Remind me</button>
  </form>
  <script>window.today = new Date().toISOString().slice(0, 10); window.save = (reminder) => console.log("Saved:", reminder);</script>`),
        starter: `const form = document.querySelector("#reminder");
const field = (id) => document.querySelector(id);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const reminder = { title: field("#title").value, date: field("#date").value, note: field("#note").value };
  if (reminder.date >= today) save(reminder);
  form.reset();
});
`,
        review: [
          must("keeps", tr("After an error every field keeps what was typed", "Xatodan keyin har bir maydon yozilganini saqlab qoladi", "После ошибки каждое поле сохраняет введённое"),
            tr("I entered yesterday's date and my note was gone. Only a saved reminder may empty the form.", "Kechagi sanani yozdim, izohim yoʻqoldi. Formani faqat saqlangan eslatma tozalashi mumkin.", "Я ввела вчерашнюю дату, и моя заметка пропала. Очищать форму может только сохранённое напоминание."),
            { before: REMINDERS, ...steps(`${fill("Tax report", "2027-01-14", "Ask Nihol")} return [t.$("#title").value, t.$("#date").value, t.$("#note").value];`, ["Tax report", "2027-01-14", "Ask Nihol"]) }),
          must("message", tr("The message stands beside the date and says what is expected", "Xabar sana yonida turadi va nima kutilishini aytadi", "Сообщение стоит рядом с датой и говорит, что ожидается"),
            tr("With a date in the past #date-error stays empty. A sentence is needed that tells which date would be right, not only that this one is wrong.", "Oʻtgan sana yozilganda #date-error boʻsh qolyapti. Bu sana notoʻgʻriligini emas, qaysi sana toʻgʻri boʻlishini aytadigan gap kerak.", "При прошедшей дате #date-error остаётся пустым. Нужна фраза о том, какая дата подойдёт, а не только о том, что эта неверна."),
            { before: REMINDERS, ...steps(`${fill("Tax report", "2027-01-14")} return [t.text("#date-error").length > 9, window.saved.length];`, [true, 0]) }),
          must("focus", tr("The keyboard focus goes to the date", "Klaviatura fokusi sanaga oʻtadi", "Фокус клавиатуры переходит на дату"),
            tr("After the error I had to look for the field with the mouse. The cursor should already wait in the date.", "Xatodan keyin maydonni sichqoncha bilan qidirishga toʻgʻri keldi. Kursor sana maydonida kutib turishi kerak.", "После ошибки мне пришлось искать поле мышью. Курсор должен уже ждать в дате."),
            { before: REMINDERS, ...steps(`t.$("#title").focus(); ${fill("Tax report", "2027-01-14")} return document.activeElement.id;`, "date") }),
        ],
        qa: [
          must("after-repair", tr("The date is put right", "Sana tuzatildi", "Дата исправлена"),
            tr("Steps: save with yesterday's date, change it to tomorrow, save again.\nExpected: one reminder is saved, the message is gone, the form is empty for the next one.\nSeen: something of the error stays behind.", "Qadamlar: kechagi sana bilan saqlash, uni ertangi sanaga oʻzgartirib, qayta saqlash.\nKutilgan: bitta eslatma saqlandi, xabar yoʻqoldi, forma keyingisi uchun boʻsh.\nKoʻrilgan: xatodan nimadir qolib ketgan.", "Шаги: сохранить со вчерашней датой, поменять её на завтрашнюю, сохранить снова.\nОжидалось: сохранено одно напоминание, сообщение исчезло, форма пуста для следующего.\nПолучено: от ошибки что-то осталось."),
            { before: REMINDERS, ...steps(`${fill("Tax report", "2027-01-14")} ${fill("Tax report", "2027-01-16")} return [window.saved.map((r) => r.date), t.text("#date-error"), t.$("#title").value];`, [["2027-01-16"], "", ""]) }),
          must("edges", tr("No date at all, and today", "Sana umuman yoʻq va bugungi sana", "Дата не указана, и сегодняшняя дата"),
            tr("Steps: save without a date, then with today's.\nExpected: the first is refused with a message, the second is saved.\nSeen: it is not so.", "Qadamlar: sanasiz, keyin bugungi sana bilan saqlash.\nKutilgan: birinchisi xabar bilan rad etiladi, ikkinchisi saqlanadi.\nKoʻrilgan: bunday emas.", "Шаги: сохранить без даты, затем с сегодняшней.\nОжидалось: первое отклонено с сообщением, второе сохранено.\nПолучено: не так."),
            { before: REMINDERS, ...steps(`${fill("Call the bank", "")} const refused = t.text("#date-error").length > 0 && window.saved.length === 0; ${fill("Call the bank", "2027-01-15")} return [refused, window.saved.length];`, [true, 1]) }),
        ],
      }],
      hints: [
        tr("What does the form do after a right date, and what after a wrong one? Is there any difference today?", "Forma toʻgʻri sanadan keyin nima qiladi, notoʻgʻrisidan keyin-chi? Hozir farqi bormi?", "Что форма делает после верной даты и что после неверной? Есть ли сейчас разница?"),
        tr("There are two ways through this function, and each has its own ending. Write down both endings before you type.", "Bu funksiyadan ikki yoʻl oʻtadi va har birining oʻz yakuni bor. Yozishdan oldin ikkala yakunni qogʻozga tushiring.", "Через эту функцию ведут два пути, и у каждого свой конец. Запишите оба конца, прежде чем печатать."),
        tr("An element has a method that puts the cursor into it. And something has to take the message away again when all is well.", "Elementda kursorni oʻziga olib keladigan metod bor. Hammasi joyida boʻlganda esa xabarni kimdir olib tashlashi kerak.", "У элемента есть метод, который ставит в него курсор. А когда всё хорошо, кто-то должен убрать сообщение."),
      ],
    },
    {
      code: "ishnavis-error-500", level: "JUNIOR", roles: ["BACKEND"], difficulty: 1, skills: ["rest-api-design", "nodejs"], needs: [],
      title: tr("“Error 500” is no answer", "“Xato 500” javob emas", "«Ошибка 500» это не ответ"),
      why: tr(
        "An accounting program sends an invoice without a number and gets “Error 500”. Its makers write to us every week.",
        "Buxgalteriya dasturi hisob-fakturani raqamsiz yuboradi va “Xato 500” oladi. Uni yaratganlar har hafta bizga yozadi.",
        "Бухгалтерская программа присылает счёт без номера и получает «Ошибка 500». Её авторы пишут нам каждую неделю.",
      ),
      files: [{
        file: "api/invoices.js", environment: "EXPRESS",
        about: tr(
          "POST /invoices takes { number, customer, total } and answers 201 with { id, number, customer, total }. number and customer are texts, total is a whole number above zero. A refusal is 400 with { field, error }: the first field that is wrong, in this order, and what to send.",
          "POST /invoices { number, customer, total } ni oladi va 201 bilan { id, number, customer, total } qaytaradi. number va customer matn, total noldan katta butun son. Rad javobi 400 va { field, error }: shu tartibdagi birinchi xato maydon va nima yuborish kerakligi.",
          "POST /invoices принимает { number, customer, total } и отвечает 201 с { id, number, customer, total }. number и customer это тексты, total целое число больше нуля. Отказ это 400 с { field, error }: первое неверное поле в этом порядке и что прислать.",
        ),
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const invoices = [];

app.post("/invoices", (req, res) => {
  const { number, customer, total } = req.body;
  const invoice = { id: invoices.length + 1, number: number.trim(), customer: customer.trim(), total };
  invoices.push(invoice);
  res.status(201).json(invoice);
});

app.listen(3000);
`,
        review: [
          must("answers-400", tr("An invoice without a number is answered with 400", "Raqamsiz hisob-fakturaga 400 javobi qaytadi", "На счёт без номера приходит ответ 400"),
            tr("I left the number out and still got something else than 400. 500 means “we are broken”; here the sender can put it right.", "Raqamni qoldirib ketdim va 400 dan boshqa javob oldim. 500 “biz buzilganmiz” degani, bu yerda esa yuboruvchining oʻzi tuzata oladi.", "Я не указала номер и получила не 400. 500 означает «мы сломаны», а здесь отправитель может исправить всё сам."),
            steps('return (await t.request("POST", "/invoices", { body: { customer: "Nihol", total: 450000 }, headers: {} })).status;', 400)),
          must("names-field", tr("The answer names the missing field and says what to send", "Javob yetishmayotgan maydonni va nima yuborish kerakligini aytadi", "Ответ называет недостающее поле и говорит, что прислать"),
            tr("The answer needs field: \"number\" for the program and a sentence in error for its maker. One of the two is missing.", "Javobda dastur uchun field: \"number\", uni yaratgan odam uchun esa error ichida gap kerak. Ikkisidan biri yoʻq.", "В ответе нужны field: \"number\" для программы и фраза в error для её автора. Чего-то из двух не хватает."),
            steps('const r = await t.request("POST", "/invoices", { body: { customer: "Nihol", total: 450000 }, headers: {} }); const body = JSON.parse(r.body); return [body.field, typeof body.error === "string" && body.error.length > 9];', ["number", true])),
          must("saves", tr("A complete invoice is saved as before", "Toʻliq hisob-faktura avvalgidek saqlanadi", "Полный счёт сохраняется как прежде"),
            tr("A complete invoice no longer gives 201 with the same fields. Many programs rely on this answer; it must not change.", "Toʻliq hisob-faktura endi 201 va oʻsha maydonlarni qaytarmayapti. Bu javobga koʻp dastur tayanadi, u oʻzgarmasligi kerak.", "Полный счёт больше не даёт 201 с теми же полями. На этот ответ опираются многие программы, он не должен меняться."),
            exchange([["POST /invoices", { ...INVOICE, number: " A-17 " }]], [[201, { id: 1, ...INVOICE }]])),
        ],
        qa: [
          must("other-fields", tr("The other fields are wrong", "Boshqa maydonlar notoʻgʻri", "Неверны другие поля"),
            tr("Steps: send an invoice with a number of spaces only, one without a customer, one with total \"450000\" as text.\nExpected: 400 with field number, customer and total.\nSeen: at least one was accepted, stopped with 500 or named another field.", "Qadamlar: raqami faqat boʻsh joydan iborat, mijozi yoʻq va total’i matn (\"450000\") boʻlgan hisob-fakturalarni yuborish.\nKutilgan: 400 va mos ravishda number, customer, total maydoni.\nKoʻrilgan: kamida bittasi qabul qilindi, 500 bilan toʻxtadi yoki boshqa maydonni aytdi.", "Шаги: отправить счёт с номером из одних пробелов, счёт без клиента и счёт с total текстом \"450000\".\nОжидалось: 400 с полями number, customer и total.\nПолучено: хотя бы один принят, дал 500 или назвал другое поле."),
            steps('const seen = []; for (const body of [{ number: "  ", customer: "Nihol", total: 5 }, { number: "A-1", total: 5 }, { number: "A-1", customer: "Nihol", total: "450000" }]) { const r = await t.request("POST", "/invoices", { body, headers: {} }); let field = null; try { field = JSON.parse(r.body).field; } catch {} seen.push([r.status, field]); } return seen;', [[400, "number"], [400, "customer"], [400, "total"]])),
          must("empty-request", tr("A request without anything in it", "Ichida hech narsa yoʻq soʻrov", "Запрос без содержимого"),
            tr("Steps: POST /invoices without a body.\nExpected: 400, field number.\nSeen: “Error 500” again, because there is nothing to read from.", "Qadamlar: POST /invoices, tanasiz.\nKutilgan: 400, field number.\nKoʻrilgan: yana “Xato 500”, chunki oʻqiydigan narsaning oʻzi yoʻq.", "Шаги: POST /invoices без тела.\nОжидалось: 400, field number.\nПолучено: снова «Ошибка 500», потому что читать не из чего."),
            steps('const r = await t.request("POST", "/invoices", { headers: {} }); let field = null; try { field = JSON.parse(r.body).field; } catch {} return [r.status, field];', [400, "number"])),
        ],
      }],
      hints: [
        tr("Which line exactly stops when the number is missing, and why that one?", "Raqam boʻlmasa, aynan qaysi qator toʻxtaydi va nega aynan u?", "Какая именно строка останавливается, если номера нет, и почему она?"),
        tr("Ask before you use: every field that comes from outside may be missing, empty or of another kind. In which order does the ticket want the questions?", "Ishlatishdan oldin soʻrang: tashqaridan kelgan har bir maydon yoʻq, boʻsh yoki boshqa turda boʻlishi mumkin. Vazifa savollarni qaysi tartibda istaydi?", "Сначала спрашивайте, потом используйте: любое поле снаружи может отсутствовать, быть пустым или другого типа. В каком порядке задача хочет вопросы?"),
        tr("In Express 5 req.body is undefined when nothing was sent. What could stand in its place so that your questions still work?", "Express 5’da hech narsa yuborilmasa, req.body undefined boʻladi. Savollaringiz baribir ishlashi uchun uning oʻrniga nima tursa boʻladi?", "В Express 5 req.body равен undefined, если ничего не прислали. Что можно поставить вместо него, чтобы ваши вопросы всё равно работали?"),
      ],
    },
    {
      code: "ishnavis-days-left", level: "JUNIOR", roles: ALL, difficulty: 1, skills: ["javascript", "problem-solving"], needs: [],
      title: tr("On 31 January nobody was reminded", "31-yanvarda hech kim eslatma olmadi", "31 января никому не напомнили"),
      why: tr(
        "A paper was due on 1 February. The program counted “minus 30 days left”, took it for long past and stayed silent. The firm paid a fine.",
        "Hujjat muddati 1-fevral edi. Dastur “minus 30 kun qoldi” deb hisobladi, uni allaqachon oʻtgan deb oʻyladi va jim turdi. Firma jarima toʻladi.",
        "Срок документа был 1 февраля. Программа насчитала «осталось минус 30 дней», решила, что он давно прошёл, и промолчала. Фирма заплатила штраф.",
      ),
      files: [{
        file: "shared/days-left.js", environment: "JS",
        about: tr(
          "daysLeft(today, due) takes two texts like 2027-01-31 and gives the whole days between them: 0 on the day itself, 1 the day before, −1 the day after. App and API both use it.",
          "daysLeft(today, due) 2027-01-31 kabi ikki matnni oladi va orasidagi butun kunlarni qaytaradi: shu kunning oʻzida 0, bir kun oldin 1, bir kun keyin −1. Uni ilova ham, API ham ishlatadi.",
          "daysLeft(today, due) принимает два текста вида 2027-01-31 и возвращает целые дни между ними: 0 в сам день, 1 накануне, −1 на следующий. Её используют и приложение, и API.",
        ),
        starter: `function daysLeft(today, due) {
  return Number(due.slice(8)) - Number(today.slice(8));
}
`,
        review: [
          must("same-month", tr("Inside one month: 0 on the day, 1 the day before, −1 the day after", "Bir oy ichida: shu kuni 0, bir kun oldin 1, bir kun keyin −1", "Внутри одного месяца: 0 в сам день, 1 накануне, −1 на следующий"),
            tr("Inside one month the old code was right, yours is not any more. Try the same day, the day before and the day after.", "Eski kod bir oy ichida toʻgʻri edi, sizniki endi unday emas. Shu kunni, bir kun oldingisini va keyingisini sinab koʻring.", "Внутри месяца старый код был верным, а ваш уже нет. Проверьте сам день, день до и день после."),
            gives('[daysLeft("2027-03-10", "2027-03-10"), daysLeft("2027-03-09", "2027-03-10"), daysLeft("2027-03-11", "2027-03-10")]', [0, 1, -1])),
          must("next-month", tr("From 31 January to 1 February it is 1 day", "31-yanvardan 1-fevralgacha 1 kun", "С 31 января до 1 февраля 1 день"),
            tr("The case of the ticket still goes wrong. The day of the month alone knows nothing about the month.", "Vazifadagi holat hali ham xato. Oyning kuni oyning oʻzi haqida hech narsa bilmaydi.", "Случай из задачи всё ещё считается неверно. Число месяца само ничего не знает о месяце."),
            gives('[daysLeft("2027-01-31", "2027-02-01"), daysLeft("2027-04-25", "2027-05-05")]', [1, 10])),
        ],
        qa: [
          must("years", tr("Over the new year and over 29 February", "Yangi yildan va 29-fevraldan oʻtganda", "Через новый год и через 29 февраля"),
            tr("Steps: from 2026-12-30 to 2027-01-02, from 2028-02-28 to 2028-03-01, from 2027-01-01 to 2028-01-01.\nExpected: 3, 2 and 365.\nSeen: another number, probably from months counted as 30 days.", "Qadamlar: 2026-12-30 dan 2027-01-02 gacha, 2028-02-28 dan 2028-03-01 gacha, 2027-01-01 dan 2028-01-01 gacha.\nKutilgan: 3, 2 va 365.\nKoʻrilgan: boshqa son, ehtimol oylar 30 kundan hisoblangan.", "Шаги: с 2026-12-30 по 2027-01-02, с 2028-02-28 по 2028-03-01, с 2027-01-01 по 2028-01-01.\nОжидалось: 3, 2 и 365.\nПолучено: другое число, вероятно, месяцы считались по 30 дней."),
            gives('[daysLeft("2026-12-30", "2027-01-02"), daysLeft("2028-02-28", "2028-03-01"), daysLeft("2027-01-01", "2028-01-01")]', [3, 2, 365])),
        ],
      }],
      hints: [
        tr("Which part of the date does the code read, and which parts does it throw away?", "Kod sananing qaysi qismini oʻqiydi va qaysi qismlarini tashlab yuboradi?", "Какую часть даты код читает, а какие выбрасывает?"),
        tr("Do not count months yourself. JavaScript can turn such a text into one single number that grows with time.", "Oylarni oʻzingiz sanamang. JavaScript bunday matnni vaqt bilan oʻsib boradigan bitta songa aylantira oladi.", "Не считайте месяцы сами. JavaScript умеет превращать такой текст в одно число, которое растёт со временем."),
        tr("Date.parse gives milliseconds. How many of them are one day?", "Date.parse millisekund qaytaradi. Bir kunda ular nechta?", "Date.parse возвращает миллисекунды. Сколько их в одном дне?"),
      ],
    },
    {
      code: "ishnavis-may-open", level: "JUNIOR", roles: ALL, difficulty: 2, skills: ["javascript", "web-security-fundamentals"], needs: [],
      title: tr("Who may open this?", "Buni kim ochishi mumkin?", "Кому можно это открыть?"),
      why: tr(
        "A trainee read a contract, and a former employee of another firm our price list. The rule was only half written. This function decides for the page and for the server.",
        "Stajyor shartnomani, boshqa firmaning sobiq xodimi esa narxlar roʻyxatimizni oʻqidi. Qoida yarim yozilgan edi. Bu funksiya sahifa uchun ham, server uchun ham hal qiladi.",
        "Стажёр прочитал договор, а бывший сотрудник другой фирмы наш прайс-лист. Правило было написано наполовину. Эта функция решает и за страницу, и за сервер.",
      ),
      files: [{
        file: "shared/may-open.js", environment: "JS",
        about: tr(
          "mayOpen(user, doc) gives true or false.\nuser: { id, firm, role, active }, doc: { firm, type, sharedWith }.\n- Nobody sees documents of another firm.\n- owner: everything of the firm.\n- accountant: everything except type contract.\n- trainee: only documents whose sharedWith holds the trainee's id.",
          "mayOpen(user, doc) true yoki false qaytaradi.\nuser: { id, firm, role, active }, doc: { firm, type, sharedWith }.\n- Boshqa firma hujjatini hech kim koʻrmaydi.\n- owner: firmaning hamma hujjati.\n- accountant: contract turidan boshqa hammasi.\n- trainee: faqat sharedWith ichida uning id’si bor hujjatlar.",
          "mayOpen(user, doc) возвращает true или false.\nuser: { id, firm, role, active }, doc: { firm, type, sharedWith }.\n- Документы другой фирмы не видит никто.\n- owner: всё в своей фирме.\n- accountant: всё, кроме типа contract.\n- trainee: только документы, где в sharedWith есть его id.",
        ),
        starter: `function mayOpen(user, doc) {
  if (user.role === "trainee") return doc.sharedWith.length > 0;
  return true;
}
`,
        review: [
          must("firm", tr("Nobody opens a document of another firm, not even an owner", "Boshqa firma hujjatini hech kim ocholmaydi, hatto owner ham", "Документ другой фирмы не откроет никто, даже owner"),
            tr("An owner of firm 2 can open a document of firm 1. This question comes before all others, whatever the role.", "2-firma owner’i 1-firma hujjatini ocha olyapti. Rol qanday boʻlmasin, bu savol hammasidan oldin turadi.", "Владелец фирмы 2 может открыть документ фирмы 1. Этот вопрос идёт раньше всех остальных, какой бы ни была роль."),
            gives(`[mayOpen(${user("owner", { firm: 2 })}, ${doc("invoice")}), mayOpen(${user("trainee", { firm: 2 })}, ${doc("invoice", { sharedWith: [3] })})]`, [false, false])),
          must("staff", tr("owner sees everything of the firm, accountant everything except contracts", "owner firmaning hammasini, accountant shartnomalardan boshqa hammasini koʻradi", "owner видит всё в фирме, accountant всё, кроме договоров"),
            tr("Owner and accountant do not get what the rule gives them. I tried an invoice and a contract with both.", "owner va accountant qoidada berilgan huquqni olmayapti. Ikkalasi bilan ham hisob-faktura va shartnomani sinadim.", "owner и accountant получают не то, что даёт им правило. Я проверила для обоих счёт и договор."),
            gives(`["owner", "accountant"].map((role) => ["invoice", "contract"].map((type) => mayOpen({ id: 3, firm: 1, role, active: true }, { firm: 1, type, sharedWith: [] })))`, [[true, true], [true, false]])),
          must("trainee", tr("A trainee opens only what was shared with exactly this trainee", "trainee faqat aynan oʻziga ulashilgan hujjatni ochadi", "trainee открывает только то, чем поделились именно с ним"),
            tr("The document was shared with somebody else, and the trainee could open it all the same. It matters who stands in sharedWith, not that somebody does.", "Hujjat boshqa odamga ulashilgan edi, trainee baribir ocha oldi. sharedWith ichida kimdir borligi emas, kim borligi muhim.", "Документом поделились с кем-то другим, а стажёр всё равно его открыл. Важно, кто стоит в sharedWith, а не то, что там кто-то есть."),
            gives(`[[], [7], [7, 3]].map((sharedWith) => mayOpen(${user("trainee")}, { firm: 1, type: "invoice", sharedWith }))`, [false, false, true])),
        ],
        qa: [
          must("left", tr("Somebody who left the firm", "Firmadan ketgan xodim", "Тот, кто ушёл из фирмы"),
            tr("Steps: ask for an owner with active: false.\nExpected: false. An account that was switched off opens nothing.\nSeen: true.", "Qadamlar: active: false boʻlgan owner uchun soʻrash.\nKutilgan: false. Oʻchirilgan hisob hech narsani ochmaydi.\nKoʻrilgan: true.", "Шаги: спросить для owner с active: false.\nОжидалось: false. Отключённая учётная запись не открывает ничего.\nПолучено: true."),
            gives(`mayOpen(${user("owner", { active: false })}, ${doc("invoice")})`, false)),
          must("new-role", tr("A role nobody has heard of", "Hech kim eshitmagan rol", "Роль, о которой никто не слышал"),
            tr("Steps: ask for the role “guest”.\nExpected: false. What no rule allows is forbidden.\nSeen: the guest gets in, because the code lists only who may not.", "Qadamlar: “guest” roli uchun soʻrash.\nKutilgan: false. Hech bir qoida ruxsat bermagan narsa taqiqlangan.\nKoʻrilgan: guest kira oldi, chunki kod faqat kimga mumkin emasligini sanaydi.", "Шаги: спросить для роли «guest».\nОжидалось: false. Что не разрешено правилом, запрещено.\nПолучено: гость входит, потому что код перечисляет только тех, кому нельзя."),
            gives(`mayOpen(${user("guest")}, ${doc("invoice")})`, false)),
        ],
      }],
      hints: [
        tr("If you forget one case, what should happen by default: open or closed?", "Bitta holatni unutsangiz, odatda nima boʻlishi kerak: ochiqmi yoki yopiq?", "Если вы забудете один случай, что должно быть по умолчанию: открыто или закрыто?"),
        tr("First the questions that end everything with false, whoever asks. Then one line for each role.", "Avval kim soʻrashidan qatʼi nazar, hammasini false bilan tugatadigan savollar. Keyin har bir rol uchun bitta qator.", "Сначала вопросы, которые заканчивают всё ответом false, кто бы ни спрашивал. Потом по строке на каждую роль."),
        tr("Read the list of fields of user once more. One of them no rule has used yet. And what does your last return say?", "user maydonlari roʻyxatini yana bir oʻqing. Ulardan birini hali hech bir qoida ishlatmadi. Oxirgi return’ingiz nima deydi?", "Перечитайте список полей user. Одно из них не использовало пока ни одно правило. И что говорит ваш последний return?"),
      ],
    },
    {
      code: "ishnavis-agenda", level: "JUNIOR", roles: ALL, difficulty: 2, skills: ["javascript", "data-structures"], needs: ["ishnavis-days-left"],
      title: tr("What is due this week?", "Bu hafta nimaning muddati?", "Что нужно на этой неделе?"),
      why: tr(
        "Aziz asked twelve customers what they do first in the morning. All of them sort the reminders by hand: late, today, this week.",
        "Aziz oʻn ikki mijozdan ertalab birinchi nima qilishini soʻradi. Hammasi eslatmalarni qoʻlda saralarkan: kechikkan, bugungi, shu haftalik.",
        "Азиз спросил двенадцать клиентов, что они делают утром первым делом. Все вручную сортируют напоминания: просроченные, на сегодня, на эту неделю.",
      ),
      files: [{
        file: "shared/agenda.js", environment: "JS",
        about: tr(
          "agenda(today, reminders) gives { late, today, soon }: three arrays of reminders { title, due, done }. soon means the next seven days. What is later stays out. daysLeft() from your earlier ticket is merged.",
          "agenda(today, reminders) { late, today, soon } qaytaradi: { title, due, done } eslatmalarining uchta massivi. soon keyingi yetti kun. Undan keyingilari kirmaydi. Avvalgi vazifangizdagi daysLeft() qoʻshilgan.",
          "agenda(today, reminders) возвращает { late, today, soon }: три массива напоминаний { title, due, done }. soon это ближайшие семь дней. Что позже, не входит. Функция daysLeft() из вашей прошлой задачи уже влита.",
        ),
        starter: `${DAYS_LEFT}
function agenda(today, reminders) {
  return { late: [], today: [], soon: reminders };
}
`,
        review: [
          must("groups", tr("Each reminder stands in its group: late, today, soon (1 to 7 days)", "Har bir eslatma oʻz guruhida: late, today, soon (1–7 kun)", "Каждое напоминание стоит в своей группе: late, today, soon (1–7 дней)"),
            tr("I gave it reminders for yesterday, today, in 7 and in 8 days. They do not land where the ticket says. Look at both edges of “soon”.", "Kechagi, bugungi, 7 va 8 kundan keyingi eslatmalarni berdim. Ular vazifada aytilgan joyga tushmayapti. soon guruhining ikki chetiga qarang.", "Я дала напоминания на вчера, сегодня, через 7 и через 8 дней. Они попадают не туда, куда велит задача. Посмотрите на оба края «soon»."),
            steps('const r = agenda("2027-01-30", ["2027-01-29", "2027-01-30", "2027-01-31", "2027-02-06", "2027-02-07"].map((due) => ({ title: due, due, done: false }))); return [r.late, r.today, r.soon].map((g) => g.map((x) => x.title));', [["2027-01-29"], ["2027-01-30"], ["2027-01-31", "2027-02-06"]])),
          must("done", tr("What is done is left out", "Bajarilgani kirmaydi", "Выполненное не входит"),
            tr("Reminders with done: true still stand in the lists. Nobody wants to be told in the morning what was finished last night.", "done: true eslatmalar hali ham roʻyxatda. Kecha tugatilgan ishni ertalab eshitishni hech kim xohlamaydi.", "Напоминания с done: true всё ещё в списках. Никто не хочет утром слышать о том, что закончил вчера."),
            steps('const r = agenda("2027-01-30", ["2027-01-29", "2027-01-30", "2027-01-31"].map((due) => ({ title: due, due, done: true }))); return [r.late.length, r.today.length, r.soon.length];', [0, 0, 0])),
          must("order", tr("In each group the earliest stands first", "Har bir guruhda eng ertasi birinchi turadi", "В каждой группе первым стоит самое раннее"),
            tr("Inside the groups the order is still that of the input. Whoever reads from the top should meet the most urgent first.", "Guruhlar ichida tartib hali ham kirishdagidek. Yuqoridan oʻqigan odam eng shoshilinchini birinchi koʻrishi kerak.", "Внутри групп порядок всё ещё как на входе. Кто читает сверху, должен первым увидеть самое срочное."),
            steps('const r = agenda("2027-01-30", ["2027-02-03", "2027-01-31", "2027-01-20", "2027-01-05", "2027-02-01"].map((due) => ({ title: due, due, done: false }))); return [r.late, r.soon].map((g) => g.map((x) => x.title));', [["2027-01-05", "2027-01-20"], ["2027-01-31", "2027-02-01", "2027-02-03"]])),
        ],
        qa: [
          must("input", tr("The list that was handed in", "Berilgan roʻyxatning oʻzi", "Список, который передали"),
            tr("Steps: call agenda, then look at the array one gave it.\nExpected: it is as before.\nSeen: its order has changed, and the calendar beside it jumps.", "Qadamlar: agenda’ni chaqirib, keyin unga berilgan massivga qarash.\nKutilgan: u avvalgidek.\nKoʻrilgan: tartibi oʻzgargan, yonidagi kalendar esa sakrab ketdi.", "Шаги: вызвать agenda и посмотреть на переданный массив.\nОжидалось: он прежний.\nПолучено: порядок изменился, и календарь рядом прыгает."),
            steps('const given = ["2027-02-03", "2027-01-31", "2027-01-20"].map((due) => ({ title: due, due, done: false })); agenda("2027-01-30", given); return given.map((x) => x.due);', ["2027-02-03", "2027-01-31", "2027-01-20"])),
        ],
      }],
      hints: [
        tr("Take five dates and sort them by hand into the three groups. Which numbers from daysLeft did you use?", "Beshta sanani oling va ularni uch guruhga qoʻlda ajrating. daysLeft’ning qaysi sonlaridan foydalandingiz?", "Возьмите пять дат и разложите их по трём группам руками. Какими числами из daysLeft вы пользовались?"),
        tr("filter once for each group. The condition is a question about one number. Dates written like this can be sorted as texts.", "Har bir guruh uchun bittadan filter. Shart bitta son haqidagi savol. Bunday yozilgan sanalarni matn kabi saralash mumkin.", "По одному filter на каждую группу. Условие это вопрос об одном числе. Даты в таком виде можно сортировать как тексты."),
        tr("Look up what sort does to the array it is called on, and what filter gives back.", "sort oʻzi chaqirilgan massivga nima qilishini va filter nima qaytarishini oʻqib chiqing.", "Посмотрите, что sort делает с массивом, на котором вызван, и что возвращает filter."),
      ],
    },
    {
      code: "ishnavis-csv", level: "JUNIOR", roles: ALL, difficulty: 3, skills: ["javascript", "problem-solving"], needs: [],
      title: tr("The comma that moves the money", "Pulni suradigan vergul", "Запятая, которая сдвигает деньги"),
      why: tr(
        "A customer is called “Nihol, Lola and sons”. In the exported file the comma makes two columns of the name, and the total lands under “date”.",
        "Mijozning nomi “Nihol, Lola and sons”. Eksport qilingan faylda vergul nomni ikki ustunga boʻladi va summa “date” ostiga tushib qoladi.",
        "Клиент называется «Nihol, Lola and sons». В выгруженном файле запятая делает из имени две колонки, и сумма попадает под «date».",
      ),
      files: [{
        file: "shared/to-csv.js", environment: "JS",
        about: tr(
          "toCsv(rows) turns objects with the same keys into CSV text. The first line holds the keys, lines are joined by \\n without one at the end. A value with a comma, a quote or a line break is put in double quotes, and every quote inside is written twice.",
          "toCsv(rows) bir xil kalitli obyektlarni CSV matniga aylantiradi. Birinchi qatorda kalitlar, qatorlar \\n bilan ulanadi, oxirida \\n yoʻq. Ichida vergul, qoʻshtirnoq yoki yangi qator bor qiymat qoʻshtirnoqqa olinadi, ichidagi har bir qoʻshtirnoq ikki marta yoziladi.",
          "toCsv(rows) превращает объекты с одинаковыми ключами в текст CSV. В первой строке ключи, строки соединены \\n, в конце его нет. Значение с запятой, кавычкой или переводом строки берётся в двойные кавычки, а каждая кавычка внутри пишется дважды.",
        ),
        starter: `function toCsv(rows) {
  return rows.map((row) => Object.values(row).join(",")).join("\\n");
}
`,
        review: [
          must("header", tr("The first line holds the names of the columns", "Birinchi qatorda ustun nomlari turadi", "В первой строке стоят названия колонок"),
            tr("The file begins with data at once. Without number,customer,total in the first line nobody knows which column is which.", "Fayl darhol maʼlumotdan boshlanyapti. Birinchi qatorda number,customer,total boʻlmasa, qaysi ustun nima ekanini hech kim bilmaydi.", "Файл сразу начинается с данных. Без number,customer,total в первой строке никто не поймёт, где какая колонка."),
            gives('toCsv([{ number: "A-17", customer: "Nihol", total: 450000 }, { number: "A-18", customer: "Asal", total: 90000 }])', "number,customer,total\nA-17,Nihol,450000\nA-18,Asal,90000")),
          must("comma", tr("A value with a comma is put in double quotes", "Vergulli qiymat qoʻshtirnoqqa olinadi", "Значение с запятой берётся в двойные кавычки"),
            tr("“Nihol, Lola and sons” still makes two columns. The value needs quotes around it; the others stay without.", "“Nihol, Lola and sons” hali ham ikki ustun boʻlyapti. Qiymat qoʻshtirnoqqa olinishi kerak, qolganlari esa ularsiz qoladi.", "«Nihol, Lola and sons» всё ещё даёт две колонки. Этому значению нужны кавычки, остальные остаются без них."),
            gives('toCsv([{ customer: "Nihol, Lola and sons", total: 5 }])', 'customer,total\n"Nihol, Lola and sons",5')),
          must("quote", tr("A quote inside a value is written twice", "Qiymat ichidagi qoʻshtirnoq ikki marta yoziladi", "Кавычка внутри значения пишется дважды"),
            tr("A firm called Firma \"Asal\" breaks the file: the program thinks the value ends in the middle of the name.", "Firma \"Asal\" degan firma faylni buzadi: dastur qiymat nomning oʻrtasida tugadi deb oʻylaydi.", "Фирма Firma \"Asal\" ломает файл: программа думает, что значение кончилось посреди названия."),
            gives(`toCsv([{ customer: 'Firma "Asal"' }])`, 'customer\n"Firma ""Asal"""')),
        ],
        qa: [
          must("break", tr("A note with a line break in it", "Ichida yangi qator boʻlgan izoh", "Заметка с переводом строки"),
            tr("Steps: export a note that has two lines.\nExpected: the note stands in quotes, the table keeps its rows.\nSeen: half of the note became a row of its own.", "Qadamlar: ikki qatorli izohni eksport qilish.\nKutilgan: izoh qoʻshtirnoq ichida, jadval qatorlari joyida.\nKoʻrilgan: izohning yarmi alohida qatorga aylandi.", "Шаги: выгрузить заметку из двух строк.\nОжидалось: заметка в кавычках, строки таблицы на месте.\nПолучено: половина заметки стала отдельной строкой."),
            gives('toCsv([{ note: "Call first.\\nThen write." }])', 'note\n"Call first.\nThen write."')),
          must("nothing", tr("An empty value, and no rows at all", "Boʻsh qiymat va umuman qator yoʻq holat", "Пустое значение и ни одной строки"),
            tr("Steps: export a row whose note is null, then an empty list.\nExpected: an empty place between the commas, then an empty text.\nSeen: the word “null” in the file, or the export stops with an error.", "Qadamlar: izohi null boʻlgan qatorni, keyin boʻsh roʻyxatni eksport qilish.\nKutilgan: vergullar orasida boʻsh joy, keyin boʻsh matn.\nKoʻrilgan: faylda “null” soʻzi bor yoki eksport xato bilan toʻxtaydi.", "Шаги: выгрузить строку, где заметка null, затем пустой список.\nОжидалось: пустое место между запятыми, затем пустой текст.\nПолучено: в файле слово «null», или выгрузка останавливается с ошибкой."),
            gives('[toCsv([{ number: "A-1", note: null, total: 5 }]), toCsv([])]', ["number,note,total\nA-1,,5", ""])),
        ],
      }],
      hints: [
        tr("How does a program that reads the file know where a value ends?", "Faylni oʻqiydigan dastur qiymat qayerda tugashini qayerdan biladi?", "Откуда программа, читающая файл, знает, где заканчивается значение?"),
        tr("Write one small function that prepares a single value. The header line can go through it as well.", "Bitta qiymatni tayyorlaydigan kichik funksiya yozing. Sarlavha qatori ham undan oʻtishi mumkin.", "Напишите маленькую функцию, которая готовит одно значение. Строка заголовков тоже может пройти через неё."),
        tr("In this function the order matters: first turn the value into text, then ask whether it is dangerous, then double the quotes, and only then put the outer ones.", "Bu funksiyada tartib muhim: avval qiymatni matnga aylantiring, keyin xavfli-xavfli emasligini soʻrang, keyin qoʻshtirnoqlarni ikkilang, tashqisini esa eng oxirida qoʻying.", "В этой функции важен порядок: сначала превратить значение в текст, потом спросить, опасно ли оно, потом удвоить кавычки и лишь затем поставить внешние."),
      ],
    },
    {
      code: "ishnavis-document-list", level: "JUNIOR", roles: ["FRONTEND"], difficulty: 3, skills: ["javascript", "html-css"], needs: ["ishnavis-may-open"],
      title: tr("The page that says nothing while it loads", "Yuklanayotganda jim turadigan sahifa", "Страница, которая молчит при загрузке"),
      why: tr(
        "On a bad connection the list of documents is simply white. People press reload again and again, and each time it begins anew. And they press Open on documents they may not see.",
        "Internet yomon boʻlsa, hujjatlar roʻyxati shunchaki oq boʻlib turadi. Odamlar qayta-qayta yangilaydi, har safar hammasi boshidan boshlanadi. Yana ular koʻrishi mumkin boʻlmagan hujjatlarda ham Open’ni bosadi.",
        "При плохой связи список документов просто белый. Люди снова и снова обновляют страницу, и каждый раз всё начинается сначала. А ещё они нажимают Open у документов, которые им нельзя видеть.",
      ),
      files: [{
        file: "app/documents.js", environment: "DOM", css: CSS,
        about: tr(
          "loadDocuments() gives a promise of a list; it fails when the network does. user is the person at the screen, mayOpen() from your earlier ticket is merged. #status is for one line of text, #retry is a hidden button.",
          "loadDocuments() roʻyxat promise’ini qaytaradi; tarmoq uzilsa, u xato beradi. user ekran oldidagi odam, avvalgi vazifangizdagi mayOpen() qoʻshilgan. #status bir qator matn uchun, #retry yashirin tugma.",
          "loadDocuments() возвращает promise со списком; если сети нет, он завершается ошибкой. user это человек у экрана, mayOpen() из вашей прошлой задачи уже влита. #status для одной строки текста, #retry скрытая кнопка.",
        ),
        page: page("Documents", `  <h1>Documents</h1>
  <p id="status" role="status"></p>
  <button id="retry" type="button" hidden>Try again</button>
  <ul id="documents"></ul>
  <script>
    window.user = { id: 3, firm: 1, role: "accountant", active: true };
    let calls = 0;
    window.loadDocuments = () => new Promise((resolve, reject) => setTimeout(() => (++calls === 1 ? reject(new Error("no network")) : resolve([
      { id: 1, name: "Invoice A-17", firm: 1, type: "invoice", sharedWith: [] },
      { id: 2, name: "Contract with Nihol", firm: 1, type: "contract", sharedWith: [] },
    ])), 1000));
  </script>`),
        starter: `${MAY_OPEN}
const list = document.querySelector("#documents");

function line(doc) {
  const li = document.createElement("li");
  const open = document.createElement("button");
  open.type = "button";
  open.className = "open";
  open.textContent = "Open";
  li.append(doc.name + " ", open);
  return li;
}

loadDocuments().then((docs) => list.replaceChildren(...docs.map(line)));
`,
        review: [
          must("loading", tr("While loading #status says so, and is empty when the documents are there", "Yuklanayotganda #status buni aytadi, hujjatlar kelgach boʻsh boʻladi", "Во время загрузки #status сообщает об этом, а когда документы пришли, он пуст"),
            tr("Before the answer came I saw nothing at all, or the line stayed after the documents had arrived.", "Javob kelguncha hech narsa koʻrmadim yoki hujjatlar kelgandan keyin ham qator qolib ketdi.", "До ответа я не увидела ничего, или строка осталась и после прихода документов."),
            { before: LOADER, ...steps(`const waiting = t.text("#status").length > 0; ${arrive(DOCS)} return [waiting, t.text("#status"), t.count("#documents li")];`, [true, "", 2]) }),
          must("failure", tr("If it fails, #status says so and #retry appears; pressing it loads again", "Xato boʻlsa, #status buni aytadi va #retry chiqadi; bosilsa, qayta yuklanadi", "При сбое #status сообщает об этом и появляется #retry; нажатие загружает снова"),
            tr("I cut the connection. There should be a line that tells me so and a button #retry that asks for the documents once more, without a reload of the page.", "Aloqani uzdim. Buni aytadigan qator va sahifani yangilamasdan hujjatlarni yana soʻraydigan #retry tugmasi boʻlishi kerak.", "Я отключила связь. Должны быть строка, которая об этом говорит, и кнопка #retry, которая запрашивает документы ещё раз без перезагрузки страницы."),
            { before: LOADER, ...steps(`window.fail(); await t.tick(); const seen = [t.text("#status").length > 0, t.$("#retry").hidden]; t.click("#retry"); ${arrive(DOCS)} return [...seen, window.calls, t.count("#documents li")];`, [true, false, 2, 2]) }),
          must("open", tr("Only documents that mayOpen() allows have a button .open", "Faqat mayOpen() ruxsat bergan hujjatda .open tugmasi boʻladi", "Кнопка .open есть только у документов, которые разрешает mayOpen()"),
            tr("The accountant sees Open beside the contract too. The name may stay in the list, the button may not. The server checks again anyway; here it is about not promising what will be refused.", "Buxgalter shartnoma yonida ham Open’ni koʻryapti. Nomi roʻyxatda qolishi mumkin, tugma esa yoʻq. Server baribir qayta tekshiradi; bu yerda gap rad etiladigan narsani vaʼda qilmaslikda.", "Бухгалтер видит Open и рядом с договором. Название может остаться в списке, кнопка нет. Сервер всё равно проверит ещё раз; здесь речь о том, чтобы не обещать того, в чём откажут."),
            { before: LOADER, ...steps(`${arrive(DOCS)} return [t.count("#documents li"), Array.from(document.querySelectorAll("#documents li"), (li) => li.querySelector(".open") !== null)];`, [2, [true, false]]) }),
        ],
        qa: [
          must("none", tr("A new firm without documents", "Hali hujjati yoʻq yangi firma", "Новая фирма без документов"),
            tr("Steps: let the server answer with an empty list.\nExpected: a line says that there are no documents yet.\nSeen: the white page again.", "Qadamlar: server boʻsh roʻyxat qaytarsin.\nKutilgan: hali hujjat yoʻqligini aytadigan qator.\nKoʻrilgan: yana oq sahifa.", "Шаги: сервер отвечает пустым списком.\nОжидалось: строка говорит, что документов пока нет.\nПолучено: снова белая страница."),
            { before: LOADER, ...steps(`const waiting = t.text("#status"); ${arrive([])} return [t.text("#status").length > 0, t.text("#status") !== waiting];`, [true, true]) }),
          must("recovered", tr("First a failure, then it works", "Avval xato, keyin ishladi", "Сначала сбой, потом всё работает"),
            tr("Steps: cut the connection, press Try again, let the answer arrive.\nExpected: message and button are gone, the documents are there.\nSeen: the old failure still stands above the documents.", "Qadamlar: aloqani uzish, Try again’ni bosish, javob kelishini kutish.\nKutilgan: xabar va tugma yoʻqoldi, hujjatlar joyida.\nKoʻrilgan: eski xato hujjatlar tepasida hamon turibdi.", "Шаги: отключить связь, нажать Try again, дождаться ответа.\nОжидалось: сообщение и кнопка исчезли, документы на месте.\nПолучено: старый сбой всё ещё стоит над документами."),
            { before: LOADER, ...steps(`window.fail(); await t.tick(); t.click("#retry"); ${arrive(DOCS)} return [t.text("#status"), t.$("#retry").hidden, t.count("#documents li")];`, ["", true, 2]) }),
        ],
      }],
      hints: [
        tr("In how many states can this page be? Give each of them a name.", "Bu sahifa necha xil holatda boʻlishi mumkin? Har biriga nom bering.", "В скольких состояниях может быть эта страница? Дайте каждому имя."),
        tr("Put the loading into a function of its own. Then the start and the button Try again can call the same one.", "Yuklashni alohida funksiyaga oling. Shunda boshlanish ham, Try again tugmasi ham oʻshani chaqiradi.", "Вынесите загрузку в отдельную функцию. Тогда её вызовут и запуск, и кнопка Try again."),
        tr("At the beginning of this function, set the page back to “loading”: text there, button hidden. In try and catch say what each ending changes.", "Funksiya boshida sahifani “yuklanmoqda” holatiga qaytaring: matn bor, tugma yashirin. try va catch’da har bir yakun nimani oʻzgartirishini yozing.", "В начале функции верните страницу в состояние «загрузка»: текст есть, кнопка скрыта. В try и catch опишите, что меняет каждый исход."),
      ],
    },
    {
      code: "ishnavis-rename-total", level: "JUNIOR", roles: ["BACKEND"], difficulty: 3, skills: ["rest-api-design", "nodejs"], needs: ["ishnavis-error-500"],
      title: tr("Two names for three months", "Uch oy davomida ikki nom", "Два имени на три месяца"),
      why: tr(
        "The field sum is to be called total, like everywhere else. Forty accounting programs still send and read sum. For three months both have to work.",
        "sum maydoni boshqa joylardagidek total deb atalishi kerak. Qirqta buxgalteriya dasturi hali ham sum yuboradi va oʻqiydi. Uch oy davomida ikkalasi ham ishlashi shart.",
        "Поле sum должно называться total, как везде. Сорок бухгалтерских программ ещё отправляют и читают sum. Три месяца должны работать оба.",
      ),
      files: [{
        file: "api/invoices.js", environment: "EXPRESS",
        about: tr(
          "Today the API knows only sum. From now on: POST /invoices takes total or sum, and every answer holds both with the same number. A refusal is 400 with { field, error }; the field is called total, as people should send from now on.",
          "Hozir API faqat sum’ni biladi. Endi: POST /invoices total yoki sum’ni oladi, har bir javobda esa ikkalasi bir xil son bilan turadi. Rad javobi 400 va { field, error }; maydon total deb ataladi, chunki endi shuni yuborish kerak.",
          "Сейчас API знает только sum. Отныне: POST /invoices принимает total или sum, а каждый ответ содержит оба с одним числом. Отказ это 400 с { field, error }; поле называется total, ведь отныне нужно присылать его.",
        ),
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const invoices = [{ id: 1, number: "A-16", sum: 120000 }];

const isAmount = (value) => Number.isInteger(value) && value > 0;

app.get("/invoices/:id", (req, res) => {
  const invoice = invoices.find((i) => i.id === Number(req.params.id));
  if (!invoice) return res.status(404).json({ error: "There is no such invoice" });
  res.json(invoice);
});

app.post("/invoices", (req, res) => {
  const { number, sum } = req.body ?? {};
  if (typeof number !== "string") return res.status(400).json({ field: "number", error: "Send the number of the invoice as text" });
  if (!isAmount(sum)) return res.status(400).json({ field: "sum", error: "Send a whole number above zero" });
  const invoice = { id: invoices.length + 1, number, sum };
  invoices.push(invoice);
  res.status(201).json(invoice);
});

app.listen(3000);
`,
        review: [
          must("reads-both", tr("Every answer holds sum and total, for old invoices too", "Har bir javobda sum va total bor, eski hisob-fakturalarda ham", "Каждый ответ содержит sum и total, и для старых счетов тоже"),
            tr("GET /invoices/1 does not show both names. This invoice is from last year, long before the change; it needs total as well.", "GET /invoices/1 ikkala nomni koʻrsatmayapti. Bu hisob-faktura oʻzgarishdan ancha oldin, oʻtgan yili yozilgan; unda ham total kerak.", "GET /invoices/1 не показывает оба имени. Этот счёт прошлогодний, он старше изменения; total нужен и ему."),
            exchange(["GET /invoices/1"], [[200, { id: 1, number: "A-16", sum: 120000, total: 120000 }]])),
          must("new-name", tr("A program that sends total is understood", "total yuborgan dastur tushuniladi", "Программу, которая присылает total, понимают"),
            tr("I sent total: 5000 and expected 201 with both names in the answer.", "total: 5000 yubordim va 201 hamda javobda ikkala nomni kutdim.", "Я отправила total: 5000 и ждала 201 с обоими именами в ответе."),
            exchange([["POST /invoices", { number: "A-17", total: 5000 }], "GET /invoices/2"], [[201, { id: 2, number: "A-17", sum: 5000, total: 5000 }], [200, { id: 2, number: "A-17", sum: 5000, total: 5000 }]])),
          must("old-name", tr("A program that sends sum works as before", "sum yuborgan dastur avvalgidek ishlaydi", "Программа, которая присылает sum, работает как прежде"),
            tr("The forty old programs are cut off: sum alone is no longer accepted or not answered with both names. We promised them three months.", "Qirqta eski dastur uzilib qoldi: faqat sum endi qabul qilinmayapti yoki ikkala nom qaytmayapti. Biz ularga uch oy vaʼda qilganmiz.", "Сорок старых программ отрезаны: одно sum больше не принимается или в ответе нет обоих имён. Мы обещали им три месяца."),
            exchange([["POST /invoices", { number: "A-17", sum: 7000 }]], [[201, { id: 2, number: "A-17", sum: 7000, total: 7000 }]])),
        ],
        qa: [
          must("disagree", tr("Both names with different numbers", "Ikkala nom har xil son bilan", "Оба имени с разными числами"),
            tr("Steps: POST with sum: 100 and total: 900, then with both 900.\nExpected: 400 with field total for the first, because nobody knows which one is meant; 201 for the second.\nSeen: one of the numbers was dropped without a word.", "Qadamlar: POST, sum: 100 va total: 900, keyin ikkalasi 900.\nKutilgan: birinchisiga 400 va field total, chunki qaysi biri nazarda tutilgani nomaʼlum; ikkinchisiga 201.\nKoʻrilgan: sonlardan biri indamay tashlab yuborildi.", "Шаги: POST с sum: 100 и total: 900, затем с обоими 900.\nОжидалось: на первый 400 с field total, ведь неизвестно, что имелось в виду; на второй 201.\nПолучено: одно из чисел молча отброшено."),
            steps('const seen = []; for (const sum of [100, 900]) { const r = await t.request("POST", "/invoices", { body: { number: "A-17", sum, total: 900 }, headers: {} }); seen.push([r.status, JSON.parse(r.body).field ?? null]); } return seen;', [[400, "total"], [201, null]])),
          must("zero", tr("total is 0 or missing altogether", "total 0 yoki umuman yoʻq", "total равен 0 или его нет вовсе"),
            tr("Steps: POST with total: 0, with total: 0 and sum: 500, and with neither.\nExpected: 400 with field total each time.\nSeen: a 0 was treated as if nothing had been sent.", "Qadamlar: POST, total: 0; total: 0 va sum: 500; ikkalasisiz.\nKutilgan: har safar 400 va field total.\nKoʻrilgan: 0 xuddi hech narsa yuborilmagandek qabul qilindi.", "Шаги: POST с total: 0, с total: 0 и sum: 500 и без обоих.\nОжидалось: каждый раз 400 с field total.\nПолучено: с 0 обошлись так, будто ничего не прислали."),
            steps('const seen = []; for (const body of [{ total: 0 }, { total: 0, sum: 500 }, {}]) { const r = await t.request("POST", "/invoices", { body: { number: "A-17", ...body }, headers: {} }); seen.push([r.status, JSON.parse(r.body).field ?? null]); } return seen;', [[400, "total"], [400, "total"], [400, "total"]])),
        ],
      }],
      hints: [
        tr("Where does the amount come in, and where does it go out? Count the places.", "Summa qayerdan kiradi va qayerdan chiqadi? Joylarni sanang.", "Где сумма входит и где выходит? Посчитайте места."),
        tr("Keep only one name inside. Translate at the door: once when a request comes in, once when an answer goes out.", "Ichkarida faqat bitta nom qolsin. Tarjimani eshikda qiling: bir marta soʻrov kirganda, bir marta javob chiqqanda.", "Внутри держите одно имя. Переводите у двери: один раз на входе запроса, один раз на выходе ответа."),
        tr("|| and ?? differ in how they treat 0. Which of them asks “was it sent?” And when both were sent, what do you compare?", "|| va ?? 0 ga har xil qaraydi. Qaysi biri “yuborildimi?” deb soʻraydi? Ikkalasi yuborilgan boʻlsa, nimani solishtirasiz?", "|| и ?? по-разному относятся к 0. Какой из них спрашивает «прислали ли?». А если прислали оба, что вы сравните?"),
      ],
    },
    ...ISHNAVIS_HIGHER,
  ],
};
