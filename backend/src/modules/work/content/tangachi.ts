import { TANGACHI_HIGHER } from "./tangachi-higher.js";
import { exchange, gives, must, page, refused, steps, tr, type Project } from "./types.js";

const CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; max-width: 40rem; }
button { font-size: 1.1rem; padding: 0.6rem 1.2rem; }
[hidden] { display: none; }
`;
const ALL = ["BACKEND", "FRONTEND", "FULLSTACK"] as const;

const PAY = "window.calls = []; window.sendPayment = (amount) => new Promise((resolve, reject) => { window.calls.push(amount); window.arrive = resolve; window.fail = () => reject(new Error(\"no network\")); });";
const receipt = (value: unknown) => `window.receipt = ${JSON.stringify(value)};`;
const lines = (...list: [string, number, string][]) => JSON.stringify(list.map(([shop, amount, at]) => ({ shop, amount, at })));
const LEDGER = "const book = [{ id: 1, shop: \"Non\", amount: 500 }, { id: 2, shop: \"Choyxona\", amount: 900 }];";

export const TANGACHI: Project = {
  name: tr("Cashier and ledger", "Kassa va ledger", "Касса и ledger"),
  about: tr(
    "The way of a payment: the page on which somebody pays, the server that accepts it, and the ledger, to which lines are only added. All amounts are whole numbers in tiyin; 100 tiyin are one soʻm.",
    "Toʻlov yoʻli: odam toʻlaydigan sahifa, uni qabul qiladigan server va faqat qator qoʻshiladigan ledger. Hamma summa tiyindagi butun son; 100 tiyin bir soʻm.",
    "Путь платежа: страница, на которой платят, сервер, который его принимает, и ledger, куда строки только добавляют. Все суммы это целые числа в тийинах; 100 тийинов это один сум.",
  ),
  reviewer: "sherzod",
  qa: "anvar",
  tickets: [
    {
      code: "tangachi-receipt-date", level: "JUNIOR", roles: ["FULLSTACK"], difficulty: 2, skills: ["rest-api-design", "javascript"], needs: [],
      title: tr("The receipt without a date", "Sanasiz chek", "Чек без даты"),
      why: tr(
        "Shopkeepers cannot find yesterday’s payments, because the receipt shows no date. The server has to write the time down, and the receipt has to show it as the clock in Tashkent does.",
        "Sotuvchilar kechagi toʻlovlarni topa olmayapti, chunki chekda sana yoʻq. Server vaqtni yozib qoʻyishi, chek esa uni Toshkentdagi soat kabi koʻrsatishi kerak.",
        "Продавцы не могут найти вчерашние платежи: на чеке нет даты. Сервер должен записывать время, а чек показывать его так, как часы в Ташкенте.",
      ),
      files: [
        {
          file: "payments/receipts.js", environment: "EXPRESS",
          about: tr(
            "POST /payments answers 201 with the payment, GET /receipts/:id gives one. From now on both carry paidAt, the time as new Date().toISOString() writes it. Payment 1 is older than this change: its paidAt is null.",
            "POST /payments 201 bilan toʻlovni qaytaradi, GET /receipts/:id bittasini beradi. Endi ikkalasida ham paidAt boʻladi, yaʼni new Date().toISOString() yozadigan vaqt. 1-toʻlov bu oʻzgarishdan eski: uning paidAt’i null.",
            "POST /payments отвечает 201 с платежом, GET /receipts/:id отдаёт один. Отныне у обоих есть paidAt, время в том виде, как его пишет new Date().toISOString(). Платёж 1 старше этого изменения: его paidAt равен null.",
          ),
          starter: `const express = require("express");
const app = express();
app.use(express.json());

const payments = [{ id: 1, shop: "Non", amount: 500000 }];

app.post("/payments", (req, res) => {
  const { shop, amount } = req.body;
  const payment = { id: payments.length + 1, shop, amount };
  payments.push(payment);
  res.status(201).json(payment);
});

app.get("/receipts/:id", (req, res) => {
  const payment = payments.find((p) => p.id === Number(req.params.id));
  if (!payment) return res.status(404).json({ error: "There is no such receipt" });
  res.json(payment);
});

app.listen(3000);
`,
          review: [
            must("sends-time", tr("The server sends the time of the payment as paidAt", "Server toʻlov vaqtini paidAt sifatida yuboradi", "Сервер отправляет время платежа как paidAt"),
              tr("I made a payment and asked for its receipt. paidAt is missing, is not an ISO time, or differs between the two answers. Write it down once, when the payment arrives.", "Toʻlov qilib, chekini soʻradim. paidAt yoʻq, ISO vaqt emas yoki ikki javobda har xil. Uni toʻlov kelganda bir marta yozib qoʻying.", "Я сделал платёж и запросил чек. paidAt нет, это не время ISO, или в двух ответах оно разное. Запишите его один раз, когда приходит платёж."),
              steps('const made = JSON.parse((await t.request("POST", "/payments", { body: { shop: "Non", amount: 700 }, headers: {} })).body); const got = JSON.parse((await t.request("GET", "/receipts/2")).body); return [new Date(made.paidAt).toISOString() === made.paidAt, Math.abs(Date.parse(made.paidAt) - Date.now()) < 60000, got.paidAt === made.paidAt, got.amount];', [true, true, true, 700])),
            must("old", tr("Old receipts still open, with paidAt: null", "Eski cheklar ham ochiladi, paidAt: null bilan", "Старые чеки по-прежнему открываются, с paidAt: null"),
              tr("Receipt 1 is older than your change. It has to open all the same, and say honestly that the time is not known: paidAt: null.", "1-chek oʻzgarishingizdan eski. U baribir ochilishi va vaqt nomaʼlumligini halol aytishi kerak: paidAt: null.", "Чек 1 старше вашего изменения. Он всё равно должен открываться и честно говорить, что время неизвестно: paidAt: null."),
              exchange(["GET /receipts/1"], [[200, { id: 1, shop: "Non", amount: 500000, paidAt: null }]])),
          ],
          qa: [
            must("own-clock", tr("Somebody sends a time along", "Kimdir vaqtni oʻzi qoʻshib yuboradi", "Кто-то присылает время сам"),
              tr("Steps: POST /payments with paidAt: \"2020-01-01T00:00:00.000Z\".\nExpected: the server writes its own time.\nSeen: a payment of today stands in the books of 2020.", "Qadamlar: POST /payments, paidAt: \"2020-01-01T00:00:00.000Z\".\nKutilgan: server oʻz vaqtini yozadi.\nKoʻrilgan: bugungi toʻlov 2020-yil daftarida turibdi.", "Шаги: POST /payments с paidAt: \"2020-01-01T00:00:00.000Z\".\nОжидалось: сервер пишет своё время.\nПолучено: сегодняшний платёж стоит в книге за 2020 год."),
              steps('const r = await t.request("POST", "/payments", { body: { shop: "Non", amount: 700, paidAt: "2020-01-01T00:00:00.000Z" }, headers: {} }); return JSON.parse(r.body).paidAt.startsWith("2020");', false)),
          ],
        },
        {
          file: "cashier/receipt.js", environment: "DOM", css: CSS,
          about: tr(
            "receipt is what the server sent: { id, shop, amount, paidAt }. #when shows the time of Tashkent as 29.12.2026 19:05. Tashkent is five hours ahead of the time in paidAt, all year round. Do not rely on the clock of the phone: people travel.",
            "receipt server yuborgan maʼlumot: { id, shop, amount, paidAt }. #when Toshkent vaqtini 29.12.2026 19:05 koʻrinishida koʻrsatadi. Toshkent yil boʻyi paidAt’dagi vaqtdan besh soat oldinda. Telefon soatiga ishonmang: odamlar safar qiladi.",
            "receipt это ответ сервера: { id, shop, amount, paidAt }. #when показывает время Ташкента в виде 29.12.2026 19:05. Ташкент круглый год на пять часов впереди времени в paidAt. Не полагайтесь на часы телефона: люди путешествуют.",
          ),
          page: page("Receipt", `  <h1>Receipt <span id="number"></span></h1>
  <p id="shop"></p>
  <p>Paid: <span id="when"></span></p>
  <script>window.receipt = { id: 2, shop: "Non", amount: 700, paidAt: "2026-12-29T14:05:00.000Z" };</script>`),
          starter: `const put = (id, text) => {
  document.querySelector(id).textContent = text;
};

