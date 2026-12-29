import type { SeedCompany } from "./types.js";

/** Software for the paperwork of small firms. Rooms: Innovation Hub. */
export const ISHNAVIS: SeedCompany = {
  code: "ishnavis",
  name: "Ishnavis",
  industry: "SAAS",
  buildingId: "innovation-hub",
  technologies: ["typescript", "javascript", "react", "nodejs", "nestjs", "postgresql", "docker", "git"],
  hiringStages: ["SCREENING", "ASSESSMENT", "PAIRING", "TECHNICAL_INTERVIEW"],
  tagline: {
    en: "Contracts, invoices and tasks of a small firm in one place.",
    uz: "Kichik firmaning shartnoma, hisob-faktura va vazifalari bir joyda.",
    ru: "Договоры, счета и задачи небольшой фирмы в одном месте.",
  },
  about: {
    en: "Ishnavis is a web service that small firms pay for by the month. The team is spread over several cities, so nearly everything is written down: decisions, plans and the reasons behind them.",
    uz: "Ishnavis kichik firmalar oylik toʻlov evaziga foydalanadigan veb-xizmat. Jamoa bir necha shaharda ishlaydi, shuning uchun deyarli hamma narsa yozib boriladi: qarorlar, rejalar va ularning sabablari.",
    ru: "Ishnavis это веб-сервис, за который небольшие фирмы платят помесячно. Команда живёт в разных городах, поэтому почти всё записывается: решения, планы и их причины.",
  },
  product: {
    en: "An application with documents, reminders and roles, and an API that accounting programs connect to.",
    uz: "Hujjatlar, eslatmalar va rollar bor ilova hamda buxgalteriya dasturlari ulanadigan API.",
    ru: "Приложение с документами, напоминаниями и ролями и API, к которому подключаются бухгалтерские программы.",
  },
  culture: [
    { en: "What was not written down was not decided.", uz: "Yozib qoʻyilmagan narsa hal qilinmagan hisoblanadi.", ru: "Что не записано, то не решено." },
    { en: "Pairs work on hard tasks; the one who types changes every twenty minutes.", uz: "Qiyin vazifani ikki kishi birga bajaradi; klaviatura har yigirma daqiqada almashadi.", ru: "Над трудными задачами работают вдвоём и меняются за клавиатурой каждые двадцать минут." },
    { en: "No meetings before noon, so everybody has quiet hours.", uz: "Hammaning tinch vaqti boʻlishi uchun tushgacha yigʻilish oʻtkazilmaydi.", ru: "До полудня встреч нет, чтобы у каждого были спокойные часы." },
  ],
  aiRule: {
    en: "AI assistants are welcome at work. In the pairing session you work without one, because we want to hear how you think.",
    uz: "Ishda sunʼiy intellekt yordamchilaridan foydalanish maʼqul. Birgalikda dasturlash bosqichida esa ularsiz ishlaysiz, chunki sizning fikrlashingizni eshitmoqchimiz.",
    ru: "В работе ИИ-помощники приветствуются. На парном программировании вы обходитесь без них: нам важно услышать, как вы рассуждаете.",
  },
  departments: [
    { code: "management", name: { en: "Founders", uz: "Taʼsischilar", ru: "Основатели" }, about: { en: "Speaks with customers every week and sets the direction.", uz: "Har hafta mijozlar bilan gaplashadi va yoʻnalishni belgilaydi.", ru: "Каждую неделю говорят с клиентами и задают направление." } },
    { code: "people", name: { en: "People", uz: "Kadrlar", ru: "Персонал" }, about: { en: "Finds colleagues and helps them settle in from afar.", uz: "Hamkasblar topadi va masofadan ishga koʻnikishiga yordam beradi.", ru: "Находит коллег и помогает им освоиться на расстоянии." } },
    { code: "design", name: { en: "Design", uz: "Dizayn", ru: "Дизайн" }, about: { en: "Watches how people work and draws the screens.", uz: "Odamlar qanday ishlashini kuzatadi va ekranlarni chizadi.", ru: "Наблюдает, как люди работают, и рисует экраны." } },
    { code: "engineering", name: { en: "Engineering", uz: "Dasturlash", ru: "Разработка" }, about: { en: "Two teams: the application and the API.", uz: "Ikki jamoa: ilova va API.", ru: "Две команды: приложение и API." } },
    { code: "platform", name: { en: "Platform", uz: "Platforma", ru: "Платформа" }, about: { en: "Servers, releases and the test system.", uz: "Serverlar, relizlar va test tizimi.", ru: "Серверы, релизы и система тестов." } },
  ],
  people: [
    {
      code: "sevara", department: "people", staffId: "receptionist",
      name: { en: "Sevara", uz: "Sevara", ru: "Севара" },
      title: { en: "Community manager", uz: "Jamoa bilan ishlash menejeri", ru: "Менеджер по работе с командой" },
      says: { en: "Hello! Most of us work from home, but on Tuesdays this forum is full.", uz: "Salom! Koʻpchiligimiz uydan ishlaymiz, lekin seshanba kunlari bu yer odamga toʻladi.", ru: "Здравствуйте! Большинство работает из дома, но по вторникам здесь полно людей." },
    },
    {
      code: "nodira", department: "people", staffId: "recruiter",
      name: { en: "Nodira", uz: "Nodira", ru: "Нодира" },
      title: { en: "Recruiter", uz: "Kadrlar boʻyicha mutaxassis", ru: "Специалист по найму" },
      says: { en: "We have one step more than others: an hour of programming together. Nobody has to finish the task; talking about it is what counts.", uz: "Bizda boshqalardan bitta bosqich koʻproq: bir soat birga dasturlash. Vazifani tugatish shart emas, muhimi uni muhokama qilish.", ru: "У нас на один этап больше, чем у других: час совместного программирования. Закончить задачу не обязательно, важно её обсуждать." },
    },
    {
      code: "aziz", department: "management", staffId: "founder",
      name: { en: "Aziz", uz: "Aziz", ru: "Азиз" },
      title: { en: "Co-founder", uz: "Hammuassis", ru: "Сооснователь" },
      says: { en: "I once lost a contract in a drawer. That is the whole story of this company.", uz: "Bir marta shartnomani tortmada yoʻqotib qoʻyganman. Bu kompaniyaning butun tarixi shu.", ru: "Однажды я потерял договор в ящике стола. Вот и вся история этой компании." },
    },
    {
      code: "malika", department: "engineering", staffId: "team-lead",
      name: { en: "Malika", uz: "Malika", ru: "Малика" },
      title: { en: "Team lead", uz: "Jamoa rahbari", ru: "Тимлид" },
      says: { en: "Write in the pull request why you changed something. What you changed I can see myself.", uz: "Pull request’da nima uchun oʻzgartirganingizni yozing. Nimani oʻzgartirganingizni oʻzim koʻraman.", ru: "Пишите в pull request, почему вы что-то изменили. Что именно, я увижу сама." },
    },
    {
      code: "bekzod", department: "platform", staffId: "engineer",
      name: { en: "Bekzod", uz: "Bekzod", ru: "Бекзод" },
      title: { en: "Platform engineer", uz: "Platforma muhandisi", ru: "Инженер платформы" },
      says: { en: "A release takes nine minutes and no courage. That took us a year.", uz: "Reliz toʻqqiz daqiqa oladi va jasorat talab qilmaydi. Bunga bir yil ketdi.", ru: "Релиз занимает девять минут и не требует смелости. На это ушёл год." },
    },
    {
      code: "lola", department: "design", staffId: "researcher",
      name: { en: "Lola", uz: "Lola", ru: "Лола" },
      title: { en: "Product designer", uz: "Mahsulot dizayneri", ru: "Продуктовый дизайнер" },
      says: { en: "Yesterday an accountant showed me how she uses our reminders. Not at all as we had planned.", uz: "Kecha bir buxgalter eslatmalarimizdan qanday foydalanishini koʻrsatdi. Biz oʻylagandan butunlay boshqacha ekan.", ru: "Вчера бухгалтер показала мне, как пользуется нашими напоминаниями. Совсем не так, как мы задумали." },
    },
    {
      code: "timur", department: "engineering", staffId: "developer-2",
      name: { en: "Timur", uz: "Temur", ru: "Тимур" },
      title: { en: "Backend developer", uz: "Backend dasturchi", ru: "Бэкенд-разработчик" },
      says: { en: "Our API has a rule: an error says what to do next.", uz: "API’mizda bir qoida bor: xato xabari keyin nima qilishni aytadi.", ru: "У нашего API есть правило: ошибка подсказывает, что делать дальше." },
    },
  ],
  vacancies: [
    {
      code: "ishnavis-backend-junior", department: "engineering", role: "BACKEND", kind: "JOB", level: "JUNIOR", format: "REMOTE", pay: [9000, 10_500],
      title: { en: "Junior backend developer", uz: "Junior backend dasturchi", ru: "Младший бэкенд-разработчик" },
      summary: { en: "You extend the API other programs connect to: new fields, filters and clear errors.", uz: "Boshqa dasturlar ulanadigan API’ni kengaytirasiz: yangi maydonlar, filtrlar va tushunarli xatolar.", ru: "Вы расширяете API, к которому подключаются другие программы: новые поля, фильтры и понятные ошибки." },
      duties: [
        { en: "Write and change HTTP endpoints", uz: "HTTP endpointlar yozish va oʻzgartirish", ru: "Писать и менять HTTP-эндпоинты" },
        { en: "Check everything that comes in and answer with the right status code", uz: "Kelgan hamma maʼlumotni tekshirish va toʻgʻri status kod bilan javob berish", ru: "Проверять все входящие данные и отвечать правильным кодом состояния" },
        { en: "Keep the API description up to date", uz: "API tavsifini yangilab borish", ru: "Поддерживать описание API в актуальном виде" },
        { en: "Write a test with every change", uz: "Har bir oʻzgarish bilan test yozish", ru: "Писать тест к каждому изменению" },
      ],
      expectations: [
        { en: "You write clearly: most of our talk is text", uz: "Fikringizni aniq yozasiz: muloqotimizning koʻp qismi matn", ru: "Вы ясно пишете: мы общаемся в основном текстом" },
        { en: "You plan your own day", uz: "Kuningizni oʻzingiz rejalashtirasiz", ru: "Вы сами планируете свой день" },
      ],
      skills: [
        { code: "nodejs", level: "BEGINNER", required: true },
        { code: "rest-api-design", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: true },
        { code: "git-workflow", level: "BEGINNER", required: true },
        { code: "containers", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "ishnavis-frontend-junior", department: "engineering", role: "FRONTEND", kind: "JOB", level: "JUNIOR", format: "REMOTE", pay: [8500, 10_500],
      title: { en: "Junior frontend developer", uz: "Junior frontend dasturchi", ru: "Младший фронтенд-разработчик" },
      summary: { en: "You work on screens people look at all day: tables, forms and reminders.", uz: "Odamlar kun boʻyi ishlatadigan ekranlar ustida ishlaysiz: jadvallar, formalar va eslatmalar.", ru: "Вы работаете над экранами, на которые люди смотрят весь день: таблицы, формы и напоминания." },
      duties: [
        { en: "Build components with their empty, loading and error states", uz: "Komponentlarni boʻsh, yuklanish va xato holatlari bilan yaratish", ru: "Делать компоненты со всеми состояниями: пусто, загрузка, ошибка" },
        { en: "Connect screens to the API", uz: "Ekranlarni API’ga ulash", ru: "Подключать экраны к API" },
        { en: "Sort, filter and format data in JavaScript", uz: "Maʼlumotlarni JavaScript’da saralash, filtrlash va formatlash", ru: "Сортировать, фильтровать и форматировать данные на JavaScript" },
      ],
      expectations: [
        { en: "You think aloud when you work with somebody", uz: "Birov bilan ishlaganda fikringizni ovoz chiqarib aytasiz", ru: "Работая с кем-то, вы рассуждаете вслух" },
        { en: "You notice when a screen is hard to use", uz: "Ekran noqulay boʻlsa, buni sezasiz", ru: "Вы замечаете, когда экраном неудобно пользоваться" },
      ],
      skills: [
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "html-css", level: "BEGINNER", required: true },
        { code: "problem-solving", level: "BEGINNER", required: true },
        { code: "rest-api-design", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "ishnavis-backend-intern", department: "engineering", role: "BACKEND", kind: "INTERNSHIP", level: "JUNIOR", format: "REMOTE", pay: [4500, 5500],
      title: { en: "Backend intern", uz: "Backend stajyor", ru: "Стажёр-бэкендер" },
      summary: { en: "A paid internship in the API team, with a call with your mentor every day.", uz: "API jamoasida haq toʻlanadigan stajirovka, har kuni mentor bilan qoʻngʻiroq boʻladi.", ru: "Оплачиваемая стажировка в команде API с ежедневным созвоном с ментором." },
      duties: [
        { en: "Write tests for endpoints that have none", uz: "Testi yoʻq endpointlarga test yozish", ru: "Писать тесты для эндпоинтов, у которых их нет" },
        { en: "Improve error messages", uz: "Xato xabarlarini yaxshilash", ru: "Улучшать сообщения об ошибках" },
      ],
      expectations: [
        { en: "You read documentation before you guess", uz: "Taxmin qilishdan oldin hujjatni oʻqiysiz", ru: "Вы читаете документацию, а не гадаете" },
      ],
      skills: [
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "nodejs", level: "BEGINNER", required: false },
        { code: "rest-api-design", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "ishnavis-backend-junior-plus", department: "engineering", role: "BACKEND", kind: "JOB", level: "JUNIOR_PLUS", format: "REMOTE", pay: [12_500,14_500],
      title: { en: "Junior+ backend developer", uz: "Junior+ backend dasturchi", ru: "Бэкенд-разработчик Junior+" },
      summary: { en: "You look after dates, reminders and the exchange of tables, where one wrong day costs a customer money.", uz: "Sanalar, eslatmalar va jadvallar almashinuvi uchun javob berasiz: bitta notoʻgʻri kun mijozga pulga tushadi.", ru: "Вы отвечаете за даты, напоминания и обмен таблицами, где один неверный день стоит клиенту денег." },
      duties: [
        { en: "Write down a rule with the customer’s examples before writing code", uz: "Kod yozishdan oldin qoidani mijozning misollari bilan yozib chiqish", ru: "Записывать правило с примерами клиента до того, как писать код" },
        { en: "Read files that people have changed by hand", uz: "Odamlar qoʻlda oʻzgartirgan fayllarni oʻqish", ru: "Читать файлы, которые люди правили вручную" },
        { en: "Keep older customers’ data working", uz: "Eski mijozlarning maʼlumotlari ishlab turishini taʼminlash", ru: "Следить, чтобы данные прежних клиентов продолжали работать" },
      ],
      expectations: [
        { en: "You test with the 31st and with a leap year without being told", uz: "Aytilmasa ham, 31-sana va kabisa yili bilan sinaysiz", ru: "Вы без напоминаний проверяете 31-е число и високосный год" },
        { en: "You write so that a remote team understands you", uz: "Masofadagi jamoa tushunadigan qilib yozasiz", ru: "Вы пишете так, что вас понимает удалённая команда" },
      ],
      skills: [
        { code: "nodejs", level: "BEGINNER", required: true },
        { code: "javascript", level: "BEGINNER", required: true },
        { code: "problem-solving", level: "BEGINNER", required: true },
        { code: "sql-fundamentals", level: "BEGINNER", required: false },
      ],
    },
    {
      code: "ishnavis-frontend-middle", department: "engineering", role: "FRONTEND", kind: "JOB", level: "MIDDLE", format: "REMOTE", pay: [19_500,23_000],
      title: { en: "Middle frontend developer", uz: "Middle frontend dasturchi", ru: "Фронтенд-разработчик Middle" },
      summary: { en: "You build what happens when two people work on the same document.", uz: "Ikki kishi bitta hujjat ustida ishlaganda nima boʻlishini siz yaratasiz.", ru: "Вы делаете то, что происходит, когда над одним документом работают двое." },
      duties: [
        { en: "Design how changes are put together and what is asked of the person", uz: "Oʻzgarishlar qanday birlashishini va odamdan nima soʻralishini loyihalash", ru: "Продумывать, как соединяются изменения и о чём спрашивать человека" },
        { en: "Show a history that helps and gives away no secrets", uz: "Foydali, lekin sir ochmaydigan tarixni koʻrsatish", ru: "Показывать историю, которая помогает и не выдаёт секретов" },
        { en: "Lead a small piece of work from the question to the release", uz: "Kichik ishni savoldan relizgacha olib borish", ru: "Вести небольшую работу от вопроса до релиза" },
      ],
      expectations: [
        { en: "You think of the person who loses their work, not only of the data", uz: "Faqat maʼlumotni emas, ishini yoʻqotgan odamni ham oʻylaysiz", ru: "Вы думаете о человеке, потерявшем работу, а не только о данных" },
        { en: "You explain a decision in writing", uz: "Qaroringizni yozma tushuntirasiz", ru: "Вы объясняете решение письменно" },
      ],
      skills: [
        { code: "javascript", level: "INTERMEDIATE", required: true },
        { code: "html-css", level: "INTERMEDIATE", required: true },
        { code: "git-workflow", level: "BEGINNER", required: true },
        { code: "web-security-fundamentals", level: "BEGINNER", required: false },
      ],
    },
  ],
};
