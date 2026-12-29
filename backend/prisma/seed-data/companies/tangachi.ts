import type { SeedCompany } from "./types.js";

/** Payments between shops and their customers. Rooms: Cloud Data Center. */
export const TANGACHI: SeedCompany = {
  code: "tangachi",
  name: "Tangachi",
  industry: "FINTECH",
  buildingId: "cloud-data-center",
  technologies: ["typescript", "javascript", "nodejs", "postgresql", "redis", "docker", "linux", "git"],
  hiringStages: ["SCREENING", "ASSESSMENT", "TECHNICAL_INTERVIEW", "FINAL_INTERVIEW"],
  tagline: {
    en: "Payments for small shops, counted to the last coin.",
    uz: "Kichik doʻkonlar uchun toʻlovlar, oxirgi tangasigacha hisoblangan.",
    ru: "Платежи для небольших магазинов, сосчитанные до последней монеты.",
  },
  about: {
    en: "Tangachi takes payments for small shops and shows them every evening what has arrived. Mistakes here cost somebody money, so changes are slow, careful and always looked at by two people.",
    uz: "Tangachi kichik doʻkonlar uchun toʻlovlarni qabul qiladi va har oqshom qancha tushganini koʻrsatadi. Bu yerda xato kimningdir puliga tushadi, shuning uchun oʻzgarishlar shoshmasdan, ehtiyotkorlik bilan qilinadi va ularni doim ikki kishi koʻrib chiqadi.",
    ru: "Tangachi принимает платежи для небольших магазинов и каждый вечер показывает, что поступило. Ошибки здесь стоят кому-то денег, поэтому изменения делают не спеша, осторожно, и их всегда смотрят двое.",
  },
  product: {
    en: "A payment page, a daily report for shops and an internal ledger that never forgets a line.",
    uz: "Toʻlov sahifasi, doʻkonlar uchun kunlik hisobot va birorta qatorni ham unutmaydigan ichki hisob daftari.",
    ru: "Страница оплаты, ежедневный отчёт для магазинов и внутренняя книга учёта, которая не забывает ни строки.",
  },
  culture: [
    { en: "Two people look at every change, whoever wrote it.", uz: "Kim yozganidan qatʼi nazar, har bir oʻzgarishni ikki kishi koʻradi.", ru: "Каждое изменение смотрят двое, кто бы его ни написал." },
    { en: "After a fault we write down what happened, never who was guilty.", uz: "Nosozlikdan keyin nima boʻlganini yozamiz, kim aybdorligini emas.", ru: "После сбоя мы записываем, что произошло, а не кто виноват." },
    { en: "Money is counted in whole numbers. Always.", uz: "Pul faqat butun sonlarda hisoblanadi. Doim.", ru: "Деньги считают в целых числах. Всегда." },
  ],
  aiRule: {
    en: "AI assistants may be used in the assessment. Customer data and internal code never go into an outside tool.",
    uz: "Texnik topshiriqda sunʼiy intellekt yordamchilaridan foydalanish mumkin. Mijozlar maʼlumoti va ichki kod hech qachon tashqi vositaga kiritilmaydi.",
    ru: "В техническом задании можно пользоваться ИИ-помощниками. Данные клиентов и внутренний код никогда не попадают во внешние инструменты.",
  },
  departments: [
    { code: "people", name: { en: "People", uz: "Kadrlar", ru: "Персонал" }, about: { en: "Hiring, and the safety training of every newcomer.", uz: "Ishga qabul qilish va har bir yangi xodimning xavfsizlik boʻyicha oʻquvi.", ru: "Найм и обучение безопасности для каждого новичка." } },
    { code: "payments", name: { en: "Payments", uz: "Toʻlovlar", ru: "Платежи" }, about: { en: "The payment page, the ledger and the reports.", uz: "Toʻlov sahifasi, hisob daftari va hisobotlar.", ru: "Страница оплаты, книга учёта и отчёты." } },
    { code: "operations", name: { en: "Operations", uz: "Ekspluatatsiya", ru: "Эксплуатация" }, about: { en: "Watches the systems day and night.", uz: "Tizimlarni kechayu kunduz kuzatadi.", ru: "Следит за системами днём и ночью." } },
    { code: "security", name: { en: "Security", uz: "Xavfsizlik", ru: "Безопасность" }, about: { en: "Looks at every change that touches money or personal data.", uz: "Pul yoki shaxsiy maʼlumotga tegadigan har bir oʻzgarishni koʻrib chiqadi.", ru: "Смотрит каждое изменение, которое касается денег или личных данных." } },
    { code: "quality", name: { en: "Quality", uz: "Sifat nazorati", ru: "Качество" }, about: { en: "Repeats every payment case before a release.", uz: "Reliz oldidan toʻlovning har bir holatini qayta tekshiradi.", ru: "Перед релизом повторяет все случаи оплаты." } },
  ],
  people: [
    {
      code: "farhod", department: "security", staffId: "receptionist",
      name: { en: "Farhod", uz: "Farhod", ru: "Фарход" },
      title: { en: "Security desk", uz: "Xavfsizlik posti", ru: "Пост охраны" },
      says: { en: "Good day. Visitors may go everywhere the doors open for them. The recruiter is here by the entrance.", uz: "Yaxshi kun tilayman. Mehmonlar eshik ochilgan hamma joyga kirishi mumkin. Kadrlar boʻyicha mutaxassis shu yerda, kirish yonida.", ru: "Добрый день. Посетителям можно всюду, где для них открываются двери. Специалист по найму здесь, у входа." },
    },
    {
      code: "zilola", department: "people", staffId: "recruiter",
      name: { en: "Zilola", uz: "Zilola", ru: "Зилола" },
      title: { en: "Recruiter", uz: "Kadrlar boʻyicha mutaxassis", ru: "Специалист по найму" },
      says: { en: "Our selection is longer: the last talk is with somebody from another team. We offer no internships, because a newcomer here needs firm basics.", uz: "Bizda tanlov uzunroq: oxirgi suhbatni boshqa jamoa vakili oʻtkazadi. Stajirovka taklif qilmaymiz, chunki bu yerda yangi xodimga mustahkam asos kerak.", ru: "Отбор у нас длиннее: последний разговор проводит человек из другой команды. Стажировок нет, потому что новичку здесь нужна прочная база." },
    },
    {
      code: "sherzod", department: "payments", staffId: "team-lead",
      name: { en: "Sherzod", uz: "Sherzod", ru: "Шерзод" },
      title: { en: "Team lead", uz: "Jamoa rahbari", ru: "Тимлид" },
      says: { en: "My favourite interview question: what happens when the same payment arrives twice?", uz: "Suhbatdagi sevimli savolim: bitta toʻlov ikki marta kelsa, nima boʻladi?", ru: "Мой любимый вопрос на собеседовании: что будет, если один и тот же платёж придёт дважды?" },
    },
    {
      code: "gulnora", department: "operations", staffId: "operator-1",
      name: { en: "Gulnora", uz: "Gulnora", ru: "Гульнора" },
      title: { en: "Operations engineer", uz: "Ekspluatatsiya muhandisi", ru: "Инженер эксплуатации" },
      says: { en: "A green wall means a boring shift. We like boring.", uz: "Ekranlar yashil boʻlsa, smena zerikarli oʻtadi. Bizga zerikarlisi yoqadi.", ru: "Зелёные экраны означают скучную смену. Мы любим скучные." },
    },
    {
      code: "olim", department: "operations", staffId: "engineer",
      name: { en: "Olim", uz: "Olim", ru: "Олим" },
      title: { en: "Infrastructure engineer", uz: "Infratuzilma muhandisi", ru: "Инженер инфраструктуры" },
      says: { en: "We switch one of these machines off on purpose every month. Better we find out than a customer.", uz: "Har oy shu mashinalardan birini ataylab oʻchiramiz. Muammoni mijoz emas, biz topganimiz maʼqul.", ru: "Каждый месяц мы нарочно выключаем одну из этих машин. Лучше проблему найдём мы, чем клиент." },
    },
    {
      code: "umida", department: "security",
      name: { en: "Umida", uz: "Umida", ru: "Умида" },
      title: { en: "Security engineer", uz: "Xavfsizlik muhandisi", ru: "Инженер безопасности" },
      says: { en: "I do not ask whether an input is wrong. I ask what happens when it is.", uz: "Kiritilgan maʼlumot notoʻgʻrimi, deb soʻramayman. Notoʻgʻri boʻlsa nima boʻladi, deb soʻrayman.", ru: "Я не спрашиваю, неверен ли ввод. Я спрашиваю, что произойдёт, если он неверен." },
    },
    {
      code: "anvar", department: "quality",
      name: { en: "Anvar", uz: "Anvar", ru: "Анвар" },
      title: { en: "QA engineer", uz: "QA muhandisi", ru: "QA-инженер" },
      says: { en: "My list of payment cases has 214 lines. Each one was once a surprise.", uz: "Toʻlov holatlari roʻyxatimda 214 qator bor. Ularning har biri bir paytlar kutilmagan hodisa boʻlgan.", ru: "В моём списке случаев оплаты 214 строк. Каждая когда-то была сюрпризом." },
    },
  ],
  vacancies: [
    {
      code: "tangachi-backend-junior", department: "payments", role: "BACKEND", kind: "JOB", level: "JUNIOR", format: "OFFICE", pay: [10_500, 11_500],
      title: { en: "Junior backend developer", uz: "Junior backend dasturchi", ru: "Младший бэкенд-разработчик" },
      summary: { en: "You work on the reports shops get every evening and on the checks around them.", uz: "Doʻkonlar har oqshom oladigan hisobotlar va ularning tekshiruvlari ustida ishlaysiz.", ru: "Вы работаете над отчётами, которые магазины получают каждый вечер, и над проверками вокруг них." },
      duties: [
        { en: "Write queries whose sums agree with the ledger", uz: "Yigʻindisi hisob daftariga mos keladigan soʻrovlar yozish", ru: "Писать запросы, суммы которых сходятся с книгой учёта" },
        { en: "Make endpoints safe against repeated and wrong requests", uz: "Endpointlarni takroriy va notoʻgʻri soʻrovlardan himoyalash", ru: "Делать эндпоинты устойчивыми к повторным и неверным запросам" },
        { en: "Describe every change so that a second person can check it", uz: "Har bir oʻzgarishni ikkinchi odam tekshira oladigan qilib tavsiflash", ru: "Описывать каждое изменение так, чтобы второй человек мог его проверить" },
      ],
      expectations: [
        { en: "You are careful rather than fast", uz: "Tezlikdan koʻra ehtiyotkorlikni afzal koʻrasiz", ru: "Вы скорее внимательны, чем быстры" },
        { en: "You say at once when you have made a mistake", uz: "Xato qilsangiz, darhol aytasiz", ru: "Вы сразу говорите, если ошиблись" },
      ],
      skills: [
        { code: "nodejs", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: true },
        { code: "rest-api-design", level: "BEGINNER", required: true },
        { code: "data-modeling", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "tangachi-frontend-junior", department: "payments", role: "FRONTEND", kind: "JOB", level: "JUNIOR", format: "OFFICE", pay: [10_000, 11_500],
      title: { en: "Junior frontend developer", uz: "Junior frontend dasturchi", ru: "Младший фронтенд-разработчик" },
      summary: { en: "You look after the payment page: few fields, no room for doubt.", uz: "Toʻlov sahifasi uchun javob berasiz: maydonlar kam, shubhaga oʻrin yoʻq.", ru: "Вы отвечаете за страницу оплаты: мало полей и никаких сомнений у покупателя." },
      duties: [
        { en: "Build forms that explain what is wrong and where", uz: "Nima va qayerda xato ekanini tushuntiradigan formalar yaratish", ru: "Делать формы, которые объясняют, что и где не так" },
        { en: "Prevent a double payment when somebody presses twice", uz: "Tugma ikki marta bosilganda ikki marta toʻlov boʻlishining oldini olish", ru: "Не допускать двойной оплаты, если кнопку нажали дважды" },
        { en: "Test the page with a screen reader and by keyboard", uz: "Sahifani ekran oʻquvchi dastur va klaviatura bilan tekshirish", ru: "Проверять страницу с экранным диктором и с клавиатуры" },
      ],
      expectations: [
        { en: "You know why the browser’s check is never enough", uz: "Brauzerdagi tekshiruv nega yetarli emasligini bilasiz", ru: "Вы знаете, почему проверки в браузере никогда не достаточно" },
        { en: "You read an error message to its end", uz: "Xato xabarini oxirigacha oʻqiysiz", ru: "Вы дочитываете сообщение об ошибке до конца" },
      ],
      skills: [
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: true },
        { code: "git-workflow", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "tangachi-fullstack-junior", department: "payments", role: "FULLSTACK", kind: "JOB", level: "JUNIOR", format: "HYBRID", pay: [10_500, 11_500],
      title: { en: "Junior full-stack developer", uz: "Junior full-stack dasturchi", ru: "Младший full-stack-разработчик" },
      summary: { en: "You build the tool our own support team uses to look up a payment.", uz: "Yordam xizmatimiz toʻlovni qidirib topadigan ichki dasturni yaratasiz.", ru: "Вы делаете внутреннюю программу, в которой наша поддержка ищет платежи." },
      duties: [
        { en: "Add searches and filters from the table to the screen", uz: "Jadvaldan ekrangacha qidiruv va filtrlar qoʻshish", ru: "Добавлять поиск и фильтры от таблицы до экрана" },
        { en: "Show each colleague only what the role allows", uz: "Har bir hamkasbga faqat roli ruxsat bergan maʼlumotni koʻrsatish", ru: "Показывать каждому коллеге только то, что разрешает его роль" },
        { en: "Leave a trace of who looked at what", uz: "Kim nimani koʻrganini qayd etib borish", ru: "Записывать, кто что смотрел" },
      ],
      expectations: [
        { en: "You ask who is allowed to see something before you show it", uz: "Biror narsani koʻrsatishdan oldin uni kim koʻrishi mumkinligini soʻraysiz", ru: "Прежде чем что-то показать, вы спрашиваете, кому это можно видеть" },
      ],
      skills: [
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "nodejs", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: true },
        { code: "secure-authentication", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "tangachi-fullstack-junior-plus", department: "payments", role: "FULLSTACK", kind: "JOB", level: "JUNIOR_PLUS", format: "HYBRID", pay: [13_500,15_500],
      title: { en: "Junior+ full-stack developer", uz: "Junior+ full-stack dasturchi", ru: "Full-stack-разработчик Junior+" },
      summary: { en: "You make payouts, statements and limits that agree with the ledger to the last tiyin.", uz: "Ledger bilan oxirgi tiyingacha mos keladigan toʻlovlar, koʻchirmalar va cheklovlarni yaratasiz.", ru: "Вы делаете выплаты, выписки и ограничения, которые сходятся с ledger до последнего тийина." },
      duties: [
        { en: "Count money in whole numbers and prove that the sum is right", uz: "Pulni butun sonlarda hisoblash va yigʻindi toʻgʻriligini isbotlash", ru: "Считать деньги в целых числах и доказывать, что сумма верна" },
        { en: "Build limits that stop a thief and not a customer", uz: "Mijozni emas, oʻgʻrini toʻxtatadigan cheklovlar yaratish", ru: "Делать ограничения, которые останавливают вора, а не клиента" },
        { en: "Show a shop when and why its balance changed", uz: "Doʻkonga qoldigʻi qachon va nega oʻzgarganini koʻrsatish", ru: "Показывать магазину, когда и почему изменился остаток" },
      ],
      expectations: [
        { en: "You never round without asking", uz: "Soʻramasdan hech qachon yaxlitlamaysiz", ru: "Вы никогда не округляете без вопроса" },
        { en: "You check a colleague’s sum as carefully as your own", uz: "Hamkasbingiz hisobini oʻzingiznikidek diqqat bilan tekshirasiz", ru: "Вы проверяете расчёт коллеги так же внимательно, как свой" },
      ],
      skills: [
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: true },
        { code: "data-modeling", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "tangachi-backend-middle", department: "payments", role: "BACKEND", kind: "JOB", level: "MIDDLE", format: "OFFICE", pay: [21_000,25_000],
      title: { en: "Middle backend developer", uz: "Middle backend dasturchi", ru: "Бэкенд-разработчик Middle" },
      summary: { en: "You are responsible for money between two systems: repeated calls, reconciliation, transfers.", uz: "Ikki tizim orasidagi pul uchun javob berasiz: takroriy soʻrovlar, solishtirish, oʻtkazmalar.", ru: "Вы отвечаете за деньги между двумя системами: повторные вызовы, сверка, переводы." },
      duties: [
        { en: "Design operations that may be repeated without harm", uz: "Zararsiz takrorlasa boʻladigan amallarni loyihalash", ru: "Проектировать операции, которые можно повторять без вреда" },
        { en: "Find each difference between our ledger and the bank’s list", uz: "Ledger’imiz va bank roʻyxati orasidagi har bir farqni topish", ru: "Находить каждое расхождение между нашим ledger и списком банка" },
        { en: "Write down what was learnt after a fault, without blaming anybody", uz: "Nosozlikdan keyin hech kimni ayblamay, nima oʻrganilganini yozish", ru: "Записывать выводы после сбоя, никого не обвиняя" },
      ],
      expectations: [
        { en: "You ask what happens when the power goes out in the middle", uz: "Yarim yoʻlda elektr oʻchsa nima boʻlishini soʻraysiz", ru: "Вы спрашиваете, что будет, если посередине отключат электричество" },
        { en: "You would rather refuse a payment than make it twice", uz: "Toʻlovni ikki marta qilgandan koʻra, rad etishni afzal koʻrasiz", ru: "Вы скорее отклоните платёж, чем проведёте его дважды" },
      ],
      skills: [
        { code: "nodejs", level: "INTERMEDIATE", required: true },
        { code: "sql-fundamentals", level: "INTERMEDIATE", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: true },
        { code: "data-modeling", level: "INTERMEDIATE", required: false },
      ],
    },
  ],
};