put("#number", receipt.id);
put("#shop", receipt.shop);
put("#when", receipt.paidAt);
`,
          review: [
            must("local-time", tr("The receipt shows date and time of Tashkent: 29.12.2026 19:05", "Chek Toshkent sanasi va vaqtini koʻrsatadi: 29.12.2026 19:05", "Чек показывает дату и время Ташкента: 29.12.2026 19:05"),
              tr("For 2026-12-29T14:05:00.000Z I expect exactly “29.12.2026 19:05”. Compare hours, order of the parts and the zeros in front.", "2026-12-29T14:05:00.000Z uchun aynan “29.12.2026 19:05” boʻlishi kerak. Soatni, qismlar tartibini va oldidagi nollarni solishtiring.", "Для 2026-12-29T14:05:00.000Z жду ровно «29.12.2026 19:05». Сравните часы, порядок частей и нули впереди."),
              { before: receipt({ id: 2, shop: "Non", amount: 700, paidAt: "2026-12-29T14:05:00.000Z" }), ...steps('return t.text("#when");', "29.12.2026 19:05") },
              { before: receipt({ id: 3, shop: "Non", amount: 700, paidAt: "2027-02-03T01:07:00.000Z" }), ...steps('return t.text("#when");', "03.02.2027 06:07") }),
            must("old-receipt", tr("A receipt without paidAt says that the date is not known", "paidAt’siz chek sana nomaʼlumligini aytadi", "Чек без paidAt говорит, что дата неизвестна"),
              tr("With paidAt: null I read “null”, “NaN” or a date in 1970, or nothing. Say in words that this receipt has no date; the shop must still stand there.", "paidAt: null boʻlganda “null”, “NaN”, 1970-yil sanasi turibdi yoki hech narsa yoʻq. Bu chekda sana yoʻqligini soʻz bilan ayting; doʻkon nomi baribir turishi kerak.", "При paidAt: null я вижу «null», «NaN», дату из 1970 года или ничего. Скажите словами, что у чека нет даты; название магазина должно остаться."),
              { before: receipt({ id: 1, shop: "Non", amount: 500000, paidAt: null }), ...steps('return [t.text("#when").length > 3, /null|undefined|NaN|Invalid|1970/.test(t.text("#when")), t.text("#shop")];', [true, false, "Non"]) }),
          ],
          qa: [
            must("late", tr("A payment late in the evening", "Kech oqshomdagi toʻlov", "Платёж поздним вечером"),
              tr("Steps: open a receipt with paidAt 2026-12-31T20:30:00.000Z.\nExpected: 01.01.2027 01:30, in Tashkent it is the new year already.\nSeen: another day or 25:30.", "Qadamlar: paidAt 2026-12-31T20:30:00.000Z boʻlgan chekni ochish.\nKutilgan: 01.01.2027 01:30, Toshkentda yangi yil kirgan.\nKoʻrilgan: boshqa kun yoki 25:30.", "Шаги: открыть чек с paidAt 2026-12-31T20:30:00.000Z.\nОжидалось: 01.01.2027 01:30, в Ташкенте уже новый год.\nПолучено: другой день или 25:30."),
              { before: receipt({ id: 4, shop: "Non", amount: 700, paidAt: "2026-12-31T20:30:00.000Z" }), ...steps('return t.text("#when");', "01.01.2027 01:30") }),
          ],
        },
      ],
      hints: [
        tr("Who knows the time of the payment for certain: the page, the phone or the server?", "Toʻlov vaqtini aniq biladigan kim: sahifami, telefonmi yoki server?", "Кто точно знает время платежа: страница, телефон или сервер?"),
        tr("On the server there is one moment for writing the time down. On the page there are two cases, with a time and without; begin with the one without.", "Serverda vaqtni yozib qoʻyadigan bitta payt bor. Sahifada esa ikki holat: vaqt bor va yoʻq; vaqt yoʻgʻidan boshlang.", "На сервере есть один момент, чтобы записать время. На странице два случая, со временем и без; начните со второго."),
        tr("Add the five hours to the time itself, not to the hours as text, then the day turns over by itself. toISOString of the new time already holds all the parts you need.", "Besh soatni matndagi soatga emas, vaqtning oʻziga qoʻshing, shunda kun oʻzi almashadi. Yangi vaqtning toISOString natijasida kerakli hamma qism tayyor.", "Прибавьте пять часов к самому времени, а не к часам в тексте, тогда день сменится сам. В toISOString нового времени уже есть все нужные части."),
      ],
    },
    {
      code: "tangachi-minus-five", level: "JUNIOR", roles: ["BACKEND", "FULLSTACK"], difficulty: 1, skills: ["rest-api-design", "web-security-fundamentals"], needs: [],
      title: tr("Minus five", "Minus besh", "Минус пять"),
      why: tr(
        "Anvar sent a payment of −5 to the test server. It was accepted, and the customer became richer.",
        "Anvar sinov serveriga −5 miqdorida toʻlov yubordi. U qabul qilindi va mijozning puli koʻpaydi.",
        "Анвар отправил на тестовый сервер платёж на −5. Его приняли, и клиент стал богаче.",
      ),
      files: [{
        file: "payments/accept.js", environment: "EXPRESS",
        about: tr(
          "POST /payments takes { shop, amount } and answers 201 with { id, shop, amount }. GET /ledger lists all lines. A refusal is 400 with a sentence in error.",
          "POST /payments { shop, amount } ni oladi va 201 bilan { id, shop, amount } qaytaradi. GET /ledger hamma qatorni beradi. Rad javobi 400 va error ichida gap.",
          "POST /payments принимает { shop, amount } и отвечает 201 с { id, shop, amount }. GET /ledger отдаёт все строки. Отказ это 400 с фразой в error.",
        ),
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const ledger = [];

app.get("/ledger", (req, res) => res.json(ledger));

app.post("/payments", (req, res) => {
  const { shop, amount } = req.body;
  const line = { id: ledger.length + 1, shop, amount };
  ledger.push(line);
  res.status(201).json(line);
});

app.listen(3000);
`,
        review: [
          must("refuses", tr("An amount that is no whole number above zero is refused with 400", "Noldan katta butun son boʻlmagan miqdor 400 bilan rad etiladi", "Сумма, которая не является целым числом больше нуля, отклоняется с ответом 400"),
            tr("I tried −5, 0 and 10.5. Each has to come back with 400 and a sentence in error that says what an amount looks like.", "−5, 0 va 10.5 ni sinadim. Har biriga 400 va miqdor qanday boʻlishi kerakligini aytadigan gap (error) qaytishi kerak.", "Я проверил −5, 0 и 10.5. На каждый должен прийти 400 и фраза в error о том, как выглядит сумма."),
            refused(400, [["POST /payments", { shop: "Non", amount: -5 }], ["POST /payments", { shop: "Non", amount: 0 }], ["POST /payments", { shop: "Non", amount: 10.5 }]])),
          must("nothing-written", tr("Nothing is written into the ledger then", "Bunda ledger’ga hech narsa yozilmaydi", "При этом в ledger ничего не пишется"),
            tr("The payment was refused, but the line stands in the ledger. The ledger never forgets: check before you write.", "Toʻlov rad etildi, qator esa ledger’da turibdi. Ledger hech narsani unutmaydi: yozishdan oldin tekshiring.", "Платёж отклонён, а строка стоит в ledger. Ledger ничего не забывает: проверяйте до записи."),
            steps('await t.request("POST", "/payments", { body: { shop: "Non", amount: -5 }, headers: {} }); return JSON.parse((await t.request("GET", "/ledger")).body);', [])),
          must("right-ones", tr("Right payments go through as before", "Toʻgʻri toʻlovlar avvalgidek oʻtadi", "Верные платежи проходят как прежде"),
            tr("A usual payment no longer gives 201 with { id, shop, amount }. Shops would stand still.", "Oddiy toʻlov endi 201 va { id, shop, amount } qaytarmayapti. Doʻkonlar toʻxtab qolardi.", "Обычный платёж больше не даёт 201 с { id, shop, amount }. Магазины бы встали."),
            exchange([["POST /payments", { shop: "Non", amount: 500 }], ["POST /payments", { shop: "Non", amount: 1 }]], [[201, { id: 1, shop: "Non", amount: 500 }], [201, { id: 2, shop: "Non", amount: 1 }]])),
        ],
        qa: [
          must("odd-kinds", tr("An amount as text, as a list, or none", "Miqdor matn, roʻyxat yoki umuman yoʻq", "Сумма текстом, списком или её нет"),
            tr("Steps: POST /payments with amount \"500\", then [500], then without amount.\nExpected: 400 each time.\nSeen: at least one went through. \"500\" later becomes \"500500\" when somebody adds it up.", "Qadamlar: POST /payments, amount \"500\", keyin [500], keyin amount’siz.\nKutilgan: har safar 400.\nKoʻrilgan: kamida bittasi oʻtdi. \"500\" keyinroq qoʻshilganda \"500500\" boʻlib qoladi.", "Шаги: POST /payments с amount \"500\", затем [500], затем без amount.\nОжидалось: каждый раз 400.\nПолучено: хотя бы один прошёл. Из \"500\" при сложении потом выйдет \"500500\"."),
            refused(400, [["POST /payments", { shop: "Non", amount: "500" }], ["POST /payments", { shop: "Non", amount: [500] }], ["POST /payments", { shop: "Non" }]])),
          must("too-large", tr("A number too large to be exact", "Aniq saqlab boʻlmaydigan darajada katta son", "Число, слишком большое, чтобы быть точным"),
            tr("Steps: POST /payments with amount 9007199254740993.\nExpected: 400. Above 9007199254740991 JavaScript silently rounds whole numbers.\nSeen: accepted, and the ledger holds another number than the one sent.", "Qadamlar: POST /payments, amount 9007199254740993.\nKutilgan: 400. 9007199254740991 dan katta butun sonlarni JavaScript indamay yaxlitlaydi.\nKoʻrilgan: qabul qilindi, ledger’da esa yuborilgandan boshqa son turibdi.", "Шаги: POST /payments с amount 9007199254740993.\nОжидалось: 400. Выше 9007199254740991 JavaScript молча округляет целые числа.\nПолучено: принято, а в ledger стоит не то число, что прислали."),
            refused(400, [["POST /payments", { shop: "Non", amount: 9007199254740992 }]])),
        ],
      }],
      hints: [
        tr("Say in one sentence what a right amount is. Which wrong ones does this sentence shut out, and which not yet?", "Toʻgʻri miqdor nima ekanini bitta gapda ayting. Bu gap qaysi notoʻgʻrilarini toʻxtatadi, qaysilarini hali yoʻq?", "Скажите одной фразой, что такое верная сумма. Какие неверные она отсекает, а какие ещё нет?"),
        tr("A comparison like \"500\" > 0 turns the text into a number without telling you. Look for a question that is about the kind of the value too.", "\"500\" > 0 kabi solishtirish matnni sizga aytmasdan songa aylantiradi. Qiymatning turini ham soʻraydigan savolni qidiring.", "Сравнение вроде \"500\" > 0 превращает текст в число, не предупреждая. Найдите вопрос, который касается и типа значения."),
        tr("Number has two methods that ask for whole numbers. One of them also knows where exactness ends.", "Number’da butun sonni soʻraydigan ikkita metod bor. Ulardan biri aniqlik qayerda tugashini ham biladi.", "У Number есть два метода, которые спрашивают о целых числах. Один из них знает и то, где кончается точность."),
      ],
    },
    {
      code: "tangachi-pay-twice", level: "JUNIOR", roles: ["FRONTEND", "FULLSTACK"], difficulty: 2, skills: ["javascript", "html-css"], needs: [],
      title: tr("Two clicks on “Pay”", "“Toʻlash”ni ikki marta bosish", "Два нажатия на «Оплатить»"),
      why: tr(
        "Whoever clicks twice sees an error, although the payment went through. People call us and are frightened.",
        "Ikki marta bosgan odam toʻlov oʻtgan boʻlsa ham xato koʻradi. Odamlar qoʻrqib qoʻngʻiroq qiladi.",
        "Кто нажал дважды, видит ошибку, хотя платёж прошёл. Люди пугаются и звонят нам.",
      ),
      files: [{
        file: "cashier/pay.js", environment: "DOM", css: CSS,
        about: tr(
          "sendPayment(amount) gives a promise: fulfilled when the payment went through, rejected when it did not. #pay is the button, #status one line of text. In the trial run the first payment fails.",
          "sendPayment(amount) promise qaytaradi: toʻlov oʻtsa bajariladi, oʻtmasa rad etiladi. #pay tugma, #status bir qator matn. Sinovda birinchi toʻlov xato beradi.",
          "sendPayment(amount) возвращает promise: выполнен, если платёж прошёл, отклонён, если нет. #pay это кнопка, #status одна строка текста. В пробном запуске первый платёж не проходит.",
        ),
        page: page("Payment", `  <h1>To pay: 50 000 soʻm</h1>
  <button id="pay" type="button">Pay</button>
  <p id="status" role="status"></p>
  <script>
    let tries = 0;
    window.sendPayment = () => new Promise((resolve, reject) => setTimeout(() => (++tries === 1 ? reject(new Error("no network")) : resolve()), 1500));
  </script>`),
        starter: `const button = document.querySelector("#pay");
const status = document.querySelector("#status");

button.addEventListener("click", () => {
  sendPayment(5000000).then(() => {
    status.textContent = "Paid. Thank you!";
  });
});
`,
        review: [
          must("once", tr("After the first click the button waits until the answer is there", "Birinchi bosishdan keyin tugma javob kelguncha kutadi", "После первого нажатия кнопка ждёт ответа"),
            tr("I clicked twice quickly and sendPayment was called twice. The button has to be switched off (disabled) as soon as the first click arrives.", "Tez ikki marta bosdim va sendPayment ikki marta chaqirildi. Birinchi bosishdayoq tugma oʻchirilishi (disabled) kerak.", "Я быстро нажал дважды, и sendPayment вызвался два раза. Кнопку нужно отключить (disabled) сразу после первого нажатия."),
            { before: PAY, ...steps('t.click("#pay"); t.click("#pay"); return [window.calls.length, t.$("#pay").disabled];', [1, true]) }),
          must("on-its-way", tr("The page says that the payment is on its way, and then that it went through", "Sahifa toʻlov yoʻlda ekanini, keyin esa oʻtganini aytadi", "Страница говорит, что платёж выполняется, а затем, что он прошёл"),
            tr("Between the click and the answer #status is silent, or it does not change when the money has arrived. Silence is what makes people click again.", "Bosish va javob orasida #status jim yoki pul yetib kelganda oʻzgarmayapti. Odamni qayta bosishga aynan shu jimlik undaydi.", "Между нажатием и ответом #status молчит или не меняется, когда деньги дошли. Именно тишина заставляет нажимать снова."),
            { before: PAY, ...steps('t.click("#pay"); const waiting = t.text("#status"); window.arrive(); await t.tick(); return [waiting.length > 0, t.text("#status").length > 0, t.text("#status") !== waiting];', [true, true, true]) }),
          must("again", tr("After an error one can try again", "Xatodan keyin qayta urinish mumkin", "После ошибки можно попробовать ещё раз"),
            tr("I cut the connection: the page has to say that it did not work, and the button has to come back. Now one of the two is missing.", "Aloqani uzdim: sahifa oʻxshamaganini aytishi va tugma qayta yonishi kerak. Hozir ikkisidan biri yoʻq.", "Я отключил связь: страница должна сказать, что не получилось, а кнопка вернуться. Сейчас чего-то из двух нет."),
            { before: PAY, ...steps('t.click("#pay"); const waiting = t.text("#status"); window.fail(); await t.tick(); const said = t.text("#status"); const free = !t.$("#pay").disabled; t.click("#pay"); return [said.length > 0 && said !== waiting, free, window.calls.length];', [true, true, 2]) }),
        ],
        qa: [
          must("already-paid", tr("A click after the payment went through", "Toʻlov oʻtgandan keyin bosish", "Нажатие после прошедшего платежа"),
            tr("Steps: pay, wait for the thanks, click Pay once more.\nExpected: nothing happens, this bill is paid.\nSeen: a second payment leaves.", "Qadamlar: toʻlash, rahmatni kutish, Pay’ni yana bosish.\nKutilgan: hech narsa boʻlmaydi, bu hisob toʻlangan.\nKoʻrilgan: ikkinchi toʻlov ketdi.", "Шаги: оплатить, дождаться благодарности, нажать Pay ещё раз.\nОжидалось: ничего не происходит, счёт оплачен.\nПолучено: уходит второй платёж."),
            { before: PAY, ...steps('t.click("#pay"); window.arrive(); await t.tick(); t.click("#pay"); return window.calls.length;', 1) }),
          must("stale", tr("The second try after an error", "Xatodan keyingi ikkinchi urinish", "Вторая попытка после ошибки"),
            tr("Steps: let the first payment fail, click again.\nExpected: the page says that the payment is on its way.\nSeen: the old error still stands there while the money is leaving.", "Qadamlar: birinchi toʻlov xato bersin, keyin yana bosish.\nKutilgan: sahifa toʻlov yoʻlda ekanini aytadi.\nKoʻrilgan: pul ketayotganda ham eski xato turibdi.", "Шаги: дать первому платежу сорваться, нажать снова.\nОжидалось: страница говорит, что платёж выполняется.\nПолучено: старая ошибка стоит, пока деньги уходят."),
            { before: PAY, ...steps('t.click("#pay"); const waiting = t.text("#status"); window.fail(); await t.tick(); t.click("#pay"); return t.text("#status") === waiting;', true) }),
        ],
      }],
      hints: [
        tr("Draw the way of one payment with all its endings. In which moments may the button be pressed?", "Bitta toʻlov yoʻlini hamma yakuni bilan chizing. Tugmani qaysi paytlarda bosish mumkin?", "Нарисуйте путь одного платежа со всеми исходами. В какие моменты кнопку можно нажимать?"),
        tr("Today the code knows only the happy ending. Look for what a promise offers for the other one, or use try and catch with await.", "Hozir kod faqat yaxshi yakunni biladi. Promise ikkinchi yakun uchun nima berishini qidiring yoki await bilan try va catch’dan foydalaning.", "Сейчас код знает только счастливый исход. Посмотрите, что promise предлагает для другого, или используйте try и catch с await."),
        tr("finally runs after both endings. Think first whether the button should really come back after both.", "finally ikkala yakundan keyin ham ishlaydi. Avval tugma ikkalasidan keyin ham qaytishi kerakmi, shuni oʻylang.", "finally выполняется после обоих исходов. Сначала подумайте, должна ли кнопка вернуться после обоих."),
      ],
    },
    {
      code: "tangachi-hidden-card", level: "JUNIOR", roles: ALL, difficulty: 1, skills: ["javascript", "web-security-fundamentals"], needs: [],
      title: tr("A card number in the log", "Logdagi karta raqami", "Номер карты в логе"),
      why: tr(
        "Umida found a whole card number in the log of the test server. The number was invented, but the next one might not be. Every text goes through this function before it is written down.",
        "Umida sinov serveri logidan toʻliq karta raqamini topdi. Raqam oʻylab topilgan edi, keyingisi esa haqiqiy boʻlishi mumkin. Har bir matn yozilishidan oldin shu funksiyadan oʻtadi.",
        "Умида нашла в логе тестового сервера полный номер карты. Он был выдуман, но следующий может быть настоящим. Каждый текст проходит через эту функцию, прежде чем его запишут.",
      ),
      files: [{
        file: "shared/safe-text.js", environment: "JS",
        about: tr(
          "safeText(text) gives the same text, but of every card number only the last four digits are left: **** 1234. A card number has 16 digits, in one piece or in groups of four with spaces.",
          "safeText(text) oʻsha matnni qaytaradi, lekin har bir karta raqamidan faqat oxirgi toʻrt raqam qoladi: **** 1234. Karta raqami 16 raqamdan iborat, yaxlit yoki toʻrttadan guruhlangan, orasi boʻsh joy.",
          "safeText(text) возвращает тот же текст, но от каждого номера карты остаются только последние четыре цифры: **** 1234. В номере 16 цифр, слитно или группами по четыре через пробел.",
        ),
        starter: `function safeText(text) {
  return text;
}
`,
        review: [
          must("one-piece", tr("16 digits in one piece become **** and the last four", "Yaxlit 16 raqam **** va oxirgi toʻrttaga aylanadi", "16 цифр подряд превращаются в **** и последние четыре"),
            tr("“Card 8600123412341234 refused” should read “Card **** 1234 refused”. The words around it stay as they are.", "“Card 8600123412341234 refused” oʻrniga “Card **** 1234 refused” turishi kerak. Atrofidagi soʻzlar oʻzgarmaydi.", "Вместо «Card 8600123412341234 refused» должно быть «Card **** 1234 refused». Слова вокруг остаются как есть."),
            gives('safeText("Card 8600123412341234 refused")', "Card **** 1234 refused")),
          must("groups", tr("The same with spaces: 8600 1234 1234 1234", "Boʻsh joylar bilan ham shunday: 8600 1234 1234 1234", "То же с пробелами: 8600 1234 1234 1234"),
            tr("People type the number as it stands on the card, in four groups. That one is still written out in full.", "Odamlar raqamni kartada turganidek toʻrt guruh qilib yozadi. Bunday raqam hali ham toʻliq chiqyapti.", "Люди вводят номер так, как он напечатан на карте, четырьмя группами. Такой номер всё ещё выводится целиком."),
            gives('safeText("8600 1234 1234 9876")', "**** 9876")),
          must("others", tr("Other numbers stay: amounts, phones, dates", "Boshqa sonlar qoladi: summa, telefon, sana", "Другие числа остаются: суммы, телефоны, даты"),
            tr("You hide too much: an amount or a phone number is gone. Without them nobody can find a fault in the log.", "Juda koʻp narsani yashiryapsiz: summa yoki telefon raqami yoʻqolib qoldi. Ularsiz logdan nosozlikni topib boʻlmaydi.", "Вы прячете лишнее: пропала сумма или телефон. Без них в логе не найти ошибку."),
            gives('safeText("Paid 5000000 on 2026-12-29, call +998901234567")', "Paid 5000000 on 2026-12-29, call +998901234567")),
        ],
        qa: [
          must("two", tr("Two cards in one line", "Bitta qatorda ikki karta", "Две карты в одной строке"),
            tr("Steps: log “From 8600123412341111 to 8600 1234 1234 2222”.\nExpected: both are hidden.\nSeen: the second one stands there in full.", "Qadamlar: “From 8600123412341111 to 8600 1234 1234 2222” ni logga yozish.\nKutilgan: ikkalasi yashirilgan.\nKoʻrilgan: ikkinchisi toʻliq turibdi.", "Шаги: записать в лог «From 8600123412341111 to 8600 1234 1234 2222».\nОжидалось: обе скрыты.\nПолучено: вторая стоит целиком."),
            gives('safeText("From 8600123412341111 to 8600 1234 1234 2222")', "From **** 1111 to **** 2222")),
          must("longer", tr("A longer number that is no card", "Karta boʻlmagan uzunroq son", "Более длинное число, которое не карта"),
            tr("Steps: log the payment number 20261229140500123456, it has 20 digits.\nExpected: it stays, we search for payments by it.\nSeen: its first 16 digits were taken for a card.", "Qadamlar: 20 raqamli toʻlov raqamini logga yozish: 20261229140500123456.\nKutilgan: u qoladi, toʻlovlarni shu raqam bilan qidiramiz.\nKoʻrilgan: birinchi 16 raqami karta deb olindi.", "Шаги: записать в лог номер платежа 20261229140500123456, в нём 20 цифр.\nОжидалось: он остаётся, по нему мы ищем платежи.\nПолучено: первые 16 цифр приняты за карту."),
            gives('safeText("Payment 20261229140500123456")', "Payment 20261229140500123456")),
        ],
      }],
      hints: [
        tr("How would you explain to somebody on the phone what a card number looks like, so that they do not confuse it with a phone number?", "Telefonda bir odamga karta raqami qanday koʻrinishini qanday tushuntirardingiz, toki u telefon raqami bilan adashtirmasin?", "Как бы вы объяснили по телефону, как выглядит номер карты, чтобы его не спутали с номером телефона?"),
        tr("A regular expression can say “four digits, perhaps a space” and repeat it. The last group is needed again in the result: put it in brackets.", "Muntazam ifoda “toʻrt raqam, balki boʻsh joy” deya oladi va buni takrorlaydi. Oxirgi guruh natijada kerak boʻladi: uni qavsga oling.", "Регулярное выражение умеет сказать «четыре цифры, возможно пробел» и повторить это. Последняя группа понадобится в результате: возьмите её в скобки."),
        tr("Look up two things: the letter that makes replace go on after the first match, and \\b, the edge of a word.", "Ikki narsani oʻqib chiqing: replace’ni birinchi moslikdan keyin ham davom ettiradigan harf va soʻz chegarasi \\b.", "Посмотрите две вещи: букву, с которой replace идёт дальше первого совпадения, и \\b, границу слова."),
      ],
    },
    {
      code: "tangachi-fee", level: "JUNIOR", roles: ALL, difficulty: 1, skills: ["javascript", "problem-solving"], needs: [],
      title: tr("Half a tiyin", "Yarim tiyin", "Половина тийина"),
      why: tr(
        "We keep 1.8% of every payment. In the evening the sum of all fees is off by a few tiyin, and Gulnora looks for them until midnight.",
        "Har bir toʻlovdan 1,8% olamiz. Oqshomda hamma haq yigʻindisi bir necha tiyinga toʻgʻri kelmaydi, Gulnora esa ularni yarim tungacha qidiradi.",
        "С каждого платежа мы берём 1,8%. Вечером сумма всех комиссий расходится на несколько тийинов, и Гульнора ищет их до полуночи.",
      ),
      files: [{
        file: "shared/fee.js", environment: "JS",
        about: tr(
          "fee(amount) takes a payment in tiyin and gives our share in tiyin: 1.8%, rounded down to a whole number, but at least 100 tiyin.",
          "fee(amount) tiyindagi toʻlovni oladi va bizning ulushimizni tiyinda qaytaradi: 1,8%, butun songacha pastga yaxlitlangan, lekin kamida 100 tiyin.",
          "fee(amount) принимает платёж в тийинах и возвращает нашу долю в тийинах: 1,8%, округлённые вниз до целого, но не меньше 100 тийинов.",
        ),
        starter: `function fee(amount) {
  return amount * 0.018;
}
`,
        review: [
          must("whole", tr("The fee is a whole number, rounded down", "Haq pastga yaxlitlangan butun son", "Комиссия это целое число, округлённое вниз"),
            tr("For 12345 tiyin I get a fraction or a number rounded up. There is no such thing as half a tiyin, and in doubt we take less.", "12345 tiyin uchun kasr yoki tepaga yaxlitlangan son chiqyapti. Yarim tiyin degan narsa yoʻq, shubha boʻlsa kamroq olamiz.", "Для 12345 тийинов выходит дробь или число, округлённое вверх. Половины тийина не бывает, а при сомнении мы берём меньше."),
            gives("[12345, 20033].map((a) => fee(a))", [222, 360])),
          must("least", tr("It is never less than 100 tiyin", "U hech qachon 100 tiyindan kam emas", "Она никогда не меньше 100 тийинов"),
            tr("For a payment of 1000 tiyin the fee is below 100. Our bank asks for 100 at least, so we would pay for the customer.", "1000 tiyinlik toʻlovda haq 100 dan kam. Bank bizdan kamida 100 soʻraydi, demak mijoz uchun biz toʻlab qoʻygan boʻlamiz.", "Для платежа в 1000 тийинов комиссия меньше 100. Банк берёт с нас минимум 100, и мы бы доплачивали за клиента."),
            gives("[1000, 5000].map((a) => fee(a))", [100, 100])),
        ],
        qa: [
          must("exact", tr("Amounts whose share is exactly a whole number", "Ulushi roppa-rosa butun son boʻladigan miqdorlar", "Суммы, доля которых ровно целая"),
            tr("Steps: fee(11000), fee(12000), fee(11500).\nExpected: 198, 216, 207.\nSeen: one less. 11000 * 0.018 is 197.99999999999997 for the computer. These are Gulnora's tiyin.", "Qadamlar: fee(11000), fee(12000), fee(11500).\nKutilgan: 198, 216, 207.\nKoʻrilgan: bittaga kam. Kompyuter uchun 11000 * 0.018 bu 197.99999999999997. Gulnora qidirgan tiyinlar shu.", "Шаги: fee(11000), fee(12000), fee(11500).\nОжидалось: 198, 216, 207.\nПолучено: на единицу меньше. Для компьютера 11000 * 0.018 это 197.99999999999997. Вот они, тийины Гульноры."),
            gives("[11000, 12000, 11500].map((a) => fee(a))", [198, 216, 207])),
        ],
      }],
      hints: [
        tr("Type 11000 * 0.018 into the console and look closely. What surprises you?", "Konsolda 11000 * 0.018 ni yozib, diqqat bilan qarang. Nima ajablantirdi?", "Введите в консоли 11000 * 0.018 и посмотрите внимательно. Что вас удивило?"),
        tr("How can one say 1.8% without a decimal point? Think of so many out of a thousand.", "1,8% ni kasr nuqtasiz qanday aytish mumkin? Mingtadan nechtasi deb oʻylang.", "Как сказать 1,8% без дробной запятой? Подумайте, сколько это из тысячи."),
        tr("As long as you only multiply whole numbers, everything stays exact. Divide once, at the very end, and round then.", "Faqat butun sonlarni koʻpaytirsangiz, hammasi aniq qoladi. Bir marta, eng oxirida boʻling va oʻshanda yaxlitlang.", "Пока вы умножаете только целые числа, всё точно. Делите один раз, в самом конце, и тогда округляйте."),
      ],
    },
    {
      code: "tangachi-same-number", level: "JUNIOR", roles: ALL, difficulty: 2, skills: ["javascript", "data-structures"], needs: [],
      title: tr("The same payment comes twice", "Bitta toʻlov ikki marta keldi", "Один платёж приходит дважды"),
      why: tr(
        "When the network is slow, a shop sends the payment again. We must not take the money twice, and the shop must not get an error for its caution.",
        "Tarmoq sekin boʻlsa, doʻkon toʻlovni qayta yuboradi. Biz pulni ikki marta olmasligimiz, doʻkon esa ehtiyotkorligi uchun xato olmasligi kerak.",
        "Когда сеть медленная, магазин отправляет платёж снова. Мы не должны брать деньги дважды, а магазин не должен получать ошибку за свою осторожность.",
      ),
      files: [{
        file: "payments/accept-once.js", environment: "JS",
        about: tr(
          "accept(ledger, payment) with payment { number, shop, amount } writes a line { number, shop, amount } at the end of the array ledger and gives { ok: true, line }, where line is its position counted from 1. If the number is there already, nothing is written and the first answer is given again. If shop or amount differ then, it is another payment under a used number: { ok: false }.",
          "accept(ledger, payment), payment { number, shop, amount }: ledger massivi oxiriga { number, shop, amount } qatorini yozadi va { ok: true, line } qaytaradi, line uning 1 dan sanalgan oʻrni. Raqam allaqachon bor boʻlsa, hech narsa yozilmaydi va birinchi javob yana qaytadi. Bunda shop yoki amount boshqacha boʻlsa, bu band raqam ostidagi boshqa toʻlov: { ok: false }.",
          "accept(ledger, payment), где payment это { number, shop, amount }, пишет строку { number, shop, amount } в конец массива ledger и возвращает { ok: true, line }, где line её место, считая от 1. Если такой номер уже есть, ничего не пишется и снова возвращается первый ответ. Если при этом shop или amount другие, это другой платёж под занятым номером: { ok: false }.",
        ),
        starter: `function accept(ledger, { number, shop, amount }) {
  ledger.push({ number, shop, amount });
  return { ok: true, line: ledger.length };
}
`,
        review: [
          must("first", tr("A new number is written down and answered with its line", "Yangi raqam yoziladi va javobda qatori keladi", "Новый номер записывается, и в ответе его строка"),
            tr("Two different payments should make two lines and answer with line 1 and line 2.", "Ikki xil toʻlov ikkita qator boʻlishi va javobda line 1 hamda line 2 kelishi kerak.", "Два разных платежа должны дать две строки и ответы line 1 и line 2."),
            steps('const ledger = []; const a = accept(ledger, { number: "p1", shop: "Non", amount: 500 }); const b = accept(ledger, { number: "p2", shop: "Non", amount: 500 }); return [a, b, ledger];', [{ ok: true, line: 1 }, { ok: true, line: 2 }, [{ number: "p1", shop: "Non", amount: 500 }, { number: "p2", shop: "Non", amount: 500 }]])),
          must("second", tr("The same payment again: no new line, the same answer", "Oʻsha toʻlov qaytadan: yangi qator yoʻq, javob oʻsha", "Тот же платёж ещё раз: новой строки нет, ответ тот же"),
            tr("I sent payment p1 twice. Either there are two lines now, or the second answer differs from the first. The shop must not notice any difference.", "p1 toʻlovini ikki marta yubordim. Endi yo ikkita qator bor, yo ikkinchi javob birinchisidan farq qiladi. Doʻkon hech qanday farqni sezmasligi kerak.", "Я отправил платёж p1 дважды. Теперь либо две строки, либо второй ответ отличается от первого. Магазин не должен заметить разницы."),
            steps('const ledger = []; const send = () => accept(ledger, { number: "p1", shop: "Non", amount: 500 }); return [send(), send(), ledger.length];', [{ ok: true, line: 1 }, { ok: true, line: 1 }, 1])),
          must("conflict", tr("A used number with another shop or amount is refused", "Boshqa doʻkon yoki miqdor bilan kelgan band raqam rad etiladi", "Занятый номер с другим магазином или суммой отклоняется"),
            tr("p1 was 500 and came again with 900. Answering “ok” would be a lie: nothing of these 900 was written. The answer is { ok: false } and the ledger stays.", "p1 500 edi, endi 900 bilan keldi. “ok” deyish yolgʻon boʻlardi: bu 900 dan hech narsa yozilmagan. Javob { ok: false }, ledger esa oʻzgarmaydi.", "p1 был на 500, а пришёл снова с 900. Ответить «ok» значит солгать: из этих 900 ничего не записано. Ответ { ok: false }, ledger не меняется."),
            steps('const ledger = []; accept(ledger, { number: "p1", shop: "Non", amount: 500 }); return [accept(ledger, { number: "p1", shop: "Non", amount: 900 }), accept(ledger, { number: "p1", shop: "Choyxona", amount: 500 }), ledger.length];', [{ ok: false }, { ok: false }, 1])),
        ],
        qa: [
          must("in-between", tr("Others pay in between", "Orada boshqalar ham toʻladi", "Между ними платят другие"),
            tr("Steps: p1, p2, p3, then p1 again.\nExpected: line 1, as the first time.\nSeen: another line, because only the last payment was looked at or the length of the ledger was given.", "Qadamlar: p1, p2, p3, keyin yana p1.\nKutilgan: birinchi safardagidek line 1.\nKoʻrilgan: boshqa line, chunki faqat oxirgi toʻlovga qaralgan yoki ledger uzunligi qaytarilgan.", "Шаги: p1, p2, p3, затем снова p1.\nОжидалось: line 1, как в первый раз.\nПолучено: другая line, потому что смотрели только на последний платёж или вернули длину ledger."),
            steps('const ledger = []; const send = (number) => accept(ledger, { number, shop: "Non", amount: 500 }); for (const n of ["p1", "p2", "p3"]) send(n); return [send("p1"), send("p2"), ledger.length];', [{ ok: true, line: 1 }, { ok: true, line: 2 }, 3])),
        ],
      }],
      hints: [
        tr("What is the one thing by which you recognise that two requests mean the same payment?", "Ikki soʻrov bitta toʻlov ekanini nimadan bilasiz?", "По какому единственному признаку вы узнаете, что два запроса это один и тот же платёж?"),
        tr("Before you write, look into the ledger. There are three possible findings, and each has its own answer.", "Yozishdan oldin ledger’ga qarang. Uch xil holat boʻlishi mumkin va har birining oʻz javobi bor.", "Прежде чем писать, загляните в ledger. Возможны три случая, и у каждого свой ответ."),
        tr("findIndex tells you where the line stands, and −1 when there is none. How do you get from this to the number the shop expects?", "findIndex qator qayerda turganini, yoʻq boʻlsa −1 ni aytadi. Undan doʻkon kutgan songa qanday oʻtasiz?", "findIndex говорит, где стоит строка, и −1, если её нет. Как из этого получить число, которого ждёт магазин?"),
      ],
    },
    {
      code: "tangachi-correction", level: "JUNIOR", roles: ALL, difficulty: 2, skills: ["javascript", "data-modeling"], needs: ["tangachi-same-number"],
      title: tr("Putting a line right without touching it", "Qatorga tegmasdan tuzatish", "Исправить строку, не трогая её"),
      why: tr(
        "A cashier typed 50 000 instead of 5 000. Yesterday somebody simply changed the line, and today the report of yesterday no longer matches the paper the shop signed.",
        "Kassir 5 000 oʻrniga 50 000 yozib yubordi. Kecha kimdir qatorni shunchaki oʻzgartirdi, bugun esa kechagi hisobot doʻkon imzolagan qogʻozga toʻgʻri kelmayapti.",
        "Кассир ввёл 50 000 вместо 5 000. Вчера кто-то просто изменил строку, и сегодня вчерашний отчёт не сходится с бумагой, которую подписал магазин.",
      ),
      files: [{
        file: "ledger/correct.js", environment: "JS",
        about: tr(
          "A line is { id, shop, amount } or, if it takes another one back, { id, shop, amount, takesBack }. correct(ledger, id, amount) adds two lines at the end: one with the negative amount and takesBack: id, then one with the right amount. New ids go on from the last one. It gives true; for an unknown line it gives false and adds nothing.",
          "Qator: { id, shop, amount } yoki boshqasini bekor qilsa, { id, shop, amount, takesBack }. correct(ledger, id, amount) oxiriga ikki qator qoʻshadi: biri manfiy miqdor va takesBack: id bilan, keyingisi toʻgʻri miqdor bilan. Yangi id’lar oxirgisidan davom etadi. true qaytaradi; nomaʼlum qator uchun false qaytarib, hech narsa qoʻshmaydi.",
          "Строка это { id, shop, amount } или, если она отменяет другую, { id, shop, amount, takesBack }. correct(ledger, id, amount) добавляет в конец две строки: одну с отрицательной суммой и takesBack: id, затем одну с верной суммой. Новые id продолжают последний. Возвращает true; для неизвестной строки возвращает false и ничего не добавляет.",
        ),
        starter: `function correct(ledger, id, amount) {
  const line = ledger.find((l) => l.id === id);
  line.amount = amount;
  return true;
}
`,
        review: [
          must("two-lines", tr("Two lines are added: one takes the wrong amount back, one has the right one", "Ikki qator qoʻshiladi: biri xato miqdorni qaytarib oladi, birida toʻgʻrisi turadi", "Добавляются две строки: одна отменяет неверную сумму, в другой верная"),
            tr("I corrected line 1 from 500 to 50 and looked at the end of the ledger. I expect −500 with takesBack: 1, then 50, with the ids 3 and 4 and the same shop.", "1-qatorni 500 dan 50 ga tuzatdim va ledger oxiriga qaradim. takesBack: 1 bilan −500, keyin 50 boʻlishi, id’lar 3 va 4, doʻkon esa oʻsha boʻlishi kerak.", "Я исправил строку 1 с 500 на 50 и посмотрел в конец ledger. Жду −500 с takesBack: 1, затем 50, с id 3 и 4 и тем же магазином."),
            steps(`${LEDGER} const answer = correct(book, 1, 50); return [answer, book.slice(2)];`, [true, [{ id: 3, shop: "Non", amount: -500, takesBack: 1 }, { id: 4, shop: "Non", amount: 50 }]])),
          must("untouched", tr("The old lines stay exactly as they were", "Eski qatorlar aynan avvalgidek qoladi", "Старые строки остаются ровно такими, как были"),
            tr("Line 1 or 2 has changed. What was signed yesterday must read the same tomorrow.", "1- yoki 2-qator oʻzgargan. Kecha imzolangan narsa ertaga ham oʻsha holda oʻqilishi kerak.", "Строка 1 или 2 изменилась. То, что подписали вчера, и завтра должно читаться так же."),
            steps(`${LEDGER} correct(book, 1, 50); return book.slice(0, 2);`, [{ id: 1, shop: "Non", amount: 500 }, { id: 2, shop: "Choyxona", amount: 900 }])),
          must("unknown", tr("An unknown line gives false, and nothing is added", "Nomaʼlum qator false qaytaradi, hech narsa qoʻshilmaydi", "Для неизвестной строки ответ false, и ничего не добавляется"),
            tr("I asked for line 99. The function stopped with an error or added something anyway.", "99-qatorni soʻradim. Funksiya xato bilan toʻxtadi yoki baribir nimadir qoʻshdi.", "Я запросил строку 99. Функция остановилась с ошибкой или всё равно что-то добавила."),
            steps(`${LEDGER} return [correct(book, 99, 50), book.length];`, [false, 2])),
        ],
        qa: [
          must("twice", tr("The same line is corrected twice", "Bitta qator ikki marta tuzatildi", "Одну строку исправляют дважды"),
            tr("Steps: correct line 1 to 50, then line 1 again to 60.\nExpected: the second time false. The line has been taken back already; one corrects the new line instead.\nSeen: 500 was taken back twice, and the shop owes us money.", "Qadamlar: 1-qatorni 50 ga, keyin yana 1-qatorni 60 ga tuzatish.\nKutilgan: ikkinchi safar false. Qator allaqachon bekor qilingan, endi yangi qator tuzatiladi.\nKoʻrilgan: 500 ikki marta qaytarib olindi va doʻkon bizdan qarzdor boʻlib qoldi.", "Шаги: исправить строку 1 на 50, затем снова строку 1 на 60.\nОжидалось: во второй раз false. Строка уже отменена, исправлять надо новую.\nПолучено: 500 отменены дважды, и магазин нам должен."),
            steps(`${LEDGER} return [correct(book, 1, 50), correct(book, 1, 60), book.length, correct(book, 4, 60), book.reduce((s, l) => s + l.amount, 0)];`, [true, false, 4, true, 960])),
        ],
      }],
      hints: [
        tr("How does a paper ledger do it, when one may only write with ink?", "Faqat siyoh bilan yozish mumkin boʻlsa, qogʻoz daftarda bu qanday qilinadi?", "Как это делают в бумажной книге, где писать можно только чернилами?"),
        tr("You need one line that makes the wrong one count nothing, and a second one with the truth. Both are new objects.", "Bitta qator xatosini hisobga olmaydigan qiladi, ikkinchisida haqiqat turadi. Ikkalasi ham yangi obyekt.", "Нужна одна строка, которая обнуляет неверную, и вторая с правдой. Обе это новые объекты."),
        tr("There are two reasons to say false. For the second one, look at which field tells that a line was taken back, and in which line it stands.", "false deyishga ikki sabab bor. Ikkinchisi uchun qator bekor qilinganini qaysi maydon aytishini va u qaysi qatorda turishini qarang.", "Есть две причины ответить false. Для второй посмотрите, какое поле говорит, что строку отменили, и в какой строке оно стоит."),
      ],
    },
    {
      code: "tangachi-evening-report", level: "JUNIOR", roles: ALL, difficulty: 3, skills: ["javascript", "data-structures"], needs: ["tangachi-correction"],
      title: tr("What came in today?", "Bugun qancha tushdi?", "Сколько пришло за день?"),
      why: tr(
        "Every evening each shop gets one line: how many payments, how much money. So far Gulnora adds it up by hand, and the payments after midnight land on the wrong day.",
        "Har oqshom har bir doʻkon bitta qator oladi: nechta toʻlov, qancha pul. Hozircha Gulnora buni qoʻlda hisoblaydi, yarim tundan keyingi toʻlovlar esa boshqa kunga tushib qoladi.",
        "Каждый вечер магазин получает одну строку: сколько платежей, сколько денег. Пока Гульнора считает вручную, а платежи после полуночи попадают не на тот день.",
      ),
      files: [{
        file: "ledger/evening.js", environment: "JS",
        about: tr(
          "report(lines, day) takes lines { shop, amount, at }, where at is a time like 2026-12-29T14:05:00.000Z, and a day like 2026-12-29. It gives [{ shop, count, total }], the largest total first. A negative amount takes money back: it lowers the total and is not counted as a payment. The day runs from midnight to midnight in Tashkent, which is five hours ahead of at.",
          "report(lines, day) { shop, amount, at } qatorlarini oladi, at 2026-12-29T14:05:00.000Z kabi vaqt, day esa 2026-12-29 kabi kun. [{ shop, count, total }] qaytaradi, eng katta total birinchi. Manfiy miqdor pulni qaytarib oladi: total’ni kamaytiradi va toʻlov sifatida sanalmaydi. Kun Toshkent boʻyicha yarim tundan yarim tungacha, Toshkent at’dan besh soat oldinda.",
          "report(lines, day) принимает строки { shop, amount, at }, где at это время вида 2026-12-29T14:05:00.000Z, и день вида 2026-12-29. Возвращает [{ shop, count, total }], сначала с наибольшим total. Отрицательная сумма возвращает деньги: она уменьшает total и не считается платежом. День длится от полуночи до полуночи в Ташкенте, а он на пять часов впереди at.",
        ),
        starter: `function report(lines, day) {
  const total = lines.reduce((sum, line) => sum + line.amount, 0);
  return [{ shop: "all", count: lines.length, total }];
}
`,
        review: [
          must("per-shop", tr("One entry for each shop, the largest total first", "Har bir doʻkon uchun bitta yozuv, eng katta total birinchi", "По одной записи на магазин, сначала наибольший total"),
            tr("Two shops with three payments should give two entries, the richer shop on top.", "Uch toʻlovli ikki doʻkon ikkita yozuv berishi, koʻproq tushgani tepada turishi kerak.", "Два магазина с тремя платежами должны дать две записи, сверху тот, где больше."),
            gives(`report(${lines(["Non", 500, "2026-12-29T08:00:00.000Z"], ["Choyxona", 900, "2026-12-29T09:00:00.000Z"], ["Non", 300, "2026-12-29T10:00:00.000Z"])}, "2026-12-29")`, [{ shop: "Choyxona", count: 1, total: 900 }, { shop: "Non", count: 2, total: 800 }])),
          must("only-day", tr("Only lines of that day are counted", "Faqat shu kundagi qatorlar hisoblanadi", "Считаются только строки этого дня"),
            tr("I put in payments of the 28th and of the 30th, and they are in the report of the 29th.", "28- va 30-sana toʻlovlarini ham qoʻshdim, ular 29-sana hisobotiga kirib qoldi.", "Я добавил платежи за 28-е и 30-е, и они попали в отчёт за 29-е."),
            gives(`report(${lines(["Non", 500, "2026-12-28T08:00:00.000Z"], ["Non", 300, "2026-12-29T10:00:00.000Z"], ["Non", 100, "2026-12-30T10:00:00.000Z"])}, "2026-12-29")`, [{ shop: "Non", count: 1, total: 300 }])),
          must("taken-back", tr("A negative amount lowers the total and is not counted", "Manfiy miqdor total’ni kamaytiradi va sanalmaydi", "Отрицательная сумма уменьшает total и не считается"),
            tr("After a correction the shop had 500, −500 and 50. That is a total of 50 from two payments; the line that takes back is not a third one.", "Tuzatishdan keyin doʻkonda 500, −500 va 50 bor edi. Bu ikkita toʻlovdan total 50; qaytarib oladigan qator uchinchi toʻlov emas.", "После исправления у магазина было 500, −500 и 50. Это total 50 из двух платежей; отменяющая строка не третий платёж."),
            gives(`report(${lines(["Non", 500, "2026-12-29T08:00:00.000Z"], ["Non", -500, "2026-12-29T09:00:00.000Z"], ["Non", 50, "2026-12-29T09:00:00.000Z"])}, "2026-12-29")`, [{ shop: "Non", count: 2, total: 50 }])),
        ],
        qa: [
          must("midnight", tr("Payments around midnight", "Yarim tun atrofidagi toʻlovlar", "Платежи около полуночи"),
            tr("Steps: one payment at 2026-12-28T19:30:00.000Z, one at 2026-12-29T19:30:00.000Z, report for 2026-12-29.\nExpected: only the first. In Tashkent it was 00:30 on the 29th, the second fell on the 30th.\nSeen: the days are cut at midnight of London.", "Qadamlar: bitta toʻlov 2026-12-28T19:30:00.000Z, bittasi 2026-12-29T19:30:00.000Z, hisobot 2026-12-29 uchun.\nKutilgan: faqat birinchisi. Toshkentda 29-sana 00:30 edi, ikkinchisi 30-sanaga tushdi.\nKoʻrilgan: kunlar London yarim tuni boʻyicha boʻlingan.", "Шаги: один платёж в 2026-12-28T19:30:00.000Z, другой в 2026-12-29T19:30:00.000Z, отчёт за 2026-12-29.\nОжидалось: только первый. В Ташкенте было 00:30 29-го, второй пришёлся на 30-е.\nПолучено: дни разрезаны по полуночи Лондона."),
            gives(`report(${lines(["Non", 500, "2026-12-28T19:30:00.000Z"], ["Non", 300, "2026-12-29T19:30:00.000Z"])}, "2026-12-29")`, [{ shop: "Non", count: 1, total: 500 }])),
          must("quiet", tr("A day without payments", "Toʻlovsiz kun", "День без платежей"),
            tr("Steps: a report for a day on which nobody paid.\nExpected: an empty list.\nSeen: something else.", "Qadamlar: hech kim toʻlamagan kun uchun hisobot.\nKutilgan: boʻsh roʻyxat.\nKoʻrilgan: boshqa narsa.", "Шаги: отчёт за день, когда никто не платил.\nОжидалось: пустой список.\nПолучено: другое."),
            gives(`report(${lines(["Non", 500, "2026-12-20T08:00:00.000Z"])}, "2026-12-29")`, [])),
        ],
      }],
      hints: [
        tr("Which three questions do you ask about each line before you add it up?", "Qatorni qoʻshishdan oldin u haqda qaysi uch savolni berasiz?", "Какие три вопроса вы задаёте о каждой строке, прежде чем её прибавить?"),
        tr("Go step by step: only the day, then a drawer for each shop, then the order. A Map or an object makes good drawers.", "Bosqichma-bosqich boring: avval faqat shu kun, keyin har bir doʻkonga bitta tortma, keyin tartib. Tortma oʻrniga Map yoki obyekt yaxshi.", "Идите по шагам: только этот день, потом по ящику на магазин, потом порядок. Для ящиков подойдёт Map или объект."),
        tr("To learn the day in Tashkent, move the time itself by five hours and read the first ten characters of its ISO text.", "Toshkentdagi kunni bilish uchun vaqtning oʻzini besh soatga suring va ISO matnining birinchi oʻn belgisini oʻqing.", "Чтобы узнать день в Ташкенте, сдвиньте само время на пять часов и прочитайте первые десять знаков его текста ISO."),
      ],
    },
    ...TANGACHI_HIGHER,
  ],
};
