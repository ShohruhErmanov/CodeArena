import { KARVONSOY_HIGHER } from "./karvonsoy-higher.js";
import { exchange, gives, must, page, refused, steps, tr, type Project } from "./types.js";

const CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; max-width: 40rem; }
li { margin-bottom: 0.5rem; }
label { display: block; margin-bottom: 0.75rem; }
[hidden] { display: none; }
.error { color: #b3261e; }
`;
const SHOP = ["FRONTEND", "FULLSTACK"] as const;
const set = (name: string, value: unknown) => `window.${name} = ${JSON.stringify(value)};`;
const TEAPOT = { name: "Choynak", price: 85000 };
const BOWL = { name: "Piyola", price: 12000 };

const FIND = `const plain = (text) => text.toLowerCase().replace(/['’‘ʻʼ\`]/g, "'").trim();
const find = (goods, query) => goods.filter((item) => plain(item.name).includes(plain(query)));
`;
const PRICE = `const price = (amount) => String(amount).replace(/\\B(?=(\\d{3})+$)/g, " ") + " soʻm";
`;

const FORM_SERVER = 'window.sent = []; window.send = async (goods) => { window.sent.push(goods); return goods.price > 0 ? { status: 201, body: { id: window.sent.length, ...goods } } : { status: 400, body: { field: "price", error: "Price must be above zero" } }; };';
const CATALOGUE = [{ name: "Choʻynak" }, { name: "Piyola" }, { name: "Choʻyan qozon" }];
const order = (phone: string) => `t.type("#name", "Lola"); t.type("#phone", ${JSON.stringify(phone)}); t.submit("#order"); await t.tick();`;
const ORDERS = "window.orders = []; window.placeOrder = (order) => { window.orders.push(order); };";
const SHOWN_ERROR = '!t.$("#phone-error").hidden && t.text("#phone-error").length > 5';

export const KARVONSOY: Project = {
  name: tr("The shop front", "Doʻkon vitrinasi", "Витрина магазина"),
  about: tr(
    "Everything between the first look at the catalogue and the order: what customers see, and the server that has the last word on prices and stock.",
    "Katalogga birinchi qarashdan buyurtmagacha boʻlgan hamma narsa: xaridor koʻradigan sahifalar hamda narx va qoldiq boʻyicha oxirgi soʻzni aytadigan server.",
    "Всё от первого взгляда на каталог до заказа: то, что видит покупатель, и сервер, за которым последнее слово о ценах и остатках.",
  ),
  reviewer: "nargiza",
  qa: "kamola",
  tickets: [
    {
      code: "karvonsoy-teapot-price", level: "JUNIOR", roles: ["FULLSTACK"], difficulty: 2, skills: ["rest-api-design", "javascript"], needs: [],
      title: tr("A teapot without a price", "Narxsiz choynak", "Чайник без цены"),
      why: tr(
        "A workshop saved a teapot without a price, and the shop offered it for nothing for an hour. The server has to refuse such goods, and the workshop has to see why.",
        "Ustaxona choynakni narxsiz saqlab yubordi, doʻkon uni bir soat davomida tekinga taklif qildi. Server bunday mahsulotni rad etishi, ustaxona esa sababini koʻrishi kerak.",
        "Мастерская сохранила чайник без цены, и магазин час предлагал его бесплатно. Сервер должен отклонять такой товар, а мастерская должна видеть почему.",
      ),
      files: [
        {
          file: "api/goods.js", environment: "EXPRESS",
          about: tr(
            "POST /goods saves goods and answers 201 with { id, name, price }. GET /goods lists them. A refusal is 400 with { field, error }: the name of the field and a sentence for people.",
            "POST /goods mahsulotni saqlaydi va 201 bilan { id, name, price } qaytaradi. GET /goods roʻyxatni beradi. Rad javobi: 400 va { field, error }, yaʼni maydon nomi va odam oʻqiydigan gap.",
            "POST /goods сохраняет товар и отвечает 201 с { id, name, price }. GET /goods отдаёт список. Отказ это 400 с { field, error }: имя поля и понятная человеку фраза.",
          ),
          starter: `const express = require("express");
const app = express();
app.use(express.json());

const goods = [];

app.get("/goods", (req, res) => res.json(goods));

app.post("/goods", (req, res) => {
  const { name, price } = req.body;
  const item = { id: goods.length + 1, name, price };
  goods.push(item);
  res.status(201).json(item);
});

app.listen(3000);
`,
          review: [
            must("refuses", tr("The server refuses goods without a price above zero and says why", "Server narxi noldan katta boʻlmagan mahsulotni rad etadi va sababini aytadi", "Сервер отклоняет товар без цены больше нуля и объясняет почему"),
              tr("I sent a teapot without a price and one for 0. Both should come back with 400 and { field: \"price\", error: \"…\" }. The form can only show what the server tells it.", "Narxsiz va narxi 0 boʻlgan choynak yubordim. Ikkalasiga ham 400 va { field: \"price\", error: \"…\" } qaytishi kerak. Forma faqat server aytgan narsani koʻrsata oladi.", "Я отправила чайник без цены и чайник за 0. На оба должен прийти ответ 400 и { field: \"price\", error: \"…\" }. Форма может показать только то, что скажет сервер."),
              refused(400, [["POST /goods", { name: "Choynak" }], ["POST /goods", { name: "Choynak", price: 0 }]]),
              steps('const r = await t.request("POST", "/goods", { body: { name: "Choynak" }, headers: {} }); return JSON.parse(r.body).field;', "price")),
            must("not-saved", tr("Refused goods are not in the list", "Rad etilgan mahsulot roʻyxatga tushmaydi", "Отклонённого товара нет в списке"),
              tr("After a refusal the teapot still stands in GET /goods, so customers would see it all the same. Check first, save afterwards.", "Rad etilganidan keyin ham choynak GET /goods roʻyxatida turibdi, demak xaridor uni baribir koʻradi. Avval tekshiring, keyin saqlang.", "После отказа чайник всё равно есть в GET /goods, и покупатели его увидят. Сначала проверка, потом сохранение."),
              steps('await t.request("POST", "/goods", { body: { name: "Choynak", price: 0 }, headers: {} }); return JSON.parse((await t.request("GET", "/goods")).body).length;', 0)),
            must("saves", tr("Goods with a price are saved as before", "Narxi bor mahsulotlar avvalgidek saqlanadi", "Товары с ценой сохраняются как прежде"),
              tr("Goods with a price no longer go through as they did: the answer must stay 201 with { id, name, price }. Workshops use this every day.", "Narxi bor mahsulot avvalgidek oʻtmayapti: javob 201 va { id, name, price } boʻlib qolishi kerak. Ustaxonalar bundan har kuni foydalanadi.", "Товар с ценой больше не проходит как раньше: ответ должен остаться 201 с { id, name, price }. Мастерские пользуются этим каждый день."),
              exchange([["POST /goods", TEAPOT], ["POST /goods", BOWL]], [[201, { id: 1, ...TEAPOT }], [201, { id: 2, ...BOWL }]])),
          ],
          qa: [
            must("odd-prices", tr("A price that is negative or no number at all", "Manfiy yoki umuman son boʻlmagan narx", "Отрицательная цена или вовсе не число"),
              tr("Steps: POST /goods with price −500, then \"cheap\", then null.\nExpected: 400 each time.\nSeen: at least one was accepted.", "Qadamlar: POST /goods, narx −500, keyin \"arzon\", keyin null.\nKutilgan: har safar 400.\nKoʻrilgan: kamida bittasi qabul qilindi.", "Шаги: POST /goods с ценой −500, затем \"дёшево\", затем null.\nОжидалось: каждый раз 400.\nПолучено: хотя бы один товар принят."),
              refused(400, [["POST /goods", { name: "Choynak", price: -500 }], ["POST /goods", { name: "Choynak", price: "cheap" }], ["POST /goods", { name: "Choynak", price: null }]])),
          ],
        },
        {
          file: "office/goods-form.js", environment: "DOM", css: CSS,
          about: tr(
            "The form in the office tool. send(goods) is there already: it passes the goods to the server and gives a promise of { status, body }. #price-error is an empty place beside the price field, #saved is the line below the form.",
            "Ichki dasturdagi forma. send(goods) tayyor: mahsulotni serverga yuboradi va { status, body } promise’ini qaytaradi. #price-error narx maydoni yonidagi boʻsh joy, #saved forma ostidagi qator.",
            "Форма во внутренней программе. send(goods) уже есть: передаёт товар серверу и возвращает promise с { status, body }. #price-error это пустое место рядом с полем цены, #saved строка под формой.",
          ),
          page: page("Add goods", `  <h1>Add goods</h1>
  <form id="goods" novalidate>
    <label>Name <input id="name"></label>
    <label>Price <input id="price" inputmode="numeric" aria-describedby="price-error"></label>
    <p id="price-error" class="error" role="alert"></p>
    <button>Save</button>
  </form>
  <p id="saved" role="status"></p>
  <script>window.send = async (goods) => goods.price > 0 ? { status: 201, body: { id: 1, ...goods } } : { status: 400, body: { field: "price", error: "Price must be above zero" } };</script>`),
          starter: `const form = document.querySelector("#goods");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.querySelector("#name").value;
  const price = Number(document.querySelector("#price").value);
  await send({ name, price });
  document.querySelector("#saved").textContent = name + " is saved";
});
`,
          review: [
            must("beside", tr("The form shows the server's answer beside the price", "Forma server javobini narx yonida koʻrsatadi", "Форма показывает ответ сервера рядом с ценой"),
              tr("I left the price empty and pressed Save: #price-error stayed empty. Put the sentence from body.error there; do not invent a second one in the page.", "Narxni boʻsh qoldirib, Save’ni bosdim: #price-error boʻsh qoldi. U yerga body.error dagi gapni chiqaring, sahifada ikkinchisini oʻylab topmang.", "Я оставила цену пустой и нажала Save: #price-error пуст. Выведите туда фразу из body.error, не придумывайте на странице вторую."),
              { before: FORM_SERVER, ...steps('t.type("#name", "Choynak"); t.submit("#goods"); await t.tick(); return t.text("#price-error");', "Price must be above zero") }),
            must("no-lie", tr("Refused goods are not reported as saved", "Rad etilgan mahsulot “saqlandi” deyilmaydi", "Об отклонённом товаре не пишется, что он сохранён"),
              tr("The server refused, and the form still says that the teapot is saved. The workshop believes that and goes home.", "Server rad etdi, forma esa choynak saqlandi deyapti. Ustaxona bunga ishonib, uyiga ketadi.", "Сервер отказал, а форма всё равно пишет, что чайник сохранён. Мастерская поверит и уйдёт домой."),
              { before: FORM_SERVER, ...steps('t.type("#name", "Choynak"); t.submit("#goods"); await t.tick(); return t.text("#saved");', "") }),
            must("still-saves", tr("Goods with a price are sent and reported as saved", "Narxi bor mahsulot yuboriladi va saqlangani aytiladi", "Товар с ценой отправляется, и страница сообщает о сохранении"),
              tr("With a right price nothing is reported any more, or something else is sent than what was typed.", "Narx toʻgʻri boʻlganda endi hech narsa aytilmayapti yoki yozilgandan boshqa narsa yuborilyapti.", "С верной ценой страница больше ничего не сообщает или отправляет не то, что введено."),
              { before: FORM_SERVER, ...steps('t.type("#name", "Choynak"); t.type("#price", "85000"); t.submit("#goods"); await t.tick(); return [window.sent, t.text("#saved").includes("Choynak"), t.text("#price-error")];', [[TEAPOT], true, ""]) }),
          ],
          qa: [
            must("second-try", tr("First without a price, then with one", "Avval narxsiz, keyin narx bilan", "Сначала без цены, потом с ценой"),
              tr("Steps: save without a price, then type 85000 and save again.\nExpected: the goods are saved and the old message is gone.\nSeen: both messages stand there together.", "Qadamlar: narxsiz saqlash, keyin 85000 yozib, qayta saqlash.\nKutilgan: mahsulot saqlandi, eski xabar yoʻqoldi.\nKoʻrilgan: ikkala xabar birga turibdi.", "Шаги: сохранить без цены, затем ввести 85000 и сохранить снова.\nОжидалось: товар сохранён, старое сообщение исчезло.\nПолучено: оба сообщения стоят вместе."),
              { before: FORM_SERVER, ...steps('t.type("#name", "Choynak"); t.submit("#goods"); await t.tick(); t.type("#price", "85000"); t.submit("#goods"); await t.tick(); return [t.text("#price-error"), t.text("#saved").includes("Choynak")];', ["", true]) }),
          ],
        },
      ],
      hints: [
        tr("Who has to say no here, the form or the server? What happens if somebody does not use the form at all?", "Bu yerda “yoʻq” deyishi kerak boʻlgan kim: formami yoki server? Kimdir formadan umuman foydalanmasa-chi?", "Кто здесь должен сказать «нет»: форма или сервер? А что будет, если кто-то вообще не пользуется формой?"),
        tr("In api/goods.js the goods go into the list before anybody has looked at them. In the form, look at what send gives back: today nobody reads it.", "api/goods.js’da mahsulot hech kim koʻrmasidan roʻyxatga tushadi. Formada esa send nima qaytarishiga qarang: hozir uni hech kim oʻqimaydi.", "В api/goods.js товар попадает в список раньше, чем на него кто-то посмотрел. А в форме посмотрите, что возвращает send: сейчас это никто не читает."),
        tr("Try typeof null, typeof \"5\" and \"5\" > 0 in the console. Then decide how the server recognises a real price. In the form there are two endings, and each has to tidy up after the other.", "Konsolda typeof null, typeof \"5\" va \"5\" > 0 ni sinab koʻring. Keyin server haqiqiy narxni qanday tanishini hal qiling. Formada ikki xil yakun bor, har biri ikkinchisining izini tozalashi kerak.", "Попробуйте в консоли typeof null, typeof \"5\" и \"5\" > 0. Затем решите, как сервер узнаёт настоящую цену. У формы два исхода, и каждый должен убрать следы другого."),
      ],
    },
    {
      code: "karvonsoy-empty-basket", level: "JUNIOR", roles: SHOP, difficulty: 1, skills: ["javascript", "html-css"], needs: [],
      title: tr("The empty basket says nothing", "Boʻsh savat hech narsa demaydi", "Пустая корзина молчит"),
      why: tr(
        "Whoever opens an empty basket sees a white page and thinks that the shop is broken. Kamola saw three such letters this week.",
        "Boʻsh savatni ochgan odam oq sahifani koʻrib, doʻkon buzilgan deb oʻylaydi. Bu hafta Kamola shunday uchta xat koʻrdi.",
        "Кто открывает пустую корзину, видит белую страницу и думает, что магазин сломан. На этой неделе Камола видела три таких письма.",
      ),
      files: [{
        file: "shop/basket.js", environment: "DOM", css: CSS,
        about: tr(
          "The page shows what is in savedBasket and can remove goods. #empty is there already, but hidden and without a word in it. To see the empty basket, remove both goods.",
          "Sahifa savedBasket’dagi narsalarni koʻrsatadi va ularni olib tashlay oladi. #empty tayyor turibdi, lekin yashirin va ichida bitta ham soʻz yoʻq. Boʻsh savatni koʻrish uchun ikkala mahsulotni olib tashlang.",
          "Страница показывает содержимое savedBasket и умеет убирать товары. Блок #empty уже есть, но скрыт, и в нём ни слова. Чтобы увидеть пустую корзину, уберите оба товара.",
        ),
        page: page("Basket", `  <h1>Basket</h1>
  <ul id="basket"></ul>
  <p>Total: <span id="total"></span></p>
  <section id="empty" hidden></section>
  <script>window.savedBasket = [{ name: "Choynak", price: 85000 }, { name: "Piyola", price: 12000 }];</script>`),
        starter: `const goods = window.savedBasket ?? [];
const list = document.querySelector("#basket");
const total = document.querySelector("#total");

function line(item, index) {
  const li = document.createElement("li");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    goods.splice(index, 1);
    show();
  });
  li.append(item.name + ", " + item.price + " ", remove);
  return li;
}

