import type { SeedCompany } from "./types.js";

/** Online shop. Rooms: Company Headquarters. */
export const KARVONSOY: SeedCompany = {
  code: "karvonsoy",
  name: "Karvonsoy",
  industry: "ECOMMERCE",
  buildingId: "company-hq",
  technologies: ["html", "css", "javascript", "react", "nodejs", "express", "postgresql", "git"],
  hiringStages: ["SCREENING", "ASSESSMENT", "TECHNICAL_INTERVIEW"],
  tagline: {
    en: "An online shop for things made by small workshops.",
    uz: "Kichik ustaxonalar mahsulotlari uchun onlayn doʻkon.",
    ru: "Интернет-магазин изделий небольших мастерских.",
  },
  about: {
    en: "Karvonsoy sells tableware, textiles and furniture from small workshops and delivers them to the regions. Its developers look after everything a customer sees and everything that happens after the order button.",
    uz: "Karvonsoy kichik ustaxonalarning idish-tovoq, gazlama va mebellarini sotadi hamda viloyatlarga yetkazib beradi. Dasturchilar xaridor koʻradigan hamma narsa va buyurtma tugmasidan keyingi butun jarayon uchun javob beradi.",
    ru: "Karvonsoy продаёт посуду, текстиль и мебель небольших мастерских и доставляет их в регионы. Разработчики отвечают за всё, что видит покупатель, и за всё, что происходит после кнопки заказа.",
  },
  product: {
    en: "The shop with its catalogue, basket and order page, and an office tool where workshops add their goods.",
    uz: "Katalog, savat va buyurtma sahifasi bor doʻkon hamda ustaxonalar oʻz mahsulotini qoʻshadigan ichki dastur.",
    ru: "Магазин с каталогом, корзиной и страницей заказа и внутренняя программа, где мастерские добавляют свои товары.",
  },
  culture: [
    { en: "Small changes go live often; a change nobody can review in half an hour is split.", uz: "Kichik oʻzgarishlar tez-tez chiqariladi; yarim soatda koʻrib chiqib boʻlmaydigan oʻzgarish boʻlaklarga ajratiladi.", ru: "Небольшие изменения выходят часто; изменение, которое нельзя проверить за полчаса, делят на части." },
    { en: "Every page must work on an old phone with a slow connection.", uz: "Har bir sahifa eski telefonda va sekin internetda ham ishlashi shart.", ru: "Каждая страница должна работать на старом телефоне и при медленной связи." },
    { en: "Whoever is stuck for half an hour asks. Nobody is blamed for a question.", uz: "Yarim soat toʻxtab qolgan odam soʻraydi. Savol uchun hech kim ayblanmaydi.", ru: "Кто застрял на полчаса, тот спрашивает. За вопросы никого не ругают." },
  ],
  aiRule: {
    en: "AI assistants are allowed at work and in the assessment. You must be able to explain every line you hand in.",
    uz: "Sunʼiy intellekt yordamchilaridan ishda ham, texnik topshiriqda ham foydalanish mumkin. Topshirgan har bir qatoringizni tushuntira olishingiz shart.",
    ru: "ИИ-помощниками можно пользоваться и в работе, и в техническом задании. Но вы должны уметь объяснить каждую сданную строку.",
  },
  departments: [
    { code: "management", name: { en: "Management", uz: "Rahbariyat", ru: "Руководство" }, about: { en: "Decides what the company does next.", uz: "Kompaniya keyin nima qilishini hal qiladi.", ru: "Решает, чем компания займётся дальше." } },
    { code: "people", name: { en: "People", uz: "Kadrlar", ru: "Персонал" }, about: { en: "Vacancies, applications and the first weeks of newcomers.", uz: "Vakansiyalar, arizalar va yangi xodimlarning birinchi haftalari.", ru: "Вакансии, заявки и первые недели новичков." } },
    { code: "product", name: { en: "Product", uz: "Mahsulot", ru: "Продукт" }, about: { en: "Turns what customers need into tickets with clear criteria.", uz: "Xaridorlar ehtiyojini aniq mezonli vazifalarga aylantiradi.", ru: "Превращает потребности покупателей в задачи с ясными критериями." } },
    { code: "engineering", name: { en: "Engineering", uz: "Dasturlash", ru: "Разработка" }, about: { en: "Builds and runs the shop: pages, server and database.", uz: "Doʻkonni quradi va ishlatib turadi: sahifalar, server va maʼlumotlar bazasi.", ru: "Создаёт и поддерживает магазин: страницы, сервер и базу данных." } },
    { code: "quality", name: { en: "Quality", uz: "Sifat nazorati", ru: "Качество" }, about: { en: "Tries to break every change before a customer does.", uz: "Har bir oʻzgarishni xaridordan oldin “sindirib” koʻradi.", ru: "Пытается сломать каждое изменение раньше покупателя." } },
  ],
  people: [
    {
      code: "saodat", department: "people", staffId: "receptionist",
      name: { en: "Saodat", uz: "Saodat", ru: "Саодат" },
      title: { en: "Office coordinator", uz: "Ofis koordinatori", ru: "Координатор офиса" },
      says: { en: "Welcome to Karvonsoy. Our recruiter is in the lounge, the developers are one floor up.", uz: "Karvonsoyga xush kelibsiz. Kadrlar boʻyicha mutaxassis dam olish zonasida, dasturchilar bir qavat tepada.", ru: "Добро пожаловать в Karvonsoy. Специалист по найму сейчас в зоне отдыха, разработчики этажом выше." },
    },
    {
      code: "dilnoza", department: "people", staffId: "recruiter",
      name: { en: "Dilnoza", uz: "Dilnoza", ru: "Дилноза" },
      title: { en: "Recruiter", uz: "Kadrlar boʻyicha mutaxassis", ru: "Специалист по найму" },
      says: { en: "I read every application myself. Verified skills and one finished project tell me more than a long list of technologies.", uz: "Har bir arizani oʻzim oʻqiyman. Tasdiqlangan koʻnikmalar va bitta tugallangan loyiha uzun texnologiyalar roʻyxatidan koʻproq narsa aytadi.", ru: "Я сама читаю каждую заявку. Подтверждённые навыки и один законченный проект говорят больше, чем длинный список технологий." },
    },
    {
      code: "rustam", department: "management", staffId: "ceo",
      name: { en: "Rustam", uz: "Rustam", ru: "Рустам" },
      title: { en: "Director", uz: "Direktor", ru: "Директор" },
      says: { en: "We began with twelve workshops and a spreadsheet. Now the spreadsheet is a program, and somebody has to write it well.", uz: "Biz oʻn ikkita ustaxona va bitta jadval bilan boshlaganmiz. Endi oʻsha jadval dasturga aylandi, uni kimdir yaxshi yozishi kerak.", ru: "Мы начинали с двенадцати мастерских и одной таблицы. Теперь таблица стала программой, и кто-то должен хорошо её писать." },
    },
    {
      code: "madina", department: "product", staffId: "project-manager",
      name: { en: "Madina", uz: "Madina", ru: "Мадина" },
      title: { en: "Product manager", uz: "Mahsulot menejeri", ru: "Менеджер продукта" },
      says: { en: "A good ticket says who needs it, why, and how we will know that it is done. If mine does not, ask me before you start.", uz: "Yaxshi vazifada kimga, nima uchun kerakligi va bitganini qanday bilishimiz yoziladi. Menikida shu boʻlmasa, boshlashdan oldin soʻrang.", ru: "В хорошей задаче сказано, кому и зачем это нужно и как мы поймём, что готово. Если в моей этого нет, спросите до начала работы." },
    },
    {
      code: "nargiza", department: "engineering", staffId: "team-lead",
      name: { en: "Nargiza", uz: "Nargiza", ru: "Наргиза" },
      title: { en: "Team lead", uz: "Jamoa rahbari", ru: "Тимлид" },
      says: { en: "In an interview I ask you to change your own code a little. Whoever understands it does that calmly.", uz: "Suhbatda oʻz kodingizni biroz oʻzgartirishingizni soʻrayman. Uni tushungan odam buni xotirjam bajaradi.", ru: "На собеседовании я прошу немного изменить ваш собственный код. Кто его понимает, делает это спокойно." },
    },
    {
      code: "jasur", department: "engineering", staffId: "developer-1",
      name: { en: "Jasur", uz: "Jasur", ru: "Жасур" },
      title: { en: "Frontend developer", uz: "Frontend dasturchi", ru: "Фронтенд-разработчик" },
      says: { en: "This week it is the basket: it must survive a page reload. Small task, many edge cases.", uz: "Bu hafta savat ustida ishlayapman: u sahifa yangilanganda ham saqlanib qolishi kerak. Vazifa kichik, chekka holatlar koʻp.", ru: "На этой неделе я занят корзиной: она должна пережить перезагрузку страницы. Задача маленькая, крайних случаев много." },
    },
    {
      code: "kamola", department: "quality",
      name: { en: "Kamola", uz: "Kamola", ru: "Камола" },
      title: { en: "QA engineer", uz: "QA muhandisi", ru: "QA-инженер" },
      says: { en: "I order a teapot for minus one piece every morning. So far the shop refuses.", uz: "Har kuni ertalab minus bitta choynak buyurtma qilaman. Hozircha doʻkon rad etyapti.", ru: "Каждое утро я заказываю чайник в количестве минус одна штука. Пока магазин отказывает." },
    },
  ],
  vacancies: [
    {
      code: "karvonsoy-frontend-junior", department: "engineering", role: "FRONTEND", kind: "JOB", level: "JUNIOR", format: "HYBRID", pay: [9500, 11_000],
      title: { en: "Junior frontend developer", uz: "Junior frontend dasturchi", ru: "Младший фронтенд-разработчик" },
      summary: { en: "You build and repair the pages customers buy on: the catalogue, the product page and the basket.", uz: "Xaridorlar foydalanadigan sahifalarni yaratasiz va tuzatasiz: katalog, mahsulot sahifasi va savat.", ru: "Вы создаёте и исправляете страницы, на которых покупают: каталог, карточку товара и корзину." },
      duties: [
        { en: "Build page parts from a finished design in HTML, CSS and JavaScript", uz: "Tayyor dizayn asosida sahifa qismlarini HTML, CSS va JavaScript’da yaratish", ru: "Верстать части страниц по готовому дизайну на HTML, CSS и JavaScript" },
        { en: "Find and repair faults reported by QA", uz: "QA xabar qilgan xatolarni topib tuzatish", ru: "Находить и исправлять ошибки, о которых сообщает QA" },
        { en: "Keep pages usable by keyboard and on small screens", uz: "Sahifalar klaviatura bilan va kichik ekranda ham qulay ishlashini taʼminlash", ru: "Следить, чтобы страницами можно было пользоваться с клавиатуры и на маленьких экранах" },
        { en: "Hand in changes as small pull requests and answer the review", uz: "Oʻzgarishlarni kichik pull request’lar bilan topshirish va tekshiruv izohlariga javob berish", ru: "Сдавать изменения небольшими pull request’ами и отвечать на замечания" },
      ],
      expectations: [
        { en: "You can explain how your page works without the framework’s name", uz: "Sahifangiz qanday ishlashini freymvork nomisiz tushuntira olasiz", ru: "Вы можете объяснить, как работает ваша страница, не называя фреймворк" },
        { en: "You ask when a requirement is unclear", uz: "Talab tushunarsiz boʻlsa, soʻraysiz", ru: "Вы спрашиваете, когда требование неясно" },
      ],
      skills: [
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "git-workflow", level: "BEGINNER", required: true },
        { code: "rest-api-design", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "karvonsoy-fullstack-junior", department: "engineering", role: "FULLSTACK", kind: "JOB", level: "JUNIOR", format: "OFFICE", pay: [10_000, 11_500],
      title: { en: "Junior full-stack developer", uz: "Junior full-stack dasturchi", ru: "Младший full-stack-разработчик" },
      summary: { en: "You work on the tool in which workshops add their goods: its forms, its API and the tables behind it.", uz: "Ustaxonalar mahsulot qoʻshadigan dastur ustida ishlaysiz: uning formalari, API’si va ortidagi jadvallar.", ru: "Вы работаете над программой, где мастерские добавляют товары: над её формами, API и таблицами за ними." },
      duties: [
        { en: "Add fields and checks to existing forms and endpoints", uz: "Mavjud forma va endpointlarga maydon va tekshiruvlar qoʻshish", ru: "Добавлять поля и проверки в существующие формы и эндпоинты" },
        { en: "Write SQL queries for lists and reports", uz: "Roʻyxat va hisobotlar uchun SQL soʻrovlar yozish", ru: "Писать SQL-запросы для списков и отчётов" },
        { en: "Return clear errors when a workshop sends wrong data", uz: "Ustaxona notoʻgʻri maʼlumot yuborsa, tushunarli xato qaytarish", ru: "Возвращать понятные ошибки, если мастерская прислала неверные данные" },
      ],
      expectations: [
        { en: "You know which check belongs in the browser and which on the server", uz: "Qaysi tekshiruv brauzerda, qaysi biri serverda boʻlishi kerakligini bilasiz", ru: "Вы знаете, какая проверка нужна в браузере, а какая на сервере" },
        { en: "You try your change by hand before you hand it in", uz: "Oʻzgarishni topshirishdan oldin oʻzingiz sinab koʻrasiz", ru: "Вы сами пробуете своё изменение, прежде чем сдать его" },
      ],
      skills: [
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "nodejs", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "git-workflow", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "karvonsoy-frontend-intern", department: "engineering", role: "FRONTEND", kind: "INTERNSHIP", level: "JUNIOR", format: "OFFICE", pay: [4500, 5000],
      title: { en: "Frontend intern", uz: "Frontend stajyor", ru: "Стажёр-фронтендер" },
      summary: { en: "A paid internship next to an experienced colleague: small tasks, much feedback.", uz: "Tajribali hamkasb yonida haq toʻlanadigan stajirovka: kichik vazifalar, koʻp fikr-mulohaza.", ru: "Оплачиваемая стажировка рядом с опытным коллегой: небольшие задачи и много обратной связи." },
      duties: [
        { en: "Correct texts, spacing and colours on existing pages", uz: "Mavjud sahifalarda matn, oraliq va ranglarni toʻgʻrilash", ru: "Исправлять тексты, отступы и цвета на существующих страницах" },
        { en: "Build one small page part a sprint with your mentor", uz: "Har sprintda mentor bilan bitta kichik sahifa qismini yaratish", ru: "За спринт вместе с ментором делать одну небольшую часть страницы" },
      ],
      expectations: [
        { en: "You finish what you begin and say in time when you cannot", uz: "Boshlagan ishingizni tugatasiz, uddalay olmasangiz, vaqtida aytasiz", ru: "Вы заканчиваете начатое и вовремя говорите, если не получается" },
      ],
      skills: [
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "javascript", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "karvonsoy-frontend-junior-plus", department: "engineering", role: "FRONTEND", kind: "JOB", level: "JUNIOR_PLUS", format: "HYBRID", pay: [13_000,15_000],
      title: { en: "Junior+ frontend developer", uz: "Junior+ frontend dasturchi", ru: "Фронтенд-разработчик Junior+" },
      summary: { en: "You take over whole parts of the shop: coupons, reservations, the search and its filters.", uz: "Doʻkonning butun qismlarini oʻz zimmangizga olasiz: kuponlar, band qilish, qidiruv va filtrlar.", ru: "Вы берёте на себя целые части магазина: купоны, бронь, поиск и фильтры." },
      duties: [
        { en: "Turn a rule of the shop into code that also holds for the odd cases", uz: "Doʻkon qoidasini gʻalati holatlarda ham ishlaydigan kodga aylantirish", ru: "Превращать правило магазина в код, который верен и в необычных случаях" },
        { en: "Agree with the backend on what an endpoint returns", uz: "Endpoint nima qaytarishini backend bilan kelishish", ru: "Договариваться с бэкендом, что возвращает эндпоинт" },
        { en: "Help an intern to read an error message", uz: "Amaliyotchiga xato xabarini oʻqishda yordam berish", ru: "Помогать стажёру читать сообщения об ошибках" },
      ],
      expectations: [
        { en: "You have closed tickets on your own before", uz: "Avval mustaqil vazifa yopgansiz", ru: "Вы уже закрывали задачи самостоятельно" },
        { en: "You say what you left out, and why", uz: "Nimani qoldirganingizni va nima uchunligini aytasiz", ru: "Вы говорите, что не вошло в работу и почему" },
      ],
      skills: [
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "problem-solving", level: "BEGINNER", required: true },
        { code: "rest-api-design", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "karvonsoy-fullstack-middle", department: "engineering", role: "FULLSTACK", kind: "JOB", level: "MIDDLE", format: "OFFICE", pay: [20_000,24_000],
      title: { en: "Middle full-stack developer", uz: "Middle full-stack dasturchi", ru: "Full-stack-разработчик Middle" },
      summary: { en: "You keep the shop standing on a Saturday: loading, storing and importing goods without surprises.", uz: "Shanba kuni ham doʻkon ishlab turishi siz bilan: mahsulotlarni kutilmagan holatlarsiz yuklash, saqlash va import qilish.", ru: "Благодаря вам магазин выдерживает субботу: загрузка, хранение и импорт товаров без сюрпризов." },
      duties: [
        { en: "Find out why something is slow before changing it", uz: "Biror narsa nega sekinligini uni oʻzgartirishdan oldin aniqlash", ru: "Выяснять, почему что-то медленно, прежде чем это менять" },
        { en: "Plan what happens when a server does not answer", uz: "Server javob bermaganda nima boʻlishini oldindan rejalashtirish", ru: "Продумывать, что будет, если сервер не ответит" },
        { en: "Review the work of others kindly and exactly", uz: "Boshqalarning ishini xushmuomala va aniq tekshirish", ru: "Проверять чужую работу доброжелательно и точно" },
      ],
      expectations: [
        { en: "You can name two ways to solve a problem and say what each costs", uz: "Muammoning ikki yechimini va har birining bahosini ayta olasiz", ru: "Вы можете назвать два решения задачи и цену каждого" },
        { en: "You need no one to tell you the next step", uz: "Keyingi qadamni sizga birov aytib turishi shart emas", ru: "Вам не нужно подсказывать следующий шаг" },
      ],
      skills: [
        { code: "javascript", level: "INTERMEDIATE", required: true },
        { code: "rest-api-design", level: "INTERMEDIATE", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "data-structures", level: "INTERMEDIATE", required: false },
      ],
    },
  ],
};
