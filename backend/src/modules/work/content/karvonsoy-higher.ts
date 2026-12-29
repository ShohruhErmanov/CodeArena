import { must, steps, tr, gives, type Ticket } from "./types.js";

const SHOP = ["FRONTEND", "FULLSTACK"] as const;
const GOODS = 'const goods = () => [{ name: "Vaza", price: 240, added: 3, stock: 2 }, { name: "Piyola", price: 12, added: 5, stock: 0 }, { name: "Choynak", price: 85, added: 9, stock: 1 }, { name: "Lagan", price: 85, added: 4, stock: 7 }];';
const names = "(list) => list.map((g) => g.name)";
const MINUTE = 60_000;
/** Searches that are answered by hand, in any order. */
const SEARCH = "const waiting = {}; const seen = []; const search = createSearch((q) => new Promise((resolve, reject) => { waiting[q] = { resolve, reject }; }), (list) => seen.push(list), () => seen.push(\"failed\"));";
const LOADS = "let time = 0; let loads = 0; let broken = false; const cache = createCache(async (key) => { loads++; await null; if (broken) throw new Error(\"no network\"); return key + loads; }, 1000, () => time);";

/** Tickets of Karvonsoy from Junior+ on. */
export const KARVONSOY_HIGHER: readonly Ticket[] = [
  {
    code: "karvonsoy-coupon", level: "JUNIOR_PLUS", roles: SHOP, difficulty: 2, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("The coupon and the free delivery", "Kupon va bepul yetkazib berish", "Купон и бесплатная доставка"),
    why: tr("Before Navroʻz the shop gives out coupons. The basket, the order page and the letter to the customer each count differently, and the telephone does not stop ringing.", "Navroʻz oldidan doʻkon kupon tarqatadi. Savat, buyurtma sahifasi va mijozga xat har xil hisoblayapti, telefon esa tinmayapti.", "Перед Наврузом магазин раздаёт купоны. Корзина, страница заказа и письмо клиенту считают по-разному, и телефон не умолкает."),
    files: [{
      file: "shop/total.js", environment: "JS",
      about: tr(
        "total(items, coupon) takes items { price, quantity } and a coupon: null, { type: \"percent\", value } or { type: \"amount\", value }. It gives { goods, off, delivery, pay } in whole soʻm. goods is the sum before the coupon, off is what the coupon takes away; a percentage is rounded down. Delivery costs 20 000 and is free when goods − off is 300 000 or more.",
        "total(items, coupon): items { price, quantity } roʻyxati, coupon esa null, { type: \"percent\", value } yoki { type: \"amount\", value }. Butun soʻmda { goods, off, delivery, pay } qaytaradi. goods kupongacha boʻlgan yigʻindi, off kupon ayiradigan summa; foiz pastga yaxlitlanadi. Yetkazib berish 20 000, goods − off 300 000 va undan koʻp boʻlsa bepul.",
        "total(items, coupon) принимает список items { price, quantity } и coupon: null, { type: \"percent\", value } или { type: \"amount\", value }. Возвращает { goods, off, delivery, pay } в целых сумах. goods это сумма до купона, off то, что снимает купон; процент округляется вниз. Доставка стоит 20 000 и бесплатна, когда goods − off от 300 000.",
      ),
      starter: `function total(items, coupon) {
  const goods = items.reduce((sum, item) => sum + item.price, 0);
  const off = coupon ? goods * coupon.value : 0;
  return { goods, off, delivery: 20000, pay: goods - off + 20000 };
}
`,
      review: [
        must("plain", tr("Without a coupon: goods with their quantity, plus delivery", "Kuponsiz: miqdori bilan mahsulotlar va yetkazib berish", "Без купона: товары с учётом количества и доставка"),
          tr("Three bowls for 12 000 each make 36 000, and with delivery 56 000. The quantity seems to be left out.", "12 000 dan uchta piyola 36 000, yetkazib berish bilan 56 000 boʻladi. Miqdor hisobga olinmayotganga oʻxshaydi.", "Три пиалы по 12 000 это 36 000, с доставкой 56 000. Похоже, количество не учитывается."),
          gives("total([{ price: 12000, quantity: 3 }], null)", { goods: 36000, off: 0, delivery: 20000, pay: 56000 })),
        must("percent", tr("A percentage and a fixed amount are both taken off", "Foiz ham, qatʼiy summa ham ayiriladi", "Снимаются и процент, и фиксированная сумма"),
          tr("For goods of 100 000 a coupon of 10 percent takes 10 000, one of 15 000 soʻm takes 15 000. The kinds need two different ways to count.", "100 000 lik mahsulotdan 10 foizlik kupon 10 000 ni, 15 000 soʻmlik kupon 15 000 ni ayiradi. Bu ikki tur ikki xil hisoblanadi.", "С товаров на 100 000 купон в 10 процентов снимает 10 000, купон на 15 000 сумов снимает 15 000. Эти виды считаются по-разному."),
          gives('total([{ price: 100000, quantity: 1 }], { type: "percent", value: 10 })', { goods: 100000, off: 10000, delivery: 20000, pay: 110000 }),
          gives('total([{ price: 100000, quantity: 1 }], { type: "amount", value: 15000 })', { goods: 100000, off: 15000, delivery: 20000, pay: 105000 })),
        must("free", tr("From 300 000 on, delivery is free", "300 000 dan boshlab yetkazib berish bepul", "От 300 000 доставка бесплатна"),
          tr("Goods for exactly 300 000 still pay for delivery. The rule says “300 000 or more”.", "Roppa-rosa 300 000 lik xarid ham yetkazib berishga toʻlayapti. Qoida “300 000 va undan koʻp” deydi.", "Товары ровно на 300 000 всё ещё платят за доставку. В правиле сказано «от 300 000»."),
          gives("total([{ price: 300000, quantity: 1 }], null)", { goods: 300000, off: 0, delivery: 0, pay: 300000 })),
      ],
      qa: [
        must("after", tr("The coupon brings the basket below the free delivery", "Kupon savatni bepul yetkazish chegarasidan tushirdi", "Купон опускает корзину ниже бесплатной доставки"),
          tr("Steps: goods for 310 000, coupon of 10 percent.\nExpected: 279 000 are left, so delivery costs 20 000.\nSeen: free delivery, counted from the sum before the coupon.", "Qadamlar: 310 000 lik mahsulot, 10 foizlik kupon.\nKutilgan: 279 000 qoladi, demak yetkazib berish 20 000.\nKoʻrilgan: bepul yetkazish, kupongacha boʻlgan summadan hisoblangan.", "Шаги: товары на 310 000, купон 10 процентов.\nОжидалось: остаётся 279 000, значит, доставка 20 000.\nПолучено: бесплатная доставка, посчитанная от суммы до купона."),
          gives('total([{ price: 310000, quantity: 1 }], { type: "percent", value: 10 })', { goods: 310000, off: 31000, delivery: 20000, pay: 299000 })),
        must("too-large", tr("A coupon worth more than the basket", "Savatdan qimmatroq kupon", "Купон дороже корзины"),
          tr("Steps: a bowl for 12 000, coupon of 50 000 soʻm.\nExpected: the coupon takes 12 000, only delivery is left to pay.\nSeen: the shop owes the customer money.", "Qadamlar: 12 000 lik piyola, 50 000 soʻmlik kupon.\nKutilgan: kupon 12 000 ni ayiradi, faqat yetkazib berish qoladi.\nKoʻrilgan: doʻkon mijozdan qarzdor boʻlib qoldi.", "Шаги: пиала за 12 000, купон на 50 000 сумов.\nОжидалось: купон снимает 12 000, остаётся только доставка.\nПолучено: магазин должен клиенту."),
          gives('total([{ price: 12000, quantity: 1 }], { type: "amount", value: 50000 })', { goods: 12000, off: 12000, delivery: 20000, pay: 20000 })),
        must("odd", tr("A percentage that does not come out even", "Butun chiqmaydigan foiz", "Процент, который не делится нацело"),
          tr("Steps: goods for 9 999, coupon of 15 percent.\nExpected: 1 499 off, rounded down.\nSeen: half a soʻm, or one soʻm too much.", "Qadamlar: 9 999 lik mahsulot, 15 foizlik kupon.\nKutilgan: 1 499 chegirma, pastga yaxlitlangan.\nKoʻrilgan: yarim soʻm yoki bir soʻm ortiq.", "Шаги: товары на 9 999, купон 15 процентов.\nОжидалось: скидка 1 499, округлённая вниз.\nПолучено: половина сума или на сум больше."),
          gives('total([{ price: 9999, quantity: 1 }], { type: "percent", value: 15 })', { goods: 9999, off: 1499, delivery: 20000, pay: 28500 })),
      ],
    }],
    hints: [
      tr("Four numbers are asked for. Which of them does each other one depend on? Write them down in that order.", "Toʻrtta son soʻralgan. Har biri qaysi biriga bogʻliq? Ularni shu tartibda yozing.", "Нужны четыре числа. Какое от какого зависит? Запишите их в этом порядке."),
      tr("Give what the coupon takes away its own small function. Its result has a lower and an upper bound.", "Kupon ayiradigan summaga alohida kichik funksiya yozing. Uning natijasida quyi va yuqori chegara bor.", "Вынесите скидку купона в отдельную небольшую функцию. У её результата есть нижняя и верхняя граница."),
      tr("Math.min keeps the coupon from taking more than there is. The question about free delivery comes last, once you know what is left.", "Math.min kupon boridan koʻp ayirishining oldini oladi. Bepul yetkazish savoli eng oxirida, qancha qolgani maʼlum boʻlgach beriladi.", "Math.min не даст купону снять больше, чем есть. Вопрос о бесплатной доставке идёт последним, когда известен остаток."),
    ],
  },
  {
    code: "karvonsoy-sort-goods", level: "JUNIOR_PLUS", roles: SHOP, difficulty: 2, skills: ["javascript", "data-structures"], needs: [],
    title: tr("Sold out, but on top", "Tugagan, lekin tepada", "Распродано, но наверху"),
    why: tr("Customers sort by price and see six things they cannot buy before the first one they can. Half of them leave there.", "Xaridorlar narx boʻyicha saralaydi va sotib olsa boʻladigan birinchi mahsulotdan oldin sotuvda yoʻq oltitasini koʻradi. Yarmi shu yerda ketib qoladi.", "Покупатели сортируют по цене и видят шесть товаров, которых нет в наличии, прежде чем первый доступный. Половина на этом уходит."),
    files: [{
      file: "shop/sort.js", environment: "JS",
      about: tr(
        "sortGoods(goods, by) gives a new list of the goods { name, price, added, stock }. by is \"cheap\" (lowest price first), \"dear\" (highest first) or \"new\" (largest added first). Goods with stock 0 always stand at the end, sorted among themselves in the same way.",
        "sortGoods(goods, by) { name, price, added, stock } mahsulotlarining yangi roʻyxatini qaytaradi. by: \"cheap\" (avval arzoni), \"dear\" (avval qimmati) yoki \"new\" (avval added kattasi). stock 0 boʻlganlar doim oxirida, oʻzaro ham xuddi shunday saralangan.",
        "sortGoods(goods, by) возвращает новый список товаров { name, price, added, stock }. by это \"cheap\" (сначала дешёвые), \"dear\" (сначала дорогие) или \"new\" (сначала с большим added). Товары со stock 0 всегда в конце и отсортированы между собой так же.",
      ),
      starter: `function sortGoods(goods, by) {
  return goods.sort((a, b) => a.price - b.price);
}
`,
      review: [
        must("orders", tr("All three orders work", "Uchala tartib ham ishlaydi", "Работают все три порядка"),
          tr("I tried “dear” and “new” with goods that are all in stock. At least one of them comes in the order of “cheap”.", "Hammasi sotuvda bor mahsulotlar bilan “dear” va “new”ni sinadim. Kamida bittasi “cheap” tartibida chiqyapti.", "Проверка «dear» и «new» на товарах, которые есть в наличии: хотя бы один порядок совпадает с «cheap»."),
          steps(`${GOODS} const some = goods().filter((g) => g.stock > 0 && g.name !== "Lagan"); return ["cheap", "dear", "new"].map((by) => (${names})(sortGoods([...some], by)));`, [["Choynak", "Vaza"], ["Vaza", "Choynak"], ["Choynak", "Vaza"]])),
        must("sold-out", tr("What is sold out stands at the end", "Tugaganlar oxirida turadi", "Распроданное стоит в конце"),
          tr("The bowl is the cheapest and sold out, and it is still on top.", "Piyola eng arzon va tugagan, lekin hali ham tepada turibdi.", "Пиала самая дешёвая и распродана, но по-прежнему наверху."),
          steps(`${GOODS} return (${names})(sortGoods(goods(), "cheap")).at(-1);`, "Piyola")),
      ],
      qa: [
        must("untouched", tr("The list of the page stays as it was", "Sahifadagi roʻyxat avvalgidek qoladi", "Список страницы остаётся прежним"),
          tr("Steps: sort by “new”, then look at the list that was given in.\nExpected: its order has not changed; the page still needs it.\nSeen: it was sorted along.", "Qadamlar: “new” boʻyicha saralash, keyin berilgan roʻyxatga qarash.\nKutilgan: uning tartibi oʻzgarmagan, u sahifaga hali kerak.\nKoʻrilgan: u ham saralanib qolgan.", "Шаги: сортировка «new», затем взгляд на исходный список.\nОжидалось: его порядок не изменился, он ещё нужен странице.\nПолучено: он тоже отсортирован."),
          steps(`${GOODS} const list = goods(); sortGoods(list, "new"); return (${names})(list);`, ["Vaza", "Piyola", "Choynak", "Lagan"])),
        must("among-themselves", tr("Several things are sold out", "Bir nechta mahsulot tugagan", "Распродано несколько товаров"),
          tr("Steps: everything is sold out, sorted by “dear”.\nExpected: the dearest first, as always.\nSeen: the order in which they came.", "Qadamlar: hammasi tugagan, “dear” boʻyicha saralash.\nKutilgan: har doimgidek avval eng qimmati.\nKoʻrilgan: qanday kelgan boʻlsa, shunday tartib.", "Шаги: всё распродано, сортировка «dear».\nОжидалось: как всегда, сначала самые дорогие.\nПолучено: порядок, в котором они пришли."),
          steps(`${GOODS} return (${names})(sortGoods(goods().map((g) => ({ ...g, stock: 0 })), "dear"));`, ["Vaza", "Choynak", "Lagan", "Piyola"])),
      ],
    }],
    hints: [
      tr("There are two questions in one order. Which of them is the more important one?", "Bitta tartib ichida ikki savol bor. Qaysi biri muhimroq?", "В одном порядке спрятаны два вопроса. Какой из них важнее?"),
      tr("A comparison may ask the first question and turn to the second only when the first gives no difference.", "Solishtirish avval birinchi savolni beradi, farq chiqmasagina ikkinchisiga oʻtadi.", "Сравнение может задать первый вопрос и перейти ко второму, только если первый не дал разницы."),
      tr("sort changes the list it is called on. What do you call it on, so that nobody else notices?", "sort oʻzi chaqirilgan roʻyxatni oʻzgartiradi. Boshqalar sezmasligi uchun uni nimada chaqirasiz?", "sort меняет тот список, на котором вызван. На чём его вызвать, чтобы никто другой этого не заметил?"),
    ],
  },
  {
    code: "karvonsoy-reserve", level: "JUNIOR_PLUS", roles: SHOP, difficulty: 3, skills: ["javascript", "problem-solving"], needs: ["karvonsoy-sort-goods"],
    title: tr("The last vase, for a quarter of an hour", "Oxirgi vaza, chorak soatga", "Последняя ваза на четверть часа"),
    why: tr("Two customers typed their address at the same time, and one of them got a letter of apology instead of a vase. Whoever goes to the order page should have the goods kept for fifteen minutes.", "Ikki mijoz bir paytda manzilini yozdi, biri vaza oʻrniga uzr xatini oldi. Buyurtma sahifasiga oʻtgan odam uchun mahsulot oʻn besh daqiqa saqlab turilishi kerak.", "Два покупателя одновременно вводили адрес, и один вместо вазы получил письмо с извинениями. Для того, кто перешёл к заказу, товар нужно держать пятнадцать минут."),
    files: [{
      file: "shop/reserve.js", environment: "JS",
      about: tr(
        "createStock(count) gives an object with three functions; now is a time in milliseconds. reserve(customer, now) keeps one piece for 15 minutes and gives true, or false when none is free. available(now) tells how many are free. buy(customer, now) sells the piece kept for this customer: true, and it is gone for good; without a valid reservation false.",
        "createStock(count) uchta funksiyali obyekt qaytaradi; now millisekunddagi vaqt. reserve(customer, now) bitta donani 15 daqiqaga saqlab, true qaytaradi, boʻsh dona boʻlmasa false. available(now) nechta boʻsh ekanini aytadi. buy(customer, now) shu mijozga saqlangan donani sotadi: true va u butunlay ketadi; amaldagi band qilish boʻlmasa false.",
        "createStock(count) возвращает объект с тремя функциями; now это время в миллисекундах. reserve(customer, now) держит одну штуку 15 минут и возвращает true, или false, если свободных нет. available(now) говорит, сколько свободно. buy(customer, now) продаёт штуку, отложенную для этого клиента: true, и её больше нет; без действующей брони false.",
      ),
      starter: `const KEEP = 15 * 60 * 1000;
function createStock(count) {
  return {
    reserve(customer, now) {
      count--;
      return true;
    },
    available(now) {
      return count;
    },
    buy(customer, now) {
      return true;
    },
  };
}
`,
      review: [
        must("keeps", tr("What is kept is not free, and nobody gets what is not there", "Saqlab turilgani boʻsh emas, yoʻq narsani hech kim olmaydi", "Отложенное не свободно, и никто не получит того, чего нет"),
          tr("With one vase Lola got her reservation, and then so did Jasur. The second answer has to be false.", "Bitta vaza bor: Lola uni band qildi, keyin Jasur ham. Ikkinchi javob false boʻlishi kerak.", "Ваза одна: Лола её отложила, а потом и Жасур. Второй ответ должен быть false."),
          steps('const s = createStock(1); return [s.available(0), s.reserve("Lola", 0), s.available(0), s.reserve("Jasur", 0)];', [1, true, 0, false])),
        must("ends", tr("After 15 minutes the piece is free again", "15 daqiqadan keyin dona yana boʻsh", "Через 15 минут штука снова свободна"),
          tr("Lola went to lunch. After sixteen minutes Jasur still cannot have the vase.", "Lola tushlikka ketdi. Oʻn olti daqiqadan keyin ham Jasur vazani ololmayapti.", "Лола ушла обедать. Через шестнадцать минут Жасур всё ещё не может взять вазу."),
          steps(`const s = createStock(1); s.reserve("Lola", 0); return [s.available(${14 * MINUTE}), s.available(${16 * MINUTE}), s.reserve("Jasur", ${16 * MINUTE})];`, [0, 1, true])),
        must("sold", tr("What is bought stays sold", "Sotib olingani sotilgan boʻlib qoladi", "Купленное остаётся проданным"),
          tr("Lola bought the vase. An hour later it is offered again.", "Lola vazani sotib oldi. Bir soatdan keyin u yana sotuvda turibdi.", "Лола купила вазу. Через час она снова в продаже."),
          steps(`const s = createStock(2); s.reserve("Lola", 0); return [s.buy("Lola", ${MINUTE}), s.available(${60 * MINUTE}), s.buy("Jasur", ${MINUTE})];`, [true, 1, false])),
      ],
      qa: [
        must("again", tr("The same customer opens the page twice", "Bitta mijoz sahifani ikki marta ochdi", "Один клиент открывает страницу дважды"),
          tr("Steps: two vases; Lola reserves, and after ten minutes again.\nExpected: one vase is kept for her, now until minute 25; one stays free.\nSeen: she blocks both, or her time was not renewed.", "Qadamlar: ikkita vaza; Lola band qildi, oʻn daqiqadan keyin yana.\nKutilgan: unga bitta vaza, endi 25-daqiqagacha saqlanadi; bittasi boʻsh.\nKoʻrilgan: ikkalasini ham band qilgan yoki vaqti uzaymagan.", "Шаги: две вазы; Лола откладывает и через десять минут снова.\nОжидалось: для неё отложена одна ваза, теперь до 25-й минуты; одна свободна.\nПолучено: заняты обе или срок не продлился."),
          steps(`const s = createStock(2); s.reserve("Lola", 0); return [s.reserve("Lola", ${10 * MINUTE}), s.available(${10 * MINUTE}), s.available(${20 * MINUTE}), s.available(${26 * MINUTE})];`, [true, 1, 1, 2])),
        must("to-the-second", tr("Exactly fifteen minutes", "Roppa-rosa oʻn besh daqiqa", "Ровно пятнадцать минут"),
          tr("Steps: Lola reserves at 0 and buys at minute 15.\nExpected: false, the time is over; for Jasur the vase is free in the same moment.\nSeen: for one moment it belongs to both or to nobody.", "Qadamlar: Lola 0 da band qildi, 15-daqiqada sotib olmoqchi.\nKutilgan: false, vaqt tugadi; oʻsha lahzada vaza Jasur uchun boʻsh.\nKoʻrilgan: bir lahza u ikkalasiniki yoki hech kimniki.", "Шаги: Лола откладывает в 0 и покупает на 15-й минуте.\nОжидалось: false, время вышло; для Жасура ваза в тот же миг свободна.\nПолучено: на миг она принадлежит обоим или никому."),
          steps(`const s = createStock(1); s.reserve("Lola", 0); return [s.buy("Lola", ${15 * MINUTE}), s.available(${15 * MINUTE}), s.reserve("Jasur", ${15 * MINUTE})];`, [false, 1, true])),
      ],
    }],
    hints: [
      tr("Do not count down. What would you have to remember, so that you can answer “how many are free?” for any moment?", "Sanab kamaytirmang. Istalgan lahza uchun “nechta boʻsh?” degan savolga javob berish uchun nimani eslab qolish kerak?", "Не уменьшайте счётчик. Что нужно помнить, чтобы для любого момента ответить «сколько свободно?»"),
      tr("Remember for each customer until when. Before each answer, throw away what is over. All three functions begin with the same step.", "Har bir mijoz uchun qachongacha ekanini eslab qoling. Har javobdan oldin muddati oʻtganini tashlab yuboring. Uchala funksiya bir xil qadamdan boshlanadi.", "Запомните для каждого клиента, до какого времени. Перед каждым ответом выбрасывайте истёкшее. Все три функции начинаются с одного шага."),
      tr("A Map with the customer as its key cannot hold the same person twice. That already solves one of the odd cases.", "Kaliti mijoz boʻlgan Map’da bitta odam ikki marta turolmaydi. Bu gʻalati holatlardan birini oʻzi hal qiladi.", "В Map с клиентом в качестве ключа один человек не может стоять дважды. Один необычный случай этим уже решён."),
    ],
  },
  {
    code: "karvonsoy-latest-answer", level: "MIDDLE", roles: SHOP, difficulty: 3, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("The slow answer that comes last", "Oxirida kelgan sekin javob", "Медленный ответ, пришедший последним"),
    why: tr("Whoever types “vaza” quickly sometimes sees the results for “va”: the first request was slow and overtook nobody, it simply came last and was drawn over the right list.", "“vaza”ni tez yozgan odam baʼzan “va” natijalarini koʻradi: birinchi soʻrov sekin edi, eng oxirida keldi va toʻgʻri roʻyxat ustiga chizildi.", "Кто быстро набирает «vaza», иногда видит результаты для «va»: первый запрос был медленным, пришёл последним и лёг поверх верного списка."),
    files: [{
      file: "shop/latest.js", environment: "JS",
      about: tr(
        "createSearch(load, show, fail) gives a function search(query). It calls load(query), which gives a promise. When the answer of the newest search arrives, show(result) is called; when the newest one fails, fail() is called. Answers and faults of older searches are passed over in silence.",
        "createSearch(load, show, fail) search(query) funksiyasini qaytaradi. U promise beradigan load(query)ni chaqiradi. Eng yangi qidiruv javobi kelganda show(result), eng yangisi xato bersa fail() chaqiriladi. Eski qidiruvlarning javobi va xatosi jimgina oʻtkazib yuboriladi.",
        "createSearch(load, show, fail) возвращает функцию search(query). Она вызывает load(query), который даёт промис. Когда приходит ответ самого нового поиска, вызывается show(result); если самый новый завершился ошибкой, вызывается fail(). Ответы и ошибки прежних поисков молча пропускаются.",
      ),
      starter: `function createSearch(load, show, fail) {
  return async function search(query) {
    show(await load(query));
  };
}
`,
      review: [
        must("shows", tr("The answer of a search is shown", "Qidiruv javobi koʻrsatiladi", "Ответ поиска показывается"),
          tr("One search, one answer: show was not called with it.", "Bitta qidiruv, bitta javob: show u bilan chaqirilmadi.", "Один поиск, один ответ: show с ним не вызван."),
          steps(`${SEARCH} search("vaza"); waiting.vaza.resolve(["Vaza"]); await t.tick(); return seen;`, [["Vaza"]])),
        must("newest", tr("A late answer of an older search is not shown", "Eski qidiruvning kech javobi koʻrsatilmaydi", "Опоздавший ответ прежнего поиска не показывается"),
          tr("I searched “va”, then “vaza”, and answered the second first. At the end the results of “va” were on the page.", "“va”, keyin “vaza”ni qidirdim va ikkinchisiga birinchi boʻlib javob berdim. Oxirida sahifada “va” natijalari turardi.", "Поиск «va», затем «vaza», и второй ответ пришёл первым. В конце на странице были результаты для «va»."),
          steps(`${SEARCH} search("va"); search("vaza"); waiting.vaza.resolve(["Vaza"]); await t.tick(); waiting.va.resolve(["Vagon"]); await t.tick(); return seen;`, [["Vaza"]])),
        must("fails", tr("When the newest search fails, fail is called", "Eng yangi qidiruv xato bersa, fail chaqiriladi", "Если новый поиск завершился ошибкой, вызывается fail"),
          tr("The network was gone and the page said nothing at all.", "Tarmoq yoʻq edi, sahifa esa hech narsa demadi.", "Сети не было, а страница ничего не сказала."),
          steps(`${SEARCH} search("vaza"); waiting.vaza.reject(new Error("no network")); await t.tick(); return seen;`, ["failed"])),
      ],
      qa: [
        must("old-fault", tr("An older search fails after a newer one", "Yangisidan keyin eski qidiruv xato berdi", "Прежний поиск падает после нового"),
          tr("Steps: search “va”, then “vaza”; “vaza” is answered, then “va” fails.\nExpected: the results stay.\nSeen: an error message above results that are right.", "Qadamlar: “va”, keyin “vaza”; “vaza”ga javob keldi, soʻng “va” xato berdi.\nKutilgan: natijalar joyida.\nKoʻrilgan: toʻgʻri natijalar ustida xato xabari.", "Шаги: поиск «va», затем «vaza»; «vaza» отвечен, потом «va» падает.\nОжидалось: результаты остаются.\nПолучено: сообщение об ошибке над верными результатами."),
          steps(`${SEARCH} search("va"); search("vaza"); waiting.vaza.resolve(["Vaza"]); await t.tick(); waiting.va.reject(new Error("no network")); await t.tick(); return seen;`, [["Vaza"]])),
        must("two-fields", tr("Two search fields on one page", "Bitta sahifada ikkita qidiruv maydoni", "Два поля поиска на странице"),
          tr("Steps: two searches are created; the first asks, then the second.\nExpected: both get their answer.\nSeen: the second field silences the first.", "Qadamlar: ikkita qidiruv yaratildi; avval birinchisi, keyin ikkinchisi soʻradi.\nKutilgan: ikkalasi ham javobini oladi.\nKoʻrilgan: ikkinchi maydon birinchisini jim qilib qoʻydi.", "Шаги: созданы два поиска; спрашивает первый, затем второй.\nОжидалось: оба получают ответ.\nПолучено: второе поле заглушает первое."),
          steps('const seen = []; const open = []; const make = (name) => createSearch(() => new Promise((resolve) => open.push(resolve)), (r) => seen.push(name + r), () => {}); const a = make("a"); const b = make("b"); a("x"); b("y"); open[0](1); open[1](2); await t.tick(); return seen;', ["a1", "b2"])),
      ],
    }],
    hints: [
      tr("How can an answer know, when it arrives, whether anybody still wants it?", "Javob kelgan paytda uni hali kimdir kutayotganini qayerdan biladi?", "Откуда ответ в момент прихода знает, ждёт ли его ещё кто-нибудь?"),
      tr("Give each search a number when it starts, and remember the newest one. Compare after the waiting, not before.", "Har bir qidiruvga boshlanishida raqam bering va eng yangisini eslab qoling. Kutishdan oldin emas, keyin solishtiring.", "Дайте каждому поиску номер при старте и помните самый новый. Сравнивайте после ожидания, а не до него."),
      tr("There are two places after the waiting: where the answer came, and where the fault came. Where does the variable have to stand, so that two fields do not share it?", "Kutishdan keyin ikki joy bor: javob kelgan va xato kelgan joy. Ikki maydon oʻzgaruvchini boʻlishmasligi uchun u qayerda turishi kerak?", "После ожидания есть два места: куда пришёл ответ и куда пришла ошибка. Где должна стоять переменная, чтобы два поля её не делили?"),
    ],
  },
  {
    code: "karvonsoy-price-cache", level: "MIDDLE", roles: SHOP, difficulty: 3, skills: ["javascript", "data-structures"], needs: ["karvonsoy-latest-answer"],
    title: tr("Forty requests for one price list", "Bitta narxlar roʻyxatiga qirqta soʻrov", "Сорок запросов за одним прайсом"),
    why: tr("Each card on the page asks for the price list by itself. The server of the workshops answers forty times the same, and on Saturday it stopped answering.", "Sahifadagi har bir karta narxlar roʻyxatini oʻzi soʻraydi. Ustaxonalar serveri bir xil javobni qirq marta beradi, shanba kuni esa javob bermay qoʻydi.", "Каждая карточка на странице сама запрашивает прайс. Сервер мастерских сорок раз отвечает одно и то же, а в субботу он перестал отвечать."),
    files: [{
      file: "shop/cache.js", environment: "JS",
      about: tr(
        "createCache(load, keep, now) gives a function get(key) that gives a promise. load(key) gives a promise with the value; now() tells the time in milliseconds. A value is used again for keep milliseconds after load was called for it. Whoever asks while it is still loading waits for the same load.",
        "createCache(load, keep, now) promise qaytaradigan get(key) funksiyasini beradi. load(key) qiymatli promise beradi; now() vaqtni millisekundda aytadi. Qiymat load chaqirilgan paytdan boshlab keep millisekund davomida qayta ishlatiladi. Hali yuklanayotganda soʻragan ham oʻsha yuklashni kutadi.",
        "createCache(load, keep, now) возвращает функцию get(key), которая даёт промис. load(key) даёт промис со значением; now() сообщает время в миллисекундах. Значение используется повторно keep миллисекунд с момента вызова load. Кто спросил, пока оно грузится, ждёт ту же загрузку.",
      ),
      starter: `function createCache(load, keep, now) {
  return function get(key) {
    return load(key);
  };
}
`,
      review: [
        must("once", tr("A second question within the time is answered from memory", "Muddat ichidagi ikkinchi savolga xotiradan javob beriladi", "На второй вопрос в пределах срока ответ идёт из памяти"),
          tr("I asked twice within the time, and load ran twice.", "Muddat ichida ikki marta soʻradim, load ham ikki marta ishladi.", "Два вопроса в пределах срока, и load сработал дважды."),
          steps(`${LOADS} const a = await cache("p"); time = 500; const b = await cache("p"); return [a, b, loads];`, ["p1", "p1", 1])),
        must("over", tr("When the time is over, it is loaded anew", "Muddat tugagach, qaytadan yuklanadi", "Когда срок вышел, загружается заново"),
          tr("After the time I still got the old price.", "Muddat tugagandan keyin ham eski narxni oldim.", "После срока всё ещё приходит старая цена."),
          steps(`${LOADS} await cache("p"); time = 1000; return [await cache("p"), loads];`, ["p2", 2])),
        must("keys", tr("Each key has its own value", "Har bir kalitning oʻz qiymati bor", "У каждого ключа своё значение"),
          tr("I asked for “vases” and got the bowls.", "“vases”ni soʻradim, piyolalar keldi.", "Запрошены «vases», а пришли пиалы."),
          steps(`${LOADS} return [await cache("bowls"), await cache("vases"), await cache("bowls")];`, ["bowls1", "vases2", "bowls1"])),
      ],
      qa: [
        must("same-moment", tr("Forty cards ask in the same moment", "Qirqta karta bir lahzada soʻraydi", "Сорок карточек спрашивают одновременно"),
          tr("Steps: three questions before the first answer is there.\nExpected: one load, three equal answers.\nSeen: three loads. This is just what happened on Saturday.", "Qadamlar: birinchi javob kelmasdan uchta savol.\nKutilgan: bitta yuklash, uchta bir xil javob.\nKoʻrilgan: uchta yuklash. Shanba kuni ham aynan shunday boʻlgan.", "Шаги: три вопроса до прихода первого ответа.\nОжидалось: одна загрузка, три одинаковых ответа.\nПолучено: три загрузки. Именно это и было в субботу."),
          steps(`${LOADS} const all = await Promise.all([cache("p"), cache("p"), cache("p")]); return [all, loads];`, [["p1", "p1", "p1"], 1])),
        must("fault", tr("The server was away for one moment", "Server bir lahza ishlamadi", "Сервер на миг пропал"),
          tr("Steps: the first load fails; the server is back; ask again within the time.\nExpected: a new load and the price.\nSeen: the fault was kept and is given again until the time is over.", "Qadamlar: birinchi yuklash xato berdi; server qaytdi; muddat ichida yana soʻrash.\nKutilgan: yangi yuklash va narx.\nKoʻrilgan: xato saqlanib qolgan va muddat tugaguncha qaytariladi.", "Шаги: первая загрузка падает; сервер вернулся; снова вопрос в пределах срока.\nОжидалось: новая загрузка и цена.\nПолучено: ошибка сохранилась и возвращается до конца срока."),
          steps(`${LOADS} broken = true; let fault = false; try { await cache("p"); } catch { fault = true; } broken = false; return [fault, await cache("p"), loads];`, [true, "p2", 2])),
      ],
    }],
    hints: [
      tr("What do you put into the memory: the price, or something that exists already before the price is there?", "Xotiraga nimani qoʻyasiz: narxnimi yoki narx kelmasdan oldin ham bor narsanimi?", "Что вы кладёте в память: цену или то, что существует ещё до прихода цены?"),
      tr("A promise can be waited for by many, and also after it is done. Keep the promise together with the time.", "Bitta promise’ni koʻpchilik kutishi mumkin, u bajarilgandan keyin ham. Promise’ni vaqti bilan birga saqlang.", "Один промис могут ждать многие, в том числе когда он уже выполнен. Храните промис вместе со временем."),
      tr("When the load fails, the entry has to go. Take care that you remove only your own entry, and that the caller still learns of the fault.", "Yuklash xato bersa, yozuv olib tashlanishi kerak. Faqat oʻz yozuvingizni olib tashlang va chaqirgan xatoni baribir bilsin.", "Если загрузка упала, запись нужно убрать. Следите, чтобы убиралась только своя запись, а вызвавший всё же узнал об ошибке."),
    ],
  },
  {
    code: "karvonsoy-import", level: "MIDDLE", roles: SHOP, difficulty: 3, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("Three hundred goods in one file", "Bitta faylda uch yuzta mahsulot", "Триста товаров в одном файле"),
    why: tr("A workshop sent its whole stock as a table. The import stops at the first bad line, says “error” and leaves the person to search three hundred lines.", "Ustaxona butun omborini jadval qilib yubordi. Import birinchi xato qatorda toʻxtaydi, “error” deydi va odamni uch yuz qator ichidan qidirishga qoldiradi.", "Мастерская прислала весь склад таблицей. Импорт останавливается на первой плохой строке, пишет «error» и оставляет человека искать среди трёхсот строк."),
    files: [{
      file: "shop/import.js", environment: "JS",
      about: tr(
        "importGoods(text) reads lines “name;price;stock” and gives { goods, errors }. goods holds { name, price, stock } of the good lines, with numbers. errors holds { line, field } of the bad ones: line counted from 1 as in the file, field the first bad one of \"name\", \"price\", \"stock\". A name must not be empty or stand there twice (the second is bad); price is a whole number from 1, stock a whole number from 0. Spaces around the parts do not count.",
        "importGoods(text) “name;price;stock” qatorlarini oʻqib, { goods, errors } qaytaradi. goods yaxshi qatorlarning { name, price, stock }i, sonlari bilan. errors yomonlarining { line, field }i: line fayldagidek 1 dan sanaladi, field esa \"name\", \"price\", \"stock\" ichidan birinchi xatosi. Nom boʻsh boʻlmasligi va ikki marta kelmasligi kerak (ikkinchisi xato); price 1 dan butun son, stock 0 dan butun son. Qismlar atrofidagi boʻshliqlar hisobga olinmaydi.",
        "importGoods(text) читает строки «name;price;stock» и возвращает { goods, errors }. В goods лежат { name, price, stock } хороших строк, с числами. В errors лежат { line, field } плохих: line считается от 1, как в файле, field это первая ошибка из \"name\", \"price\", \"stock\". Имя не должно быть пустым или повторяться (плохим считается второе); price целое от 1, stock целое от 0. Пробелы вокруг частей не важны.",
      ),
      starter: `function importGoods(text) {
  const goods = text.split("\\n").map((line) => {
    const [name, price, stock] = line.split(";");
    if (!name || !price || !stock) throw new Error("error");
    return { name, price: Number(price), stock: Number(stock) };
  });
  return { goods, errors: [] };
}
`,
      review: [
        must("good", tr("Good lines become goods with numbers", "Yaxshi qatorlar sonli mahsulotga aylanadi", "Хорошие строки становятся товарами с числами"),
          tr("Two good lines should give two goods, the second one with stock 0.", "Ikkita yaxshi qator ikkita mahsulot berishi kerak, ikkinchisi stock 0 bilan.", "Две хорошие строки должны дать два товара, второй со stock 0."),
          gives('importGoods("Vaza;240000;2\\nPiyola; 12000 ;0")', { goods: [{ name: "Vaza", price: 240000, stock: 2 }, { name: "Piyola", price: 12000, stock: 0 }], errors: [] })),
        must("bad", tr("Each bad line is named with its first bad field, and the rest is still read", "Har bir yomon qator birinchi xato maydoni bilan aytiladi, qolgani baribir oʻqiladi", "Каждая плохая строка названа с первым плохим полем, остальное всё равно читается"),
          tr("Lines 1 to 3 are bad in three different ways and line 4 is good. I expect three errors with line and field, and one good.", "1–3-qatorlar uch xil xato, 4-qator yaxshi. line va field bilan uchta xato va bitta mahsulot kutaman.", "Строки 1–3 плохи по-разному, строка 4 хорошая. Нужны три ошибки с line и field и один товар."),
          gives('importGoods(";100;1\\nVaza;0;1\\nLagan;100;-1\\nPiyola;100;1")', { goods: [{ name: "Piyola", price: 100, stock: 1 }], errors: [{ line: 1, field: "name" }, { line: 2, field: "price" }, { line: 3, field: "stock" }] })),
        must("twice", tr("The second of two equal names is an error", "Ikki bir xil nomning ikkinchisi xato", "Второе из двух одинаковых имён это ошибка"),
          tr("“Vaza” stands in lines 1 and 2, and both were taken in.", "“Vaza” 1- va 2-qatorda bor, ikkalasi ham olingan.", "«Vaza» стоит в строках 1 и 2, и приняты обе."),
          gives('importGoods("Vaza;100;1\\nVaza;200;1")', { goods: [{ name: "Vaza", price: 100, stock: 1 }], errors: [{ line: 2, field: "name" }] })),
      ],
      qa: [
        must("empty-lines", tr("A file from Windows with empty lines", "Boʻsh qatorli Windows fayli", "Файл из Windows с пустыми строками"),
          tr("Steps: lines end with \\r\\n, line 2 is empty, line 3 has no price, and the file ends with a line break.\nExpected: empty lines are skipped but counted; the error is in line 3.\nSeen: errors for empty lines, or a line number the person does not find.", "Qadamlar: qatorlar \\r\\n bilan tugaydi, 2-qator boʻsh, 3-qatorda narx yoʻq, fayl oxirida qator uzilishi bor.\nKutilgan: boʻsh qatorlar oʻtkazib yuboriladi, lekin sanaladi; xato 3-qatorda.\nKoʻrilgan: boʻsh qatorlar uchun xato yoki odam topolmaydigan qator raqami.", "Шаги: строки оканчиваются на \\r\\n, строка 2 пуста, в строке 3 нет цены, в конце файла перенос строки.\nОжидалось: пустые строки пропущены, но посчитаны; ошибка в строке 3.\nПолучено: ошибки за пустые строки или номер, по которому ничего не найти."),
          gives('importGoods("Vaza;100;1\\r\\n\\r\\nLagan;;1\\r\\n")', { goods: [{ name: "Vaza", price: 100, stock: 1 }], errors: [{ line: 3, field: "price" }] })),
        must("odd-numbers", tr("Numbers as people type them", "Odamlar yozadigan sonlar", "Числа, как их пишут люди"),
          tr("Steps: a price of 12.5, a price of 1e3, and a line without a stock.\nExpected: three errors: price, price, stock.\nSeen: half a soʻm, “1e3” read as a thousand, or an empty stock taken for 0.", "Qadamlar: narx 12.5, narx 1e3 va qoldiqsiz qator.\nKutilgan: uchta xato: price, price, stock.\nKoʻrilgan: yarim soʻm, ming deb oʻqilgan “1e3” yoki 0 deb olingan boʻsh qoldiq.", "Шаги: цена 12.5, цена 1e3 и строка без остатка.\nОжидалось: три ошибки: price, price, stock.\nПолучено: полсума, «1e3» прочитано как тысяча или пустой остаток принят за 0."),
          gives('importGoods("A;12.5;1\\nB;1e3;1\\nC;100;").errors', [{ line: 1, field: "price" }, { line: 2, field: "price" }, { line: 3, field: "stock" }])),
      ],
    }],
    hints: [
      tr("Which questions do you ask about one line, and in which order? The first “no” already names the field.", "Bitta qator haqida qaysi savollarni va qaysi tartibda berasiz? Birinchi “yoʻq” maydonni aytib beradi.", "Какие вопросы вы задаёте об одной строке и в каком порядке? Первое «нет» уже называет поле."),
      tr("Number the lines before you skip any. And ask what a whole number looks like as text before you turn it into a number.", "Qatorlarni oʻtkazib yuborishdan oldin raqamlang. Songa aylantirishdan oldin esa butun son matn sifatida qanday koʻrinishini soʻrang.", "Пронумеруйте строки до того, как пропускать. И спросите, как выглядит целое число в виде текста, прежде чем превращать его в число."),
      tr("Number(\"\") is 0 and Number(\"1e3\") is 1000. A pattern of digits only says no to both.", "Number(\"\") 0 ga, Number(\"1e3\") 1000 ga teng. Faqat raqamlardan iborat andoza ikkalasiga ham “yoʻq” deydi.", "Number(\"\") это 0, а Number(\"1e3\") это 1000. Шаблон из одних цифр отвечает «нет» обоим."),
    ],
  },
];