function show() {
  list.replaceChildren(...goods.map(line));
  total.textContent = goods.reduce((sum, item) => sum + item.price, 0);
}

show();
`,
        review: [
          must("says", tr("An empty basket says that it is empty", "Boʻsh savat boʻshligini aytadi", "Пустая корзина сообщает, что она пуста"),
            tr("I opened the page with nothing in the basket: #empty is still hidden or has no text. That is the white page from the letters.", "Sahifani savat boʻsh holda ochdim: #empty hali ham yashirin yoki matnsiz. Xatlardagi oq sahifa aynan shu.", "Я открыла страницу с пустой корзиной: #empty всё ещё скрыт или без текста. Это и есть белая страница из писем."),
            { before: set("savedBasket", []), ...steps('return !t.$("#empty").hidden && t.text("#empty").length > 5;', true) }),
          must("link", tr("A link leads back to the catalogue, /catalogue", "Havola katalogga qaytaradi: /catalogue", "Ссылка ведёт обратно в каталог, /catalogue"),
            tr("In #empty I find no link to /catalogue with words in it. Without a way back people close the tab.", "#empty ichida /catalogue’ga olib boradigan, matnli havola yoʻq. Qaytish yoʻli boʻlmasa, odam sahifani yopib qoʻyadi.", "В #empty нет ссылки с текстом на /catalogue. Без пути назад люди просто закрывают вкладку."),
            { before: set("savedBasket", []), ...steps('return [t.attr("#empty a", "href"), t.text("#empty a").length > 0];', ["/catalogue", true]) }),
          must("as-before", tr("With goods in it the page looks as before", "Ichida mahsulot boʻlsa, sahifa avvalgidek koʻrinadi", "С товарами страница выглядит как прежде"),
            tr("With a teapot in the basket the page has changed: the list and the total must stay, and #empty must stay hidden.", "Savatda choynak bor, sahifa esa oʻzgargan: roʻyxat va jami summa qolishi, #empty yashirin turishi kerak.", "С чайником в корзине страница изменилась: список и сумма должны остаться, а #empty быть скрытым."),
            { before: set("savedBasket", [TEAPOT, BOWL]), ...steps('return [t.count("#basket li"), t.text("#total"), t.$("#empty").hidden];', [2, "97000", true]) }),
        ],
        qa: [
          must("last-removed", tr("The last goods are taken out", "Oxirgi mahsulot olib tashlandi", "Убран последний товар"),
            tr("Steps: open a basket with two goods, press Remove twice.\nExpected: the page says that the basket is empty, with one link.\nSeen: nothing, or the message several times. It is right only after a reload.", "Qadamlar: ikki mahsulotli savatni ochish, Remove’ni ikki marta bosish.\nKutilgan: sahifa savat boʻshligini aytadi, havola bitta.\nKoʻrilgan: hech narsa yoki bir necha marta takrorlangan xabar. Faqat qayta yuklangandan keyin toʻgʻri.", "Шаги: открыть корзину с двумя товарами, дважды нажать Remove.\nОжидалось: страница говорит, что корзина пуста, ссылка одна.\nПолучено: ничего или сообщение несколько раз. Верно становится только после перезагрузки."),
            { before: set("savedBasket", [TEAPOT, BOWL]), ...steps('t.click("#basket .remove"); t.click("#basket .remove"); return [!t.$("#empty").hidden, t.count("#empty a"), t.count("#basket li")];', [true, 1, 0]) }),
        ],
      }],
      hints: [
        tr("In how many ways can a basket become empty? Try each of them on your own screen.", "Savat necha xil yoʻl bilan boʻshab qolishi mumkin? Har birini oʻz ekraningizda sinab koʻring.", "Сколькими способами корзина может оказаться пустой? Проверьте каждый на своём экране."),
        tr("Look for the one function that decides what is shown. It runs at the start and after every removal.", "Nima koʻrsatilishini hal qiladigan bitta funksiyani toping. U boshida ham, har bir olib tashlashdan keyin ham ishlaydi.", "Найдите ту единственную функцию, которая решает, что показать. Она работает и в начале, и после каждого удаления."),
        tr("An element's hidden property can be set to the answer of a question. Which question about goods is it?", "Elementning hidden xossasiga biror savolning javobini berish mumkin. goods haqidagi qaysi savol bu?", "Свойству hidden можно присвоить ответ на вопрос. Какой это вопрос о goods?"),
      ],
    },
    {
      code: "karvonsoy-readable-price", level: "JUNIOR", roles: SHOP, difficulty: 1, skills: ["javascript"], needs: [],
      title: tr("How much is 1250000?", "1250000 bu qancha?", "1250000 это сколько?"),
      why: tr(
        "On a phone people miscount the zeros and call to ask whether a table costs a hundred thousand or a million. Prices need gaps and the name of the money.",
        "Telefonda odamlar nollarni adashtirib, stol yuz mingmi yoki millionmi deb qoʻngʻiroq qiladi. Narxda oraliq va pul nomi boʻlishi kerak.",
        "На телефоне люди сбиваются в нулях и звонят узнать, стоит стол сто тысяч или миллион. Ценам нужны промежутки и название денег.",
      ),
      files: [{
        file: "shop/price.js", environment: "JS",
        about: tr(
          "price(amount) turns a whole number of soʻm into text for the page. Do it by hand: old phones have no Uzbek in toLocaleString.",
          "price(amount) soʻmdagi butun sonni sahifa uchun matnga aylantiradi. Buni qoʻlda bajaring: eski telefonlarning toLocaleString metodida oʻzbekcha yoʻq.",
          "price(amount) превращает целое число сумов в текст для страницы. Сделайте это сами: на старых телефонах toLocaleString не знает узбекского.",
        ),
        starter: `// 85000 → "85 000 soʻm"
