import type { MaterialSource } from "../backend/materials.js";
import { tr } from "./cases.js";

/** Course-level study material of the Express.js track. None of it is a challenge, and none of it gives XP. */
export const EXPRESS_MATERIALS: MaterialSource[] = [
  {
    code: "express-overview",
    kind: "OVERVIEW",
    title: tr("Express.js: from the first route to a REST API", "Express.js: birinchi marshrutdan REST API’gacha", "Express.js: от первого маршрута до REST API"),
    intro: tr(
      "Twelve lessons take you from the first route to a complete, tested REST API. You should already know JavaScript functions, arrays, promises and the Node.js http module.",
      "Oʻn ikki dars sizni birinchi marshrutdan toʻliq va sinovdan oʻtgan REST API’gacha olib boradi. JavaScript funksiyalari, massivlar, promise’lar va Node.js http modulini oldindan bilishingiz kerak.",
      "Двенадцать уроков ведут от первого маршрута до полного протестированного REST API. Вы уже должны знать функции JavaScript, массивы, промисы и модуль http в Node.js.",
    ),
    sections: [
      {
        heading: tr("Part 1: the basics", "1-qism: asoslar", "Часть 1: основы"),
        items: [
          tr("1. What is Express.js? — the app, the first route, listen.", "1. Express.js nima? — ilova, birinchi marshrut, listen.", "1. Что такое Express.js? — приложение, первый маршрут, listen."),
          tr("2. Express Routing — methods, parameters, order.", "2. Express Routing — metodlar, parametrlar, tartib.", "2. Маршрутизация — методы, параметры, порядок."),
          tr("3. Request and Response — query, headers, JSON, status codes.", "3. Request va Response — query, headerlar, JSON, status kodlari.", "3. Request и Response — query, заголовки, JSON, коды состояния."),
          tr("4. Middleware — next(), loggers, guards.", "4. Middleware — next(), logger, qoʻriqchilar.", "4. Middleware — next(), логгеры, охранники."),
        ],
      },
      {
        heading: tr("Part 2: building an API", "2-qism: API qurish", "Часть 2: создание API"),
        items: [
          tr("5. Router and Project Structure — routers, controllers, services.", "5. Router va Project Structure — router, controller, service.", "5. Router и структура проекта — роутеры, контроллеры, сервисы."),
          tr("6. REST API — resources, statuses, lists with pages.", "6. REST API — resurslar, statuslar, sahifali roʻyxatlar.", "6. REST API — ресурсы, статусы, списки со страницами."),
          tr("7. CRUD API — create, read, update, delete.", "7. CRUD API — yaratish, oʻqish, yangilash, oʻchirish.", "7. CRUD API — создание, чтение, обновление, удаление."),
          tr("8. Request Validation — body, parameters, query.", "8. Request Validation — body, parametrlar, query.", "8. Валидация запросов — тело, параметры, query."),
        ],
      },
      {
        heading: tr("Part 3: ready for real use", "3-qism: haqiqiy foydalanishga tayyor", "Часть 3: готовность к реальной работе"),
        items: [
          tr("9. Error Handling — one place, one format.", "9. Error Handling — bitta joy, bitta format.", "9. Обработка ошибок — одно место, один формат."),
          tr("10. Environment Variables — settings and secrets.", "10. Environment Variables — sozlamalar va maxfiy kalitlar.", "10. Переменные окружения — настройки и секреты."),
          tr("11. API Testing — node:test and fetch.", "11. API Testing — node:test va fetch.", "11. Тестирование API — node:test и fetch."),
          tr("12. Task Management REST API — the final project in four stages.", "12. Task Management REST API — toʻrt bosqichli yakuniy loyiha.", "12. Task Management REST API — итоговый проект в четыре этапа."),
        ],
      },
      {
        heading: tr("How the practice works", "Amaliyot qanday ishlaydi", "Как устроена практика"),
        items: [
          tr("There are no quizzes: every challenge is code that you write in the editor.", "Quiz yoʻq: har bir topshiriq — muharrirda oʻzingiz yozadigan kod.", "Тестов с вариантами нет: каждое задание — код, который вы пишете в редакторе."),
          tr("Your server runs with real Express 5 in an isolated sandbox. The checker sends it requests; there is no internet inside.", "Serveringiz ajratilgan sandboxda haqiqiy Express 5 bilan ishlaydi. Tekshiruvchi unga soʻrovlar yuboradi; ichkarida internet yoʻq.", "Ваш сервер работает на настоящем Express 5 в изолированной песочнице. Проверка отправляет ему запросы; интернета внутри нет."),
          tr("Challenges open one after another, and XP is given once for each.", "Topshiriqlar ketma-ket ochiladi, XP har biri uchun bir marta beriladi.", "Задания открываются одно за другим, XP даётся один раз за каждое."),
        ],
      },
    ],
  },
  {
    code: "express-teacher",
    kind: "TEACHER_GUIDE",
    title: tr("Teaching Express.js: recommendations", "Express.js oʻqitish: tavsiyalar", "Преподавание Express.js: рекомендации"),
    intro: tr(
      "A methodical guide for the teacher. It is not a lesson and gives students no XP. The aim of the course is that a student can design, build and test a small API alone.",
      "Oʻqituvchi uchun metodik qoʻllanma. U dars emas va talabalarga XP bermaydi. Kursning maqsadi — talaba kichik API’ni mustaqil loyihalay, qura va sinay olishi.",
      "Методическое пособие для преподавателя. Это не урок, и XP студентам оно не даёт. Цель курса — чтобы студент мог сам спроектировать, создать и протестировать небольшой API.",
    ),
    sections: [
      {
        heading: tr("The order of the lessons", "Darslarni oʻrgatish tartibi", "Порядок уроков"),
        items: [
          tr("Keep the order 1–12: each lesson uses the one before. Do not start REST (6) until students write routers (5) without looking.", "1–12 tartibini saqlang: har bir dars oldingisidan foydalanadi. Talabalar routerlarni (5) qaramasdan yozmaguncha REST’ni (6) boshlamang.", "Сохраняйте порядок 1–12: каждый урок опирается на предыдущий. Не начинайте REST (6), пока студенты не пишут роутеры (5) без подсказки."),
          tr("Begin lesson 1 with a plain node:http server and rewrite it live. Students then see what Express saves them.", "1-darsni oddiy node:http serveridan boshlang va uni jonli qayta yozing. Shunda talabalar Express nimani osonlashtirishini koʻradi.", "Начните урок 1 с обычного сервера node:http и перепишите его вживую. Так студенты увидят, от чего избавляет Express."),
          tr("Give middleware (4) twice the usual time. Draw the chain on the board and walk one request through it with a finger.", "Middleware’ga (4) odatdagidan ikki barobar koʻp vaqt ajrating. Zanjirni doskada chizing va bitta soʻrovni barmoq bilan yurgizib koʻrsating.", "На middleware (4) отведите вдвое больше времени. Нарисуйте цепочку на доске и проведите по ней один запрос пальцем."),
          tr("A comfortable pace is two lessons a week, with one extra week for the final project.", "Qulay surʼat — haftasiga ikki dars, yakuniy loyihaga yana bir hafta.", "Удобный темп — два урока в неделю и ещё неделя на итоговый проект."),
        ],
      },
      {
        heading: tr("Common mistakes of students", "Talabalarning koʻp uchraydigan xatolari", "Частые ошибки студентов"),
        items: [
          tr("A forgotten next(): the request hangs. Ask: \"Who answers this request?\"", "Unutilgan next(): soʻrov osilib qoladi. Soʻrang: «Bu soʻrovga kim javob beradi?»", "Забытый next(): запрос зависает. Спросите: «Кто отвечает на этот запрос?»"),
          tr("No return after an answer: \"Cannot set headers after they are sent\".", "Javobdan keyin return yoʻq: \"Cannot set headers after they are sent\".", "Нет return после ответа: \"Cannot set headers after they are sent\"."),
          tr("Comparing req.params.id with a number without Number().", "req.params.id’ni Number() siz son bilan solishtirish.", "Сравнение req.params.id с числом без Number()."),
          tr("express.json() below the routes, or a request without Content-Type: req.body is undefined.", "express.json() marshrutlardan pastda yoki soʻrovda Content-Type yoʻq: req.body — undefined.", "express.json() ниже маршрутов или запрос без Content-Type: req.body равен undefined."),
          tr("Status 200 for everything, with the error only in the text.", "Hamma narsaga 200 status, xato esa faqat matnda.", "Статус 200 на всё, а ошибка только в тексте."),
          tr("An error middleware with three arguments, which Express does not recognise.", "Uch argumentli xato middleware’i: Express uni tanimaydi.", "Middleware ошибок с тремя аргументами, который Express не узнаёт."),
          tr("A secret key committed to Git together with .env.", ".env bilan birga Git’ga tushib qolgan maxfiy kalit.", "Секретный ключ, попавший в Git вместе с .env."),
        ],
      },
      {
        heading: tr("Running the practice", "Amaliy mashgʻulotlarni tashkil qilish", "Организация практики"),
        items: [
          tr("Split a session: 20 minutes of theory with live code, 50 minutes of challenges, 10 minutes of discussing two solutions.", "Mashgʻulotni boʻling: 20 daqiqa jonli kod bilan nazariya, 50 daqiqa topshiriqlar, 10 daqiqa ikkita yechim muhokamasi.", "Делите занятие: 20 минут теории с живым кодом, 50 минут заданий, 10 минут обсуждения двух решений."),
          tr("Let students also run each server on their own computer and call it with curl or Postman: the sandbox does not teach the terminal.", "Talabalar har bir serverni oʻz kompyuterida ham ishga tushirib, curl yoki Postman bilan chaqirsin: sandbox terminalni oʻrgatmaydi.", "Пусть студенты запускают серверы и на своём компьютере и вызывают их через curl или Postman: песочница не учит терминалу."),
          tr("Use the debugging challenges of lessons 2, 4 and 9 in pairs: one reads the code aloud, the other says what Express does next.", "2-, 4- va 9-darslardagi xato tuzatish topshiriqlarini juftlikda bajaring: biri kodni ovoz chiqarib oʻqiydi, ikkinchisi Express keyin nima qilishini aytadi.", "Задания на отладку из уроков 2, 4 и 9 давайте в парах: один читает код вслух, другой говорит, что Express сделает дальше."),
        ],
      },
      {
        heading: tr("Grading the final project (100 points)", "Yakuniy loyihani baholash mezonlari (100 ball)", "Критерии оценки итогового проекта (100 баллов)"),
        items: [
          tr("30 — endpoints work: all CRUD routes with the right status codes.", "30 — endpointlar ishlaydi: hamma CRUD marshrutlari toʻgʻri status kodlari bilan.", "30 — эндпоинты работают: все CRUD-маршруты с верными кодами состояния."),
          tr("20 — validation and errors: clear 400 messages, one error format, no stack traces in answers.", "20 — validatsiya va xatolar: aniq 400 xabarlari, bitta xato formati, javoblarda stack trace yoʻq.", "20 — валидация и ошибки: понятные сообщения 400, один формат ошибок, без стека в ответах."),
          tr("20 — structure: router, middleware and service are separate, names are clear.", "20 — tuzilma: router, middleware va service alohida, nomlar tushunarli.", "20 — структура: роутер, middleware и сервис разделены, имена понятны."),
          tr("15 — tests: success and failure are both covered, and tests fail when the code is broken.", "15 — testlar: muvaffaqiyat ham, xato holatlar ham qamralgan, kod buzilganda testlar yiqiladi.", "15 — тесты: покрыты и успех, и ошибки, тесты падают при сломанном коде."),
          tr("15 — defence: the student explains any line and adds a small new endpoint in front of you.", "15 — himoya: talaba istalgan qatorni tushuntiradi va oldingizda kichik yangi endpoint qoʻshadi.", "15 — защита: студент объясняет любую строку и при вас добавляет небольшой новый эндпоинт."),
        ],
      },
      {
        heading: tr("Helping students", "Talabalarga yordam berish", "Помощь студентам"),
        items: [
          tr("Do not give the fix. Ask three questions: what did you send, what did you expect, what came back?", "Tayyor yechimni bermang. Uchta savol bering: nima yubordingiz, nima kutdingiz, nima keldi?", "Не давайте готовое решение. Задайте три вопроса: что вы отправили, чего ждали, что пришло?"),
          tr("If a student is stuck for more than 15 minutes, make the task smaller: one route, one status.", "Talaba 15 daqiqadan ortiq toʻxtab qolsa, vazifani kichraytiring: bitta marshrut, bitta status.", "Если студент застрял больше чем на 15 минут, уменьшите задачу: один маршрут, один статус."),
          tr("Offer fast students an extra: sorting tasks, a due date, or saving the tasks to a file.", "Tez ishlaydigan talabalarga qoʻshimcha bering: tasklarni saralash, muddat qoʻshish yoki faylga saqlash.", "Быстрым студентам дайте дополнение: сортировку задач, срок выполнения или сохранение в файл."),
          tr("Look at the student checklist together at the end of each part and return to the lessons that are not ticked.", "Har bir qism oxirida talaba checklistini birga koʻrib chiqing va belgilanmagan darslarga qayting.", "В конце каждой части вместе просматривайте чек-лист студента и возвращайтесь к неотмеченным урокам."),
        ],
      },
    ],
  },
  {
    code: "express-checklist",
    kind: "STUDENT_CHECKLIST",
    title: tr("12 Express.js skills", "12 ta Express.js koʻnikmasi", "12 навыков Express.js"),
    intro: tr(
      "Tick a skill when you can do it without looking at the lesson. Your ticks are saved in your account. They give no XP: they are for you.",
      "Koʻnikmani darsga qaramasdan bajara olsangiz, belgilang. Belgilaringiz hisobingizda saqlanadi. Ular XP bermaydi: bu siz uchun.",
      "Отметьте навык, когда можете выполнить его, не глядя в урок. Отметки сохраняются в вашем аккаунте. XP они не дают: это для вас.",
    ),
    sections: [
      {
        heading: tr("The basics", "Asoslar", "Основы"),
        items: [
          tr("I can create and start an Express.js server.", "Express.js serverini yarata va ishga tushira olaman.", "Я могу создать и запустить сервер на Express.js."),
          tr("I can work with routing: methods, parameters and order.", "Routing bilan ishlay olaman: metodlar, parametrlar va tartib.", "Я умею работать с маршрутами: методы, параметры и порядок."),
          tr("I understand Request and Response: query, headers, body and status codes.", "Request va Response’ni tushunaman: query, headerlar, body va status kodlari.", "Я понимаю Request и Response: query, заголовки, тело и коды состояния."),
          tr("I can write middleware and know when to call next().", "Middleware yoza olaman va next() ni qachon chaqirishni bilaman.", "Я умею писать middleware и знаю, когда вызывать next()."),
        ],
        checks: [
          { code: "express-can-server", lesson: 74 },
          { code: "express-can-routing", lesson: 75 },
          { code: "express-can-request-response", lesson: 76 },
          { code: "express-can-middleware", lesson: 77 },
        ],
      },
      {
        heading: tr("Building an API", "API qurish", "Создание API"),
        items: [
          tr("I can use routers and split a project into layers.", "Routerlardan foydalana olaman va loyihani qatlamlarga boʻla olaman.", "Я умею использовать роутеры и делить проект на слои."),
          tr("I can design a REST API with the right addresses and statuses.", "Toʻgʻri manzil va statusli REST API loyihalay olaman.", "Я могу спроектировать REST API с верными адресами и статусами."),
          tr("I can write all CRUD operations.", "Hamma CRUD operatsiyalarini yoza olaman.", "Я могу написать все CRUD-операции."),
          tr("I can validate requests and explain every error.", "Soʻrovlarni validatsiya qila olaman va har bir xatoni tushuntira olaman.", "Я умею проверять запросы и объяснять каждую ошибку."),
        ],
        checks: [
          { code: "express-can-routers", lesson: 78 },
          { code: "express-can-rest", lesson: 79 },
          { code: "express-can-crud", lesson: 80 },
          { code: "express-can-validation", lesson: 81 },
        ],
      },
      {
        heading: tr("Ready for real use", "Haqiqiy foydalanishga tayyor", "Готовность к реальной работе"),
        items: [
          tr("I can handle errors in one place.", "Xatolarni bitta joyda qayta ishlay olaman.", "Я умею обрабатывать ошибки в одном месте."),
          tr("I can keep settings and secrets in environment variables.", "Sozlama va maxfiy kalitlarni environment variable’larda saqlay olaman.", "Я умею хранить настройки и секреты в переменных окружения."),
          tr("I can test an API with node:test and fetch.", "API’ni node:test va fetch bilan sinay olaman.", "Я умею тестировать API с node:test и fetch."),
          tr("I finished the Task Management REST API project.", "Task Management REST API loyihasini yakunladim.", "Я завершил проект Task Management REST API."),
        ],
        checks: [
          { code: "express-can-errors", lesson: 82 },
          { code: "express-can-env", lesson: 83 },
          { code: "express-can-testing", lesson: 84 },
          { code: "express-can-final-project", lesson: 85 },
        ],
      },
    ],
  },
];
