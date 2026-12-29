import { choose } from "./common.js";
import { tr, type CompanyDay } from "./types.js";

export const ISHNAVIS: CompanyDay = {
  mentor: "timur",
  colleagues: [
    { person: "lola", says: tr("I watch people use what you build. Come along once: you will never again say that a button is obvious.", "Siz yaratgan narsadan odamlar qanday foydalanishini kuzataman. Bir marta birga boring: keyin hech qachon tugma tushunarli demaysiz.", "Я наблюдаю, как люди пользуются тем, что вы создаёте. Сходите со мной один раз, и вы больше никогда не скажете, что кнопка очевидна.") },
    { person: "bekzod", says: tr("I look after the releases. You cannot break one by accident; I have tried for a year.", "Relizlarga men qarayman. Ularni tasodifan buzib boʻlmaydi, bir yil urinib koʻrganman.", "Я слежу за выпусками. Случайно их не сломать, я пробовал целый год.") },
  ],
  benefits: [
    tr("Work from anywhere, with a desk in the Innovation Hub whenever you want one", "Istalgan joydan ishlash, xohlasangiz Innovation Hub binosida stol ham bor", "Работа откуда угодно, а при желании стол в Innovation Hub"),
    tr("No meetings before noon", "Tushgacha yigʻilish yoʻq", "До полудня никаких встреч"),
    tr("Hard tasks are done in pairs", "Qiyin vazifalar juft boʻlib bajariladi", "Трудные задачи делают вдвоём"),
  ],
  hr: [
    tr("Welcome to Ishnavis! You will hear one sentence from everybody here: write it down. I begin with it.", "Ishnavisga xush kelibsiz! Bu yerda hammadan bitta gapni eshitasiz: yozib qoʻying. Uni birinchi boʻlib men aytyapman.", "Добро пожаловать в Ishnavis! Здесь вы от всех услышите одну фразу: запишите это. Начну с неё я."),
    tr("The team lives in several cities. So nobody sees that you sit there puzzled. You have to say it, and nobody minds.", "Jamoa bir necha shaharda yashaydi. Shuning uchun boshingiz qotib oʻtirganingizni hech kim koʻrmaydi. Buni oʻzingiz aytishingiz kerak, hech kim malol olmaydi.", "Команда живёт в разных городах, поэтому никто не увидит, что вы сидите в растерянности. Об этом нужно сказать, и никто не будет против."),
    tr("Malika leads the developers. When she is here, you find her one floor up in the loft.", "Malika dasturchilar rahbari. Shu yerda boʻlsa, uni bir qavat tepadagi loftda topasiz.", "Разработчиками руководит Малика. Когда она здесь, её можно найти этажом выше, в лофте."),
  ],
  lead: [
    tr("Good to see you. In the pairing session you said aloud what you were thinking. Keep exactly that.", "Sizni koʻrganimdan xursandman. Birga dasturlashda oʻylaganingizni ovoz chiqarib aytdingiz. Aynan shuni saqlab qoling.", "Рада вас видеть. На парном программировании вы вслух говорили, о чём думаете. Именно это и сохраните."),
    tr("I read pull requests in the morning. What I look for first is the reason: why was it changed? Without it I send the request back unread, mine too.", "Pull request’larni ertalab oʻqiyman. Birinchi navbatda sababni qidiraman: nega oʻzgartirildi? Sababi boʻlmasa, oʻqimay qaytaraman, oʻzimnikini ham.", "Pull request’ы я читаю утром. Сначала ищу причину: зачем это изменили? Без неё возвращаю непрочитанным, даже свой."),
    tr("Timur is your mentor. He built most of the API and some of the first forms.", "Temur sizning mentoringiz. API’ning koʻp qismini va birinchi formalarning bir nechtasini u yozgan.", "Ваш наставник Тимур. Он написал большую часть API и несколько первых форм."),
  ],
  mentorSays: [
    tr("Hello. I will be easy to find: every morning I write what I am doing, and you will do the same. Two sentences are enough.", "Salom. Meni topish oson: har kuni ertalab nima qilayotganimni yozaman, siz ham shunday qilasiz. Ikki gap yetarli.", "Привет. Найти меня просто: каждое утро я пишу, чем занят, и вы будете делать так же. Хватит двух предложений."),
    tr("When you ask me something, I will often answer with a question. It is not an examination. I want you to find the way, because next time I may be asleep.", "Mendan biror narsa soʻrasangiz, koʻpincha savol bilan javob beraman. Bu imtihon emas. Yoʻlni oʻzingiz topishingizni istayman, keyingi safar men uxlayotgan boʻlishim mumkin.", "Когда вы о чём-то спросите, я часто отвечу вопросом. Это не экзамен. Я хочу, чтобы вы нашли путь сами: в следующий раз я могу спать."),
    tr("And if we decide something in a call, one of us writes it down. For the first weeks that is you. It is the quickest way to learn how things hang together.", "Qoʻngʻiroqda biror narsani hal qilsak, birimiz yozib qoʻyamiz. Birinchi haftalarda bu siz boʻlasiz. Hammasi bir-biriga qanday bogʻliqligini oʻrganishning eng tez yoʻli shu.", "А если мы что-то решили в звонке, один из нас это записывает. Первые недели это вы. Так быстрее всего понять, как всё связано."),
  ],
  rules: [
    choose("ishnavis-decided", tr("In a call you and Timur agreed on another name for a field. What is still missing?", "Qoʻngʻiroqda Temur bilan maydonga boshqa nom berishga kelishdingiz. Yana nima yetishmaydi?", "В звонке вы с Тимуром договорились назвать поле иначе. Чего ещё не хватает?"), 2,
      tr("Nothing, we both know it.", "Hech narsa, ikkalamiz ham bilamiz.", "Ничего, мы оба это знаем."),
      tr("A meeting tomorrow at nine to repeat it.", "Uni takrorlash uchun ertaga soat toʻqqizda yigʻilish.", "Встречи завтра в девять, чтобы это повторить."),
      tr("It has to be written down, otherwise it was not decided.", "Yozib qoʻyish kerak, aks holda hal qilinmagan hisoblanadi.", "Это нужно записать, иначе это не решено.")),
    choose("ishnavis-ai", tr("Where do you work without an AI assistant here?", "Bu yerda qayerda sunʼiy intellekt yordamchisisiz ishlanadi?", "Где здесь работают без ИИ-помощника?"), 0,
      tr("In a pairing session, because the others want to hear how I think", "Birgalikda dasturlashda, chunki boshqalar qanday fikrlashimni eshitmoqchi", "На парном программировании: другие хотят слышать, как я рассуждаю"),
      tr("Everywhere", "Hamma joyda", "Везде"),
      tr("Nowhere, it writes the pull requests", "Hech qayerda, pull request’larni u yozadi", "Нигде, он пишет pull request’ы")),
  ],
  documentation: [
    { title: tr("What the service is made of", "Xizmat nimalardan iborat", "Из чего состоит сервис"), items: [
      tr("app: the pages with documents, reminders and roles, in React and TypeScript", "app: hujjatlar, eslatmalar va rollar sahifalari, React va TypeScript’da", "app: страницы с документами, напоминаниями и ролями, на React и TypeScript"),
      tr("api: the server in Node.js; accounting programs use it too", "api: Node.js’dagi server, undan buxgalteriya dasturlari ham foydalanadi", "api: сервер на Node.js, им пользуются и бухгалтерские программы"),
      tr("notes: decisions, one short page each, with date and reason", "notes: qarorlar, har biri sana va sababi yozilgan bitta qisqa sahifa", "notes: решения, каждое на короткой странице с датой и причиной"),
    ] },
    { title: tr("What the API promises", "API nimani vaʼda qiladi", "Что обещает API"), items: [
      tr("An error says what was wrong and what to do next.", "Xato javobi nima notoʻgʻriligini va keyin nima qilish kerakligini aytadi.", "Ошибка говорит, что было не так и что делать дальше."),
      tr("A field is never renamed or removed at once. The old one stays for three months beside the new one.", "Maydon hech qachon birdaniga oʻzgartirilmaydi yoki olib tashlanmaydi. Eskisi yangisi yonida uch oy turadi.", "Поле никогда не переименовывают и не удаляют сразу. Старое ещё три месяца остаётся рядом с новым."),
      tr("Whether somebody may see a document is checked by the server at every request.", "Hujjatni kim koʻra olishini server har bir soʻrovda tekshiradi.", "Может ли человек видеть документ, сервер проверяет при каждом запросе."),
    ] },
  ],
  documentationQuestions: [
    choose("ishnavis-rename", tr("The field “sum” should be called “total”. What happens in the API?", "“sum” maydoni “total” deb nomlanishi kerak. API’da nima boʻladi?", "Поле «sum» должно называться «total». Что происходит в API?"), 1,
      tr("“sum” disappears today, the accounting programs will notice.", "“sum” bugun yoʻqoladi, buxgalteriya dasturlari oʻzi sezadi.", "«sum» исчезает сегодня, бухгалтерские программы заметят."),
      tr("Both are sent for three months, then “sum” goes.", "Uch oy ikkalasi ham yuboriladi, keyin “sum” olib tashlanadi.", "Три месяца отправляются оба, потом «sum» убирают."),
      tr("Nothing may ever be renamed.", "Hech narsani hech qachon qayta nomlab boʻlmaydi.", "Ничего и никогда нельзя переименовывать.")),
    choose("ishnavis-role", tr("The page hides a document from a trainee. Is that enough?", "Sahifa hujjatni stajyordan yashiradi. Shu yetarlimi?", "Страница скрывает документ от стажёра. Этого достаточно?"), 2,
      tr("Yes, what one does not see one cannot open.", "Ha, koʻrinmagan narsani ochib boʻlmaydi.", "Да, чего не видно, того не открыть."),
      tr("Yes, if the address is long enough.", "Ha, manzil yetarlicha uzun boʻlsa.", "Да, если адрес достаточно длинный."),
      tr("No, the server has to check it at every request.", "Yoʻq, buni server har bir soʻrovda tekshirishi kerak.", "Нет, сервер должен проверять это при каждом запросе.")),
  ],
  tasks: {
    FRONTEND: {
      title: tr("The reminder form forgets", "Eslatma formasi unutib qoʻyadi", "Форма напоминания забывает"),
      why: tr("If the date is wrong, the form empties itself and the accountant types everything again. Lola saw it happen four times in one hour.", "Sana notoʻgʻri boʻlsa, forma tozalanib ketadi va buxgalter hammasini qaytadan yozadi. Lola bir soatda buni toʻrt marta koʻrdi.", "Если дата неверна, форма очищается, и бухгалтер вводит всё заново. Лола видела это четыре раза за час."),
      done: [tr("After an error every field keeps what was typed", "Xatodan keyin har bir maydon yozilganini saqlab qoladi", "После ошибки каждое поле сохраняет введённое"), tr("The message stands beside the date and says what is expected", "Xabar sana yonida turadi va nima kutilishini aytadi", "Сообщение стоит рядом с датой и говорит, что ожидается"), tr("The keyboard focus goes to the date", "Klaviatura fokusi sanaga oʻtadi", "Фокус клавиатуры переходит на дату")],
    },
    BACKEND: {
      title: tr("“Error 500” is no answer", "“Xato 500” javob emas", "«Ошибка 500» это не ответ"),
      why: tr("An accounting program sends an invoice without a number and gets “Error 500”. Its makers write to us every week.", "Buxgalteriya dasturi hisob-fakturani raqamsiz yuboradi va “Xato 500” oladi. Uni yaratganlar har hafta bizga yozadi.", "Бухгалтерская программа присылает счёт без номера и получает «Ошибка 500». Её авторы пишут нам каждую неделю."),
      done: [tr("An invoice without a number is answered with 400", "Raqamsiz hisob-fakturaga 400 javobi qaytadi", "На счёт без номера приходит ответ 400"), tr("The answer names the missing field and says what to send", "Javob yetishmayotgan maydonni va nima yuborish kerakligini aytadi", "Ответ называет недостающее поле и говорит, что прислать"), tr("A complete invoice is saved as before", "Toʻliq hisob-faktura avvalgidek saqlanadi", "Полный счёт сохраняется как прежде")],
    },
  },
  begin: tr("Write one sentence first: what does somebody expect here, and what do they get? Send it to me before the first line of code. If the sentence is right, the change is usually small.", "Avval bitta gap yozing: odam bu yerda nima kutadi va nima oladi? Birinchi qator koddan oldin uni menga yuboring. Gap toʻgʻri boʻlsa, oʻzgarish odatda kichik boʻladi.", "Сначала напишите одно предложение: чего человек здесь ждёт и что получает? Пришлите его мне до первой строки кода. Если предложение верное, изменение обычно небольшое."),
};