function price(amount) {
  return String(amount);
}
`,
        review: [
          must("gaps", tr("Every three digits from the right are set apart by a space: 85 000, 1 250 000", "Oʻngdan har uch raqam boʻsh joy bilan ajratiladi: 85 000, 1 250 000", "Каждые три цифры справа отделены пробелом: 85 000, 1 250 000"),
            tr("I tried 85000 and 1250000 and the gaps are missing or in the wrong place. Count from the right, not from the left.", "85000 va 1250000 bilan sinadim: oraliqlar yoʻq yoki notoʻgʻri joyda. Chapdan emas, oʻngdan sanang.", "Я проверила 85000 и 1250000: промежутков нет или они не там. Считайте справа, а не слева."),
            gives('[85000, 1250000].map((n) => price(n).replace(/[^0-9 ]/g, "").trim())', ["85 000", "1 250 000"])),
          must("unit", tr("After the number stands “ soʻm”", "Sondan keyin “ soʻm” turadi", "После числа стоит « soʻm»"),
            tr("The name of the money is missing at the end, or it is written with another sign than ʻ. We take it from this ticket as it stands: soʻm.", "Oxirida pul nomi yoʻq yoki u ʻ dan boshqa belgi bilan yozilgan. Uni shu vazifadan aynan oling: soʻm.", "В конце нет названия денег, или вместо ʻ стоит другой знак. Возьмите слово прямо из задачи: soʻm."),
            gives('price(85000).endsWith("0 soʻm")', true)),
        ],
        qa: [
          must("small", tr("Prices below a thousand and exactly a million", "Mingdan past va roppa-rosa million narxlar", "Цены меньше тысячи и ровно миллион"),
            tr("Steps: price(0), price(900), price(1000000).\nExpected: “0 soʻm”, “900 soʻm”, “1 000 000 soʻm”.\nSeen: something else, for example a gap before the first digit.", "Qadamlar: price(0), price(900), price(1000000).\nKutilgan: “0 soʻm”, “900 soʻm”, “1 000 000 soʻm”.\nKoʻrilgan: boshqa narsa, masalan, birinchi raqam oldida oraliq.", "Шаги: price(0), price(900), price(1000000).\nОжидалось: «0 soʻm», «900 soʻm», «1 000 000 soʻm».\nПолучено: другое, например пробел перед первой цифрой."),
            gives("[0, 900, 1000000].map((n) => price(n))", ["0 soʻm", "900 soʻm", "1 000 000 soʻm"])),
        ],
      }],
      hints: [
        tr("Write 1250000 on paper and put the gaps in with a pencil. From which end did your hand begin?", "1250000 ni qogʻozga yozib, oraliqlarni qalam bilan qoʻying. Qoʻlingiz qaysi tomondan boshladi?", "Напишите 1250000 на бумаге и расставьте промежутки карандашом. С какого края начала рука?"),
        tr("Text can be cut: slice(-3) gives the last three characters, slice(0, -3) the rest. What do you do with the rest?", "Matnni kesish mumkin: slice(-3) oxirgi uch belgini, slice(0, -3) qolganini beradi. Qolgani bilan nima qilasiz?", "Текст можно резать: slice(-3) даёт последние три знака, slice(0, -3) остальное. Что делать с остальным?"),
        tr("Repeat while more than three digits are left, and collect the pieces in an array. join puts the gaps between them, never before the first.", "Uchtadan koʻp raqam qolguncha takrorlang va boʻlaklarni massivga yigʻing. join oraliqni ular orasiga qoʻyadi, birinchisidan oldinga emas.", "Повторяйте, пока остаётся больше трёх цифр, и складывайте части в массив. join ставит промежутки между ними, но не перед первой."),
      ],
    },
    {
      code: "karvonsoy-apostrophe-search", level: "JUNIOR", roles: SHOP, difficulty: 2, skills: ["javascript", "problem-solving"], needs: [],
      title: tr("Nobody finds the choʻynak", "Choʻynakni hech kim topa olmaydi", "Никто не находит choʻynak"),
      why: tr(
        "Workshops write choʻynak, phones type cho'ynak or cho’ynak. To the computer these are three words, so the search stays empty while eleven teapots wait on the shelf.",
        "Ustaxonalar choʻynak deb yozadi, telefon esa cho'ynak yoki cho’ynak chiqaradi. Kompyuter uchun bular uch xil soʻz, shuning uchun qidiruv boʻsh, oʻn bitta choynak esa javonda turibdi.",
        "Мастерские пишут choʻynak, а телефон вводит cho'ynak или cho’ynak. Для компьютера это три разных слова, и поиск пуст, пока на полке ждут одиннадцать чайников.",
      ),
      files: [{
        file: "shop/find.js", environment: "JS",
        about: tr(
          "find(goods, query) gives the goods whose name contains the query, in the same order. Signs that people use for the Uzbek apostrophe: ' ’ ‘ ʻ ʼ `",
          "find(goods, query) nomida qidirilgan soʻz bor mahsulotlarni oʻsha tartibda qaytaradi. Odamlar oʻzbekcha tutuq belgisi oʻrnida ishlatadigan belgilar: ' ’ ‘ ʻ ʼ `",
          "find(goods, query) возвращает товары, в названии которых есть запрос, в том же порядке. Знаки, которыми пишут узбекский апостроф: ' ’ ‘ ʻ ʼ `",
        ),
        starter: `function find(goods, query) {
  return goods.filter((item) => item.name.includes(query));
}
`,
        review: [
          must("apostrophe", tr("All six signs count as the same apostrophe, in the name and in the query", "Olti belgining hammasi nomda ham, soʻrovda ham bitta tutuq belgisi hisoblanadi", "Все шесть знаков считаются одним апострофом, и в названии, и в запросе"),
            tr("I typed the word with each of the six signs, and at least one finds nothing. Remember that the name in the catalogue can have any of them too.", "Soʻzni oltita belgining har biri bilan yozdim, kamida bittasi hech narsa topmadi. Katalogdagi nomda ham ularning istalgani boʻlishi mumkinligini unutmang.", "Я ввела слово с каждым из шести знаков, и хотя бы один ничего не находит. Помните, что и в каталоге название может быть с любым из них."),
            gives(`["'", "’", "‘", "ʻ", "ʼ", "\`"].map((sign) => find([{ name: "choʻynak" }, { name: "cho'ynak kichik" }, { name: "piyola" }], "cho" + sign + "ynak").length)`, [2, 2, 2, 2, 2, 2])),
          must("case", tr("Capital and small letters are the same", "Katta va kichik harflar teng", "Заглавные и строчные буквы равны"),
            tr("“PIYOLA” does not find “Piyola”. Phones begin every word with a capital letter, so this happens all the time.", "“PIYOLA” “Piyola”ni topmayapti. Telefonlar soʻzni katta harf bilan boshlaydi, shuning uchun bu doim uchraydi.", "«PIYOLA» не находит «Piyola». Телефоны начинают слово с заглавной буквы, так что это случается постоянно."),
            gives('[find([{ name: "Piyola" }], "PIYOLA").length, find([{ name: "PIYOLA" }], "piyola").length]', [1, 1])),
          must("all", tr("An empty query gives all goods, unchanged", "Boʻsh soʻrov hamma mahsulotni oʻzgarishsiz qaytaradi", "Пустой запрос возвращает все товары без изменений"),
            tr("With an empty query I expect the whole catalogue, and each name as the workshop wrote it. Compare with changed copies, but give back the originals.", "Boʻsh soʻrovda butun katalogni kutaman, har bir nom ustaxona yozganidek. Oʻzgartirilgan nusxalarni solishtiring, lekin asl mahsulotni qaytaring.", "При пустом запросе я жду весь каталог, и каждое название так, как его написала мастерская. Сравнивайте изменённые копии, а возвращайте оригиналы."),
            gives(`find(${JSON.stringify(CATALOGUE)}, "").map((item) => item.name)`, CATALOGUE.map((c) => c.name))),
        ],
        qa: [
          must("spaces", tr("Spaces around the word and signs like ( or +", "Soʻz atrofidagi boʻsh joylar va ( yoki + kabi belgilar", "Пробелы вокруг слова и знаки вроде ( или +"),
            tr("Steps: search for “ piyola ” with spaces, then for “(6”.\nExpected: Piyola (6 dona) both times.\nSeen: nothing found, or the page stops with an error.", "Qadamlar: “ piyola ” deb boʻsh joylar bilan, keyin “(6” deb qidirish.\nKutilgan: ikkalasida ham Piyola (6 dona).\nKoʻrilgan: hech narsa topilmadi yoki sahifa xato bilan toʻxtadi.", "Шаги: искать « piyola » с пробелами, затем «(6».\nОжидалось: оба раза Piyola (6 dona).\nПолучено: ничего не найдено, или страница остановилась с ошибкой."),
            gives('[" piyola ", "(6"].map((query) => find([{ name: "Piyola (6 dona)" }, { name: "Choynak" }], query).length)', [1, 1])),
        ],
      }],
      hints: [
        tr("Which two things are compared here, and are both written in the same way at that moment?", "Bu yerda qaysi ikki narsa solishtirilyapti va shu paytda ikkalasi bir xil yozilganmi?", "Какие две вещи здесь сравниваются, и записаны ли обе в этот момент одинаково?"),
        tr("Write a small helper that makes a plain form of any text. Then use it on both sides of the comparison.", "Istalgan matnni oddiy shaklga keltiradigan kichik yordamchi funksiya yozing. Keyin uni solishtirishning ikki tomonida ham ishlating.", "Напишите маленькую функцию, которая приводит любой текст к простому виду. Потом примените её с обеих сторон сравнения."),
        tr("replace with a text changes only the first match. Look up the difference between a text, a pattern with g and replaceAll.", "replace matn bilan faqat birinchi moslikni oʻzgartiradi. Matn, g bayroqli andoza va replaceAll farqini oʻqib chiqing.", "replace со строкой меняет только первое совпадение. Посмотрите, чем отличаются строка, шаблон с g и replaceAll."),
      ],
    },
    {
      code: "karvonsoy-catalogue-prices", level: "JUNIOR", roles: SHOP, difficulty: 2, skills: ["javascript", "web-security-fundamentals"], needs: ["karvonsoy-readable-price"],
      title: tr("Show what one saves", "Qancha tejash mumkinligini koʻrsatish", "Показать выгоду"),
      why: tr(
        "Rustam promised the workshops that reduced goods stand out in the catalogue. So far the old price is not shown at all, and the new one without gaps.",
        "Rustam ustaxonalarga narxi tushgan mahsulotlar katalogda ajralib turadi deb vaʼda bergan. Hozircha eski narx umuman koʻrinmaydi, yangisi esa oraliqsiz yozilgan.",
        "Рустам пообещал мастерским, что товары со скидкой будут выделяться в каталоге. Пока старая цена вообще не видна, а новая стоит без промежутков.",
      ),
      files: [{
        file: "shop/catalogue.js", environment: "DOM", css: CSS,
        about: tr(
          "goods is given: { name, price, oldPrice? }. price() from your last ticket is merged and ready. Each card of the list gets a .price; a reduced one also a .old with the old price and a .off like −20%, rounded to whole percent.",
          "goods berilgan: { name, price, oldPrice? }. Oldingi vazifangizdagi price() qoʻshilgan va tayyor. Roʻyxatdagi har bir kartada .price boʻladi; narxi tushganida yana eski narxli .old va butun foizgacha yaxlitlangan −20% kabi .off ham.",
          "goods дан: { name, price, oldPrice? }. Функция price() из прошлой задачи уже влита и готова. В каждой карточке списка есть .price; у товара со скидкой ещё .old со старой ценой и .off вида −20%, округлённый до целых процентов.",
        ),
        page: page("Catalogue", `  <h1>Catalogue</h1>
  <ul id="goods"></ul>
  <script>window.catalogue = [{ name: "Choynak", price: 68000, oldPrice: 85000 }, { name: "Piyola", price: 12000 }];</script>`),
        starter: `${PRICE}
function card(item) {
  const li = document.createElement("li");
  li.innerHTML = "<strong>" + item.name + "</strong> <span class='price'>" + item.price + "</span>";
  return li;
}

document.querySelector("#goods").replaceChildren(...window.catalogue.map(card));
`,
        review: [
          must("price", tr("Every card shows its price as price() writes it", "Har bir karta narxni price() yozganidek koʻrsatadi", "Каждая карточка показывает цену так, как её пишет price()"),
            tr("In the cards I still read 68000 instead of “68 000 soʻm”. The function is above your code, it only has to be used.", "Kartalarda hali ham “68 000 soʻm” oʻrniga 68000 turibdi. Funksiya kodingiz tepasida bor, faqat ishlatish kerak.", "В карточках по-прежнему 68000 вместо «68 000 soʻm». Функция уже есть над вашим кодом, её нужно только использовать."),
            { before: set("catalogue", [{ ...TEAPOT, price: 68000, oldPrice: 85000 }, BOWL]), ...steps('return t.texts("#goods .price");', ["68 000 soʻm", "12 000 soʻm"]) }),
          must("reduced", tr("Reduced goods show the old price in .old and the saving in .off: −20%", "Narxi tushgan mahsulot .old’da eski narxni, .off’da tejashni koʻrsatadi: −20%", "Товар со скидкой показывает старую цену в .old и выгоду в .off: −20%"),
            tr("A teapot that went from 85 000 to 68 000 should show “85 000 soʻm” and “−20%”. Mind the old price as the whole: people compare with what it cost before.", "85 000 dan 68 000 ga tushgan choynak “85 000 soʻm” va “−20%”ni koʻrsatishi kerak. Butun qism eski narx ekaniga eʼtibor bering: odamlar avvalgi narx bilan solishtiradi.", "Чайник, подешевевший с 85 000 до 68 000, должен показать «85 000 soʻm» и «−20%». За целое берётся старая цена: люди сравнивают с тем, сколько стоило раньше."),
            { before: set("catalogue", [{ ...TEAPOT, price: 68000, oldPrice: 85000 }, { ...BOWL, price: 10000, oldPrice: 15000 }]), ...steps('return [t.texts("#goods .old"), t.texts("#goods .off").map((s) => s.replace("-", "−"))];', [["85 000 soʻm", "15 000 soʻm"], ["−20%", "−33%"]]) }),
          must("usual", tr("Goods without an old price have neither", "Eski narxi yoʻq mahsulotda ularning ikkalasi ham boʻlmaydi", "У товара без старой цены нет ни того, ни другого"),
            tr("The bowl was never reduced, but its card has an .old or .off, perhaps with “undefined” or “NaN” in it.", "Piyola hech qachon arzonlashmagan, kartasida esa .old yoki .off bor, balki ichida “undefined” yoki “NaN” yozilgandir.", "Пиала никогда не дешевела, но в её карточке есть .old или .off, возможно с «undefined» или «NaN»."),
            { before: set("catalogue", [BOWL]), ...steps('return [t.count("#goods .old"), t.count("#goods .off"), t.text("#goods li").includes("Piyola")];', [0, 0, true]) }),
        ],
        qa: [
          must("name-is-text", tr("A name with < and > in it", "Nomida < va > bor mahsulot", "Название со знаками < и >"),
            tr("Steps: a workshop calls its goods “Kosa <b>katta</b>”.\nExpected: the name stands there exactly like that.\nSeen: the page took it for HTML. With a <script> or an <img onerror> a stranger's code would run in our shop.", "Qadamlar: ustaxona mahsulotini “Kosa <b>katta</b>” deb nomladi.\nKutilgan: nom aynan shunday turadi.\nKoʻrilgan: sahifa uni HTML deb oʻqidi. <script> yoki <img onerror> boʻlsa, begona kod bizning doʻkonda ishlagan boʻlardi.", "Шаги: мастерская назвала товар «Kosa <b>katta</b>».\nОжидалось: название стоит ровно так.\nПолучено: страница приняла его за HTML. С <script> или <img onerror> в нашем магазине выполнился бы чужой код."),
            { before: set("catalogue", [{ name: "Kosa <b>katta</b>", price: 9000 }]), ...steps('return [t.text("#goods li").includes("Kosa <b>katta</b>"), t.count("#goods b")];', [true, 0]) }),
          must("dearer", tr("The old price is lower than the new one", "Eski narx yangisidan past", "Старая цена ниже новой"),
            tr("Steps: goods with price 90000 and oldPrice 85000.\nExpected: no saving is shown, there is none.\nSeen: the card promises one, or shows a negative one.", "Qadamlar: price 90000, oldPrice 85000 boʻlgan mahsulot.\nKutilgan: tejash koʻrsatilmaydi, chunki u yoʻq.\nKoʻrilgan: karta tejashni vaʼda qilyapti yoki manfiy foiz koʻrsatyapti.", "Шаги: товар с price 90000 и oldPrice 85000.\nОжидалось: выгода не показана, её нет.\nПолучено: карточка обещает её или показывает отрицательную."),
            { before: set("catalogue", [{ ...TEAPOT, price: 90000, oldPrice: 85000 }]), ...steps('return [t.count("#goods .off"), t.count("#goods .old")];', [0, 0]) }),
        ],
      }],
      hints: [
        tr("Who writes the name of the goods, and what could they write there?", "Mahsulot nomini kim yozadi va u yerga nimalarni yozishi mumkin?", "Кто пишет название товара и что он мог бы туда вписать?"),
        tr("Build the card from elements and give each of them its textContent. Then a name stays a name.", "Kartani elementlardan yigʻing va har biriga textContent bering. Shunda nom nomligicha qoladi.", "Соберите карточку из элементов и каждому задайте textContent. Тогда название останется названием."),
        tr("When does somebody really save? Turn this sentence into one condition and use it for both extra pieces.", "Odam qachon haqiqatan tejaydi? Shu gapni bitta shartga aylantiring va uni ikkala qoʻshimcha qism uchun ishlating.", "Когда человек действительно экономит? Превратите эту фразу в одно условие и используйте его для обеих добавок."),
      ],
    },
    {
      code: "karvonsoy-search-page", level: "JUNIOR", roles: SHOP, difficulty: 2, skills: ["javascript", "html-css"], needs: ["karvonsoy-apostrophe-search"],
      title: tr("Search while typing", "Yozish davomida qidirish", "Поиск во время ввода"),
      why: tr(
        "The search now knows every apostrophe, but one has to press Enter and wait for a new page. On a slow connection in the regions that takes ten seconds for each letter forgotten.",
        "Qidiruv endi hamma tutuq belgisini taniydi, lekin Enter bosib, yangi sahifani kutish kerak. Viloyatdagi sekin internetda unutilgan har bir harf oʻn soniyaga tushadi.",
        "Поиск теперь знает все апострофы, но нужно нажимать Enter и ждать новую страницу. При медленной связи в регионах каждая забытая буква стоит десяти секунд.",
      ),
      files: [{
        file: "shop/search.js", environment: "DOM", css: CSS,
        about: tr(
          "find() from your last ticket is merged. show(list) fills #goods. #none is an empty line for the case that nothing was found.",
          "Oldingi vazifangizdagi find() qoʻshilgan. show(list) #goods’ni toʻldiradi. #none hech narsa topilmagan holat uchun boʻsh qator.",
          "Функция find() из прошлой задачи уже влита. show(list) заполняет #goods. #none это пустая строка на случай, если ничего не нашлось.",
        ),
        page: page("Search", `  <h1>Catalogue</h1>
  <label>Search <input id="search" type="search"></label>
  <p id="none" role="status"></p>
  <ul id="goods"></ul>
  <script>window.catalogue = [{ name: "Choʻynak" }, { name: "Piyola" }, { name: "Choʻyan qozon" }];</script>`),
        starter: `${FIND}
const search = document.querySelector("#search");

function show(list) {
  document.querySelector("#goods").replaceChildren(
    ...list.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.name;
      return li;
    }),
  );
}

show(window.catalogue);
`,
        review: [
          must("narrows", tr("With every letter the list shows what fits", "Har bir harfda roʻyxat mos kelganini koʻrsatadi", "С каждой буквой список показывает подходящее"),
            tr("I typed cho' and the list still shows everything. Which event tells the page about each letter?", "cho' deb yozdim, roʻyxat esa hamon hammasini koʻrsatyapti. Har bir harf haqida sahifaga qaysi event xabar beradi?", "Я ввела cho', а список по-прежнему показывает всё. Какое событие сообщает странице о каждой букве?"),
            { before: set("catalogue", CATALOGUE), ...steps(`t.type("#search", "cho'"); const first = t.texts("#goods li"); t.type("#search", "cho'yn"); return [first, t.texts("#goods li")];`, [["Choʻynak", "Choʻyan qozon"], ["Choʻynak"]]) }),
          must("none", tr("If nothing fits, #none says so and repeats what was typed", "Hech narsa mos kelmasa, #none buni aytadi va yozilgan soʻzni takrorlaydi", "Если ничего не подошло, #none сообщает об этом и повторяет введённое"),
            tr("I searched for “gilam”: the list is empty and the page is silent, or it does not say what it looked for. With the word in front of them people see their own typing mistake.", "“gilam”ni qidirdim: roʻyxat boʻsh, sahifa jim yoki nimani qidirganini aytmayapti. Soʻzni koʻrib, odam oʻz xatosini payqaydi.", "Я искала «gilam»: список пуст, а страница молчит или не говорит, что искала. Увидев слово, человек заметит свою опечатку."),
            { before: set("catalogue", CATALOGUE), ...steps('t.type("#search", "gilam"); return [t.count("#goods li"), t.text("#none").includes("gilam"), t.text("#none").length > 7];', [0, true, true]) }),
          must("back", tr("When the field is emptied, everything is there again", "Maydon tozalansa, hammasi yana koʻrinadi", "Если поле очистить, снова видно всё"),
            tr("After I emptied the field the whole catalogue did not come back, or #none still speaks.", "Maydonni tozalaganimdan keyin katalog toʻliq qaytmadi yoki #none hamon gapiryapti.", "После очистки поля каталог не вернулся целиком, или #none всё ещё что-то говорит."),
            { before: set("catalogue", CATALOGUE), ...steps('t.type("#search", "gilam"); t.type("#search", ""); return [t.count("#goods li"), t.text("#none")];', [3, ""]) }),
        ],
        qa: [
          must("tags", tr("Somebody searches for <b>", "Kimdir <b> deb qidirdi", "Кто-то ищет <b>"),
            tr("Steps: type “<b>gilam</b>”.\nExpected: the message repeats it as it was typed.\nSeen: the page took it for HTML.", "Qadamlar: “<b>gilam</b>” deb yozish.\nKutilgan: xabar uni yozilganidek takrorlaydi.\nKoʻrilgan: sahifa uni HTML deb oʻqidi.", "Шаги: ввести «<b>gilam</b>».\nОжидалось: сообщение повторяет это так, как введено.\nПолучено: страница приняла это за HTML."),
            { before: set("catalogue", CATALOGUE), ...steps('t.type("#search", "<b>gilam</b>"); return [t.text("#none").includes("<b>gilam</b>"), t.count("#none b")];', [true, 0]) }),
        ],
      }],
      hints: [
        tr("What are the three moments in which the page has to change?", "Sahifa oʻzgarishi kerak boʻlgan uchta payt qaysilar?", "В какие три момента страница должна измениться?"),
        tr("Let one function do everything: find, show, and decide about #none. Then call it at every input.", "Hammasini bitta funksiya qilsin: topsin, koʻrsatsin va #none haqida qaror qilsin. Keyin uni har bir input’da chaqiring.", "Пусть всё делает одна функция: находит, показывает и решает насчёт #none. Затем вызывайте её при каждом input."),
        tr("The message has two forms, an empty one and a full one. Both must be written in the same place, or one of them stays behind.", "Xabarning ikki koʻrinishi bor: boʻsh va toʻla. Ikkalasi bitta joyda yozilishi kerak, boʻlmasa biri qolib ketadi.", "У сообщения два вида, пустой и полный. Оба должны задаваться в одном месте, иначе один останется."),
      ],
    },
    {
      code: "karvonsoy-order-phone", level: "JUNIOR", roles: SHOP, difficulty: 3, skills: ["javascript", "html-css"], needs: ["karvonsoy-empty-basket"],
      title: tr("The courier cannot call", "Kuryer qoʻngʻiroq qila olmaydi", "Курьер не может дозвониться"),
      why: tr(
        "One order in twenty has a phone number with a digit too few. The courier stands in front of a closed gate and the vase drives home again.",
        "Yigirmata buyurtmadan bittasida telefon raqamining bir raqami yetishmaydi. Kuryer yopiq darvoza oldida turadi, vaza esa ortiga qaytadi.",
        "В каждом двадцатом заказе в номере телефона не хватает цифры. Курьер стоит у закрытых ворот, а ваза едет обратно.",
      ),
      files: [{
        file: "shop/order.js", environment: "DOM", css: CSS,
        about: tr(
          "placeOrder({ name, phone }) is given and sends the order. A right number is +998 and nine more digits; people also write spaces, hyphens and brackets, or leave out the +. The courier's program wants it as +998901234567.",
          "placeOrder({ name, phone }) berilgan, u buyurtmani yuboradi. Toʻgʻri raqam: +998 va yana toʻqqizta raqam; odamlar boʻsh joy, chiziqcha va qavs ham yozadi yoki + ni qoldirib ketadi. Kuryer dasturiga +998901234567 koʻrinishida kerak.",
          "placeOrder({ name, phone }) дана и отправляет заказ. Верный номер: +998 и ещё девять цифр; люди пишут пробелы, дефисы и скобки или пропускают +. Программе курьера он нужен в виде +998901234567.",
        ),
        page: page("Order", `  <h1>Your order</h1>
  <form id="order" novalidate>
    <label>Name <input id="name" autocomplete="name"></label>
    <label>Phone <input id="phone" type="tel" autocomplete="tel" aria-describedby="phone-error"></label>
    <p id="phone-error" class="error" role="alert" hidden></p>
    <button>Order</button>
  </form>
  <script>window.placeOrder = (order) => console.log("Ordered:", order);</script>`),
        starter: `const form = document.querySelector("#order");
const phone = document.querySelector("#phone");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  placeOrder({ name: document.querySelector("#name").value, phone: phone.value });
});
`,
        review: [
          must("sends", tr("A right number is sent as +998901234567, however it was typed", "Toʻgʻri raqam qanday yozilgan boʻlsa ham +998901234567 koʻrinishida yuboriladi", "Верный номер отправляется как +998901234567, как бы его ни ввели"),
            tr("I typed “+998 90 123-45-67” and “998 (90) 123 45 67”. Both are right and should reach placeOrder as +998901234567.", "“+998 90 123-45-67” va “998 (90) 123 45 67” deb yozdim. Ikkalasi toʻgʻri va placeOrder’ga +998901234567 boʻlib borishi kerak.", "Я ввела «+998 90 123-45-67» и «998 (90) 123 45 67». Оба верны и должны прийти в placeOrder как +998901234567."),
            { before: ORDERS, ...steps(`${order("+998 90 123-45-67")} ${order("998 (90) 123 45 67")} return window.orders;`, [{ name: "Lola", phone: "+998901234567" }, { name: "Lola", phone: "+998901234567" }]) }),
          must("stops", tr("A number with too few or too many digits is not sent", "Raqami kam yoki koʻp boʻlgan telefon yuborilmaydi", "Номер, где цифр мало или много, не отправляется"),
            tr("“+998 90 123 45” went out, and so would the courier. An order with such a number must not reach placeOrder.", "“+998 90 123 45” yuborildi, demak kuryer ham yoʻlga chiqadi. Bunday raqamli buyurtma placeOrder’ga bormasligi kerak.", "«+998 90 123 45» ушёл, а за ним уедет и курьер. Заказ с таким номером не должен дойти до placeOrder."),
            { before: ORDERS, ...steps(`${order("+998 90 123 45")} ${order("+998 90 123 45 67 8")} ${order("")} return window.orders.length;`, 0) }),
          must("message", tr("#phone-error then says what is expected, and the field has aria-invalid=\"true\"", "Bunda #phone-error nima kutilishini aytadi, maydonda esa aria-invalid=\"true\" boʻladi", "Тогда #phone-error говорит, что ожидается, а у поля стоит aria-invalid=\"true\""),
            tr("After a wrong number I see no message beside the field, or the field lacks aria-invalid. A screen reader then finds nothing wrong.", "Notoʻgʻri raqamdan keyin maydon yonida xabar yoʻq yoki maydonda aria-invalid yoʻq. Ekran oʻquvchi dastur hech qanday xatoni sezmaydi.", "После неверного номера рядом с полем нет сообщения, или у поля нет aria-invalid. Программа чтения с экрана тогда не заметит ошибки."),
            { before: ORDERS, ...steps(`${order("12")} return [${SHOWN_ERROR}, t.attr("#phone", "aria-invalid")];`, [true, "true"]) }),
        ],
        qa: [
          must("repaired", tr("A wrong number is put right", "Notoʻgʻri raqam tuzatildi", "Неверный номер исправлен"),
            tr("Steps: order with “12”, then type the right number and order again.\nExpected: the order goes out, the message and aria-invalid are gone.\nSeen: the field still counts as wrong.", "Qadamlar: “12” bilan buyurtma berish, keyin toʻgʻri raqamni yozib, qayta buyurtma berish.\nKutilgan: buyurtma ketdi, xabar va aria-invalid yoʻqoldi.\nKoʻrilgan: maydon hamon xato hisoblanadi.", "Шаги: заказать с «12», затем ввести верный номер и заказать снова.\nОжидалось: заказ ушёл, сообщение и aria-invalid исчезли.\nПолучено: поле всё ещё считается неверным."),
            { before: ORDERS, ...steps(`${order("12")} ${order("+998901234567")} return [window.orders.length, t.$("#phone-error").hidden || t.text("#phone-error") === "", t.attr("#phone", "aria-invalid") === "true"];`, [1, true, false]) }),
          must("letters", tr("Letters between the digits, or another country", "Raqamlar orasida harflar yoki boshqa davlat kodi", "Буквы между цифрами или другая страна"),
            tr("Steps: order with “+998 9O 123 45 67” (the letter O), then with “+996 90 123 45 67”.\nExpected: both are refused.\nSeen: at least one was sent.", "Qadamlar: “+998 9O 123 45 67” (O harfi), keyin “+996 90 123 45 67” bilan buyurtma berish.\nKutilgan: ikkalasi ham rad etiladi.\nKoʻrilgan: kamida bittasi yuborildi.", "Шаги: заказать с «+998 9O 123 45 67» (буква O), затем с «+996 90 123 45 67».\nОжидалось: оба отклонены.\nПолучено: хотя бы один отправлен."),
            { before: ORDERS, ...steps(`${order("+998 9O 123 45 67")} ${order("+996 90 123 45 67")} return window.orders.length;`, 0) }),
        ],
      }],
      hints: [
        tr("Which signs may one leave out without changing the number, and which not?", "Raqamni oʻzgartirmasdan qaysi belgilarni tashlab yuborish mumkin, qaysilarini mumkin emas?", "Какие знаки можно убрать, не изменив номера, а какие нельзя?"),
        tr("Two steps are easier than one: first take out what does not matter, then look whether exactly the right thing is left.", "Bitta qadamdan ikkitasi oson: avval ahamiyatsiz belgilarni olib tashlang, keyin aynan kerakli narsa qolganini tekshiring.", "Два шага проще одного: сначала уберите неважное, потом проверьте, осталось ли именно то, что нужно."),
        tr("A pattern with ^ and $ describes the whole text, one without them only a part of it. And think of the way back: what has to happen to the message when the number is right?", "^ va $ bor andoza butun matnni, ularsiz esa faqat bir qismini tekshiradi. Ortga yoʻlni ham oʻylang: raqam toʻgʻri boʻlganda xabar bilan nima boʻlishi kerak?", "Шаблон с ^ и $ описывает весь текст, без них только часть. И подумайте об обратном пути: что должно стать с сообщением, когда номер верный?"),
      ],
    },
    {
      code: "karvonsoy-order-server", level: "JUNIOR", roles: ["FULLSTACK"], difficulty: 3, skills: ["rest-api-design", "web-security-fundamentals"], needs: ["karvonsoy-teapot-price"],
      title: tr("A vase for one soʻm", "Bir soʻmlik vaza", "Ваза за один сум"),
      why: tr(
        "The page sends the total and the server believes it. Yesterday somebody ordered a vase for one soʻm, and two people bought the last teapot.",
        "Jami summani sahifa yuboradi, server esa unga ishonadi. Kecha kimdir vazaga bir soʻmdan buyurtma berdi, oxirgi choynakni esa ikki kishi sotib oldi.",
        "Сумму присылает страница, а сервер ей верит. Вчера кто-то заказал вазу за один сум, а последний чайник купили двое.",
      ),
      files: [{
        file: "api/orders.js", environment: "EXPRESS",
        about: tr(
          "POST /orders takes { goodsId, quantity } and answers 201 with { id, goodsId, quantity, total }. GET /goods/:id shows the stock. Every refusal is JSON with a sentence in error.",
          "POST /orders { goodsId, quantity } ni oladi va 201 bilan { id, goodsId, quantity, total } qaytaradi. GET /goods/:id qoldiqni koʻrsatadi. Har bir rad javobi error ichida gapi bor JSON.",
          "POST /orders принимает { goodsId, quantity } и отвечает 201 с { id, goodsId, quantity, total }. GET /goods/:id показывает остаток. Каждый отказ это JSON с фразой в error.",
        ),
        starter: `const express = require("express");
const app = express();
app.use(express.json());

const goods = [
  { id: 1, name: "Choynak", price: 85000, stock: 1 },
  { id: 2, name: "Vaza", price: 240000, stock: 5 },
];
const orders = [];

app.get("/goods/:id", (req, res) => {
  const item = goods.find((g) => g.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "There are no such goods" });
  res.json(item);
});

app.post("/orders", (req, res) => {
  const { goodsId, quantity, total } = req.body;
  const order = { id: orders.length + 1, goodsId, quantity, total };
  orders.push(order);
  res.status(201).json(order);
});

app.listen(3000);
`,
        review: [
          must("total", tr("The server counts the total itself: price × quantity", "Jami summani serverning oʻzi hisoblaydi: narx × miqdor", "Сервер сам считает сумму: цена × количество"),
            tr("I ordered two vases and sent total: 1 along. The answer must say 480000, whatever the page claims. What comes from outside is a wish, not a fact.", "Ikkita vazaga buyurtma berib, total: 1 ham yubordim. Sahifa nima desa ham, javobda 480000 turishi kerak. Tashqaridan kelgan narsa istak, dalil emas.", "Я заказала две вазы и отправила total: 1. Что бы ни утверждала страница, в ответе должно быть 480000. То, что приходит снаружи, это пожелание, а не факт."),
            exchange([["POST /orders", { goodsId: 2, quantity: 2, total: 1 }]], [[201, { id: 1, goodsId: 2, quantity: 2, total: 480000 }]])),
          must("stock", tr("An order lowers the stock", "Buyurtma qoldiqni kamaytiradi", "Заказ уменьшает остаток"),
            tr("Two of five vases were ordered, and GET /goods/2 still shows the old stock.", "Beshta vazadan ikkitasiga buyurtma berildi, GET /goods/2 esa eski qoldiqni koʻrsatyapti.", "Заказаны две вазы из пяти, а GET /goods/2 показывает прежний остаток."),
            exchange([["POST /orders", { goodsId: 2, quantity: 2 }], "GET /goods/2"], [[201, { id: 1, goodsId: 2, quantity: 2, total: 480000 }], [200, { id: 2, name: "Vaza", price: 240000, stock: 3 }]])),
          must("sold-out", tr("More than there is: 409, and nothing changes", "Boridan koʻp soʻralsa: 409 va hech narsa oʻzgarmaydi", "Больше, чем есть: 409, и ничего не меняется"),
            tr("There is one teapot. The second customer should get 409 with a sentence in error, and the stock must stay as it was.", "Choynak bitta. Ikkinchi xaridorga 409 va error ichida gap qaytishi, qoldiq esa avvalgidek qolishi kerak.", "Чайник один. Второй покупатель должен получить 409 с фразой в error, а остаток остаться прежним."),
            steps('const post = (quantity) => t.request("POST", "/orders", { body: { goodsId: 1, quantity }, headers: {} }); const seen = []; for (const q of [2, 1, 1]) { const r = await post(q); seen.push([r.status, r.status === 201 || typeof JSON.parse(r.body).error === "string", JSON.parse((await t.request("GET", "/goods/1")).body).stock]); } return seen;', [[409, true, 1], [201, true, 0], [409, true, 0]])),
        ],
        qa: [
          must("quantities", tr("A quantity of 0, −3, one and a half, or none", "Miqdor 0, −3, bir yarim yoki umuman yoʻq", "Количество 0, −3, полтора или вообще не указано"),
            tr("Steps: POST /orders with quantity 0, −3, 1.5 and without quantity.\nExpected: 400 each time.\nSeen: at least one went through. With −3 the stock even grows.", "Qadamlar: POST /orders, quantity 0, −3, 1.5 va umuman quantity’siz.\nKutilgan: har safar 400.\nKoʻrilgan: kamida bittasi oʻtdi. −3 da qoldiq hatto koʻpayadi.", "Шаги: POST /orders с quantity 0, −3, 1.5 и без quantity.\nОжидалось: каждый раз 400.\nПолучено: хотя бы один прошёл. При −3 остаток даже растёт."),
            refused(400, [["POST /orders", { goodsId: 2, quantity: 0 }], ["POST /orders", { goodsId: 2, quantity: -3 }], ["POST /orders", { goodsId: 2, quantity: 1.5 }], ["POST /orders", { goodsId: 2 }]])),
          must("unknown", tr("Goods that do not exist", "Mavjud boʻlmagan mahsulot", "Товар, которого нет"),
            tr("Steps: POST /orders with goodsId 99.\nExpected: 404 with a sentence in error, as GET /goods/99 does.\nSeen: something else, probably “Error 500”.", "Qadamlar: POST /orders, goodsId 99.\nKutilgan: GET /goods/99 kabi 404 va error ichida gap.\nKoʻrilgan: boshqa narsa, ehtimol “Xato 500”.", "Шаги: POST /orders с goodsId 99.\nОжидалось: 404 с фразой в error, как у GET /goods/99.\nПолучено: другое, вероятно «Ошибка 500»."),
            refused(404, [["POST /orders", { goodsId: 99, quantity: 1 }]])),
        ],
      }],
      hints: [
        tr("Which of the numbers in the request does the server already know better than the page?", "Soʻrovdagi sonlardan qaysi birini server sahifadan yaxshiroq biladi?", "Какое из чисел в запросе сервер уже знает лучше страницы?"),
        tr("Write down the order of the questions: does it exist, is the quantity sensible, is there enough? Only after the last yes may anything change.", "Savollar tartibini yozing: bunday mahsulot bormi, miqdor maʼnolimi, yetarlimi? Faqat oxirgi “ha”dan keyin biror narsa oʻzgarishi mumkin.", "Запишите порядок вопросов: есть ли такой товар, разумно ли количество, хватает ли? Менять что-либо можно только после последнего «да»."),
        tr("Number.isInteger is stricter than typeof. And look at what GET /goods/:id does when it finds nothing: do the same.", "Number.isInteger typeof’dan qattiqroq. GET /goods/:id hech narsa topmasa nima qilishiga ham qarang va xuddi shunday qiling.", "Number.isInteger строже, чем typeof. И посмотрите, что делает GET /goods/:id, когда ничего не находит: поступите так же."),
      ],
    },
    ...KARVONSOY_HIGHER,
  ],
};
