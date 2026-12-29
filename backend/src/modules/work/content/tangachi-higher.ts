import { gives, must, steps, tr, type Ticket } from "./types.js";

const ALL = ["BACKEND", "FRONTEND", "FULLSTACK"] as const;
/** 12:00 in Tashkent. */
const NOON = "2026-12-29T07:00:00.000Z";
const ACCOUNTS = 'const accounts = { non: 1000, choyxona: 200 }; const ledger = []; const move = (more) => transfer(accounts, ledger, { key: "k1", from: "non", to: "choyxona", amount: 300, ...more });';
/** A bank that answers as it is told, and a clock that only writes down how long somebody wanted to wait. */
const BANK = "const sent = []; const waits = []; const plan = []; const send = async (payment, key) => { sent.push(key); const next = plan.shift(); if (next === undefined) return { ok: true }; const error = new Error(\"bank\"); if (next) error.status = next; throw error; }; const wait = async (ms) => { waits.push(ms); };";

/** Tickets of Tangachi from Junior+ on. */
export const TANGACHI_HIGHER: readonly Ticket[] = [
  {
    code: "tangachi-split", level: "JUNIOR_PLUS", roles: ALL, difficulty: 2, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("Who gets the last tiyin?", "Oxirgi tiyin kimga?", "Кому достанется последний тийин?"),
    why: tr("Three partners share one shop. A third of 100 000 tiyin each leaves one over, and at the end of the year the ledger was short of 365.", "Bitta doʻkonni uch sherik boʻlishadi. 100 000 tiyinning uchdan biri bittani ortiqcha qoldiradi, yil oxirida esa ledger’da 365 tiyin yetishmadi.", "Три партнёра делят один магазин. Треть от 100 000 тийинов каждому оставляет один лишний, и к концу года в ledger не хватало 365."),
    files: [{
      file: "payouts/split.js", environment: "JS",
      about: tr(
        "split(amount, shares) divides a whole number of tiyin by the shares, for example [2, 1, 1]. It gives a list of whole numbers in the same order, and their sum is exactly amount. Everybody first gets their part rounded down; what is left goes out one tiyin each, from the front, to those whose share is above zero.",
        "split(amount, shares) butun sondagi tiyinlarni ulushlarga boʻladi, masalan [2, 1, 1]. Oʻsha tartibda butun sonlar roʻyxatini qaytaradi, ularning yigʻindisi aynan amount. Avval har kim pastga yaxlitlangan qismini oladi; qolgani boshidan boshlab, ulushi noldan katta boʻlganlarga bittadan tarqatiladi.",
        "split(amount, shares) делит целое число тийинов по долям, например [2, 1, 1]. Возвращает список целых чисел в том же порядке, и их сумма ровно amount. Сначала каждый получает свою часть, округлённую вниз; остаток раздаётся по одному тийину с начала тем, у кого доля больше нуля.",
      ),
      starter: `function split(amount, shares) {
  return shares.map(() => Math.round(amount / shares.length));
}
`,
      review: [
        must("shares", tr("The parts follow the shares", "Qismlar ulushlarga mos", "Части соответствуют долям"),
          tr("With the shares 2, 1, 1 the first partner owns half of 1 000.", "2, 1, 1 ulushda birinchi sherik 1 000 ning yarmiga ega.", "При долях 2, 1, 1 первому партнёру принадлежит половина от 1 000."),
          gives("split(1000, [2, 1, 1])", [500, 250, 250])),
        must("rest", tr("What is left over goes out from the front, and the sum is right", "Ortgani boshidan tarqatiladi va yigʻindi toʻgʻri", "Остаток раздаётся с начала, и сумма верна"),
          tr("1 000 in three equal shares: 333 three times is only 999. One tiyin is missing.", "1 000 uchta teng ulushga: uch marta 333 faqat 999. Bitta tiyin yetishmayapti.", "1 000 на три равные доли: трижды 333 это только 999. Одного тийина не хватает."),
          gives("split(1000, [1, 1, 1])", [334, 333, 333]), gives("split(11, [1, 1, 1])", [4, 4, 3])),
      ],
      qa: [
        must("nobody", tr("A partner without a share stands in front", "Ulushsiz sherik birinchi turibdi", "Партнёр без доли стоит первым"),
          tr("Steps: 1 001 tiyin, shares 0, 1, 1.\nExpected: 0, 501, 500.\nSeen: the one without a share got a tiyin.", "Qadamlar: 1 001 tiyin, ulushlar 0, 1, 1.\nKutilgan: 0, 501, 500.\nKoʻrilgan: ulushsiz sherik bir tiyin oldi.", "Шаги: 1 001 тийин, доли 0, 1, 1.\nОжидалось: 0, 501, 500.\nПолучено: партнёр без доли получил тийин."),
          gives("split(1001, [0, 1, 1])", [0, 501, 500])),
        must("large", tr("A large amount with odd shares", "Notekis ulushli katta summa", "Большая сумма с неровными долями"),
          tr("Steps: 9 000 000 000 000 001 tiyin, shares 5 and 6.\nExpected: 4 090 909 090 909 092 and 4 909 090 909 090 909, to the last tiyin.\nSeen: one of them is wrong at the end; the product was larger than numbers can hold exactly.", "Qadamlar: 9 000 000 000 000 001 tiyin, ulushlar 5 va 6.\nKutilgan: 4 090 909 090 909 092 va 4 909 090 909 090 909, oxirgi tiyingacha.\nKoʻrilgan: birining oxiri notoʻgʻri; koʻpaytma aniq saqlanadigan sondan katta boʻlib ketgan.", "Шаги: 9 000 000 000 000 001 тийин, доли 5 и 6.\nОжидалось: 4 090 909 090 909 092 и 4 909 090 909 090 909, до последнего тийина.\nПолучено: у одного неверный конец; произведение больше, чем число хранит точно."),
          gives("split(9000000000000001, [5, 6])", [4090909090909092, 4909090909090909])),
      ],
    }],
    hints: [
      tr("Which number do you know for certain after the first round, and which question is left for the second?", "Birinchi aylanadan keyin qaysi sonni aniq bilasiz va ikkinchisiga qaysi savol qoladi?", "Какое число вы точно знаете после первого круга, и какой вопрос остаётся на второй?"),
      tr("First round down for all, then subtract the sum from amount. That is how many tiyin still have to be given out.", "Avval hammaga pastga yaxlitlang, keyin yigʻindini amount’dan ayiring. Yana shuncha tiyin tarqatilishi kerak.", "Сначала округлите всем вниз, затем вычтите сумму из amount. Столько тийинов ещё нужно раздать."),
      tr("Numbers are exact up to Number.MAX_SAFE_INTEGER, and amount × share can be larger. BigInt has no such end, and its division rounds down by itself.", "Sonlar Number.MAX_SAFE_INTEGER gacha aniq, amount × ulush esa undan katta boʻlishi mumkin. BigInt’da bunday chegara yoʻq va uning boʻlishi oʻzi pastga yaxlitlaydi.", "Числа точны до Number.MAX_SAFE_INTEGER, а amount × доля может быть больше. У BigInt такого предела нет, и его деление само округляет вниз."),
    ],
  },
  {
    code: "tangachi-statement", level: "JUNIOR_PLUS", roles: ALL, difficulty: 2, skills: ["javascript", "data-structures"], needs: [],
    title: tr("The balance after every line", "Har qatordan keyingi qoldiq", "Остаток после каждой строки"),
    why: tr("A shop asks: “When did we fall below zero?” The statement shows only the lines, in the order in which they reached us, and the owner sits there with a calculator.", "Doʻkon soʻraydi: “Qachon noldan pastga tushdik?” Koʻchirmada faqat qatorlar bor, bizga yetib kelgan tartibda, egasi esa kalkulyator bilan oʻtiribdi.", "Магазин спрашивает: «Когда мы ушли в минус?» В выписке только строки в том порядке, в каком они до нас дошли, и владелец сидит с калькулятором."),
    files: [{
      file: "ledger/statement.js", environment: "JS",
      about: tr(
        "statement(opening, lines) takes the balance before the first line and lines { id, at, amount }. It gives { lines, closing, lowest }: new lines { id, at, amount, balance } sorted by at, the earliest first, each with the balance after it; the balance at the end; and the lowest balance of the whole time, the opening one included. at is a time like 2026-12-29T14:05:00.000Z; lines with the same time are sorted by id.",
        "statement(opening, lines) birinchi qatorgacha boʻlgan qoldiq va { id, at, amount } qatorlarini oladi. { lines, closing, lowest } qaytaradi: at boʻyicha, eng ertasi birinchi saralangan yangi { id, at, amount, balance } qatorlari, har birida oʻzidan keyingi qoldiq; oxirgi qoldiq; va butun davrdagi eng past qoldiq, boshlangʻichi ham hisobga olinadi. at 2026-12-29T14:05:00.000Z kabi vaqt; vaqti bir xil qatorlar id boʻyicha saralanadi.",
        "statement(opening, lines) принимает остаток до первой строки и строки { id, at, amount }. Возвращает { lines, closing, lowest }: новые строки { id, at, amount, balance }, отсортированные по at, сначала самые ранние, каждая с остатком после неё; остаток в конце; и самый низкий остаток за всё время, включая начальный. at это время вида 2026-12-29T14:05:00.000Z; строки с одинаковым временем сортируются по id.",
      ),
      starter: `function statement(opening, lines) {
  const closing = lines.reduce((sum, line) => sum + line.amount, 0);
  return { lines, closing, lowest: closing };
}
`,
      review: [
        must("running", tr("Each line carries the balance after it", "Har bir qatorda oʻzidan keyingi qoldiq bor", "В каждой строке остаток после неё"),
          tr("Opening 100, then +50 and −30. I expect 150 and 120 in the lines.", "Boshida 100, keyin +50 va −30. Qatorlarda 150 va 120 boʻlishi kerak.", "В начале 100, затем +50 и −30. В строках должны быть 150 и 120."),
          gives('statement(100, [{ id: 1, at: "2026-12-01T08:00:00.000Z", amount: 50 }, { id: 2, at: "2026-12-02T08:00:00.000Z", amount: -30 }]).lines.map((l) => l.balance)', [150, 120])),
        must("order", tr("The lines are sorted by time", "Qatorlar vaqt boʻyicha saralangan", "Строки отсортированы по времени"),
          tr("The line of the 2nd reached us before that of the 1st, and it stands first.", "2-sana qatori 1-sananikidan oldin yetib kelgan va birinchi turibdi.", "Строка за 2-е дошла раньше строки за 1-е и стоит первой."),
          gives('statement(0, [{ id: 1, at: "2026-12-02T08:00:00.000Z", amount: 50 }, { id: 2, at: "2026-12-01T08:00:00.000Z", amount: 20 }]).lines.map((l) => [l.id, l.balance])', [[2, 20], [1, 70]])),
        must("ends", tr("closing and lowest are right", "closing va lowest toʻgʻri", "closing и lowest верны"),
          tr("100, then −150, then +200. At the end 150, at the lowest −50.", "100, keyin −150, keyin +200. Oxirida 150, eng pasti −50.", "100, затем −150, затем +200. В конце 150, ниже всего −50."),
          steps('const { closing, lowest } = statement(100, [{ id: 1, at: "2026-12-01T08:00:00.000Z", amount: -150 }, { id: 2, at: "2026-12-02T08:00:00.000Z", amount: 200 }]); return [closing, lowest];', [150, -50])),
      ],
      qa: [
        must("quiet", tr("Nothing happened, or money only came in", "Hech narsa boʻlmadi yoki faqat pul tushdi", "Ничего не было или деньги только приходили"),
          tr("Steps: a statement without lines, opening 500; then opening 500 and +100.\nExpected: closing 500 and 600, lowest 500 both times.\nSeen: 600 as the lowest, or Infinity.", "Qadamlar: qatorsiz koʻchirma, boshida 500; keyin boshida 500 va +100.\nKutilgan: closing 500 va 600, lowest ikkalasida 500.\nKoʻrilgan: eng pasti 600 yoki Infinity.", "Шаги: выписка без строк, в начале 500; затем в начале 500 и +100.\nОжидалось: closing 500 и 600, lowest оба раза 500.\nПолучено: 600 как самый низкий или Infinity."),
          steps('const a = statement(500, []); const b = statement(500, [{ id: 1, at: "2026-12-01T08:00:00.000Z", amount: 100 }]); return [a.closing, a.lowest, b.closing, b.lowest];', [500, 500, 600, 500])),
        must("same-time", tr("Two lines at the same moment", "Bir lahzadagi ikki qator", "Две строки в один момент"),
          tr("Steps: ids 10 and 9 with the same time.\nExpected: 9 before 10.\nSeen: the order in which they came, or 10 before 9 because they were compared as texts.", "Qadamlar: vaqti bir xil 10 va 9 id’lar.\nKutilgan: 9, keyin 10.\nKoʻrilgan: kelgan tartibi yoki matn sifatida solishtirilgani uchun 10 oldin.", "Шаги: id 10 и 9 с одинаковым временем.\nОжидалось: 9 перед 10.\nПолучено: порядок прихода или 10 перед 9, потому что сравнивали как текст."),
          gives('statement(0, [{ id: 10, at: "2026-12-01T08:00:00.000Z", amount: 1 }, { id: 9, at: "2026-12-01T08:00:00.000Z", amount: 2 }]).lines.map((l) => l.id)', [9, 10])),
        must("ledger-untouched", tr("The ledger itself", "Ledger’ning oʻzi", "Сам ledger"),
          tr("Steps: make a statement, then look at the lines that were given in.\nExpected: same order, no balance in them.\nSeen: the statement has written into the ledger.", "Qadamlar: koʻchirma olish, keyin berilgan qatorlarga qarash.\nKutilgan: tartib oʻsha, ularda balance yoʻq.\nKoʻrilgan: koʻchirma ledger’ga yozib qoʻygan.", "Шаги: сделать выписку, затем взглянуть на исходные строки.\nОжидалось: порядок прежний, balance в них нет.\nПолучено: выписка записала в ledger."),
          steps('const lines = [{ id: 1, at: "2026-12-02T08:00:00.000Z", amount: 5 }, { id: 2, at: "2026-12-01T08:00:00.000Z", amount: 6 }]; statement(0, lines); return lines;', [{ id: 1, at: "2026-12-02T08:00:00.000Z", amount: 5 }, { id: 2, at: "2026-12-01T08:00:00.000Z", amount: 6 }])),
      ],
    }],
    hints: [
      tr("Which of the three results can you only know after you have seen the order?", "Uch natijadan qaysi birini faqat tartibni koʻrgandan keyin bilish mumkin?", "Какой из трёх результатов можно узнать, только увидев порядок?"),
      tr("Sort a copy, then go through it once with a balance that you carry along. The lowest one can be kept on the same way.", "Nusxani saralang, keyin qoldiqni oʻzingiz bilan olib, bir marta oʻting. Eng pastini ham shu yoʻlda eslab borish mumkin.", "Отсортируйте копию и пройдите по ней один раз, неся остаток с собой. Самый низкий можно запомнить на том же пути."),
      tr("With which value does “lowest” begin, before any line has been seen? The statement without lines answers it.", "Hali birorta qator koʻrilmaganda “lowest” qaysi qiymatdan boshlanadi? Javob qatorsiz koʻchirmada.", "С какого значения начинается «lowest», пока не увидена ни одна строка? Ответ даёт выписка без строк."),
    ],
  },
  {
    code: "tangachi-limits", level: "JUNIOR_PLUS", roles: ALL, difficulty: 3, skills: ["javascript", "web-security-fundamentals"], needs: ["tangachi-statement"],
    title: tr("The stolen telephone", "Oʻgʻirlangan telefon", "Украденный телефон"),
    why: tr("Somebody lost a telephone, and within eight minutes forty payments went out. A limit would have stopped the sixth.", "Kimdir telefonini yoʻqotdi va sakkiz daqiqada qirqta toʻlov ketdi. Cheklov boʻlganda oltinchisi toʻxtardi.", "Кто-то потерял телефон, и за восемь минут ушло сорок платежей. Ограничение остановило бы шестой."),
    files: [{
      file: "payments/limits.js", environment: "JS",
      about: tr(
        "mayPay(history, payment) says whether a payment { amount, at } may go. history holds earlier payments { amount, at, ok }, in any order; those with ok: false never happened. It gives { ok: true } or { ok: false, reason }. reason \"often\": there were five payments already in the ten minutes before at. reason \"amount\": together with this one, more than 10 000 000 tiyin would go out on this day in Tashkent, which is five hours ahead of at. \"often\" is asked first.",
        "mayPay(history, payment) { amount, at } toʻlovi ketishi mumkinligini aytadi. history oldingi { amount, at, ok } toʻlovlar, tartibi har xil; ok: false boʻlganlari amalga oshmagan. { ok: true } yoki { ok: false, reason } qaytaradi. reason \"often\": at’dan oldingi oʻn daqiqada beshta toʻlov boʻlgan. reason \"amount\": shu toʻlov bilan birga Toshkent boʻyicha shu kunda 10 000 000 tiyindan koʻp chiqib ketadi, Toshkent at’dan besh soat oldinda. Avval \"often\" soʻraladi.",
        "mayPay(history, payment) говорит, можно ли пропустить платёж { amount, at }. В history прежние платежи { amount, at, ok } в любом порядке; те, у которых ok: false, не состоялись. Возвращает { ok: true } или { ok: false, reason }. reason \"often\": за десять минут до at уже было пять платежей. reason \"amount\": вместе с этим за день в Ташкенте, а он на пять часов впереди at, ушло бы больше 10 000 000 тийинов. Сначала проверяется \"often\".",
      ),
      starter: `function mayPay(history, payment) {
  const spent = history.reduce((sum, p) => sum + p.amount, 0);
  return spent + payment.amount > 10000000 ? { ok: false, reason: "amount" } : { ok: true };
}
`,
      review: [
        must("amount", tr("More than 10 000 000 on one day is refused, exactly as much is not", "Bir kunda 10 000 000 dan koʻpi rad etiladi, aynan shuncha boʻlsa yoʻq", "Больше 10 000 000 за день отклоняется, ровно столько проходит"),
          tr("After 9 000 000 this morning, 1 000 000 may still go and one tiyin more may not.", "Ertalabki 9 000 000 dan keyin yana 1 000 000 mumkin, bir tiyin ortigʻi mumkin emas.", "После 9 000 000 утром ещё 1 000 000 можно, а на тийин больше нельзя."),
          steps(`const h = [{ amount: 9000000, at: "2026-12-29T04:00:00.000Z", ok: true }]; return [mayPay(h, { amount: 1000000, at: "${NOON}" }), mayPay(h, { amount: 1000001, at: "${NOON}" })];`, [{ ok: true }, { ok: false, reason: "amount" }])),
        must("often", tr("The sixth payment within ten minutes is refused", "Oʻn daqiqa ichidagi oltinchi toʻlov rad etiladi", "Шестой платёж за десять минут отклоняется"),
          tr("Five small payments in five minutes, then a sixth: it went through.", "Besh daqiqada beshta kichik toʻlov, keyin oltinchisi: u oʻtib ketdi.", "Пять мелких платежей за пять минут, затем шестой: он прошёл."),
          steps(`const h = [1, 2, 3, 4, 5].map((m) => ({ amount: 100, at: "2026-12-29T06:5" + m + ":00.000Z", ok: true })); return [mayPay(h.slice(1), { amount: 100, at: "${NOON}" }), mayPay(h, { amount: 100, at: "${NOON}" })];`, [{ ok: true }, { ok: false, reason: "often" }])),
        must("other-day", tr("Yesterday's payments do not count for today", "Kechagi toʻlovlar bugunga hisoblanmaydi", "Вчерашние платежи не считаются сегодня"),
          tr("Yesterday at noon 9 000 000 went out, and today the shop cannot pay anything larger.", "Kecha tushda 9 000 000 chiqqan, bugun esa doʻkon kattaroq toʻlov qila olmayapti.", "Вчера в полдень ушло 9 000 000, и сегодня магазин не может заплатить крупную сумму."),
          steps(`return mayPay([{ amount: 9000000, at: "2026-12-28T07:00:00.000Z", ok: true }], { amount: 5000000, at: "${NOON}" });`, { ok: true })),
      ],
      qa: [
        must("refused-ones", tr("Refused payments in the history", "Tarixdagi rad etilgan toʻlovlar", "Отклонённые платежи в истории"),
          tr("Steps: five refused payments in the last minutes, one refused over 9 000 000.\nExpected: the next one may go; none of these happened.\nSeen: whoever is refused once stays refused.", "Qadamlar: oxirgi daqiqalarda beshta rad etilgan toʻlov, biri 9 000 000 lik.\nKutilgan: keyingisi oʻtadi, bularning hech biri amalga oshmagan.\nKoʻrilgan: bir marta rad etilgan doim rad etilaveradi.", "Шаги: пять отклонённых платежей за последние минуты, один на 9 000 000.\nОжидалось: следующий проходит, ни один из них не состоялся.\nПолучено: кого отклонили раз, того отклоняют всегда."),
          steps(`const h = [1, 2, 3, 4, 5].map((m) => ({ amount: 9000000, at: "2026-12-29T06:5" + m + ":00.000Z", ok: false })); return mayPay(h, { amount: 5000000, at: "${NOON}" });`, { ok: true })),
        must("night", tr("A payment after midnight in Tashkent", "Toshkentda yarim tundan keyingi toʻlov", "Платёж после полуночи в Ташкенте"),
          tr("Steps: 9 000 000 at 2026-12-28T18:00:00.000Z, then 5 000 000 at 2026-12-28T19:30:00.000Z.\nExpected: it may go; in Tashkent it is the 29th, half past midnight.\nSeen: refused, the day was read in London.", "Qadamlar: 2026-12-28T18:00:00.000Z da 9 000 000, keyin 2026-12-28T19:30:00.000Z da 5 000 000.\nKutilgan: oʻtadi; Toshkentda 29-sana, soat 00:30.\nKoʻrilgan: rad etildi, kun London boʻyicha oʻqilgan.", "Шаги: 9 000 000 в 2026-12-28T18:00:00.000Z, затем 5 000 000 в 2026-12-28T19:30:00.000Z.\nОжидалось: проходит; в Ташкенте уже 29-е, половина первого.\nПолучено: отказ, день прочитан по Лондону."),
          steps('return mayPay([{ amount: 9000000, at: "2026-12-28T18:00:00.000Z", ok: true }], { amount: 5000000, at: "2026-12-28T19:30:00.000Z" });', { ok: true })),
        must("late-arrival", tr("A payment that reaches us late", "Bizga kech yetib kelgan toʻlov", "Платёж, который дошёл с опозданием"),
          tr("Steps: five payments between 12:01 and 12:05; then one made at 12:00 arrives.\nExpected: it may go; at 12:00 none of them had happened.\nSeen: refused because of payments that came after it.", "Qadamlar: 12:01–12:05 orasida beshta toʻlov; keyin 12:00 da qilingani yetib keldi.\nKutilgan: oʻtadi; 12:00 da ularning hech biri boʻlmagan edi.\nKoʻrilgan: oʻzidan keyingi toʻlovlar sababli rad etildi.", "Шаги: пять платежей между 12:01 и 12:05; затем приходит сделанный в 12:00.\nОжидалось: проходит; в 12:00 ни одного из них ещё не было.\nПолучено: отказ из-за платежей, сделанных после него."),
          steps(`const h = [1, 2, 3, 4, 5].map((m) => ({ amount: 100, at: "2026-12-29T07:0" + m + ":00.000Z", ok: true })); return mayPay(h, { amount: 100, at: "${NOON}" });`, { ok: true })),
      ],
    }],
    hints: [
      tr("The two rules look at two different stretches of time. Say both aloud, with their beginning and their end.", "Ikki qoida ikki xil vaqt oraligʻiga qaraydi. Ikkalasini boshi va oxiri bilan ovoz chiqarib ayting.", "Два правила смотрят на два разных отрезка времени. Назовите оба вслух, с началом и концом."),
      tr("First keep only what really happened. Then each rule is one filter and one number.", "Avval faqat rostdan amalga oshganlarini qoldiring. Shunda har bir qoida bitta filter va bitta son.", "Сначала оставьте только то, что действительно было. Тогда каждое правило это один фильтр и одно число."),
      tr("Date.parse makes a number of milliseconds of at. With numbers, “in the ten minutes before” is two comparisons, and one of them is easily forgotten.", "Date.parse at’ni millisekundga aylantiradi. Sonlar bilan “oldingi oʻn daqiqada” ikki solishtirish boʻladi, bittasi oson unutiladi.", "Date.parse превращает at в миллисекунды. С числами «за десять минут до» это два сравнения, и одно из них легко забыть."),
    ],
  },
  {
    code: "tangachi-retry", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["javascript", "rest-api-design"], needs: [],
    title: tr("Try again, but do not pay again", "Qayta urinish, lekin qayta toʻlamaslik", "Повторить попытку, но не платёж"),
    why: tr("The bank drops one call in a hundred. The first attempt to repeat calls paid twice when only the answer had been lost, and it also went on asking after a clear no.", "Bank yuzta soʻrovdan bittasini yoʻqotadi. Qaytarishga birinchi urinish faqat javob yoʻqolganda ham ikki marta toʻladi, aniq “yoʻq”dan keyin ham soʻrashda davom etdi.", "Банк теряет один вызов из ста. Первая попытка повторять платила дважды, когда терялся только ответ, и продолжала спрашивать после ясного отказа."),
    files: [{
      file: "bank/retry.js", environment: "JS",
      about: tr(
        "pay(send, payment, wait) calls send(payment, key) and gives its answer. key is a text that belongs to this one call of pay: the bank takes the same key only once. If send fails with an error, it is tried again, three times in all, after wait(1000) and then wait(2000); wait gives a promise. An error with a status from 400 to 499 is a clear no and is not repeated. When nothing helps, pay fails with the last error.",
        "pay(send, payment, wait) send(payment, key)ni chaqirib, javobini qaytaradi. key pay’ning shu bitta chaqiruviga tegishli matn: bank bir xil kalitni faqat bir marta qabul qiladi. send xato bersa, wait(1000), keyin wait(2000) dan soʻng qayta uriniladi, jami uch marta; wait promise beradi. status 400 dan 499 gacha boʻlgan xato aniq “yoʻq” va qaytarilmaydi. Hech narsa yordam bermasa, pay oxirgi xato bilan tugaydi.",
        "pay(send, payment, wait) вызывает send(payment, key) и возвращает его ответ. key это текст, принадлежащий одному вызову pay: один и тот же ключ банк принимает только раз. Если send падает с ошибкой, попытка повторяется, всего три раза, после wait(1000) и затем wait(2000); wait даёт промис. Ошибка со status от 400 до 499 это ясный отказ, её не повторяют. Если ничего не помогло, pay завершается последней ошибкой.",
      ),
      starter: `async function pay(send, payment, wait) {
  try {
    return await send(payment, "key");
  } catch {
    return send(payment, "key");
  }
}
`,
      review: [
        must("again", tr("After a fault it is tried again, with growing pauses", "Xatodan keyin ortib boruvchi tanaffus bilan qayta uriniladi", "После сбоя попытка повторяется с растущими паузами"),
          tr("The bank failed twice and was ready the third time. I expect its answer, and pauses of 1000 and 2000.", "Bank ikki marta xato berdi, uchinchisida tayyor edi. Uning javobini hamda 1000 va 2000 tanaffusni kutaman.", "Банк дважды упал и на третий раз был готов. Нужны его ответ и паузы 1000 и 2000."),
          steps(`${BANK} plan.push(0, 503); const answer = await pay(send, {}, wait); return [answer, sent.length, waits];`, [{ ok: true }, 3, [1000, 2000]])),
        must("no", tr("A clear no is not repeated", "Aniq “yoʻq” qaytarilmaydi", "Ясный отказ не повторяется"),
          tr("The bank said 402: not enough money. We asked twice more.", "Bank 402 dedi: mablagʻ yetarli emas. Biz esa yana ikki marta soʻradik.", "Банк ответил 402: денег не хватает. А мы спросили ещё дважды."),
          steps(`${BANK} plan.push(402, 402, 402); let status = null; try { await pay(send, {}, wait); } catch (e) { status = e.status; } return [status, sent.length, waits];`, [402, 1, []])),
        must("one-key", tr("All attempts of one payment carry the same key", "Bitta toʻlovning hamma urinishlari bir xil kalit bilan", "Все попытки одного платежа идут с одним ключом"),
          tr("Each attempt had its own key, so the bank took each of them for a new payment.", "Har bir urinishning oʻz kaliti bor edi, shuning uchun bank har birini yangi toʻlov deb oldi.", "У каждой попытки был свой ключ, и банк принял каждую за новый платёж."),
          steps(`${BANK} plan.push(0, 0); await pay(send, {}, wait); return [sent.length, new Set(sent).size, typeof sent[0]];`, [3, 1, "string"])),
      ],
      qa: [
        must("other-payment", tr("Two equal payments, both wanted", "Ikkita bir xil toʻlov, ikkalasi ham kerak", "Два одинаковых платежа, оба нужны"),
          tr("Steps: the same shop pays the same amount twice in one day.\nExpected: two different keys.\nSeen: the same key; the bank ignored the second payment.", "Qadamlar: bitta doʻkon bir kunda bir xil summani ikki marta toʻlaydi.\nKutilgan: ikki xil kalit.\nKoʻrilgan: bir xil kalit; bank ikkinchi toʻlovni eʼtiborsiz qoldirdi.", "Шаги: один магазин дважды за день платит одну и ту же сумму.\nОжидалось: два разных ключа.\nПолучено: один ключ, и банк пропустил второй платёж."),
          steps(`${BANK} await pay(send, { shop: "Non", amount: 5 }, wait); await pay(send, { shop: "Non", amount: 5 }, wait); return new Set(sent).size;`, 2)),
        must("gives-up", tr("The bank stays away", "Bank umuman javob bermaydi", "Банк так и не отвечает"),
          tr("Steps: every attempt fails, the last one with status 504.\nExpected: three attempts, two pauses, and the error with 504.\nSeen: one more pause for nothing, or the first error.", "Qadamlar: har urinish xato, oxirgisi status 504 bilan.\nKutilgan: uch urinish, ikki tanaffus va 504 li xato.\nKoʻrilgan: yana bitta behuda tanaffus yoki birinchi xato.", "Шаги: каждая попытка падает, последняя со status 504.\nОжидалось: три попытки, две паузы и ошибка с 504.\nПолучено: ещё одна лишняя пауза или первая ошибка."),
          steps(`${BANK} plan.push(500, 502, 504, 505); let status = null; try { await pay(send, {}, wait); } catch (e) { status = e.status; } return [status, sent.length, waits];`, [504, 3, [1000, 2000]])),
      ],
    }],
    hints: [
      tr("How often is the key made, and how often is it sent? Those are two different places in the code.", "Kalit necha marta yaratiladi va necha marta yuboriladi? Bular kodda ikki xil joy.", "Сколько раз ключ создаётся и сколько раз отправляется? Это два разных места в коде."),
      tr("A loop over the pauses says it all: try, and if it fails, decide whether there is a next pause. If not, throw the error on.", "Tanaffuslar boʻyicha sikl hammasini aytadi: urinib koʻring, xato boʻlsa, keyingi tanaffus bormi, hal qiling. Boʻlmasa, xatoni yuqoriga uzating.", "Цикл по паузам говорит всё: попробуйте, а при сбое решите, есть ли следующая пауза. Если нет, пробросьте ошибку дальше."),
      tr("A key only has to be different each time. A counter outside the function together with something random is enough here.", "Kalit har safar boshqacha boʻlsa bas. Bu yerda funksiya tashqarisidagi sanagich va tasodifiy son yetarli.", "Ключу достаточно каждый раз быть другим. Здесь хватит счётчика вне функции вместе с чем-то случайным."),
    ],
  },
  {
    code: "tangachi-reconcile", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["data-structures", "problem-solving"], needs: [],
    title: tr("The bank counts otherwise", "Bank boshqacha sanayapti", "Банк считает иначе"),
    why: tr("Every morning the bank sends its list of yesterday's payments. When the two sums differ, somebody compares two thousand lines by eye.", "Har kuni ertalab bank kechagi toʻlovlar roʻyxatini yuboradi. Ikki yigʻindi farq qilsa, kimdir ikki ming qatorni koʻzi bilan solishtiradi.", "Каждое утро банк присылает список вчерашних платежей. Если суммы расходятся, кто-то сверяет глазами две тысячи строк."),
    files: [{
      file: "bank/reconcile.js", environment: "JS",
      about: tr(
        "reconcile(ours, bank) compares two lists of { number, amount }. It gives { missing, extra, different }, each sorted by number: missing holds the numbers that only we have, extra those that only the bank has, different { number, ours, bank } for numbers with other amounts. A number stands in our list once; if the bank has it several times, the first one is compared and each further one is extra.",
        "reconcile(ours, bank) { number, amount } larning ikki roʻyxatini solishtiradi. Har biri number boʻyicha saralangan { missing, extra, different } qaytaradi: missing faqat bizda bor raqamlar, extra faqat bankda borlari, different miqdori farqli raqamlar uchun { number, ours, bank }. Raqam bizning roʻyxatda bir marta turadi; bankda bir necha marta boʻlsa, birinchisi solishtiriladi, qolgan har biri extra.",
        "reconcile(ours, bank) сравнивает два списка { number, amount }. Возвращает { missing, extra, different }, каждый отсортирован по number: в missing номера, которые есть только у нас, в extra те, что есть только у банка, в different { number, ours, bank } для номеров с другой суммой. В нашем списке номер стоит один раз; если у банка он несколько раз, сравнивается первый, а каждый следующий это extra.",
      ),
      starter: `function reconcile(ours, bank) {
  const sum = (list) => list.reduce((total, p) => total + p.amount, 0);
  return { missing: [], extra: [], different: sum(ours) === sum(bank) ? [] : ["?"] };
}
`,
      review: [
        must("three-kinds", tr("The three kinds of difference are told apart", "Uch xil farq ajratib koʻrsatiladi", "Три вида расхождений различаются"),
          tr("p1 is only ours, p4 only the bank's, p2 has two amounts, p3 agrees.", "p1 faqat bizda, p4 faqat bankda, p2 ning ikki miqdori bor, p3 mos keladi.", "p1 только у нас, p4 только у банка, у p2 две суммы, p3 совпадает."),
          gives('reconcile([{ number: "p1", amount: 5 }, { number: "p2", amount: 7 }, { number: "p3", amount: 9 }], [{ number: "p3", amount: 9 }, { number: "p2", amount: 70 }, { number: "p4", amount: 1 }])', { missing: ["p1"], extra: ["p4"], different: [{ number: "p2", ours: 7, bank: 70 }] })),
        must("agree", tr("Equal lists give three empty ones, in whatever order they come", "Teng roʻyxatlar qanday tartibda kelmasin, uchta boʻsh roʻyxat beradi", "Равные списки в любом порядке дают три пустых"),
          tr("Both lists hold the same two payments in another order. There is nothing to report.", "Ikkala roʻyxatda oʻsha ikki toʻlov, faqat tartibi boshqa. Xabar qiladigan narsa yoʻq.", "В обоих списках одни и те же два платежа в разном порядке. Сообщать не о чем."),
          gives('reconcile([{ number: "a", amount: 1 }, { number: "b", amount: 2 }], [{ number: "b", amount: 2 }, { number: "a", amount: 1 }])', { missing: [], extra: [], different: [] })),
      ],
      qa: [
        must("booked-twice", tr("The bank has booked a payment twice", "Bank toʻlovni ikki marta yozgan", "Банк провёл платёж дважды"),
          tr("Steps: p1 stands once in ours and three times in the bank's list.\nExpected: p1 twice in extra; that is money of a customer.\nSeen: nothing. Just this case is the reason for the whole list.", "Qadamlar: p1 bizda bir marta, bankda uch marta.\nKutilgan: extra’da p1 ikki marta; bu mijozning puli.\nKoʻrilgan: hech narsa. Butun roʻyxat aynan shu holat uchun kerak.", "Шаги: p1 у нас один раз, у банка три.\nОжидалось: p1 дважды в extra; это деньги клиента.\nПолучено: ничего. Ради этого случая список и нужен."),
          gives('reconcile([{ number: "p1", amount: 5 }], [{ number: "p1", amount: 5 }, { number: "p1", amount: 5 }, { number: "p1", amount: 5 }])', { missing: [], extra: ["p1", "p1"], different: [] })),
        must("in-order", tr("Many differences at once", "Birdaniga koʻp farq", "Сразу много расхождений"),
          tr("Steps: several numbers of each kind, mixed.\nExpected: each list sorted by number.\nSeen: the order in which they came; so the list cannot be compared with that of yesterday.", "Qadamlar: har turdan bir nechta aralash raqam.\nKutilgan: har roʻyxat number boʻyicha saralangan.\nKoʻrilgan: kelgan tartibi; bunday roʻyxatni kechagisi bilan solishtirib boʻlmaydi.", "Шаги: несколько номеров каждого вида вперемешку.\nОжидалось: каждый список отсортирован по number.\nПолучено: порядок прихода; такой список не сравнить со вчерашним."),
          gives('reconcile([{ number: "c", amount: 1 }, { number: "a", amount: 1 }, { number: "z", amount: 1 }, { number: "y", amount: 1 }], [{ number: "z", amount: 2 }, { number: "y", amount: 3 }, { number: "f", amount: 1 }, { number: "e", amount: 1 }])', { missing: ["a", "c"], extra: ["e", "f"], different: [{ number: "y", ours: 1, bank: 3 }, { number: "z", ours: 1, bank: 2 }] })),
        must("zero", tr("A payment of zero", "Nol miqdorli toʻlov", "Платёж на ноль"),
          tr("Steps: the bank has p1 with amount 0, we have 5.\nExpected: different, 5 and 0.\nSeen: p1 is missing; the 0 was taken for “not there”.", "Qadamlar: bankda p1 miqdori 0, bizda 5.\nKutilgan: different, 5 va 0.\nKoʻrilgan: p1 missing; 0 “yoʻq” deb tushunilgan.", "Шаги: у банка p1 с суммой 0, у нас 5.\nОжидалось: different, 5 и 0.\nПолучено: p1 в missing; 0 приняли за «нет»."),
          gives('reconcile([{ number: "p1", amount: 5 }], [{ number: "p1", amount: 0 }])', { missing: [], extra: [], different: [{ number: "p1", ours: 5, bank: 0 }] })),
      ],
    }],
    hints: [
      tr("How would you do it with two paper lists and a pencil? What do you do with a line once it has found its partner?", "Buni ikki qogʻoz roʻyxat va qalam bilan qanday qilardingiz? Juftini topgan qatorni nima qilasiz?", "Как бы вы сделали это с двумя бумажными списками и карандашом? Что вы делаете со строкой, нашедшей свою пару?"),
      tr("Put ours into a Map by number and go through the bank's list once. Whatever you meet, you take out of the Map.", "Oʻzimiznikini raqam boʻyicha Map’ga soling va bank roʻyxatidan bir marta oʻting. Uchraganini Map’dan olib tashlang.", "Сложите наши в Map по номеру и один раз пройдите по списку банка. Встреченное вынимайте из Map."),
      tr("What is still in the Map at the end is missing. And ask it with has, not with the amount: an amount may be 0.", "Oxirida Map’da qolgani missing. Uni miqdor bilan emas, has bilan soʻrang: miqdor 0 boʻlishi mumkin.", "Что осталось в Map в конце, то missing. И спрашивайте через has, а не по сумме: сумма может быть 0."),
    ],
  },
  {
    code: "tangachi-transfer", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["data-modeling", "javascript"], needs: ["tangachi-reconcile"],
    title: tr("All of it or nothing", "Yo hammasi, yo hech narsa", "Всё или ничего"),
    why: tr("A transfer took the money from one shop and then stopped with an error, because the other shop's account was closed. For two days 300 000 belonged to nobody.", "Oʻtkazma bir doʻkondan pulni oldi, keyin ikkinchi doʻkon hisobi yopilgani uchun xato bilan toʻxtadi. 300 000 ikki kun hech kimniki boʻlmadi.", "Перевод снял деньги с одного магазина и упал с ошибкой, потому что счёт другого был закрыт. Два дня 300 000 не принадлежали никому."),
    files: [{
      file: "ledger/transfer.js", environment: "JS",
      about: tr(
        "transfer(accounts, ledger, { key, from, to, amount }) moves money between accounts, an object of name and balance. It lowers and raises the two balances, adds two lines to the array ledger, { key, account: from, amount: -amount } and then { key, account: to, amount }, and gives { ok: true }. Otherwise it changes nothing at all and gives { ok: false, reason }: \"account\" when one of the two does not exist or both are the same, \"amount\" when it is not a whole number above zero, \"funds\" when the balance is too small; asked in this order. A key that stands in the ledger already was done before: { ok: true }, and nothing moves again.",
        "transfer(accounts, ledger, { key, from, to, amount }) hisoblar oʻrtasida pul oʻtkazadi, accounts nom va qoldiqdan iborat obyekt. Ikki qoldiqni kamaytirib-oshiradi, ledger massiviga ikki qator qoʻshadi: { key, account: from, amount: -amount }, keyin { key, account: to, amount }, va { ok: true } qaytaradi. Aks holda hech narsani oʻzgartirmay, { ok: false, reason } qaytaradi: \"account\" ikkisidan biri yoʻq yoki ikkalasi bir xil, \"amount\" noldan katta butun son emas, \"funds\" qoldiq yetmaydi; shu tartibda tekshiriladi. ledger’da bor key avval bajarilgan: { ok: true }, pul yana siljimaydi.",
        "transfer(accounts, ledger, { key, from, to, amount }) переводит деньги между счетами; accounts это объект из имён и остатков. Уменьшает и увеличивает два остатка, добавляет в массив ledger две строки, { key, account: from, amount: -amount } и затем { key, account: to, amount }, и возвращает { ok: true }. Иначе ничего не меняет и возвращает { ok: false, reason }: \"account\", если одного из двух нет или оба одинаковы, \"amount\", если это не целое число больше нуля, \"funds\", если остатка не хватает; проверка в этом порядке. Ключ, который уже есть в ledger, был выполнен раньше: { ok: true }, и ничего не переводится снова.",
      ),
      starter: `function transfer(accounts, ledger, { key, from, to, amount }) {
  accounts[from] -= amount;
  ledger.push({ key, account: from, amount: -amount });
  if (!(to in accounts)) throw new Error("closed");
  accounts[to] += amount;
  ledger.push({ key, account: to, amount });
  return { ok: true };
}
`,
      review: [
        must("moves", tr("Both balances change, and two lines tell of it", "Ikkala qoldiq oʻzgaradi va buni ikki qator aytadi", "Меняются оба остатка, и об этом говорят две строки"),
          tr("300 from non to choyxona: 700 and 500, and two lines whose sum is zero.", "non’dan choyxona’ga 300: 700 va 500, hamda yigʻindisi nol boʻlgan ikki qator.", "300 с non на choyxona: 700 и 500 и две строки, сумма которых ноль."),
          steps(`${ACCOUNTS} return [move(), accounts, ledger];`, [{ ok: true }, { non: 700, choyxona: 500 }, [{ key: "k1", account: "non", amount: -300 }, { key: "k1", account: "choyxona", amount: 300 }]])),
        must("refuses", tr("What cannot be done is refused with its reason, and nothing changes", "Bajarib boʻlmaydigani sababi bilan rad etiladi, hech narsa oʻzgarmaydi", "Невыполнимое отклоняется с причиной, и ничего не меняется"),
          tr("I tried a closed account and more money than there is. The balances or the ledger moved, or the reason is missing.", "Yopilgan hisob va bordan koʻp pulni sinadim. Qoldiqlar yoki ledger siljigan yoki sabab yoʻq.", "Проверены закрытый счёт и сумма больше остатка. Остатки или ledger сдвинулись, либо нет причины."),
          steps(`${ACCOUNTS} return [move({ to: "gone" }), move({ amount: 1001 }), accounts, ledger];`, [{ ok: false, reason: "account" }, { ok: false, reason: "funds" }, { non: 1000, choyxona: 200 }, []])),
        must("once", tr("The same key moves the money only once", "Bir xil kalit pulni faqat bir marta oʻtkazadi", "Один и тот же ключ переводит деньги только раз"),
          tr("The network repeated the request with key k1, and 600 were moved.", "Tarmoq k1 kalitli soʻrovni takrorladi va 600 oʻtib ketdi.", "Сеть повторила запрос с ключом k1, и ушло 600."),
          steps(`${ACCOUNTS} return [move(), move(), accounts.non, ledger.length];`, [{ ok: true }, { ok: true }, 700, 2])),
      ],
      qa: [
        must("to-oneself", tr("From an account to itself", "Hisobdan oʻziga", "Со счёта на него же"),
          tr("Steps: from non to non.\nExpected: refused, “account”.\nSeen: two lines in the ledger for nothing.", "Qadamlar: non’dan non’ga.\nKutilgan: rad etiladi, “account”.\nKoʻrilgan: ledger’da behuda ikki qator.", "Шаги: с non на non.\nОжидалось: отказ, «account».\nПолучено: две строки в ledger впустую."),
          steps(`${ACCOUNTS} return [move({ to: "non" }), ledger.length];`, [{ ok: false, reason: "account" }, 0])),
        must("odd-amounts", tr("Amounts that are none", "Summa boʻlmagan summalar", "Суммы, которые ими не являются"),
          tr("Steps: −300, 0, 0.5 and the text \"300\".\nExpected: four times “amount”.\nSeen: a negative transfer pulls money out of the other account.", "Qadamlar: −300, 0, 0.5 va \"300\" matni.\nKutilgan: toʻrt marta “amount”.\nKoʻrilgan: manfiy oʻtkazma boshqa hisobdan pul tortib oladi.", "Шаги: −300, 0, 0.5 и текст \"300\".\nОжидалось: четырежды «amount».\nПолучено: отрицательный перевод вытягивает деньги с чужого счёта."),
          steps(`${ACCOUNTS} return [[-300, 0, 0.5, "300"].map((amount) => move({ amount }).reason), accounts];`, [["amount", "amount", "amount", "amount"], { non: 1000, choyxona: 200 }])),
        must("empty-account", tr("An account with nothing on it", "Boʻsh hisob", "Счёт, на котором ничего нет"),
          tr("Steps: a new shop with balance 0 gets 1000, all that non has; then non sends the money back.\nExpected: both go through.\nSeen: “account”; a balance of 0 was taken for no account.", "Qadamlar: qoldigʻi 0 boʻlgan yangi doʻkonga non’dagi hamma pul, 1000 oʻtadi; keyin yangi doʻkon uni qaytaradi.\nKutilgan: ikkalasi ham oʻtadi.\nKoʻrilgan: “account”; 0 qoldiq “hisob yoʻq” deb tushunilgan.", "Шаги: новому магазину с остатком 0 уходят все 1000 с non; затем он возвращает деньги.\nОжидалось: проходит и то и другое.\nПолучено: «account»; остаток 0 приняли за отсутствие счёта."),
          steps('const accounts = { non: 1000, yangi: 0 }; const ledger = []; const a = transfer(accounts, ledger, { key: "a", from: "non", to: "yangi", amount: 1000 }); const b = transfer(accounts, ledger, { key: "b", from: "yangi", to: "non", amount: 1000 }); return [a, b, accounts];', [{ ok: true }, { ok: true }, { non: 1000, yangi: 0 }])),
      ],
    }],
    hints: [
      tr("At which line of the starting code is it too late to say no?", "Boshlangʻich kodning qaysi qatorida “yoʻq” deyish kech boʻlib qoladi?", "На какой строке исходного кода говорить «нет» уже поздно?"),
      tr("Two halves: first only questions, each with its own answer. Then only changes, and none of them can fail any more.", "Ikki yarim: avval faqat savollar, har birining oʻz javobi bor. Keyin faqat oʻzgarishlar va ularning hech biri endi xato bera olmaydi.", "Две половины: сначала только вопросы, у каждого свой ответ. Затем только изменения, и ни одно уже не может упасть."),
      tr("The question about the key belongs at the very beginning: done is done, even if the account has been emptied since.", "Kalit haqidagi savol eng boshida turadi: bajarilgan ish bajarilgan, hisob keyin boʻshab qolgan boʻlsa ham.", "Вопрос о ключе стоит в самом начале: сделанное сделано, даже если счёт с тех пор опустел."),
    ],
  },
];
