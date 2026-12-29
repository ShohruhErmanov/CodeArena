import { choose } from "./common.js";
import { tr, type CompanyDay } from "./types.js";

export const TANGACHI: CompanyDay = {
  mentor: "olim",
  colleagues: [
    { person: "gulnora", says: tr("I watch the wall. If your change turns something yellow, I call you before anybody else sees it.", "Men devordagi ekranlarni kuzataman. Oʻzgarishingiz biror joyni sariq qilsa, boshqalar koʻrmasdan sizga qoʻngʻiroq qilaman.", "Я слежу за экранами. Если от вашего изменения что-то пожелтеет, я позвоню вам раньше, чем это увидят другие.") },
    { person: "anvar", says: tr("Bring me your strangest case. If it is not on my list yet, it gets your name.", "Menga eng gʻalati holatni olib keling. Roʻyxatimda hali boʻlmasa, unga sizning ismingizni beraman.", "Приносите мне самый странный случай. Если его ещё нет в моём списке, я назову его вашим именем.") },
  ],
  benefits: [
    tr("Two people look at every change, so nobody carries a fault alone", "Har bir oʻzgarishni ikki kishi koʻradi, xato uchun hech kim yolgʻiz qolmaydi", "Каждое изменение смотрят двое, и никто не остаётся с ошибкой один"),
    tr("A mentor who explains why a rule exists, not only that it does", "Qoida borligini emas, u nega kerakligini tushuntiradigan mentor", "Наставник, который объясняет, зачем нужно правило, а не только что оно есть"),
    tr("No clock: careful work is planned by you", "Soat hisoblanmaydi: puxta ishni oʻzingiz rejalashtirasiz", "Без часов: аккуратную работу планируете вы сами"),
  ],
  hr: [
    tr("Good day, and congratulations. Our selection is long, so whoever stands here has shown a good deal.", "Assalomu alaykum, tabriklayman. Bizda tanlov uzoq, demak bu yerda turgan odam koʻp narsani isbotlagan.", "Добрый день и поздравляю. Отбор у нас долгий, поэтому тот, кто здесь стоит, многое показал."),
    tr("We move other people’s money. That makes us slow in some things, and you will find it strange at first. Ask why each time; there is always a story behind it.", "Biz birovlarning pulini koʻchiramiz. Shuning uchun baʼzi ishlarda sekinmiz, avvaliga bu gʻalati tuyuladi. Har safar sababini soʻrang, ortida doim bir voqea bor.", "Мы переводим чужие деньги. Поэтому в некоторых вещах мы медленные, и сначала это кажется странным. Каждый раз спрашивайте почему: за этим всегда есть история."),
    tr("Sherzod leads the payments team. He is on the upper floor, in the engineers’ office.", "Sherzod toʻlovlar jamoasi rahbari. U yuqori qavatda, muhandislar xonasida.", "Команду платежей возглавляет Шерзод. Он на верхнем этаже, в кабинете инженеров."),
  ],
  lead: [
    tr("Welcome to payments. You know my favourite question already; from now on you will answer it with code.", "Toʻlovlar jamoasiga xush kelibsiz. Sevimli savolimni allaqachon bilasiz, endi unga kod bilan javob berasiz.", "Добро пожаловать в платежи. Мой любимый вопрос вы уже знаете, теперь будете отвечать на него кодом."),
    tr("Nobody here is fast on the first day, and nobody should be. A payment that arrives a second later is fine. One that arrives twice is not.", "Bu yerda birinchi kuni hech kim tez ishlamaydi, kerak ham emas. Toʻlov bir soniya kech yetib borsa, mayli. Ikki marta yetib borsa, yoʻq.", "Здесь никто не работает быстро в первый день, и не нужно. Платёж, пришедший на секунду позже, это нормально. Пришедший дважды, нет."),
    tr("Olim is your mentor. He runs our machines and has seen every way in which a program can stop.", "Olim sizning mentoringiz. U mashinalarimizga qaraydi va dastur toʻxtashining hamma turini koʻrgan.", "Ваш наставник Олим. Он отвечает за наши машины и видел все способы, которыми программа может остановиться."),
  ],
  mentorSays: [
    tr("Good that you found me. If I speak too loudly, tell me: it is a habit from the machine hall.", "Meni topganingiz yaxshi. Juda baland gapirsam, ayting: bu mashina zalidan qolgan odat.", "Хорошо, что вы меня нашли. Если говорю слишком громко, скажите: это привычка из машинного зала."),
    tr("I will teach you one thing above all: before you change something, say what will happen if it stops halfway. If you can answer that, you may change nearly anything.", "Sizga avvalo bitta narsani oʻrgataman: biror narsani oʻzgartirishdan oldin, u yarmida toʻxtasa nima boʻlishini ayting. Bunga javob bera olsangiz, deyarli hamma narsani oʻzgartirishingiz mumkin.", "Прежде всего я научу вас одному: перед любым изменением скажите, что будет, если оно остановится на полпути. Если вы можете на это ответить, менять можно почти всё."),
    tr("I do not write code for you. I read it with you, line by line if you like, and I have more patience than the machines.", "Sizning oʻrningizga kod yozmayman. Uni siz bilan birga, xohlasangiz qatorma-qator oʻqiyman, sabrim mashinalarnikidan koʻp.", "Я не пишу код за вас. Я читаю его вместе с вами, хоть построчно, и терпения у меня больше, чем у машин."),
  ],
  rules: [
    choose("tangachi-integer", tr("How is an amount of money kept here?", "Bu yerda pul miqdori qanday saqlanadi?", "Как здесь хранят сумму денег?"), 0,
      tr("As a whole number of the smallest unit", "Eng kichik birlikdagi butun son sifatida", "Целым числом в наименьших единицах"),
      tr("As a decimal number, rounded at the end", "Oxirida yaxlitlanadigan kasr son sifatida", "Дробным числом с округлением в конце"),
      tr("As text with the sign of the currency", "Valyuta belgisi bilan matn sifatida", "Текстом со знаком валюты")),
    choose("tangachi-ai", tr("You want to ask an outside AI tool about a fault in our internal code. May you paste the code?", "Ichki kodimizdagi xato haqida tashqi sunʼiy intellekt vositasidan soʻramoqchisiz. Kodni unga joylash mumkinmi?", "Вы хотите спросить внешний ИИ-инструмент об ошибке в нашем внутреннем коде. Можно вставить туда код?"), 1,
      tr("Yes, if I delete the comments first.", "Ha, avval izohlarni oʻchirsam.", "Да, если сначала удалю комментарии."),
      tr("No. Internal code and customers’ data never go into an outside tool.", "Yoʻq. Ichki kod va mijozlar maʼlumoti hech qachon tashqi vositaga kiritilmaydi.", "Нет. Внутренний код и данные клиентов никогда не попадают во внешний инструмент."),
      tr("Yes, everybody does.", "Ha, hamma shunday qiladi.", "Да, все так делают.")),
  ],
  documentation: [
    { title: tr("The way of a payment", "Toʻlov yoʻli", "Путь платежа"), items: [
      tr("cashier: the page on which somebody pays", "cashier: odam toʻlov qiladigan sahifa", "cashier: страница, на которой платят"),
      tr("payments: the server that accepts a payment and writes it down", "payments: toʻlovni qabul qilib, yozib qoʻyadigan server", "payments: сервер, который принимает платёж и записывает его"),
      tr("ledger: every movement of money, one line each. Lines are only added, never changed.", "ledger: pulning har bir harakati, har biri bitta qator. Qatorlar faqat qoʻshiladi, hech qachon oʻzgartirilmaydi.", "ledger: каждое движение денег отдельной строкой. Строки только добавляют и никогда не меняют."),
    ] },
    { title: tr("What always holds", "Doim amal qiladigan narsalar", "Что верно всегда"), items: [
      tr("Each payment carries a number of its own. If the same number comes twice, the second gets the first one’s answer, and no money moves.", "Har bir toʻlovning oʻz raqami bor. Bir xil raqam ikki marta kelsa, ikkinchisi birinchisining javobini oladi va pul koʻchmaydi.", "У каждого платежа свой номер. Если один номер пришёл дважды, второй получает ответ первого, и деньги не двигаются."),
      tr("A wrong line in the ledger is corrected by a second line that takes it back.", "ledger’dagi notoʻgʻri qator uni bekor qiladigan ikkinchi qator bilan tuzatiladi.", "Ошибочную строку в ledger исправляют второй строкой, которая её отменяет."),
      tr("No card number stands in a log, not even for a test.", "Karta raqami hech qachon jurnalga yozilmaydi, hatto sinov uchun ham.", "Номер карты не пишут в журнал, даже для проверки."),
    ] },
  ],
  documentationQuestions: [
    choose("tangachi-twice", tr("The network was slow and the same payment arrives twice, with the same number. What happens?", "Tarmoq sekin edi va bir toʻlov bir xil raqam bilan ikki marta keldi. Nima boʻladi?", "Сеть была медленной, и один платёж пришёл дважды с одним номером. Что произойдёт?"), 2,
      tr("Both are paid; the customer can complain.", "Ikkalasi ham toʻlanadi, mijoz shikoyat qilishi mumkin.", "Проводятся оба, клиент может пожаловаться."),
      tr("Both are refused, to be safe.", "Ehtiyot shart ikkalasi ham rad etiladi.", "Для надёжности отклоняются оба."),
      tr("Money moves once, and the second gets the same answer.", "Pul bir marta koʻchadi, ikkinchisi oʻsha javobni oladi.", "Деньги двигаются один раз, второй получает тот же ответ.")),
    choose("tangachi-ledger", tr("Yesterday’s line in the ledger has a wrong amount. How is it put right?", "ledger’dagi kechagi qatorda summa notoʻgʻri. U qanday tuzatiladi?", "Во вчерашней строке ledger неверная сумма. Как это исправить?"), 0,
      tr("With new lines: one takes it back, one has the right amount", "Yangi qatorlar bilan: biri uni bekor qiladi, birida toʻgʻri summa boʻladi", "Новыми строками: одна отменяет её, в другой верная сумма"),
      tr("By changing the amount before anybody notices", "Birov sezguncha summani oʻzgartirib", "Изменить сумму, пока никто не заметил"),
      tr("By deleting the line", "Qatorni oʻchirib", "Удалить строку")),
  ],
  tasks: {
    BACKEND: {
      title: tr("Minus five", "Minus besh", "Минус пять"),
      why: tr("Anvar sent a payment of −5 to the test server. It was accepted, and the customer became richer.", "Anvar sinov serveriga −5 miqdorida toʻlov yubordi. U qabul qilindi va mijozning puli koʻpaydi.", "Анвар отправил на тестовый сервер платёж на −5. Его приняли, и клиент стал богаче."),
      done: [tr("An amount that is no whole number above zero is refused with 400", "Noldan katta butun son boʻlmagan miqdor 400 bilan rad etiladi", "Сумма, которая не является целым числом больше нуля, отклоняется с ответом 400"), tr("Nothing is written into the ledger then", "Bunda ledger’ga hech narsa yozilmaydi", "При этом в ledger ничего не пишется"), tr("Right payments go through as before", "Toʻgʻri toʻlovlar avvalgidek oʻtadi", "Верные платежи проходят как прежде")],
    },
    FRONTEND: {
      title: tr("Two clicks on “Pay”", "“Toʻlash”ni ikki marta bosish", "Два нажатия на «Оплатить»"),
      why: tr("Whoever clicks twice sees an error, although the payment went through. People call us and are frightened.", "Ikki marta bosgan odam toʻlov oʻtgan boʻlsa ham xato koʻradi. Odamlar qoʻrqib qoʻngʻiroq qiladi.", "Кто нажал дважды, видит ошибку, хотя платёж прошёл. Люди пугаются и звонят нам."),
      done: [tr("After the first click the button waits until the answer is there", "Birinchi bosishdan keyin tugma javob kelguncha kutadi", "После первого нажатия кнопка ждёт ответа"), tr("The page says that the payment is on its way", "Sahifa toʻlov yoʻlda ekanini aytadi", "Страница говорит, что платёж выполняется"), tr("After an error one can try again", "Xatodan keyin qayta urinish mumkin", "После ошибки можно попробовать ещё раз")],
    },
    FULLSTACK: {
      title: tr("The receipt without a date", "Sanasiz chek", "Чек без даты"),
      why: tr("Shopkeepers cannot find yesterday’s payments, because the receipt shows no date.", "Sotuvchilar kechagi toʻlovlarni topa olmayapti, chunki chekda sana yoʻq.", "Продавцы не могут найти вчерашние платежи: на чеке нет даты."),
      done: [tr("The server sends the time of the payment", "Server toʻlov vaqtini yuboradi", "Сервер отправляет время платежа"), tr("The receipt shows date and time in the shop’s own language", "Chek sana va vaqtni doʻkon tilida koʻrsatadi", "Чек показывает дату и время на языке магазина"), tr("Old receipts still open", "Eski cheklar ham ochiladi", "Старые чеки по-прежнему открываются")],
    },
  },
  begin: tr("Before you change anything, find out what happens today. Write three cases on paper: the usual one, the smallest one, the silly one. Show me the paper, not the code.", "Biror narsani oʻzgartirishdan oldin, hozir nima boʻlayotganini aniqlang. Qogʻozga uchta holatni yozing: odatdagisi, eng kichigi, bemaʼnisi. Menga kodni emas, qogʻozni koʻrsating.", "Прежде чем что-то менять, выясните, что происходит сейчас. Запишите на бумаге три случая: обычный, самый маленький и нелепый. Покажите мне бумагу, а не код."),
};
