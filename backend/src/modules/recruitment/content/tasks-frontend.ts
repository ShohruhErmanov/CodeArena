import { gives, page, run, steps, tr, type Task } from "./types.js";

const BASE_CSS = "body { font-family: system-ui, sans-serif; margin: 2rem; }\nli { margin-bottom: 0.5rem; }\n[hidden] { display: none; }\n";
const row = (name: string, price: number, quantity = 1) =>
  `<li data-price="${price}"><span class="name">${name}</span> <input class="quantity" type="number" min="1" value="${quantity}" aria-label="Quantity"> <button class="remove" type="button">Remove</button></li>`;
const orders = (list: { id: number; customer: string; status: string }[]) => `document.querySelector("#data").textContent = ${JSON.stringify(JSON.stringify(list))};`;

export const FRONTEND_TASKS: readonly Task[] = [
  {
    code: "fe-basket", role: "FRONTEND", kind: "ASSESSMENT", skill: "javascript",
    title: tr("The basket", "Savat", "Корзина"),
    intro: tr("A small task like those of the first weeks. The page is given, you write app.js.", "Birinchi haftalardagi ishlarga oʻxshash kichik vazifa. Sahifa tayyor, siz app.js yozasiz.", "Небольшая задача, как в первые недели работы. Страница готова, вы пишете app.js."),
    parts: [{
      title: tr("Make the basket count", "Savat hisoblasin", "Пусть корзина считает"),
      instructions: tr(
        "Every item of the list has its price in data-price and a field for the quantity.\n- Write the total (price × quantity of all items) into #total, as a plain number: 135000.\n- Changing a quantity changes the total at once.\n- A quantity that is empty, not a number or below 1 counts as 1.\n- Remove takes the item out of the list and corrects the total.\n- When the list is empty, the total is 0 and #empty becomes visible.\nThe checks also use other baskets.",
        "Roʻyxatdagi har bir mahsulotning narxi data-price’da, miqdori uchun esa maydon bor.\n- Jami summani (hamma mahsulot boʻyicha narx × miqdor) #total’ga oddiy son koʻrinishida yozing: 135000.\n- Miqdor oʻzgarsa, jami darhol oʻzgaradi.\n- Boʻsh, son boʻlmagan yoki 1 dan kichik miqdor 1 deb hisoblanadi.\n- Remove mahsulotni roʻyxatdan olib tashlaydi va jamini toʻgʻrilaydi.\n- Roʻyxat boʻsh boʻlsa, jami 0 va #empty koʻrinadi.\nTekshiruv boshqa savatlardan ham foydalanadi.",
        "У каждого товара списка цена в data-price и поле для количества.\n- Запишите сумму (цена × количество по всем товарам) в #total обычным числом: 135000.\n- При изменении количества сумма меняется сразу.\n- Пустое количество, не число или меньше 1 считается как 1.\n- Remove убирает товар из списка и исправляет сумму.\n- Когда список пуст, сумма равна 0 и виден #empty.\nПроверка использует и другие корзины.",
      ),
      environment: "DOM",
      page: page("Basket", `  <h1>Your basket</h1>
  <ul id="basket">
    ${row("Teapot", 45000)}
    ${row("Bowl", 30000, 3)}
  </ul>
  <p>Total: <strong id="total"></strong></p>
  <p id="empty" hidden>Your basket is empty.</p>`),
      css: BASE_CSS,
      starter: 'const basket = document.querySelector("#basket");\nconst total = document.querySelector("#total");\n\n// Count the total, and count again when something changes\n',
      checks: [
        run("total", tr("The total is right when the page opens", "Sahifa ochilganda jami toʻgʻri", "При открытии страницы сумма верна"), steps('return t.text("#total");', "135000")),
        run("change", tr("Changing a quantity changes the total", "Miqdor oʻzgarsa, jami oʻzgaradi", "Изменение количества меняет сумму"), steps('t.type("#basket li:nth-child(1) .quantity", "2"); return t.text("#total");', "180000")),
        run("wrong", tr("A wrong quantity counts as 1", "Notoʻgʻri miqdor 1 deb hisoblanadi", "Неверное количество считается как 1"), steps('const seen = []; for (const v of ["", "0", "-4"]) { t.type("#basket li:nth-child(2) .quantity", v); seen.push(t.text("#total")); } return seen;', ["75000", "75000", "75000"])),
        run("remove", tr("Remove takes out that item only", "Remove faqat oʻsha mahsulotni olib tashlaydi", "Remove убирает только этот товар"), steps('t.click("#basket li:nth-child(1) .remove"); return [t.texts("#basket .name"), t.text("#total")];', [["Bowl"], "90000"])),
        run("empty", tr("An empty basket shows 0 and its message", "Boʻsh savat 0 ni va xabarni koʻrsatadi", "Пустая корзина показывает 0 и сообщение"),
          steps('const before = t.$("#empty").hidden; t.click(".remove"); t.click(".remove"); return [before, t.count("#basket li"), t.text("#total"), t.$("#empty").hidden];', [true, 0, "0", false])),
        run("other", tr("Other baskets work too", "Boshqa savatlar ham ishlaydi", "Работают и другие корзины"),
          steps('t.click("#basket li:nth-child(2) .remove"); t.type("#basket li:nth-child(1) .quantity", "10"); return t.text("#total");', "1700", `document.querySelector("#basket").innerHTML = ${JSON.stringify(row("Pen", 70) + row("Bag", 900) + row("Book", 500, 2))};`)),
      ],
    }],
    explain: [
      { code: "fe-basket-value", skill: "javascript", text: tr("In your basket: why is the value of a quantity field turned into a number before it is multiplied or compared?", "Savatingizda: nega miqdor maydonining qiymati koʻpaytirish yoki solishtirishdan oldin songa aylantiriladi?", "В вашей корзине: зачем значение поля количества превращают в число перед умножением или сравнением?"),
        ask: { type: "choose", answer: 1, options: [tr("Numbers take less memory", "Sonlar kamroq xotira oladi", "Числа занимают меньше памяти"), tr("value is always a string, also in a number field, and may be empty", "value har doim matn, number maydonida ham, va u boʻsh boʻlishi mumkin", "value всегда строка, даже в поле number, и может быть пустой"), tr("The browser requires it", "Brauzer talab qiladi", "Этого требует браузер"), tr("Otherwise the field cannot be changed", "Aks holda maydonni oʻzgartirib boʻlmaydi", "Иначе поле нельзя изменить")] } },
      { code: "fe-basket-new-item", skill: "problem-solving", text: tr("Next week items can also be added while the page is open. What must your basket do for a new item?", "Keyingi hafta sahifa ochiq turganda ham mahsulot qoʻshiladi. Yangi mahsulot uchun savatingiz nima qilishi kerak?", "Со следующей недели товары можно добавлять, пока страница открыта. Что ваша корзина должна делать для нового товара?"),
        ask: { type: "choose", answer: 2, options: [tr("Nothing, listeners copy themselves", "Hech narsa, listenerlar oʻzi koʻchadi", "Ничего, обработчики копируются сами"), tr("Reload the page", "Sahifani yangilash", "Перезагрузить страницу"), tr("Its field and button need to be heard too, for example by one listener on the list", "Uning maydoni va tugmasi ham eshitilishi kerak, masalan roʻyxatdagi bitta listener bilan", "Его поле и кнопку тоже нужно слушать, например одним обработчиком на списке"), tr("Set the total to 0", "Jamini 0 qilish", "Обнулить сумму")] } },
    ],
  },
  {
    code: "fe-orders", role: "FRONTEND", kind: "ASSESSMENT", skill: "javascript",
    title: tr("The list of orders", "Buyurtmalar roʻyxati", "Список заказов"),
    intro: tr("A small task like those of the first weeks. The page is given, you write app.js.", "Birinchi haftalardagi ishlarga oʻxshash kichik vazifa. Sahifa tayyor, siz app.js yozasiz.", "Небольшая задача, как в первые недели работы. Страница готова, вы пишете app.js."),
    parts: [{
      title: tr("Show and filter orders", "Buyurtmalarni koʻrsatish va saralash", "Показ и фильтр заказов"),
      instructions: tr(
        "The orders stand in the page as JSON, the first lines of app.js read them.\n- Show each order as one <li> in #orders with the text: #101 Dilshod, new\n- Write how many are shown into #count, as a number.\n- Typing into #search leaves the orders whose customer contains the text; large and small letters are the same.\n- #status leaves one status, “all” shows every one. Both filters work together.\n- If nothing fits, #orders holds one <li class=\"none\">No orders found</li> and #count is 0.\nNames come from customers: show them as text, never as HTML.",
        "Buyurtmalar sahifada JSON koʻrinishida turibdi, app.js’ning birinchi qatorlari ularni oʻqiydi.\n- Har bir buyurtmani #orders ichida bitta <li> qilib koʻrsating, matni: #101 Dilshod, new\n- Nechtasi koʻrsatilganini #count’ga son qilib yozing.\n- #search’ga yozilganda mijoz ismida shu matn bor buyurtmalar qoladi; katta-kichik harf farq qilmaydi.\n- #status bitta statusni qoldiradi, “all” hammasini koʻrsatadi. Ikkala filtr birga ishlaydi.\n- Mos kelgani boʻlmasa, #orders ichida bitta <li class=\"none\">No orders found</li> turadi va #count 0 boʻladi.\nIsmlar mijozlardan keladi: ularni HTML emas, matn qilib koʻrsating.",
        "Заказы лежат на странице в виде JSON, первые строки app.js их читают.\n- Покажите каждый заказ одним <li> в #orders с текстом: #101 Dilshod, new\n- Запишите количество показанных в #count числом.\n- Ввод в #search оставляет заказы, в имени клиента которых есть этот текст; регистр не важен.\n- #status оставляет один статус, «all» показывает все. Оба фильтра работают вместе.\n- Если ничего не подходит, в #orders один <li class=\"none\">No orders found</li>, а #count равен 0.\nИмена приходят от клиентов: показывайте их как текст, не как HTML.",
      ),
      environment: "DOM",
      page: page("Orders", `  <h1>Orders</h1>
  <label>Customer <input id="search" type="search"></label>
  <label>Status
    <select id="status">
      <option value="all">all</option>
      <option value="new">new</option>
      <option value="sent">sent</option>
    </select>
  </label>
  <p>Shown: <strong id="count"></strong></p>
  <ul id="orders"></ul>
  <script type="application/json" id="data">[{"id":101,"customer":"Dilshod","status":"new"},{"id":102,"customer":"Malika","status":"sent"},{"id":103,"customer":"Dilnoza","status":"sent"}]</script>`),
      css: BASE_CSS,
      starter: 'const orders = JSON.parse(document.querySelector("#data").textContent);\nconst list = document.querySelector("#orders");\n\n// Show the orders, and show them again when a filter changes\n',
      checks: [
        run("list", tr("Every order is shown in the given form", "Har bir buyurtma berilgan shaklda koʻrsatiladi", "Каждый заказ показан в заданном виде"), steps('return [t.texts("#orders li"), t.text("#count")];', [["#101 Dilshod, new", "#102 Malika, sent", "#103 Dilnoza, sent"], "3"])),
        run("search", tr("The search finds parts of a name in any case", "Qidiruv ismning bir qismini harf kattaligidan qatʼi nazar topadi", "Поиск находит часть имени в любом регистре"), steps('t.type("#search", "DIL"); return [t.texts("#orders li"), t.text("#count")];', [["#101 Dilshod, new", "#103 Dilnoza, sent"], "2"])),
        run("status", tr("The status filter works and goes back to all", "Status filtri ishlaydi va hammasiga qaytadi", "Фильтр статуса работает и возвращается ко всем"), steps('t.change("#status", "new"); const one = t.texts("#orders li"); t.change("#status", "all"); return [one, t.count("#orders li")];', [["#101 Dilshod, new"], 3])),
        run("both", tr("Both filters work together", "Ikkala filtr birga ishlaydi", "Оба фильтра работают вместе"), steps('t.type("#search", "dil"); t.change("#status", "sent"); return t.texts("#orders li");', ["#103 Dilnoza, sent"])),
        run("none", tr("Without a match there is a message and 0", "Mos kelmasa, xabar va 0 chiqadi", "Без совпадений видны сообщение и 0"), steps('t.type("#search", "zzz"); const seen = [t.texts("#orders li.none"), t.count("#orders li"), t.text("#count")]; t.type("#search", ""); return [...seen, t.count("#orders li")];', [["No orders found"], 1, "0", 3])),
        run("text", tr("Names are shown as text, also with other orders", "Ismlar matn sifatida koʻrsatiladi, boshqa buyurtmalarda ham", "Имена показаны как текст, в том числе для других заказов"),
          steps('return [t.texts("#orders li"), t.count("#orders b"), t.text("#count")];', [["#7 <b>Ali</b>, new"], 0, "1"], orders([{ id: 7, customer: "<b>Ali</b>", status: "new" }]))),
      ],
    }],
    explain: [
      { code: "fe-orders-text", skill: "web-security-fundamentals", text: tr("In your list: what could happen if a customer’s name were put in with innerHTML?", "Roʻyxatingizda: mijoz ismi innerHTML bilan qoʻyilsa, nima boʻlishi mumkin edi?", "В вашем списке: что могло бы случиться, если вставлять имя клиента через innerHTML?"),
        ask: { type: "choose", answer: 3, options: [tr("The list would be slower, nothing else", "Roʻyxat sekinlashadi, xolos", "Список стал бы медленнее, и только"), tr("The name would be cut off", "Ism kesilib qoladi", "Имя обрезалось бы"), tr("The server would refuse the order", "Server buyurtmani rad etadi", "Сервер отклонил бы заказ"), tr("A name with HTML in it could run its code for whoever opens the page", "HTML yozilgan ism sahifani ochgan odamda oʻz kodini ishga tushira oladi", "Имя с HTML внутри могло бы выполнить свой код у того, кто откроет страницу")] } },
      { code: "fe-orders-filter", skill: "problem-solving", text: tr("In your list: why does each filtering begin from all orders and not from those shown?", "Roʻyxatingizda: nega har bir saralash koʻrsatilganlardan emas, hamma buyurtmadan boshlanadi?", "В вашем списке: почему каждая фильтрация начинается со всех заказов, а не с показанных?"),
        ask: { type: "choose", answer: 0, options: [tr("Otherwise orders once hidden could not come back", "Aks holda bir marta yashirilgan buyurtmalar qaytmaydi", "Иначе однажды скрытые заказы не вернулись бы"), tr("The browser forbids reading the list", "Brauzer roʻyxatni oʻqishga ruxsat bermaydi", "Браузер запрещает читать список"), tr("It makes the code shorter, both ways are equal", "Kod qisqaroq boʻladi, ikkala yoʻl teng", "Так код короче, оба способа равны"), tr("To count the letters", "Harflarni sanash uchun", "Чтобы посчитать буквы")] } },
    ],
  },
  {
    code: "fe-pair-reviews", role: "FRONTEND", kind: "PAIRING", skill: "problem-solving",
    title: tr("Reviews of a product", "Mahsulot sharhlari", "Отзывы о товаре"),
    intro: tr("An hour of programming together, in three steps. The requirement grows, as it does in real work. You may ask for one hint per step.", "Uch qadamda birga dasturlash. Haqiqiy ishdagidek, talab oʻsib boradi. Har qadamda bitta maslahat soʻrash mumkin.", "Совместное программирование в три шага. Требование растёт, как в настоящей работе. На каждом шаге можно попросить одну подсказку."),
    parts: [
      {
        title: tr("The average", "Oʻrtacha baho", "Средняя оценка"),
        instructions: tr("Write average(stars). It takes an array of numbers and returns their average, rounded to one decimal.\n- average([5, 4, 4]) gives 4.3\n- For an empty array it returns null.", "average(stars) funksiyasini yozing. U sonlar massivini olib, ularning oʻrtachasini bitta oʻnlik xonagacha yaxlitlab qaytaradi.\n- average([5, 4, 4]) natijasi 4.3\n- Boʻsh massiv uchun null qaytaradi.", "Напишите average(stars). Она принимает массив чисел и возвращает среднее, округлённое до одного знака.\n- average([5, 4, 4]) даёт 4.3\n- Для пустого массива возвращает null."),
        environment: "JS",
        starter: "function average(stars) {\n  \n}\n\nconsole.log(average([5, 4, 4]));\n",
        hint: tr("Math.round works on whole numbers: multiply by 10 before, divide by 10 after.", "Math.round butun songacha yaxlitlaydi: oldin 10 ga koʻpaytiring, keyin 10 ga boʻling.", "Math.round округляет до целого: сначала умножьте на 10, потом разделите на 10."),
        checks: [
          run("average", tr("The average is right", "Oʻrtacha toʻgʻri", "Среднее верно"), gives("[average([5, 4, 4]), average([1, 2]), average([3])]", [4.3, 1.5, 3])),
          run("empty", tr("An empty array gives null", "Boʻsh massiv null beradi", "Пустой массив даёт null"), gives("average([])", null)),
        ],
      },
      {
        title: tr("The summary", "Xulosa", "Сводка"),
        instructions: tr("Now the reviews come from an API: { stars, text }. Write summary(reviews), which returns { count, average, five }: how many reviews, their average, and how many have five stars.\n- Some old reviews have wrong stars (0, 7, \"5\", missing). Leave out everything that is not a whole number from 1 to 5.", "Endi sharhlar API’dan keladi: { stars, text }. summary(reviews) funksiyasini yozing, u { count, average, five } qaytaradi: sharhlar soni, oʻrtachasi va besh yulduzlilar soni.\n- Baʼzi eski sharhlarda yulduz notoʻgʻri (0, 7, \"5\", umuman yoʻq). 1 dan 5 gacha butun son boʻlmaganlarini hisobga olmang.", "Теперь отзывы приходят из API: { stars, text }. Напишите summary(reviews), которая возвращает { count, average, five }: число отзывов, среднее и сколько из них с пятью звёздами.\n- В некоторых старых отзывах звёзды неверны (0, 7, \"5\", нет вовсе). Не учитывайте всё, что не целое число от 1 до 5."),
        environment: "JS",
        starter: "",
        hint: tr("Filter the good reviews first with Number.isInteger, then your average does the rest.", "Avval Number.isInteger bilan yaxshi sharhlarni ajrating, qolganini average bajaradi.", "Сначала отберите верные отзывы через Number.isInteger, остальное сделает ваша average."),
        checks: [
          run("summary", tr("Count, average and five stars are right", "Son, oʻrtacha va besh yulduzlilar toʻgʻri", "Число, среднее и пять звёзд верны"), gives('summary([{ stars: 5, text: "Good" }, { stars: 4, text: "" }, { stars: 5, text: "Fast" }])', { count: 3, average: 4.7, five: 2 })),
          run("dirty", tr("Wrong stars are left out", "Notoʻgʻri yulduzlar hisobga olinmaydi", "Неверные звёзды не учтены"), gives('summary([{ stars: 0, text: "" }, { stars: 7, text: "" }, { stars: "5", text: "" }, { text: "" }, { stars: 4.5, text: "" }, { stars: 2, text: "" }])', { count: 1, average: 2, five: 0 })),
          run("nothing", tr("Without reviews the average is null", "Sharh boʻlmasa, oʻrtacha null", "Без отзывов среднее равно null"), gives("summary([])", { count: 0, average: null, five: 0 })),
        ],
      },
      {
        title: tr("The search", "Qidiruv", "Поиск"),
        instructions: tr("The last wish: search(reviews, query) returns the reviews whose text contains the query, best stars first.\n- Large and small letters are the same, spaces around the query do not count.\n- Reviews with equal stars keep their order.\n- The array that was given must not change.", "Oxirgi istak: search(reviews, query) matnida soʻrov bor sharhlarni, avval yulduzi koʻpini qaytaradi.\n- Katta-kichik harf farq qilmaydi, soʻrov atrofidagi boʻsh joylar hisobga olinmaydi.\n- Yulduzi teng sharhlar oʻz tartibini saqlaydi.\n- Berilgan massiv oʻzgarmasligi kerak.", "Последнее пожелание: search(reviews, query) возвращает отзывы, в тексте которых есть запрос, сначала с большим числом звёзд.\n- Регистр не важен, пробелы вокруг запроса не учитываются.\n- Отзывы с равными звёздами сохраняют порядок.\n- Переданный массив не должен измениться."),
        environment: "JS",
        starter: "",
        hint: tr("filter returns a new array, so sort after it changes nothing of the original.", "filter yangi massiv qaytaradi, undan keyingi sort asl massivga tegmaydi.", "filter возвращает новый массив, поэтому sort после него не изменит исходный."),
        checks: [
          run("found", tr("Finds the text in any case, best first", "Matnni topadi, eng yaxshisi birinchi", "Находит текст в любом регистре, лучшие первыми"), gives('search([{ stars: 3, text: "Fast delivery" }, { stars: 5, text: "very FAST" }, { stars: 4, text: "slow" }], "  fast ").map((r) => r.stars)', [5, 3])),
          run("stable", tr("Equal stars keep their order", "Teng yulduzlilar tartibini saqlaydi", "Равные звёзды сохраняют порядок"), gives('search([{ stars: 4, text: "a1" }, { stars: 5, text: "a2" }, { stars: 4, text: "a3" }], "a").map((r) => r.text)', ["a2", "a1", "a3"])),
          run("untouched", tr("The given array stays as it was", "Berilgan massiv oʻzgarmaydi", "Переданный массив не меняется"), steps('const given = [{ stars: 1, text: "x" }, { stars: 5, text: "x" }]; const found = search(given, "x"); return [given.map((r) => r.stars), found.length];', [[1, 5], 2])),
        ],
      },
    ],
    explain: [],
  },
];
