import { choose } from "./common.js";
import { same, tr, type CompanyDay } from "./types.js";

export const KARVONSOY: CompanyDay = {
  mentor: "jasur",
  colleagues: [
    { person: "madina", says: tr("I write the tickets. If one of them can be read in two ways, that is my fault, not yours. Tell me.", "Vazifalarni men yozaman. Birortasini ikki xil tushunish mumkin boʻlsa, bu sizning emas, mening xatoyim. Ayting.", "Задачи пишу я. Если какую-то можно понять двояко, это моя ошибка, а не ваша. Скажите мне.") },
    { person: "kamola", says: tr("I try your change before the customers do. If I find something, be glad: it was me and not twelve workshops.", "Oʻzgarishingizni xaridorlardan oldin men sinayman. Nimadir topsam, xursand boʻling: oʻn ikkita ustaxona emas, men topdim.", "Я пробую ваше изменение раньше покупателей. Если что-то найду, радуйтесь: это была я, а не двенадцать мастерских.") },
  ],
  benefits: [
    tr("A mentor beside you from the first day", "Birinchi kundan yoningizda mentor", "Наставник рядом с первого дня"),
    tr("No clock: tickets are planned by you", "Soat hisoblanmaydi: vazifalarni oʻzingiz rejalashtirasiz", "Без часов: задачи планируете вы сами"),
    tr("Small changes go live often, so you soon see your work used", "Kichik oʻzgarishlar tez-tez chiqadi, ishingiz ishlatilayotganini tez koʻrasiz", "Небольшие изменения выходят часто, и вы скоро увидите свою работу в деле"),
  ],
  hr: [
    tr("Good that you are here! I read your application twice, and now I finally see the person behind it.", "Kelganingiz yaxshi boʻldi! Arizangizni ikki marta oʻqigandim, endi uning egasini ham koʻryapman.", "Хорошо, что вы здесь! Я дважды читала вашу заявку и наконец вижу, кто её написал."),
    tr("Your contract is signed, there is nothing more to fill in. Today nobody expects code from you. Today you meet people and learn how we work.", "Shartnomangiz imzolangan, boshqa hech narsa toʻldirish shart emas. Bugun sizdan hech kim kod kutmaydi. Bugun odamlar bilan tanishasiz va qanday ishlashimizni bilib olasiz.", "Договор подписан, больше ничего заполнять не нужно. Сегодня от вас никто не ждёт кода. Сегодня вы знакомитесь с людьми и с тем, как мы работаем."),
    tr("Go up to Nargiza next. She leads the developers and knows what you will begin with.", "Endi yuqoriga, Nargizaning oldiga chiqing. U dasturchilar rahbari va nimadan boshlashingizni biladi.", "Теперь поднимитесь к Наргизе. Она руководит разработчиками и знает, с чего вы начнёте."),
  ],
  lead: [
    tr("Welcome. In the interview I saw how you think; here I want to see how you ask.", "Xush kelibsiz. Suhbatda qanday fikrlashingizni koʻrdim, bu yerda qanday savol berishingizni koʻrmoqchiman.", "Добро пожаловать. На собеседовании я увидела, как вы думаете; здесь хочу увидеть, как вы спрашиваете."),
    tr("In your first weeks I do not measure how much you finish. I look at three things: do you say in time that you are stuck, do you try your own change, and do you answer comments.", "Birinchi haftalarda qancha ish bitirganingizni oʻlchamayman. Uch narsaga qarayman: tiqilganingizni vaqtida aytasizmi, oʻzgarishingizni oʻzingiz sinaysizmi va izohlarga javob berasizmi.", "В первые недели я не считаю, сколько вы успели. Я смотрю на три вещи: говорите ли вы вовремя, что застряли, проверяете ли своё изменение и отвечаете ли на замечания."),
    tr("Jasur is your mentor. He sits on this floor and never says that a question is silly.", "Jasur sizning mentoringiz. U shu qavatda oʻtiradi va hech qachon savolni ahmoqona demaydi.", "Ваш наставник Жасур. Он сидит на этом этаже и никогда не называет вопрос глупым."),
  ],
  mentorSays: [
    tr("Hi! I began here three years ago and on my second day I broke the basket. So you have time until tomorrow.", "Salom! Uch yil oldin shu yerda boshlaganman va ikkinchi kuniyoq savatni buzib qoʻyganman. Demak, ertagacha vaqtingiz bor.", "Привет! Я начал здесь три года назад и на второй день сломал корзину. Так что у вас есть время до завтра."),
    tr("This is how I help: you tell me what you have tried, I ask questions, you type. I will not write your ticket for you, even if you ask nicely.", "Men shunday yordam beraman: nima sinab koʻrganingizni aytasiz, men savol beraman, siz yozasiz. Vazifangizni oʻrningizga yozib bermayman, chiroyli iltimos qilsangiz ham.", "Помогаю я так: вы рассказываете, что пробовали, я задаю вопросы, вы пишете. Вашу задачу я за вас не сделаю, даже если вежливо попросить."),
    tr("Our house rule is half an hour. Try for half an hour, then come. Earlier is fine too, later is not.", "Bizning qoida yarim soat. Yarim soat urinib koʻring, keyin keling. Ertaroq ham mayli, kechroq esa yoʻq.", "У нас правило получаса. Полчаса пробуйте сами, потом приходите. Раньше можно, позже нельзя."),
  ],
  rules: [
    choose("karvonsoy-stuck", tr("You have been stuck for forty minutes. What does this company expect?", "Qirq daqiqadan beri tiqilib qoldingiz. Bu kompaniyada nima kutiladi?", "Вы застряли на сорок минут. Чего ждут в этой компании?"), 1,
      tr("That I go on until the evening.", "Kechgacha davom ettirishim.", "Что я продолжу до вечера."),
      tr("That I ask.", "Soʻrashim.", "Что я спрошу."),
      tr("That I take another ticket and say nothing.", "Boshqa vazifani olib, hech kimga aytmasligim.", "Что я возьму другую задачу и промолчу.")),
    choose("karvonsoy-ai", tr("An AI assistant wrote ten lines of your change. When may you hand them in?", "Oʻzgarishingizning oʻn qatorini sunʼiy intellekt yozdi. Ularni qachon topshirish mumkin?", "Десять строк вашего изменения написал ИИ-помощник. Когда их можно сдать?"), 2,
      tr("As soon as the program starts.", "Dastur ishga tushishi bilan.", "Как только программа запустится."),
      tr("Never, assistants are forbidden here.", "Hech qachon, bu yerda yordamchilar taqiqlangan.", "Никогда, помощники здесь запрещены."),
      tr("When I can explain every one of them.", "Har birini tushuntirib bera olsam.", "Когда могу объяснить каждую из них.")),
  ],
  documentation: [
    { title: tr("What the shop is made of", "Doʻkon nimalardan iborat", "Из чего состоит магазин"), items: [
      tr("shop: the pages customers see, in React", "shop: xaridorlar koʻradigan sahifalar, React’da", "shop: страницы для покупателей, на React"),
      tr("office: the tool in which workshops add their goods", "office: ustaxonalar mahsulot qoʻshadigan dastur", "office: программа, где мастерские добавляют товары"),
      tr("api: the server in Express, the only one that talks to the database", "api: Express’dagi server, baza bilan faqat u gaplashadi", "api: сервер на Express, только он обращается к базе"),
    ] },
    { title: tr("Agreed once and for all", "Bir marta kelishib olingan", "О чём договорились раз и навсегда"), items: [
      tr("Prices are counted on the server. The page only shows them.", "Narxlar serverda hisoblanadi. Sahifa ularni faqat koʻrsatadi.", "Цены считает сервер. Страница их только показывает."),
      tr("A page is tried at a width of 360 pixels before it is handed in.", "Sahifa topshirishdan oldin 360 piksel kenglikda sinab koʻriladi.", "Перед сдачей страницу проверяют на ширине 360 пикселей."),
      tr("The basket is kept in the browser and checked anew by the server when somebody orders.", "Savat brauzerda saqlanadi va buyurtma berilganda server uni qaytadan tekshiradi.", "Корзина хранится в браузере, а при заказе сервер проверяет её заново."),
    ] },
  ],
  documentationQuestions: [
    choose("karvonsoy-price", tr("Where is the total of an order counted?", "Buyurtma summasi qayerda hisoblanadi?", "Где считается сумма заказа?"), 0,
      tr("On the server", "Serverda", "На сервере"),
      tr("In the page, because it is faster", "Sahifada, chunki tezroq", "На странице, потому что так быстрее"),
      tr("In both, and the smaller one counts", "Ikkalasida, kichigi hisobga olinadi", "И там и там, берётся меньшая")),
    choose("karvonsoy-folder", tr("A workshop cannot save a new teapot. In which part do you look first?", "Ustaxona yangi choynakni saqlay olmayapti. Avval qaysi qismga qaraysiz?", "Мастерская не может сохранить новый чайник. В какую часть вы посмотрите сначала?"), 1, same("shop"), same("office"), tr("Neither, workshops write us an e-mail", "Hech qaysisiga, ustaxonalar bizga xat yozadi", "Ни в какую, мастерские пишут нам письма")),
  ],
  tasks: {
    FRONTEND: {
      title: tr("The empty basket says nothing", "Boʻsh savat hech narsa demaydi", "Пустая корзина молчит"),
      why: tr("Whoever opens an empty basket sees a white page and thinks that the shop is broken. Kamola saw three such letters this week.", "Boʻsh savatni ochgan odam oq sahifani koʻrib, doʻkon buzilgan deb oʻylaydi. Bu hafta Kamola shunday uchta xat koʻrdi.", "Кто открывает пустую корзину, видит белую страницу и думает, что магазин сломан. На этой неделе Камола видела три таких письма."),
      done: [tr("An empty basket says that it is empty", "Boʻsh savat boʻshligini aytadi", "Пустая корзина сообщает, что она пуста"), tr("A link leads back to the catalogue", "Havola katalogga qaytaradi", "Ссылка ведёт обратно в каталог"), tr("With goods in it the page looks as before", "Ichida mahsulot boʻlsa, sahifa avvalgidek koʻrinadi", "С товарами страница выглядит как прежде")],
    },
    FULLSTACK: {
      title: tr("A teapot without a price", "Narxsiz choynak", "Чайник без цены"),
      why: tr("A workshop saved a teapot without a price, and the shop offered it for nothing for an hour.", "Ustaxona choynakni narxsiz saqlab yubordi, doʻkon uni bir soat davomida tekinga taklif qildi.", "Мастерская сохранила чайник без цены, и магазин час предлагал его бесплатно."),
      done: [tr("The server refuses goods without a price above zero and says why", "Server narxi noldan katta boʻlmagan mahsulotni rad etadi va sababini aytadi", "Сервер отклоняет товар без цены больше нуля и объясняет почему"), tr("The form shows this answer beside the field", "Forma bu javobni maydon yonida koʻrsatadi", "Форма показывает этот ответ рядом с полем"), tr("Goods with a price are saved as before", "Narxi bor mahsulotlar avvalgidek saqlanadi", "Товары с ценой сохраняются как прежде")],
    },
  },
  begin: tr("Do not begin with code. First make it happen on your own screen and write down each click. Then look for the one place that decides what is shown.", "Koddan boshlamang. Avval xatoni oʻz ekraningizda takrorlang va har bir bosishni yozib boring. Keyin nima koʻrsatilishini hal qiladigan bitta joyni qidiring.", "Не начинайте с кода. Сначала повторите это на своём экране и запишите каждое нажатие. Потом найдите то единственное место, которое решает, что показать."),
};
