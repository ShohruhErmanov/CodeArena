import { gives, must, steps, tr, type Ticket } from "./types.js";

const ALL = ["FRONTEND", "BACKEND"] as const;
const RULES = 'const rules = { reader: { may: ["read"] }, editor: { from: ["reader"], may: ["write", "send"] }, owner: { from: ["editor"], may: ["delete"] }, guest: { from: ["editor"], never: ["send"] } };';

/** Tickets of Ishnavis from Junior+ on. */
export const ISHNAVIS_HIGHER: readonly Ticket[] = [
  {
    code: "ishnavis-working-days", level: "JUNIOR_PLUS", roles: ALL, difficulty: 2, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("Five days are not always five days", "Besh kun har doim ham besh kun emas", "Пять дней не всегда пять дней"),
    why: tr("A contract says “within five working days”. Ishnavis counted a weekend and the New Year holiday as work, and a firm paid a penalty it did not owe.", "Shartnomada “besh ish kuni ichida” deyilgan. Ishnavis dam olish kunlari va Yangi yil bayramini ish kuni deb sanadi, firma esa toʻlamasligi kerak boʻlgan jarimani toʻladi.", "В договоре сказано «в течение пяти рабочих дней». Ishnavis посчитал выходные и Новый год рабочими, и фирма заплатила штраф, которого не должна была."),
    files: [{
      file: "dates/working-days.js", environment: "JS",
      about: tr(
        "addWorkingDays(date, days, holidays) gives the date that lies so many working days after date. Dates are texts like 2027-01-15; holidays is a list of them. Saturday, Sunday and holidays are no working days. date itself is not counted; with 0 days it is given back as it is.",
        "addWorkingDays(date, days, holidays) date’dan shuncha ish kuni keyingi sanani qaytaradi. Sanalar 2027-01-15 kabi matn; holidays ularning roʻyxati. Shanba, yakshanba va bayramlar ish kuni emas. date’ning oʻzi sanalmaydi; 0 kun boʻlsa, u oʻzgarishsiz qaytadi.",
        "addWorkingDays(date, days, holidays) возвращает дату через столько рабочих дней после date. Даты это тексты вида 2027-01-15, holidays их список. Суббота, воскресенье и праздники не рабочие. Сама date не считается; при 0 днях она возвращается как есть.",
      ),
      starter: `function addWorkingDays(date, days, holidays) {
  const day = new Date(date);
  day.setDate(day.getDate() + days);
  return day.toISOString().slice(0, 10);
}
`,
      review: [
        must("week", tr("Inside one week every day counts", "Bir hafta ichida har kun sanaladi", "Внутри одной недели считается каждый день"),
          tr("From Monday the 11th, three working days lead to Thursday the 14th.", "11-sana dushanbadan uch ish kuni 14-sana payshanbaga olib boradi.", "От понедельника 11-го три рабочих дня ведут к четвергу 14-го."),
          gives('[addWorkingDays("2027-01-11", 3, []), addWorkingDays("2027-01-11", 0, [])]', ["2027-01-14", "2027-01-11"])),
        must("weekend", tr("Saturday and Sunday are passed over", "Shanba va yakshanba oʻtkazib yuboriladi", "Суббота и воскресенье пропускаются"),
          tr("From Friday the 15th, one working day should be Monday the 18th.", "15-sana jumadan bir ish kuni 18-sana dushanba boʻlishi kerak.", "От пятницы 15-го один рабочий день это понедельник 18-е."),
          gives('[addWorkingDays("2027-01-15", 1, []), addWorkingDays("2027-01-11", 10, [])]', ["2027-01-18", "2027-01-25"])),
        must("holiday", tr("Holidays are passed over", "Bayramlar oʻtkazib yuboriladi", "Праздники пропускаются"),
          tr("The 14th is a holiday in my test, and it was counted.", "Sinovimda 14-sana bayram edi, lekin u sanaldi.", "В моей проверке 14-е это праздник, а он посчитан."),
          gives('addWorkingDays("2027-01-13", 1, ["2027-01-14"])', "2027-01-15")),
      ],
      qa: [
        must("weekend-holiday", tr("A holiday that falls on a Sunday", "Yakshanbaga toʻgʻri kelgan bayram", "Праздник, выпавший на воскресенье"),
          tr("Steps: from Friday the 15th, one day; the 17th is a holiday.\nExpected: Monday the 18th, because Sunday is free anyway.\nSeen: Tuesday; the Sunday was taken off twice.", "Qadamlar: 15-sana jumadan bir kun; 17-sana bayram.\nKutilgan: 18-sana dushanba, chunki yakshanba baribir dam olish kuni.\nKoʻrilgan: seshanba; yakshanba ikki marta hisoblangan.", "Шаги: от пятницы 15-го один день; 17-е праздник.\nОжидалось: понедельник 18-е, ведь воскресенье и так свободно.\nПолучено: вторник, воскресенье вычли дважды."),
          gives('addWorkingDays("2027-01-15", 1, ["2027-01-17"])', "2027-01-18")),
        must("from-saturday", tr("The letter came on a Saturday, before the New Year", "Xat shanba kuni, Yangi yildan oldin keldi", "Письмо пришло в субботу перед Новым годом"),
          tr("Steps: from Saturday 2026-12-26, five days; 1 January is a holiday.\nExpected: 2027-01-04. Counting begins on Monday and goes over the year.\nSeen: another day.", "Qadamlar: 2026-12-26 shanbadan besh kun; 1-yanvar bayram.\nKutilgan: 2027-01-04. Sanoq dushanbadan boshlanib, yangi yilga oʻtadi.\nKoʻrilgan: boshqa kun.", "Шаги: от субботы 2026-12-26 пять дней; 1 января праздник.\nОжидалось: 2027-01-04. Счёт начинается с понедельника и переходит через год.\nПолучено: другой день."),
          gives('addWorkingDays("2026-12-26", 5, ["2027-01-01"])', "2027-01-04")),
      ],
    }],
    hints: [
      tr("How would you do it with a paper calendar and one finger?", "Buni qogʻoz kalendar va bitta barmoq bilan qanday qilardingiz?", "Как бы вы сделали это с бумажным календарём и одним пальцем?"),
      tr("Go forward day by day. Only some of the steps make the number of days left smaller.", "Kunma-kun oldinga yuring. Faqat baʼzi qadamlar qolgan kunlar sonini kamaytiradi.", "Идите вперёд день за днём. Лишь некоторые шаги уменьшают число оставшихся дней."),
      tr("The day of the week comes from getUTCDay(), and the text from toISOString(). Mixed with local time, the result depends on where the computer stands.", "Hafta kuni getUTCDay()’dan, matn toISOString()’dan keladi. Mahalliy vaqt bilan aralashsa, natija kompyuter qayerda turganiga bogʻliq boʻlib qoladi.", "День недели даёт getUTCDay(), текст даёт toISOString(). Если смешать с местным временем, результат зависит от того, где стоит компьютер."),
    ],
  },
  {
    code: "ishnavis-monthly", level: "JUNIOR_PLUS", roles: ALL, difficulty: 3, skills: ["javascript", "problem-solving"], needs: ["ishnavis-working-days"],
    title: tr("Every month on the 31st", "Har oyning 31-sanasida", "Каждый месяц 31-го"),
    why: tr("Rent is paid on the last day. The reminder set for the 31st came on 3 March, and from then on always on the 3rd.", "Ijara oxirgi kuni toʻlanadi. 31-sanaga qoʻyilgan eslatma 3-martda keldi va shundan keyin doim 3-sanada kelyapti.", "Аренду платят в последний день. Напоминание на 31-е пришло 3 марта и с тех пор всегда приходит 3-го."),
    files: [{
      file: "dates/monthly.js", environment: "JS",
      about: tr(
        "nextDue(first, after) tells when a monthly reminder is due next: the first of its dates that lies later than after. Its dates begin with first and come each month on the same day; in a month that has no such day, on its last day. Dates are texts like 2027-01-31.",
        "nextDue(first, after) oylik eslatma keyingi safar qachon kelishini aytadi: uning sanalaridan after’dan keyingi birinchisi. Sanalar first’dan boshlanadi va har oy shu kuni keladi; oyda bunday kun boʻlmasa, oyning oxirgi kunida. Sanalar 2027-01-31 kabi matn.",
        "nextDue(first, after) говорит, когда ежемесячное напоминание сработает в следующий раз: первая из его дат позже after. Даты начинаются с first и идут каждый месяц в тот же день; если такого дня в месяце нет, в последний. Даты это тексты вида 2027-01-31.",
      ),
      starter: `function nextDue(first, after) {
  const day = new Date(first);
  while (day.toISOString().slice(0, 10) <= after) day.setUTCMonth(day.getUTCMonth() + 1);
  return day.toISOString().slice(0, 10);
}
`,
      review: [
        must("same-day", tr("It comes each month on the same day", "Har oy oʻsha kuni keladi", "Приходит каждый месяц в тот же день"),
          tr("A reminder from 15 January is due next after 20 March on 15 April.", "15-yanvardan boshlangan eslatma 20-martdan keyin 15-aprelda keladi.", "Напоминание с 15 января после 20 марта срабатывает 15 апреля."),
          gives('[nextDue("2027-01-15", "2027-03-20"), nextDue("2027-01-15", "2027-01-15"), nextDue("2027-01-15", "2026-12-01")]', ["2027-04-15", "2027-02-15", "2027-01-15"])),
        must("short", tr("In a short month it comes on the last day", "Qisqa oyda oxirgi kuni keladi", "В коротком месяце приходит в последний день"),
          tr("The 31st in February became 3 March. The month must not be left.", "Fevralda 31-sana 3-martga aylanib qoldi. Oydan chiqib ketmaslik kerak.", "31-е в феврале превратилось в 3 марта. Выходить из месяца нельзя."),
          gives('nextDue("2027-01-31", "2027-01-31")', "2027-02-28")),
      ],
      qa: [
        must("returns", tr("After February it is the 31st again", "Fevraldan keyin yana 31-sana", "После февраля снова 31-е"),
          tr("Steps: first 2027-01-31, after 2027-02-28.\nExpected: 2027-03-31.\nSeen: the 28th; the short month has shortened all that follow.", "Qadamlar: first 2027-01-31, after 2027-02-28.\nKutilgan: 2027-03-31.\nKoʻrilgan: 28-sana; qisqa oy keyingilarini ham qisqartirib qoʻydi.", "Шаги: first 2027-01-31, after 2027-02-28.\nОжидалось: 2027-03-31.\nПолучено: 28-е, короткий месяц укоротил все следующие."),
          gives('nextDue("2027-01-31", "2027-02-28")', "2027-03-31")),
        must("leap", tr("A leap year, and the turn of the year", "Kabisa yili va yil almashishi", "Високосный год и смена года"),
          tr("Steps: first 2027-10-30; after 2028-02-01, then after 2027-12-30.\nExpected: 2028-02-29 and 2028-01-30.\nSeen: 28 February, or a month that does not exist.", "Qadamlar: first 2027-10-30; after 2028-02-01, keyin after 2027-12-30.\nKutilgan: 2028-02-29 va 2028-01-30.\nKoʻrilgan: 28-fevral yoki mavjud boʻlmagan oy.", "Шаги: first 2027-10-30; after 2028-02-01, затем after 2027-12-30.\nОжидалось: 2028-02-29 и 2028-01-30.\nПолучено: 28 февраля или несуществующий месяц."),
          gives('[nextDue("2027-10-30", "2028-02-01"), nextDue("2027-10-30", "2027-12-30")]', ["2028-02-29", "2028-01-30"])),
      ],
    }],
    hints: [
      tr("Where does the 31st get lost: in the first step, or in the step from February on?", "31-sana qayerda yoʻqoladi: birinchi qadamdami yoki fevraldan keyingi qadamda?", "Где теряется 31-е: на первом шаге или на шаге из февраля?"),
      tr("Count months from the first date instead of from the last result: the first date plus one month, plus two, plus three.", "Oylarni oxirgi natijadan emas, birinchi sanadan sanang: birinchi sana va bir oy, ikki oy, uch oy.", "Считайте месяцы от первой даты, а не от последнего результата: первая дата плюс один месяц, плюс два, плюс три."),
      tr("Date.UTC(year, month + 1, 0) is the last day of a month. The due day is the smaller of two numbers.", "Date.UTC(year, month + 1, 0) oyning oxirgi kuni. Kerakli kun ikki sonning kichigi.", "Date.UTC(year, month + 1, 0) это последний день месяца. Нужный день это меньшее из двух чисел."),
    ],
  },
  {
    code: "ishnavis-read-table", level: "JUNIOR_PLUS", roles: ALL, difficulty: 3, skills: ["javascript", "data-structures"], needs: [],
    title: tr("Reading what we once wrote", "Oʻzimiz yozganni qayta oʻqish", "Прочитать то, что сами записали"),
    why: tr("Firms send our tables back with corrections. A customer called “Nihol, Samarqand” is cut into two columns, and the sum ends up under “date”.", "Firmalar jadvallarimizni tuzatib qaytaradi. “Nihol, Samarqand” degan mijoz ikki ustunga boʻlinib ketadi, summa esa “date” ostiga tushadi.", "Фирмы возвращают наши таблицы с правками. Клиент «Nihol, Samarqand» разрезается на два столбца, и сумма оказывается под «date»."),
    files: [{
      file: "exchange/from-csv.js", environment: "JS",
      about: tr(
        "fromCsv(text) reads a table whose first line names the columns and gives a list of objects; every value is a text. Cells stand between commas. A cell in double quotes may hold commas and line breaks; inside it, two double quotes stand for one.",
        "fromCsv(text) birinchi qatori ustun nomlari boʻlgan jadvalni oʻqib, obyektlar roʻyxatini qaytaradi; har bir qiymat matn. Kataklar vergul bilan ajratiladi. Qoʻshtirnoq ichidagi katakda vergul va qator uzilishi boʻlishi mumkin; uning ichida ikkita qoʻshtirnoq bittasini bildiradi.",
        "fromCsv(text) читает таблицу, в первой строке которой имена столбцов, и возвращает список объектов; каждое значение это текст. Ячейки разделены запятыми. Ячейка в двойных кавычках может содержать запятые и переносы строк; две двойные кавычки внутри неё означают одну.",
      ),
      starter: `function fromCsv(text) {
  const [head, ...lines] = text.split("\\n").map((line) => line.split(","));
  return lines.map((cells) => Object.fromEntries(head.map((name, i) => [name, cells[i]])));
}
`,
      review: [
        must("plain", tr("A plain table is read", "Oddiy jadval oʻqiladi", "Простая таблица читается"),
          tr("Two columns and two rows should give two objects.", "Ikki ustun va ikki qator ikkita obyekt berishi kerak.", "Два столбца и две строки должны дать два объекта."),
          gives('fromCsv("number,sum\\nA-1,500\\nA-2,900")', [{ number: "A-1", sum: "500" }, { number: "A-2", sum: "900" }])),
        must("comma", tr("A comma inside quotes stays in its cell", "Qoʻshtirnoq ichidagi vergul oʻz katagida qoladi", "Запятая внутри кавычек остаётся в своей ячейке"),
          tr("“Nihol, Samarqand” in quotes was cut at the comma.", "Qoʻshtirnoqdagi “Nihol, Samarqand” vergul joyidan boʻlingan.", "«Nihol, Samarqand» в кавычках разрезано по запятой."),
          gives(`fromCsv('customer,sum\\n"Nihol, Samarqand",500')`, [{ customer: "Nihol, Samarqand", sum: "500" }])),
        must("quotes", tr("Two double quotes inside a cell are one", "Katak ichidagi ikkita qoʻshtirnoq bittaga aylanadi", "Две двойные кавычки внутри ячейки это одна"),
          tr("The firm is called “Bog” in quotes, and I see them doubled or not at all.", "Firma nomi qoʻshtirnoqda “Bog”, men esa ularni ikkitadan koʻryapman yoki umuman koʻrmayapman.", "Фирма называется «Bog» в кавычках, а они видны удвоенными или не видны вовсе."),
          gives(`fromCsv('customer,sum\\nOOO ""Bog"",1\\n"OOO ""Bog""",500').at(-1)`, { customer: 'OOO "Bog"', sum: "500" })),
      ],
      qa: [
        must("line-break", tr("An address on two lines", "Ikki qatorli manzil", "Адрес в две строки"),
          tr("Steps: a cell in quotes with a line break in it, then a second row.\nExpected: two rows, the address with its line break.\nSeen: three rows and half an address.", "Qadamlar: qoʻshtirnoqda qator uzilishi bor katak, keyin ikkinchi qator.\nKutilgan: ikki qator, manzil oʻz uzilishi bilan.\nKoʻrilgan: uch qator va yarim manzil.", "Шаги: ячейка в кавычках с переносом строки, затем вторая строка.\nОжидалось: две строки, адрес со своим переносом.\nПолучено: три строки и половина адреса."),
          gives(`fromCsv('address,sum\\n"Registon 1\\nSamarqand",500\\nBuxoro,900')`, [{ address: "Registon 1\nSamarqand", sum: "500" }, { address: "Buxoro", sum: "900" }])),
        must("windows", tr("A file from Windows, ending with a line break", "Qator uzilishi bilan tugagan Windows fayli", "Файл из Windows с переносом в конце"),
          tr("Steps: lines end with \\r\\n, also the last one.\nExpected: one clean row.\nSeen: an invisible sign after the sum, or an empty row at the end.", "Qadamlar: qatorlar, oxirgisi ham, \\r\\n bilan tugaydi.\nKutilgan: bitta toza qator.\nKoʻrilgan: summadan keyin koʻrinmas belgi yoki oxirida boʻsh qator.", "Шаги: строки, включая последнюю, оканчиваются на \\r\\n.\nОжидалось: одна чистая строка.\nПолучено: невидимый знак после суммы или пустая строка в конце."),
          gives('fromCsv("number,sum\\r\\nA-1,500\\r\\n")', [{ number: "A-1", sum: "500" }])),
        must("empty-cell", tr("Empty cells", "Boʻsh kataklar", "Пустые ячейки"),
          tr("Steps: a row with nothing between two commas and nothing after the last one.\nExpected: empty texts.\nSeen: missing values, or everything moved by one column.", "Qadamlar: ikki vergul orasida va oxirgisidan keyin hech narsa yoʻq qator.\nKutilgan: boʻsh matnlar.\nKoʻrilgan: qiymatlar yoʻq yoki hammasi bir ustunga surilgan.", "Шаги: строка, где между двумя запятыми и после последней ничего нет.\nОжидалось: пустые тексты.\nПолучено: значений нет или всё сдвинуто на столбец."),
          gives('fromCsv("a,b,c\\n1,,")', [{ a: "1", b: "", c: "" }])),
      ],
    }],
    hints: [
      tr("Whether a comma divides depends on something that came before it. What do you have to know at each sign?", "Vergul ajratadimi, yoʻqmi, bu undan oldingi narsaga bogʻliq. Har bir belgida nimani bilishingiz kerak?", "Делит ли запятая, зависит от того, что было до неё. Что нужно знать у каждого знака?"),
      tr("Walk through the text sign by sign and remember whether you are inside quotes. Outside, a comma ends the cell and a line break ends the row.", "Matnni belgima-belgi oʻting va qoʻshtirnoq ichidamisiz, shuni eslab boring. Tashqarida vergul katakni, qator uzilishi qatorni tugatadi.", "Идите по тексту знак за знаком и помните, внутри ли вы кавычек. Снаружи запятая завершает ячейку, а перенос завершает строку."),
      tr("Inside quotes, look at the next sign when you meet a double quote: a second one means a real quote, anything else means the end. And what is left when the text is over?", "Qoʻshtirnoq ichida qoʻshtirnoq uchrasa, keyingi belgiga qarang: yana qoʻshtirnoq boʻlsa, u haqiqiy belgi, boshqa narsa boʻlsa, katak tugadi. Matn tugaganda nima qoladi?", "Внутри кавычек, встретив кавычку, взгляните на следующий знак: ещё одна значит настоящую кавычку, всё остальное значит конец. А что остаётся, когда текст закончился?"),
    ],
  },
  {
    code: "ishnavis-two-editors", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["javascript", "problem-solving"], needs: [],
    title: tr("Two people, one contract", "Ikki kishi, bitta shartnoma", "Два человека, один договор"),
    why: tr("The accountant corrected the sum while the owner changed the date. Whoever saved last won, and the corrected sum was gone without a word.", "Egasi sanani oʻzgartirayotganda buxgalter summani tuzatdi. Oxirgi saqlagan yutdi, tuzatilgan summa esa indamay yoʻqoldi.", "Бухгалтер исправил сумму, пока владелец менял дату. Победил сохранивший последним, и исправленная сумма молча пропала."),
    files: [{
      file: "documents/merge.js", environment: "JS",
      about: tr(
        "merge(base, mine, theirs) puts two changes of the same document together. All three are flat objects: base is what both began with, theirs is saved already, mine comes now. A field changed by one side only takes that side's value; a field that is missing on one side was removed by it. It gives { doc, conflicts }: where both changed a field differently, theirs stays in doc and the name of the field stands in conflicts, in the order of the alphabet.",
        "merge(base, mine, theirs) bitta hujjatdagi ikki oʻzgarishni birlashtiradi. Uchalasi ham oddiy obyekt: base ikkalasi boshlagan holat, theirs allaqachon saqlangan, mine hozir keldi. Faqat bir tomon oʻzgartirgan maydon oʻsha tomon qiymatini oladi; bir tomonda yoʻq maydon oʻsha tomon tomonidan oʻchirilgan. { doc, conflicts } qaytaradi: ikkalasi bir maydonni har xil oʻzgartirgan boʻlsa, doc’da theirs qoladi, maydon nomi esa alifbo tartibida conflicts’da turadi.",
        "merge(base, mine, theirs) соединяет два изменения одного документа. Все три это плоские объекты: base то, с чего начали оба, theirs уже сохранено, mine приходит сейчас. Поле, изменённое одной стороной, получает её значение; поле, которого нет у одной стороны, она удалила. Возвращает { doc, conflicts }: если обе изменили поле по-разному, в doc остаётся theirs, а имя поля стоит в conflicts по алфавиту.",
      ),
      starter: `function merge(base, mine, theirs) {
  return { doc: { ...theirs, ...mine }, conflicts: [] };
}
`,
      review: [
        must("both", tr("Changes of different fields are both kept", "Har xil maydonlardagi ikkala oʻzgarish ham saqlanadi", "Изменения разных полей сохраняются оба"),
          tr("Mine changed the sum, theirs the date. One of the two is lost.", "mine summani, theirs sanani oʻzgartirgan. Ikkalasidan biri yoʻqolyapti.", "mine изменило сумму, theirs дату. Одно из двух теряется."),
          gives('merge({ sum: 1, date: "a" }, { sum: 2, date: "a" }, { sum: 1, date: "b" })', { doc: { sum: 2, date: "b" }, conflicts: [] })),
        must("conflict", tr("The same field changed differently is a conflict, and theirs stays", "Bitta maydon har xil oʻzgartirilsa, ziddiyat boʻladi va theirs qoladi", "Одно поле, изменённое по-разному, это конфликт, и остаётся theirs"),
          tr("Both changed the sum, to 2 and to 3. I expect 3 and the name of the field, so that somebody can ask.", "Ikkalasi summani 2 va 3 ga oʻzgartirgan. 3 ni va kimdir soʻrashi uchun maydon nomini kutaman.", "Обе стороны изменили сумму, на 2 и на 3. Нужны 3 и имя поля, чтобы можно было спросить."),
          gives("merge({ sum: 1, a: 1 }, { sum: 2, a: 5 }, { sum: 3, a: 6 })", { doc: { sum: 3, a: 6 }, conflicts: ["a", "sum"] })),
      ],
      qa: [
        must("same-change", tr("Both make the same correction", "Ikkalasi bir xil tuzatdi", "Обе стороны исправили одинаково"),
          tr("Steps: both change the sum from 1 to 2.\nExpected: 2 and no conflict; there is nothing to ask about.\nSeen: a conflict.", "Qadamlar: ikkalasi summani 1 dan 2 ga oʻzgartirdi.\nKutilgan: 2 va ziddiyat yoʻq, soʻraydigan narsa yoʻq.\nKoʻrilgan: ziddiyat.", "Шаги: обе стороны меняют сумму с 1 на 2.\nОжидалось: 2 и никакого конфликта, спрашивать не о чем.\nПолучено: конфликт."),
          gives("merge({ sum: 1 }, { sum: 2 }, { sum: 2 })", { doc: { sum: 2 }, conflicts: [] })),
        must("removed", tr("One side removes a field", "Bir tomon maydonni oʻchirdi", "Одна сторона удаляет поле"),
          tr("Steps: mine removes the note, theirs leaves it; and the other way round with the date.\nExpected: both are gone.\nSeen: one of them comes back.", "Qadamlar: mine izohni oʻchirdi, theirs tegmadi; sana bilan esa aksincha.\nKutilgan: ikkalasi ham yoʻq.\nKoʻrilgan: bittasi qaytib keldi.", "Шаги: mine удаляет заметку, theirs её не трогает; с датой наоборот.\nОжидалось: нет обоих.\nПолучено: одно из них вернулось."),
          gives('merge({ sum: 1, note: "x", date: "a" }, { sum: 1, date: "a" }, { sum: 1, note: "x" })', { doc: { sum: 1 }, conflicts: [] })),
        must("new-fields", tr("A field that did not exist before", "Ilgari boʻlmagan maydon", "Поле, которого раньше не было"),
          tr("Steps: mine adds a phone, theirs adds an email, and both add a colour, red and blue.\nExpected: phone, email and blue; colour is a conflict.\nSeen: a new field is missing.", "Qadamlar: mine telefon, theirs email qoʻshdi, ikkalasi rang ham qoʻshdi, red va blue.\nKutilgan: telefon, email va blue; colour ziddiyat.\nKoʻrilgan: yangi maydon yoʻq.", "Шаги: mine добавляет телефон, theirs почту, и обе добавляют цвет, red и blue.\nОжидалось: телефон, почта и blue; colour это конфликт.\nПолучено: нового поля нет."),
          gives('merge({}, { phone: "1", colour: "red" }, { email: "e", colour: "blue" })', { doc: { phone: "1", email: "e", colour: "blue" }, conflicts: ["colour"] })),
      ],
    }],
    hints: [
      tr("For one single field there are three values. Which comparisons tell you who changed it?", "Bitta maydon uchun uchta qiymat bor. Kim oʻzgartirganini qaysi solishtirishlar aytadi?", "Для одного поля есть три значения. Какие сравнения скажут, кто его изменил?"),
      tr("First collect the names of all fields of all three objects. Then decide for each one by itself.", "Avval uchala obyektning hamma maydon nomlarini toʻplang. Keyin har biri haqida alohida qaror qiling.", "Сначала соберите имена всех полей всех трёх объектов. Затем решайте для каждого отдельно."),
      tr("A removed field reads as undefined, so the same comparisons work for it. Only when writing you must not write undefined into the result.", "Oʻchirilgan maydon undefined boʻlib oʻqiladi, demak oʻsha solishtirishlar unga ham ishlaydi. Faqat natijaga undefined yozib qoʻymang.", "Удалённое поле читается как undefined, поэтому те же сравнения подходят. Только не запишите undefined в результат."),
    ],
  },
  {
    code: "ishnavis-history", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["javascript", "web-security-fundamentals"], needs: ["ishnavis-two-editors"],
    title: tr("Who changed what, without the secrets", "Kim nimani oʻzgartirdi, sirlarsiz", "Кто что изменил, но без секретов"),
    why: tr("The history of a document says only “changed”. The first attempt to say more wrote the new PIN of a customer into it, readable for the whole firm.", "Hujjat tarixi faqat “oʻzgartirildi” deydi. Koʻproq aytishga birinchi urinish mijozning yangi PIN kodini butun firma oʻqiydigan qilib yozib qoʻydi.", "История документа говорит только «изменено». Первая попытка рассказать больше записала в неё новый PIN клиента, видный всей фирме."),
    files: [{
      file: "documents/history.js", environment: "JS",
      about: tr(
        "changes(before, after) compares two objects and gives a list of { field, from, to }, sorted by field. Objects inside are entered, and the field is written with a dot: \"address.city\". Lists are compared and shown as a whole. What did not exist is null. Fields named password or pin, at any depth, show \"***\" instead of their values.",
        "changes(before, after) ikki obyektni solishtirib, field boʻyicha saralangan { field, from, to } roʻyxatini qaytaradi. Ichki obyektlarga kiriladi, field nuqta bilan yoziladi: \"address.city\". Roʻyxatlar butunligicha solishtiriladi va koʻrsatiladi. Boʻlmagan narsa null. password yoki pin nomli maydonlar istalgan chuqurlikda qiymati oʻrniga \"***\" koʻrsatadi.",
        "changes(before, after) сравнивает два объекта и возвращает список { field, from, to }, отсортированный по field. Во вложенные объекты нужно заходить, а поле писать через точку: \"address.city\". Списки сравниваются и показываются целиком. То, чего не было, это null. Поля password и pin на любой глубине показывают \"***\" вместо значений.",
      ),
      starter: `function changes(before, after) {
  return Object.keys(after)
    .filter((field) => before[field] !== after[field])
    .map((field) => ({ field, from: before[field], to: after[field] }));
}
`,
      review: [
        must("sorted", tr("Changed fields with both values, sorted", "Oʻzgargan maydonlar ikkala qiymati bilan, saralangan", "Изменённые поля с обоими значениями, по порядку"),
          tr("sum and date have changed, name has not. I expect date first, then sum.", "sum va date oʻzgargan, name yoʻq. Avval date, keyin sum boʻlishi kerak.", "sum и date изменились, name нет. Сначала должна идти date, затем sum."),
          gives('changes({ sum: 1, name: "n", date: "a" }, { sum: 2, name: "n", date: "b" })', [{ field: "date", from: "a", to: "b" }, { field: "sum", from: 1, to: 2 }])),
        must("inside", tr("Objects inside are entered", "Ichki obyektlarga kiriladi", "Во вложенные объекты заходят"),
          tr("Only the city changed, but the whole address is shown.", "Faqat shahar oʻzgardi, lekin butun manzil koʻrsatilyapti.", "Изменился только город, а показан весь адрес."),
          gives('changes({ address: { city: "Buxoro", street: "Bog" } }, { address: { city: "Xiva", street: "Bog" } })', [{ field: "address.city", from: "Buxoro", to: "Xiva" }])),
        must("secret", tr("password and pin are masked", "password va pin yashiriladi", "password и pin скрыты"),
          tr("I can read the new PIN in the history.", "Tarixda yangi PIN kodni oʻqiy olyapman.", "Новый PIN виден в истории."),
          gives('changes({ pin: "1111" }, { pin: "2222" })', [{ field: "pin", from: "***", to: "***" }])),
      ],
      qa: [
        must("lists", tr("A list with the same content", "Mazmuni bir xil roʻyxat", "Список с тем же содержимым"),
          tr("Steps: tags [\"a\", \"b\"] before, a new list with the same tags after; and a real change of another list.\nExpected: only the real change, with both lists whole.\nSeen: every save shows “tags changed”.", "Qadamlar: oldin tags [\"a\", \"b\"], keyin oʻsha belgilar bilan yangi roʻyxat; boshqa roʻyxat esa rostdan oʻzgardi.\nKutilgan: faqat haqiqiy oʻzgarish, ikkala roʻyxat butunligicha.\nKoʻrilgan: har saqlashda “tags oʻzgardi” chiqadi.", "Шаги: до tags [\"a\", \"b\"], после новый список с теми же метками; другой список изменился на самом деле.\nОжидалось: только настоящее изменение, оба списка целиком.\nПолучено: при каждом сохранении «tags изменены»."),
          gives('changes({ tags: ["a", "b"], read: [1] }, { tags: ["a", "b"], read: [1, 2] })', [{ field: "read", from: [1], to: [1, 2] }])),
        must("came-and-went", tr("Fields that come and go", "Paydo boʻlgan va yoʻqolgan maydonlar", "Поля появляются и исчезают"),
          tr("Steps: the note is removed, an address is added.\nExpected: note from its text to null; address.city from null to the city.\nSeen: the removed field is missing, or the function stops with an error.", "Qadamlar: izoh oʻchirildi, manzil qoʻshildi.\nKutilgan: note matnidan null’ga; address.city null’dan shaharga.\nKoʻrilgan: oʻchirilgan maydon yoʻq yoki funksiya xato bilan toʻxtaydi.", "Шаги: заметка удалена, адрес добавлен.\nОжидалось: note от своего текста к null; address.city от null к городу.\nПолучено: удалённого поля нет или функция падает с ошибкой."),
          gives('changes({ note: "x" }, { address: { city: "Xiva" } })', [{ field: "address.city", from: null, to: "Xiva" }, { field: "note", from: "x", to: null }])),
        must("deep-secret", tr("A PIN inside another object", "Boshqa obyekt ichidagi PIN", "PIN внутри другого объекта"),
          tr("Steps: a card { pin } is added to the document.\nExpected: card.pin with \"***\".\nSeen: the PIN itself.", "Qadamlar: hujjatga { pin } li card qoʻshildi.\nKutilgan: card.pin \"***\" bilan.\nKoʻrilgan: PIN kodning oʻzi.", "Шаги: в документ добавлена card { pin }.\nОжидалось: card.pin со \"***\".\nПолучено: сам PIN."),
          steps('const seen = JSON.stringify(changes({ a: 1 }, { a: 1, card: { pin: "4321" } })); return [seen.includes("4321"), seen.includes("card.pin")];', [false, true])),
      ],
    }],
    hints: [
      tr("What does your function do when it meets an object inside an object? It has just been written for exactly that.", "Funksiyangiz obyekt ichida obyekt uchratsa, nima qilishi kerak? U aynan shunday ish uchun yozilgan-ku.", "Что делать вашей функции, встретив объект внутри объекта? Она ведь как раз для этого и написана."),
      tr("Let the function call itself with the path so far. Take the names of the fields from both sides, not from one.", "Funksiya shu paytgacha boʻlgan yoʻl bilan oʻzini chaqirsin. Maydon nomlarini bir tomondan emas, ikkalasidan oling.", "Пусть функция вызывает сама себя с уже пройденным путём. Имена полей берите с обеих сторон, а не с одной."),
      tr("If one side is an object and the other is not there, the missing side is an empty object. And decide about the mask by the last name of the path, before a value is written.", "Bir tomonda obyekt boʻlib, ikkinchisi yoʻq boʻlsa, yoʻq tomon boʻsh obyekt. Yashirishni esa qiymat yozilishidan oldin yoʻlning oxirgi nomiga qarab hal qiling.", "Если с одной стороны объект, а с другой ничего, пустая сторона это пустой объект. А о маске решайте по последнему имени пути, до записи значения."),
    ],
  },
  {
    code: "ishnavis-roles", level: "MIDDLE", roles: ALL, difficulty: 3, skills: ["web-security-fundamentals", "data-structures"], needs: [],
    title: tr("Rights that come from other rights", "Boshqa huquqlardan kelgan huquqlar", "Права, которые приходят от других прав"),
    why: tr("Each firm now makes its own roles. Copying the same rights into every role went wrong twice, so a role should be able to build on others.", "Endi har bir firma oʻz rollarini tuzadi. Bir xil huquqlarni har rolga koʻchirish ikki marta xato bilan tugadi, shuning uchun rol boshqalariga tayanishi kerak.", "Теперь каждая фирма создаёт свои роли. Копирование одних и тех же прав дважды кончилось ошибкой, поэтому роль должна уметь опираться на другие."),
    files: [{
      file: "access/roles.js", environment: "JS",
      about: tr(
        "can(rules, role, action) says true or false. rules maps the name of a role to { from, may, never }, and each of the three lists may be missing. A role may do what stands in may of itself or of any role it is built from, over any number of steps. never forbids: a ban in the role itself or in any role it is built from is stronger than every may.",
        "can(rules, role, action) true yoki false deydi. rules rol nomini { from, may, never } bilan bogʻlaydi, uchala roʻyxatdan har biri boʻlmasligi mumkin. Rol oʻzining yoki istalgan qadamda tayangan rollarining may’ida turgan ishni qila oladi. never taqiqlaydi: rolning oʻzidagi yoki tayangan istalgan rolidagi taqiq har qanday may’dan kuchli.",
        "can(rules, role, action) отвечает true или false. rules сопоставляет имени роли { from, may, never }, любого из трёх списков может не быть. Роль может то, что стоит в may у неё самой или у любой роли, на которой она построена, через сколько угодно шагов. never запрещает: запрет у самой роли или у любой из тех, на которых она построена, сильнее любого may.",
      ),
      starter: `function can(rules, role, action) {
  return rules[role].may.includes(action);
}
`,
      review: [
        must("own", tr("A role may do what it says itself, and nothing else", "Rol oʻzida yozilganini qila oladi, boshqasini emas", "Роль может то, что в ней сказано, и ничего больше"),
          tr("reader may read. It must not be allowed to write.", "reader oʻqiy oladi. Yozishiga ruxsat boʻlmasligi kerak.", "reader может читать. Писать ему нельзя."),
          steps(`${RULES} return [can(rules, "reader", "read"), can(rules, "reader", "write")];`, [true, false])),
        must("built", tr("It may also do what the roles it is built from may do", "U tayangan rollari qila oladigan ishni ham qiladi", "Она может и то, что могут роли, на которых она построена"),
          tr("owner is built from editor, and editor from reader. The owner cannot read.", "owner editor’ga, editor esa reader’ga tayanadi. Lekin owner oʻqiy olmayapti.", "owner построен на editor, а editor на reader. И owner не может читать."),
          steps(`${RULES} return [can(rules, "editor", "read"), can(rules, "owner", "read"), can(rules, "owner", "send")];`, [true, true, true])),
        must("ban", tr("A ban is stronger than a right from another role", "Taqiq boshqa roldan kelgan huquqdan kuchli", "Запрет сильнее права от другой роли"),
          tr("guest is built from editor but must never send. It can.", "guest editor’ga tayanadi, lekin hech qachon yubormasligi kerak. U esa yubora olyapti.", "guest построен на editor, но отправлять ему нельзя никогда. А он может."),
          steps(`${RULES} return [can(rules, "guest", "write"), can(rules, "guest", "send")];`, [true, false])),
      ],
      qa: [
        must("circle", tr("Two roles are built from each other", "Ikki rol bir-biriga tayanadi", "Две роли построены друг на друге"),
          tr("Steps: a from b, b from a; a may read.\nExpected: both may read, nobody may write, and there is an answer.\nSeen: the page stops: “Maximum call stack size exceeded”.", "Qadamlar: a b’ga, b a’ga tayanadi; a oʻqiy oladi.\nKutilgan: ikkalasi oʻqiydi, hech kim yozmaydi va javob bor.\nKoʻrilgan: sahifa toʻxtaydi: “Maximum call stack size exceeded”.", "Шаги: a от b, b от a; a может читать.\nОжидалось: читать могут обе, писать никто, и ответ есть.\nПолучено: страница падает: «Maximum call stack size exceeded»."),
          steps('const rules = { a: { from: ["b"], may: ["read"] }, b: { from: ["a"] } }; return [can(rules, "b", "read"), can(rules, "a", "read"), can(rules, "b", "write")];', [true, true, false])),
        must("unknown", tr("A role that was deleted", "Oʻchirilgan rol", "Удалённая роль"),
          tr("Steps: ask for a role that is not there; ask for one built from it.\nExpected: false for the first; the second keeps its own rights.\nSeen: an error. Somebody without rights must simply get a no.", "Qadamlar: yoʻq rol haqida soʻrash; unga tayangan rol haqida soʻrash.\nKutilgan: birinchisiga false; ikkinchisida oʻz huquqlari qoladi.\nKoʻrilgan: xato. Huquqsiz odam shunchaki “yoʻq” olishi kerak.", "Шаги: вопрос о роли, которой нет; вопрос о построенной на ней.\nОжидалось: для первой false; у второй остаются свои права.\nПолучено: ошибка. Человек без прав должен просто получить «нет»."),
          steps('const rules = { clerk: { from: ["gone"], may: ["read"] } }; return [can(rules, "gone", "read"), can(rules, "clerk", "read"), can(rules, "clerk", "write")];', [false, true, false])),
        must("far-ban", tr("A ban two steps away", "Ikki qadam naridagi taqiq", "Запрет в двух шагах"),
          tr("Steps: trainee never deletes; helper from trainee; boss from helper, and boss itself may delete.\nExpected: false, the ban comes along.\nSeen: true.", "Qadamlar: trainee hech qachon oʻchirmaydi; helper trainee’ga, boss helper’ga tayanadi, boss’ning oʻzida delete bor.\nKutilgan: false, taqiq birga keladi.\nKoʻrilgan: true.", "Шаги: trainee никогда не удаляет; helper от trainee; boss от helper, и у самого boss есть delete.\nОжидалось: false, запрет приходит вместе.\nПолучено: true."),
          steps('const rules = { trainee: { never: ["delete"] }, helper: { from: ["trainee"] }, boss: { from: ["helper"], may: ["delete"] } }; return can(rules, "boss", "delete");', false)),
      ],
    }],
    hints: [
      tr("Do not ask for the right yet. First: which roles does somebody have in truth, all steps taken together?", "Huquqni hali soʻramang. Avval: hamma qadamlar bilan birga odamda aslida qaysi rollar bor?", "Пока не спрашивайте о праве. Сначала: какие роли у человека есть на самом деле, со всеми шагами?"),
      tr("Collect the roles into a Set and go on only from those that were not in it yet. That ends every circle.", "Rollarni Set’ga yigʻing va faqat unda hali boʻlmaganlaridan davom eting. Shunda har qanday aylana tugaydi.", "Собирайте роли в Set и идите дальше только от тех, которых в нём ещё не было. Так заканчивается любой круг."),
      tr("When you have all roles, two questions are left: does any of them forbid it, and does any of them allow it? In this order.", "Hamma rollar yigʻilgach, ikki savol qoladi: birortasi taqiqlaydimi va birortasi ruxsat beradimi? Aynan shu tartibda.", "Когда все роли собраны, остаются два вопроса: запрещает ли это хоть одна и разрешает ли хоть одна? Именно в таком порядке."),
    ],
  },
];
