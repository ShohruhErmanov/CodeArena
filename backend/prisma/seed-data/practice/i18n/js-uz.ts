import { checkTexts, type PracticeTranslation } from "./types.js";

/** Uzbek text of the JavaScript lessons (24–41). Code, names and expected outputs stay as in the English original. */
export const PRACTICE_JS_UZ: PracticeTranslation = {
  lessons: {
    24: { title: "JavaScript bilan tanishuv", summary: "JavaScript sahifada nima qiladi, app.js fayli, konsol va birinchi buyruqlaringiz." },
    25: { title: "Oʻzgaruvchilar va maʼlumot turlari", summary: "let va const, nomlash, oddiy turlar va typeof." },
    26: { title: "Operatorlar", summary: "Arifmetik, taqqoslash va mantiqiy operatorlar, turlarni oʻzgartirish va template literal." },
    27: { title: "Shart operatorlari", summary: "if, else if, else, switch, ternary operator va birlashtirilgan shartlar." },
    28: { title: "Sikllar", summary: "for, while va do…while, break va continue bilan." },
    29: { title: "Funksiyalar va scope", summary: "Parametrlar, qaytariladigan qiymat, arrow funksiyalar, default parametrlar hamda global, local va block scope." },
    30: { title: "Amaliyot: forma tekshiruvi", summary: "Forma maʼlumotlarini oʻrganilgan vositalar bilan tekshirish: majburiy maydonlar, telefon, email, yosh va xato xabarlari." },
    31: { title: "Zamonaviy array metodlari", summary: "Mahsulotlar roʻyxatida map, filter, find, some, every, reduce va sort." },
    32: { title: "Obyektlar", summary: "Xususiyatlar, metodlar va this, dinamik kalitlar, ichma-ich obyektlar va obyektlar roʻyxati." },
    33: { title: "Zamonaviy JavaScript: ES6+ va Quiz", summary: "Template literal, destructuring, spread, ?. va ?? — hammasi bitta quizda." },
    34: { title: "DOM: sahifa elementlarini tanlash", summary: "Elementlarni topish va ularning matni, atributlari, uslubi va class’larini oʻzgartirish." },
    35: { title: "Element yaratish", summary: "createElement, atributlar, append, prepend va remove: maʼlumotdan quriladigan sahifalar." },
    36: { title: "Foydalanuvchi harakatiga javob berish", summary: "click, input, change va keydown hodisalari, event obyekti va delegation." },
    37: { title: "Carousel yaratish", summary: "Faol indeks, keyingi va oldingi slayd, indikatorlar va autoplay." },
    38: { title: "JSON va LocalStorage", summary: "JSON.stringify va JSON.parse, brauzerda saqlash va CRUD vazifalar roʻyxati." },
    39: { title: "Advanced Functions", summary: "Callback, higher-order funksiyalar, closure va pure funksiyalar." },
    40: { title: "Class va OOP asoslari", summary: "Class, constructor, this, metodlar, extends va super bilan meros olish." },
    41: { title: "Asinxron JavaScript", summary: "Taymerlar, promise, async/await hamda loading, error va retry holatlari." },
  },
  challenges: {
    "js-first-output": {
      title: "Konsolga salom bering",
      description: "Ilk ikkita JavaScript buyrugʻini yozing: biri matn, ikkinchisi son chiqaradi.",
      learningObjective: "console.log’ni matn va son bilan ishlatish hamda buyruqlar yuqoridan pastga bajarilishini bilish.",
      instructions:
        "Konsol — dasturchi dasturning nima qilayotganini koʻradigan joy. console.log(qiymat) bitta qator chiqaradi.\n- Birinchi qatorda Salom! matnini chiqaring (matn qoʻshtirnoq ichida yoziladi).\n- Ikkinchi qatorda 2026 sonini chiqaring (sonlar qoʻshtirnoqsiz yoziladi).\n- Kodingiz nima qilishini aytadigan // bilan boshlanuvchi izoh qoʻshing.\nKutilgan natija: Salom! va undan keyin 2026, har biri alohida qatorda.",
      checks: checkTexts({
        hello: ["Natijaning birinchi qatori — Salom!", 'console.log("Salom!"); bilan boshlang, katta S va undov belgisini saqlang.'],
        year: ["Natijaning ikkinchi qatori — 2026", "Birinchi buyruq ostiga ikkinchisini qoʻshing: console.log(2026);"],
        number: ["2026 matn emas, son sifatida chiqarilgan", "console.log( ) ichida 2026 ni qoʻshtirnoqsiz yozing."],
      }),
    },
    "js-about-me": {
      title: "Men haqimda beshta fakt",
      description: "Konsolda qisqa profil chiqaring: beshta har xil fakt, har biri alohida qatorda.",
      learningObjective: "Bir nechta buyruqni birlashtirish, matn va sonlarni belgilangan tartibda chiqarish.",
      instructions:
        "Konsolga oʻzingizni tanishtiring.\n- Beshta alohida console.log buyrugʻi bilan besh qator chiqaring.\n- Har bir qator boshqalaridan farq qilsin va boʻsh boʻlmasin.\n- Kamida bitta qator faqat sondan iborat boʻlsin, masalan yoshingiz.\nMisol: Ali, keyin 12, keyin Tashkent va hokazo.",
      checks: checkTexts({
        "five-lines": ["Kamida besh qator chiqarilgan", "Konsolda besh qator koʻrinmaguncha har bir fakt uchun bittadan console.log yozing."],
        different: ["Beshta faktning hammasi har xil", "Takrorlangan qatorni yangi fakt bilan almashtiring."],
        number: ["Faktlardan biri son", "Sonni qoʻshtirnoqsiz chiqaring, masalan console.log(12);"],
      }),
    },
    "js-profile-variables": {
      title: "Oʻzgaruvchilarda oʻquvchi profili",
      description: "Oʻquvchi maʼlumotlarini toʻgʻri nomlangan va toʻgʻri turdagi oʻzgaruvchilarda saqlang.",
      learningObjective: "let va const orasidan tanlash, camelCase bilan nomlash va mos maʼlumot turini topish.",
      instructions:
        "Oʻquvchi uchun quyidagi oʻzgaruvchilarni yarating.\n- userName — Ali matni.\n- age — 14 soni. U bu dasturda oʻzgarmaydi, shuning uchun const ishlating.\n- isStudent — true boolean qiymati.\n- phone — +998901234567 matni. Telefon raqami matn: u bilan arifmetik amal bajarilmaydi.\n- extraInfo — null, yaʼni ataylab boʻsh.",
      checks: checkTexts({
        name: ["userName — Ali matni", 'let userName = "Ali"; deb yozing, oʻrtadagi N katta harf.'],
        age: ["age — 14 soni", "14 ni qoʻshtirnoqsiz yozing."],
        "age-const": ["age const bilan eʼlon qilingan", "Qiymat oʻzgarmagani uchun const age = 14; ishlating."],
        student: ["isStudent — true boolean qiymati", 'Boolean qoʻshtirnoqsiz yoziladi: "true" emas, true.'],
        phone: ["phone matn sifatida saqlangan", 'Telefon raqamini qoʻshtirnoqqa oling: "+998901234567".'],
        extra: ["extraInfo — null", "let extraInfo = null; deb yozing."],
      }),
    },
    "js-typeof-product": {
      title: "Bu qaysi tur?",
      description: "Doʻkon mahsulotini oʻzgaruvchilarda tasvirlang va har birining turini typeof bilan chiqaring.",
      learningObjective: "string, number, boolean, undefined va kutilmagan typeof null natijasini tanish.",
      instructions:
        "Mahsulot yarating va turlarini chiqaring.\n- productName — matn, price — son, inStock — boolean.\n- oldPrice — null, discount esa qiymatsiz eʼlon qilinadi.\n- Soʻng productName, price, inStock, oldPrice va discount uchun shu tartibda typeof natijasini har birini alohida qatorda chiqaring.\nKutilgan natija: string, number, boolean, object, undefined. typeof null object beradi: bu tildagi mashhur eski xato.",
      checks: checkTexts({
        values: ["productName, price va inStock matn, son va boolean saqlaydi", 'Masalan let productName = "Laptop"; let price = 8000000; let inStock = true;'],
        empty: ["oldPrice — null, discount esa qiymatsiz", "let oldPrice = null; va let discount; deb yozing, nomdan keyin hech narsa boʻlmasin."],
        report: ["Natijada beshta tur tartib bilan chiqqan", "productName, price, inStock, oldPrice va discount uchun typeof’ni alohida console.log bilan chiqaring."],
        typeof: ["Turlar typeof orqali olingan", "Soʻzni oʻzingiz yozmang: console.log(typeof price); ishlating."],
      }),
    },
    "js-order-total": {
      title: "Buyurtma narxi",
      description: "Berilgan oʻzgaruvchilardan buyurtma summasi, chegirma va toʻlanadigan summani hisoblang.",
      learningObjective: "Oʻzgaruvchilar bilan arifmetik operatorlarni, jumladan qoldiq uchun % ni ishlatish.",
      instructions:
        "Boshlangʻich kodda price, count va discountPercent bor. Tayyor javob bilan emas, oʻzgaruvchilar bilan hisoblang.\n- total — price ni count ga koʻpaytirish.\n- discount — total ning discountPercent foizi.\n- finalPrice — total dan discount ayrilgani.\n- boxesLeft — 15 ta quti 4 tadan joylanganda qoladigan qoldiq (% ishlating).\nBu qiymatlarda total 240000, discount 24000, finalPrice 216000 boʻladi.",
      checks: checkTexts({
        total: ["total — price × count", "const total = price * count;"],
        discount: ["discount — total ning berilgan foizi", "total ni discountPercent ga koʻpaytirib, 100 ga boʻling."],
        final: ["finalPrice — toʻlanadigan qism", "total dan discount ni ayiring."],
        remainder: ["boxesLeft — 15 va 4 ning qoldigʻi", "const boxesLeft = 15 % 4;"],
        calculated: ["Natijalar oʻzgaruvchilardan hisoblangan", "Javobni yozib qoʻymang: ifodalarda price, count, discountPercent va total ni ishlating."],
      }),
    },
    "js-convert-types": {
      title: "Formadan matn, hisobga son",
      description: "Foydalanuvchi yozgan qiymatlar matn boʻlib keladi. Hisoblashdan oldin ularni oʻzgartiring.",
      learningObjective: "Number, parseInt, parseFloat va Boolean bilan oʻzgartirish hamda NaN ni aniqlash.",
      instructions:
        "Boshlangʻich kodda uchta matn bor. Ularni oʻzgartiring.\n- priceNumber: priceText son koʻrinishida.\n- width: widthText boshidagi kasr son (12.5).\n- wholeWidth: widthText ning faqat butun qismi (12).\n- isBroken: brokenText son boʻlmasa true; Number va Number.isNaN (yoki isNaN) ishlating.\n- sum: priceNumber qoʻshuv 5. Matn bilan 150005, son bilan 15005 chiqadi.",
      checks: checkTexts({
        number: ["priceNumber — 15000 soni", "const priceNumber = Number(priceText);"],
        float: ["width — 12.5", 'Number("12.5px") NaN beradi; parseFloat boshidagi sonni oʻqiydi.'],
        int: ["wholeWidth — 12", "parseInt(widthText, 10) faqat butun qismni qoldiradi."],
        nan: ["isBroken — true", "const isBroken = Number.isNaN(Number(brokenText));"],
        sum: ["sum matnni emas, sonlarni qoʻshadi", "Qoʻshishda priceText emas, priceNumber ni ishlating."],
        converted: ["Qiymatlar berilgan matnlardan oʻzgartirilgan", "priceText, widthText va brokenText uchun Number, parseFloat, parseInt va isNaN ishlating."],
      }),
    },
    "js-course-receipt": {
      title: "Kurs cheki",
      description: "Template literal bilan chek chiqaradigan kichik toʻlov dasturini tugating.",
      learningObjective: "Hisoblash, mantiqiy operatorlar va template literal’ni bitta dasturda birlashtirish.",
      instructions:
        "Kurs narxi 120000, chegirma 12000, toʻlov 12 oyga boʻlinadi.\n- finalPrice — price dan discount ayrilgani.\n- monthly — finalPrice ni months ga boʻlgani.\n- canStart — hasLaptop true va age kamida 12 boʻlsa true (&& ishlating).\n- Template literal (backtick va ${ }) bilan uch qator chiqaring: Total: 108000 keyin Monthly: 9000 keyin Can start: true.",
      checks: checkTexts({
        final: ["finalPrice — price dan discount ayrilgani", "const finalPrice = price - discount;"],
        monthly: ["monthly — bir oylik toʻlov", "finalPrice ni months ga boʻling."],
        start: ["canStart ikkala shartni birlashtiradi", "const canStart = hasLaptop && age >= 12;"],
        receipt: ["Chekda kutilgan uchta qator bor", "`Total: ${finalPrice}` va qolgan ikki qatorni chiqaring, har bir ikki nuqtadan keyin bitta boʻsh joy."],
        template: ["Qatorlar oʻzgaruvchili template literal", "Backtick ishlating: `Monthly: ${monthly}`."],
      }),
    },
    "js-login-check": {
      title: "Loginni tekshiring",
      description: "Login va parolga qarab kirish sahifasi nima deb javob berishini hal qiling.",
      learningObjective: "if, else if va else, qatʼiy taqqoslash va ichma-ich shartlarni ishlatish.",
      instructions:
        "Shu darsdan boshlab kodingiz berilgan funksiya ichida yoziladi: qiymatlar qavs ichida keladi, return javobni qaytaradi.\nYagona hisob — student logini va 1234 paroli.\n- Ikkalasi ham toʻgʻri boʻlsa Welcome qaytaring.\n- Login toʻgʻri, parol xato boʻlsa Wrong password qaytaring.\n- Login student boʻlmasa, parol qanday boʻlishidan qatʼi nazar Unknown login qaytaring.\nTaqqoslash uchun === ishlating.",
      checks: checkTexts({
        welcome: ["Toʻgʻri login va parol Welcome beradi", "Ikkala qiymatni === bilan solishtirib, && bilan birlashtiring."],
        password: ["Xato parol Wrong password beradi", "Muvaffaqiyatli holatdan keyin faqat login toʻgʻriligini tekshiring."],
        login: ["Boshqa login Unknown login beradi", "student boʻlmagan har qanday login uchun oxirgi else ni ishlating."],
        strict: ["Taqqoslash qatʼiy (=== yoki !==)", "== oʻrniga === yozing, shunda matn va son aralashib ketmaydi."],
      }),
    },
    "js-grade-letter": {
      title: "Balldan bahoga",
      description: "Imtihon balini harfga aylantiring va boʻlishi mumkin boʻlmagan ballarni rad eting.",
      learningObjective: "if / else if zanjiri tarmoqlarini har bir oraliq toʻgʻri ishlaydigan tartibda joylash.",
      instructions:
        "gradeFor(score) funksiyasini yozing.\n- 90 va undan yuqori — A.\n- 70 dan 89 gacha — B.\n- 50 dan 69 gacha — C.\n- 50 dan past — D.\n- 0 dan kichik yoki 100 dan katta ball — Invalid.\nChegaralarga eʼtibor bering: 90, 70 va 50 yuqori bahoga kiradi.",
      checks: checkTexts({
        grades: ["Oddiy ballar toʻgʻri harf oladi", "Avval eng yuqori oraliqni, keyin else if bilan navbatdagisini tekshiring."],
        edges: ["90, 70 va 50 yuqori bahoga kiradi", "Har bir shartda > emas, >= ishlating."],
        invalid: ["0–100 dan tashqaridagi ballar Invalid beradi", "Boshqa shartlardan oldin score < 0 || score > 100 ni tekshiring."],
      }),
    },
    "js-weekday-switch": {
      title: "Hafta kunini ayting",
      description: "Hafta kunlari uchun switch, ikki variantli javob uchun ternary operatorni ishlating.",
      learningObjective: "switch va ? : qachon uzun if zanjiridan oʻqishli ekanini bilish.",
      instructions:
        "Ikkita funksiyani yozing.\n- dayName(number) 1 uchun Monday, 2 uchun Tuesday va shunday 7 uchun Sunday gacha qaytaradi. Boshqa sonlarga Unknown day qaytaradi. default tarmogʻi bor switch ishlating.\n- dayType(number) 6 va 7 uchun Weekend, 1 dan 5 gacha Workday qaytaradi. Ternary operatorni ishlating.\nHar bir case da break yoki return ni unutmang.",
      checks: checkTexts({
        names: ["dayName 1 dan 7 gacha toʻgʻri nom beradi", 'case 1: return "Monday"; deb yozing va har bir kunga bittadan case qoʻshing.'],
        default: ["Boshqa sonlar Unknown day beradi", "switch oxiriga default: tarmogʻini qoʻshing."],
        type: ["dayType ish kunlari va dam olish kunlarini ajratadi", 'return number >= 6 ? "Weekend" : "Workday";'],
        syntax: ["switch va ternary operator ishlatilgan", "dayName ga switch (number), dayType ga shart ? a : b kerak."],
      }),
    },
    "js-sum-range": {
      title: "Sonlarni qoʻshing",
      description: "Yuzlab sonlarni siz uchun sikl qoʻshsin.",
      learningObjective: "Sanovchi sikl yozish va natijani oʻzgaruvchida yigʻish.",
      instructions:
        "Sikl yordamida ikkita funksiyani yozing.\n- sumTo(n) 1 dan n gacha boʻlgan barcha butun sonlarni qoʻshadi. sumTo(100) — 5050.\n- sumEven(n) 1 dan n gacha faqat juft sonlarni qoʻshadi. sumEven(10) — 30.\nNatijani 0 dan boshlang va har aylanishda unga qoʻshing.",
      checks: checkTexts({
        sum: ["sumTo n gacha har bir sonni qoʻshadi", "for (let i = 1; i <= n; i++) { sum += i; }"],
        even: ["sumEven faqat juft sonlarni qoʻshadi", "Sikl ichida i % 2 === 0 ni tekshiring yoki 2 qadam bilan yuring."],
        zero: ["n 0 boʻlsa ikkalasi ham 0 beradi", "0 uchun sikl umuman ishlamasligi kerak: i <= n shartini tekshiring."],
        loop: ["Ishni sikl bajaradi", "for yoki while ishlating."],
      }),
    },
    "js-multiplication-table": {
      title: "Koʻpaytirish jadvalini chiqaring",
      description: "Istalgan son uchun koʻpaytirish jadvalining oʻnta qatorini chiqaring.",
      learningObjective: "Sikl sanagichini template literal ichida ishlatish.",
      instructions:
        "printTable(number) funksiyasini yozing.\n- number × 1 dan number × 10 gacha oʻn qator chiqaring.\n- Har bir qator shunday koʻrinishda: 5 x 1 = 5 (kichik x harfi, ikki tomonida bittadan boʻsh joy).\n- Oʻnta console.log emas, bitta sikl ishlating.",
      checks: checkTexts({
        format: ["printTable(5) ning birinchi qatori — 5 x 1 = 5", "`${number} x ${i} = ${number * i}` ni chiqaring."],
        ten: ["Roppa-rosa oʻn qator chiqarilgan", "1 dan boshlab 10 dan keyin toʻxtang: i <= 10."],
        any: ["Har qanday son uchun ishlaydi", "Hisobda 5 ni emas, number parametrini ishlating."],
        loop: ["Qatorlarni sikl chiqaradi", "for yoki while va uning ichida bitta console.log ishlating."],
      }),
    },
    "js-break-continue": {
      title: "Birini tashlab ket, erta toʻxta",
      description: "Siklni ichidan continue va break bilan boshqaring.",
      learningObjective: "continue (bu aylanishni oʻtkazib yuborish) va break (sikldan chiqish) farqini bilish.",
      instructions:
        "printNumbers(limit, skip, stop) funksiyasini yozing.\n- 1 dan limit gacha sonlarni har birini alohida qatorda chiqaring.\n- skip sonini tashlab, davom eting (continue).\n- Sikl stop ga yetganda uni chiqarmasdan toʻxtating (break).\nMisol: printNumbers(10, 5, 8) natijasi 1, 2, 3, 4, 6, 7.",
      checks: checkTexts({
        example: ["printNumbers(10, 5, 8) natijasi 1, 2, 3, 4, 6, 7", "console.log(i) dan oldin stop va skip ni tekshiring."],
        skip: ["Faqat skip soni tashlab ketilgan", "if (i === skip) continue;"],
        stop: ["stop dan boshlab hech narsa chiqmaydi", "if (i === stop) break;"],
        keywords: ["break va continue ishlatilgan", "Har biri bitta soʻz va undan keyin nuqtali vergul."],
      }),
    },
    "js-calculator": {
      title: "Funksiyalardan kalkulyator",
      description: "Kalkulyator ortidagi beshta funksiyani yozing, hisoblab boʻlmaydigan holatni ham hisobga oling.",
      learningObjective: "Natijani chiqaradigan emas, qaytaradigan parametrli funksiyalar yozish.",
      instructions:
        "Quyidagi funksiyalarni yozing. Har biri natijani qaytaradi.\n- add(a, b), subtract(a, b) va multiply(a, b).\n- divide(a, b) a ni b ga boʻlib qaytaradi. b 0 boʻlsa Cannot divide by zero matnini qaytaradi.\n- percent(number, p) number ning p foizini qaytaradi: percent(200, 10) — 20.",
      checks: checkTexts({
        add: ["add yigʻindini qaytaradi", "return a + b; — chiqarish va qaytarish bir xil narsa emas."],
        "subtract-multiply": ["subtract va multiply ishlaydi", "a va b tartibini saqlang: subtract(10, 4) — 6."],
        divide: ["divide boʻlinmani qaytaradi", "return a / b;"],
        zero: ["Nolga boʻlish xabar qaytaradi", "Avval b === 0 ni tekshirib, matnni qaytaring."],
        percent: ["percent sonning ulushini qaytaradi", "number * p / 100"],
      }),
    },
    "js-arrow-greeting": {
      title: "Arrow funksiya va default qiymat",
      description: "Qisqa arrow funksiyalar yozing, ulardan biri argumentsiz ham nima qilishni bilsin.",
      learningObjective: "return soʻzisiz arrow funksiya va default parametr yozish.",
      instructions:
        "const bilan uchta arrow funksiya yozing.\n- greet(name) Ali uchun Hello, Ali! qaytaradi. Argumentsiz Hello, friend! qaytaradi (default parametr).\n- square(n) n ni n ga koʻpaytirib qaytaradi.\n- isAdult(age) 18 dan boshlab true, aks holda false qaytaradi.",
      checks: checkTexts({
        greet: ["greet berilgan ismni ishlatadi", "`Hello, ${name}!` — vergul va undov belgisiga eʼtibor bering."],
        default: ["greet() friend ni ishlatadi", 'Parametrga default bering: (name = "friend") =>'],
        square: ["square sonni oʻziga koʻpaytiradi", "const square = (n) => n * n;"],
        adult: ["isAdult boolean qaytaradi", "age >= 18 allaqachon true yoki false: uni toʻgʻridan-toʻgʻri qaytaring."],
        arrows: ["Uchalasi ham arrow funksiya", "function soʻzi oʻrniga const nom = (parametrlar) => natija; ishlating."],
      }),
    },
    "js-currency-scope": {
      title: "Toza scope’li valyuta konvertori",
      description: "Bitta kursni funksiyalar oʻrtasida ulashing, lekin ichki oʻzgaruvchilar tashqariga chiqmasin.",
      learningObjective: "Global, local va block scope’ni ajratish va global qiymatlarni kamaytirish.",
      instructions:
        "Bir AQSH dollari 12500 soʻm.\n- Qiymati 12500 boʻlgan RATE global konstantasini yarating.\n- toSom(dollars, rate) dollars × rate ni qaytaradi. rate berilmasa RATE ishlatiladi.\n- toDollars(som) som ni RATE ga boʻlib, nuqtadan keyin 2 xonagacha yaxlitlab, son sifatida qaytaradi.\n- Oraliq qiymatni funksiya ichidagi result nomli local oʻzgaruvchida saqlang. U tashqarida mavjud boʻlmasligi kerak.",
      checks: checkTexts({
        rate: ["RATE — 12500 ga teng global konstanta", "Funksiyalardan yuqorida const RATE = 12500; deb yozing."],
        "to-som": ["toSom odatda RATE ni, berilsa boshqa kursni ishlatadi", "function toSom(dollars, rate = RATE) { ... }"],
        "to-dollars": ["toDollars 2 xonagacha yaxlitlangan son qaytaradi", "toFixed(2) matn beradi; uni Number( ) ichiga oling."],
        local: ["result funksiyalardan tashqarida mavjud emas", "Uni funksiya ichida let yoki const bilan eʼlon qiling."],
        declared: ["result local oʻzgaruvchisi ishlatilgan", "Masalan const result = dollars * rate; keyin return result;"],
      }),
    },
    "js-validate-fields": {
      title: "Bu maydon toʻgʻrimi?",
      description: "Roʻyxatdan oʻtish formasi maʼlumotni qabul qilishdan oldin kerak boʻladigan toʻrtta kichik tekshiruvni yozing.",
      learningObjective: "Yozma qoidalarni true yoki false qaytaradigan funksiyalarga aylantirish.",
      instructions:
        "Har bir funksiya maʼlumot toʻgʻri boʻlsa true, aks holda false qaytaradi.\n- isValidName(name): trim() dan keyin kamida 2 ta belgi.\n- isValidPhone(phone): toʻqqizta raqam, oldida +998 boʻlishi ham, boʻlmasligi ham mumkin.\n- isValidEmail(email): matn, keyin @, matn, nuqta va matn, boʻsh joylarsiz.\n- isValidAge(age): 12 dan 17 gacha butun son.\nTelefon va email uchun test() bilan regular ifoda qulay.",
      checks: checkTexts({
        name: ["Ismda chetdagi boʻsh joylarsiz 2 ta belgi kerak", "name.trim().length >= 2"],
        phone: ["Telefonda toʻqqizta raqam, oldida +998 boʻlishi mumkin", "/^(\\+998)?\\d{9}$/.test(phone) ni sinab koʻring."],
        email: ["Emailda matn, @, matn, nuqta va matn bor", "/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ni sinab koʻring."],
        age: ["Yosh 12 dan 17 gacha butun son", "Number.isInteger(age) ni ikkala chegara bilan birlashtiring."],
      }),
    },
    "js-validate-form": {
      title: "Butun forma uchun xatolar",
      description: "Roʻyxatdan oʻtish formasini toʻliq tekshiring va aynan qaysi maydonlarni tuzatish kerakligini ayting.",
      learningObjective: "Kichik tekshiruvlarni interfeys koʻrsata oladigan bitta natija obyektiga yigʻish.",
      instructions:
        "validateForm(data) name, password, confirm, course va consent bor obyektni oladi. U har bir xato maydon uchun bitta xabarli obyekt, hammasi toʻgʻri boʻlsa boʻsh obyekt qaytaradi.\n- name trim() dan keyin 2 belgidan qisqa: name: Name is too short\n- password 8 belgidan qisqa: password: Password is too short\n- confirm password dan farq qiladi: confirm: Passwords do not match\n- course boʻsh matn: course: Choose a course\n- consent true emas: consent: Consent is required\nisFormValid(data) faqat xato boʻlmaganda true qaytaradi. Xususiyatni errors.name = \"...\"; bilan qoʻshing, sonini Object.keys(errors).length bilan oling.",
      checks: checkTexts({
        all: ["Har bir xato maydon oʻz xabarini oladi", "else if emas, beshta alohida if ishlating: bir vaqtda bir nechta maydon xato boʻlishi mumkin."],
        clean: ["Toʻgʻri maʼlumot boʻsh obyekt beradi", "const errors = {}; dan boshlang va xususiyatni faqat qoida buzilganda qoʻshing."],
        "only-wrong": ["Toʻgʻri maydonlar hech qachon xabar olmaydi", "Har bir qoidani faqat oʻz maydonida tekshiring."],
        valid: ["isFormValid true yoki false qaytaradi", "return Object.keys(validateForm(data)).length === 0;"],
      }),
    },
    "js-map-filter": {
      title: "Yangi narxlar, arzon mahsulotlar",
      description: "Mahsulotlar roʻyxatini map bilan oʻzgartiring, filter bilan tanlang, asl roʻyxat esa oʻzgarmasin.",
      learningObjective: "map va filter’ni ishlatish va ikkalasi ham yangi array qaytarishini tushunish.",
      instructions:
        "Uchta funksiyani yozing. products — name va price bor obyektlar array’i.\n- getNames(products) nomlar array’ini qaytaradi.\n- applyDiscount(products, percent) narxi percent foizga kamaygan yangi obyektlar qaytaradi. Asl mahsulotlar oʻzgarmasligi kerak.\n- cheaperThan(products, limit) narxi limit dan past mahsulotlarni qaytaradi.",
      checks: checkTexts({
        names: ["getNames barcha nomlarni tartib bilan qaytaradi", "return products.map((product) => product.name);"],
        discount: ["applyDiscount har bir narxni foizga kamaytiradi", "map ichidan { ...product, price: product.price * (100 - percent) / 100 } qaytaring."],
        original: ["Asl mahsulotlar narxini saqlaydi", "product.price ga qiymat bermang; oʻrniga yangi obyekt yarating."],
        cheaper: ["cheaperThan faqat chegaradan past narxlarni qoldiradi", "products.filter((product) => product.price < limit)"],
        methods: ["map va filter ishlatilgan", "Sikl va push oʻrniga map va filter ishlating."],
      }),
    },
    "js-find-some-every": {
      title: "Roʻyxatga savol bering",
      description: "Bitta mahsulotni toping va butun roʻyxat haqidagi ha/yoʻq savollariga javob bering.",
      learningObjective: "find, some va every orasidan tanlash va topilmagan qiymatni hisobga olish.",
      instructions:
        "Uchta funksiyani yozing.\n- priceOf(products, name) shu nomli mahsulot narxini, boʻlmasa null qaytaradi.\n- hasCheap(products, limit) kamida bitta narx limit dan past boʻlsa true qaytaradi.\n- allPriced(products) barcha narxlar 0 dan katta boʻlsa true qaytaradi.",
      checks: checkTexts({
        found: ["priceOf mahsulotni nomi boʻyicha topadi", "products.find((product) => product.name === name)"],
        missing: ["priceOf nomaʼlum nom uchun null beradi", "Hech narsa mos kelmasa find undefined qaytaradi: price ni oʻqishdan oldin tekshiring."],
        some: ["Bitta narx chegaradan past boʻlsa hasCheap true", "products.some((product) => product.price < limit)"],
        every: ["allPriced faqat barcha narxlar musbat boʻlsa true", "products.every((product) => product.price > 0)"],
        methods: ["find, some va every ishlatilgan", "Har bir funksiyaga shu metodlardan bittasi kerak."],
      }),
    },
    "js-sales-report": {
      title: "Doʻkon hisoboti",
      description: "Mahsulotlar roʻyxatini yigʻing, saralang va bitta hisobot obyektida jamlang.",
      learningObjective: "Boshlangʻich qiymatli reduce, nusxani sort qilish va array metodlarini zanjirlash.",
      instructions:
        "Uchta funksiyani yozing.\n- totalPrice(products) barcha narxlar yigʻindisini, boʻsh roʻyxat uchun 0 qaytaradi.\n- sortByPrice(products) eng arzonidan eng qimmatigacha yangi array qaytaradi. sort oʻzi chaqirilgan array’ni oʻzgartiradi, shuning uchun nusxani saralang.\n- report(products) count, total, average va cheapest (eng arzon mahsulot nomi) bor obyekt qaytaradi. Boʻsh roʻyxatda average 0, cheapest null.",
      checks: checkTexts({
        total: ["totalPrice narxlarni qoʻshadi, boʻsh roʻyxatga 0 beradi", "reduce ga boshlangʻich qiymat bering: reduce((sum, product) => sum + product.price, 0)."],
        sorted: ["sortByPrice arzondan qimmatga saralaydi", "Sonlarni (a, b) => a.price - b.price bilan solishtiring."],
        copy: ["Saralash asl roʻyxatni oʻzgartirmaydi", "Avval nusxa oling: [...products].sort(...)"],
        report: ["report da count, total, average va cheapest bor", "report ichida totalPrice va sortByPrice dan qayta foydalaning."],
        empty: ["Boʻsh roʻyxat average 0 va cheapest null beradi", "0 / 0 natijasi NaN: boʻlishdan oldin products.length ni tekshiring."],
        methods: ["reduce va sort ishlatilgan", "Yigʻindi uchun reduce, tartib uchun sort ishlating."],
      }),
    },
    "js-news-object": {
      title: "Bitta yangilik — bitta obyekt",
      description: "Yangilikni xususiyatlar, ichma-ich muallif va metod bilan tasvirlang.",
      learningObjective: "Obyekt yaratish, ichiga boshqasini joylash va maʼlumotni this orqali oʻqish.",
      instructions:
        "news nomli konstanta — quyidagi xususiyatli obyekt yarating.\n- title: IT news, category: Technology, views: 120.\n- author: name Ali Komilov va role Editor bor boshqa obyekt.\n- summary(): sarlavha, boʻsh joy, chiziqcha, boʻsh joy va muallif ismini qaytaradigan metod: IT news - Ali Komilov. Ikkalasini ham this orqali oʻqing, shunda javob maʼlumotga ergashadi.\n- addView(): views ni 1 ga oshiradigan metod.",
      checks: checkTexts({
        fields: ["title, category va views berilgan qiymatlarga ega", "Xususiyatlarni vergul bilan ajrating."],
        author: ["author — name va role bor ichki obyekt", 'author: { name: "Ali Komilov", role: "Editor" }'],
        summary: ["summary() sarlavha va muallif ismini qaytaradi", "return `${this.title} - ${this.author.name}`;"],
        this: ["summary() maʼlumot oʻzgarishiga ergashadi", "Sarlavhani qayta yozmang, this.title ishlating."],
        views: ["addView() views ni bittaga oshiradi", "this.views += 1; — arrow funksiyada oʻz this i yoʻq, shuning uchun addView() { ... } deb yozing."],
      }),
    },
    "js-dynamic-keys": {
      title: "Hali nomaʼlum kalitlar",
      description: "Xususiyat nomi faqat dastur ishlayotganda maʼlum boʻladigan obyektlar bilan ishlang.",
      learningObjective: "Kvadrat qavsli murojaat, Object.keys, Object.entries va Object.values ni ishlatish.",
      instructions:
        "Har qanday obyekt bilan ishlaydigan uchta funksiya yozing.\n- getField(object, key) key ostidagi qiymatni, bunday kalit boʻlmasa none matnini qaytaradi.\n- describe(object) har bir xususiyat uchun name: Ali kabi matnlar array’ini qaytaradi.\n- sumValues(object) barcha qiymatlar yigʻindisini qaytaradi; har bir qiymat — son.",
      checks: checkTexts({
        bracket: ["getField berilgan kalitni oʻqiydi", "object[key] oʻzgaruvchini ishlatadi; object.key esa key degan xususiyatni qidiradi."],
        missing: ["Yoʻq kalit none beradi, lekin 0 va false haqiqiy qiymat", "Qiymat truthy ekanini emas, key in object ni tekshiring."],
        entries: ["describe har bir xususiyatni sanaydi", "Object.entries(object).map(([key, value]) => `${key}: ${value}`)"],
        sum: ["sumValues barcha qiymatlarni qoʻshadi", "Object.values(object).reduce((sum, value) => sum + value, 0)"],
      }),
    },
    "js-news-statistics": {
      title: "Yangiliklar statistikasi",
      description: "Ichki mualliflari bor yangiliklar array’i haqidagi savollarga javob bering.",
      learningObjective: "Array, ichma-ich obyekt va dinamik kalitlarni birlashtirish.",
      instructions:
        "Har bir yangilikda title, category va author bor, author da esa name va role.\n- titlesBy(newsList, name) shu ismli muallif yozgan sarlavhalarni qaytaradi.\n- countByCategory(newsList) har bir kategoriyadagi yangiliklar soni bor obyekt qaytaradi, masalan { Space: 2, Technology: 1 }.\n- authorNames(newsList) mualliflar ismini takrorlarsiz, birinchi uchragan tartibda qaytaradi.",
      checks: checkTexts({
        titles: ["titlesBy bitta muallif sarlavhalarini qaytaradi", "news.author.name boʻyicha filter, keyin title ga map."],
        count: ["countByCategory har bir kategoriyani sanaydi", "counts[news.category] = (counts[news.category] ?? 0) + 1;"],
        authors: ["authorNames da takror yoʻq", "[...new Set(names)] har bir qiymatning birinchisini qoldiradi."],
      }),
    },
    "js-es6-toolkit": {
      title: "ES6+ asboblari",
      description: "Kundalik kodni destructuring, spread, rest, optional chaining va nullish coalescing bilan yozing.",
      learningObjective: "Kundalik kodni qisqartiradigan zamonaviy sintaksisni oʻqish va yozish.",
      instructions:
        "Toʻrtta funksiyani yozing.\n- questionLine({ text, options }) matn va variantlar sonini qaytaradi: What is JS? (4). Ikkala qiymatni parametrdan destructuring bilan oling.\n- addQuestion(questions, question) oxiriga question qoʻshilgan yangi array qaytaradi; eski array oʻzgarmaydi.\n- cityOf(user) user.city ni, user yoki city boʻlmasa Unknown ni qaytaradi. ?. va ?? ishlating. Boʻsh matn haqiqiy qiymat, u oʻz holicha qaytishi kerak.\n- sumAll(...numbers) istalgancha argumentni qoʻshadi (rest parametr).",
      checks: checkTexts({
        line: ["questionLine matn va variantlar sonini koʻrsatadi", "`${text} (${options.length})`"],
        spread: ["addQuestion uzunroq nusxa qaytaradi", "return [...questions, question];"],
        city: ["cityOf user yoki city boʻlmaganda ham xavfsiz", 'return user?.city ?? "Unknown";'],
        rest: ["sumAll istalgancha argumentni qoʻshadi", "function sumAll(...numbers) sizga haqiqiy array beradi."],
        syntax: ["Destructuring, ...spread, ?. va ?? ishlatilgan", "Koʻrsatmada har bir funksiya uchun bitta imkoniyat aytilgan."],
      }),
    },
    "js-quiz-engine": {
      title: "Quiz dvigateli",
      description: "Javoblarni tekshiring, ballni sanang va natija darajasini ayting: quiz ekrani ortidagi hamma ish.",
      learningObjective: "Kichik dasturni birga ishlaydigan funksiyalarga boʻlish.",
      instructions:
        "Savol — { text, options, answer }, bunda answer toʻgʻri variantning indeksi.\n- checkAnswer(question, selected) selected aynan toʻgʻri indeks boʻlsa true qaytaradi. \"0\" matni 0 soni emas.\n- levelFor(score, total) 80 foizdan Excellent, 50 foizdan Good, undan past Try again qaytaradi.\n- runQuiz(questions, answers) { score, total, level } qaytaradi. answers har bir savol uchun tanlangan indeksni saqlaydi; yoʻq javob xato hisoblanadi. Har bir chaqiruv 0 balldan boshlanadi.",
      checks: checkTexts({
        answer: ["checkAnswer qatʼiy taqqoslaydi", "return selected === question.answer;"],
        level: ["levelFor 80 va 50 foizni ishlatadi", "score / total * 100 ni bir marta hisoblab, >= bilan solishtiring."],
        score: ["runQuiz toʻgʻri javoblarni sanaydi", "Savollarni aylanib chiqing va checkAnswer(question, answers[index]) ishlating."],
        restart: ["Yoʻq javoblar xato, ikkinchi ishga tushirish yana 0 dan boshlanadi", "let score = 0; ni runQuiz tashqarisida emas, ichida eʼlon qiling."],
      }),
    },
    "js-dom-edit-card": {
      title: "Profil kartasini oʻzgartiring",
      description: "Karta elementlarini topib, matni, rasmi, uslubi va class’ini JavaScript orqali oʻzgartiring.",
      learningObjective: "getElementById va querySelector bilan element tanlash va mazmunini xavfsiz oʻzgartirish.",
      instructions:
        "HTML yorligʻida sahifa koʻrsatilgan; kodingizni app.js ga yozing.\n- id si title boʻlgan sarlavha matnini Hello DOM ga oʻzgartiring. textContent ishlating.\n- avatar class’li rasmga new.png manbasini va New photo muqobil matnini bering.\n- Sarlavha rangini style orqali blue qiling.\n- card class’li elementga active class’ini qoʻshing. card class’i ham qolsin.\n- id si secret boʻlgan paragrafni yashiring: display uslubini none qiling.",
      checks: checkTexts({
        text: ["Sarlavhada Hello DOM yozilgan", 'title.textContent = "Hello DOM";'],
        image: ["Rasmda yangi manba va muqobil matn bor", 'Uni document.querySelector(".avatar") bilan tanlab, src va alt ni bering.'],
        color: ["Sarlavha koʻk rangda", 'title.style.color = "blue";'],
        class: ["Kartada card va active class’lari bor", 'classList.add("active") ishlating; className = "active" card ni oʻchirib yuboradi.'],
        hidden: ["Maxfiy paragraf yashirilgan, lekin sahifada bor", 'secret.style.display = "none";'],
      }),
    },
    "js-dom-query-all": {
      title: "Chegirmadagi mahsulotlarni belgilang",
      description: "Bir guruh elementni tanlab, har birini oʻzgartiring.",
      learningObjective: "querySelectorAll bilan forEach, data atributlari va classList ni ishlatish.",
      instructions:
        "Roʻyxatda mahsulotlar bor; baʼzilarida data-discount atributi mavjud.\n- data-discount bor har bir li ga sale class’ini qoʻshing.\n- Matni oxiriga chegirmani qoʻshing, masalan: Mouse -10%.\n- id si sale-count boʻlgan elementga chegirmadagi mahsulotlar sonini yozing.\nTekshiruv boshqa mahsulotli sahifalarni ham ishlatadi, shuning uchun qoʻlda sanamang.",
      checks: checkTexts({
        class: ["Faqat chegirmali mahsulotlar sale class’ini oladi", 'li[data-discount] selektori aynan shularni topadi; keyin item.classList.add("sale").'],
        text: ["Chegirma matnga qoʻshilgan", "item.textContent += ` -${item.dataset.discount}%`;"],
        count: ["sale-count nechta mahsulot chegirmada ekanini koʻrsatadi", "NodeList’da length bor."],
        "any-page": ["Kod boshqa mahsulotlar bilan ham ishlaydi", "10 va 25 ni oʻzingiz yozmang, chegirmani har bir elementdan oʻqing."],
      }),
    },
    "js-theme-toggle": {
      title: "Dark mode tugmasi",
      description: "Butun sahifani bitta tugma bilan yorugʻ va qorongʻi rejim orasida almashtiring.",
      learningObjective: "Click paytida kod ishga tushirish va koʻrinishni body class’i orqali boshqarish.",
      instructions:
        "CSS’da body.dark qoidasi allaqachon bor.\n- id si theme boʻlgan tugma bosilganda body dagi dark class’ini yoqing yoki oʻchiring.\n- Dark mode yoqiq paytda tugmada Light mode, aks holda Dark mode yozilsin.\n- Tugmaning aria-pressed atributi dark mode yoqiq boʻlsa true, aks holda false boʻlsin.",
      checks: checkTexts({
        on: ["Bosish dark mode’ni yoqadi", 'document.body.classList.toggle("dark");'],
        off: ["Ikkinchi bosish uni oʻchiradi", "Class allaqachon bor boʻlsa toggle uni olib tashlaydi."],
        label: ["Tugma boshqa rejim nomini koʻrsatadi", 'Almashgandan keyin button.textContent ni "Light mode" yoki "Dark mode" qiling.'],
        aria: ["aria-pressed holatga ergashadi", 'toggle true yoki false qaytaradi: button.setAttribute("aria-pressed", String(isDark));'],
      }),
    },
    "js-render-news": {
      title: "Array’dan kartalar",
      description: "Yangiliklar array’ini sahifadagi kartalarga aylantiring.",
      learningObjective: "createElement bilan element yaratish, atribut berish va qoʻshish.",
      instructions:
        "renderNews(items) ni yozing va uni news array’i bilan chaqiring.\n- Har bir element uchun id si news boʻlgan element ichida card class’li div yarating.\n- Har bir kartada shu tartibda img, h3 va p boʻlsin.\n- img uchun src item.image dan, alt item.title dan olinadi; h3 item.title ni, p item.text ni koʻrsatadi.\n- textContent ishlating, shunda <b>Hi</b> kabi sarlavha oddiy matn boʻlib koʻrinadi.\n- renderNews qayta chaqirilsa eski kartalar almashtiriladi.",
      checks: checkTexts({
        cards: ["Sahifada har bir yangilikka bitta karta bor", 'createElement("div"), className = "card", keyin container.append(card).'],
        structure: ["Har bir kartada img, h3 va p shu tartibda", "card.append(img, h3, p);"],
        content: ["Sarlavha va matnlar array’dan olingan", "h3.textContent = item.title; p.textContent = item.text;"],
        image: ["Rasmlarda src va alt bor", "img.src va img.alt yoki setAttribute ishlating."],
        safe: ["Sarlavhadagi HTML matn boʻlib koʻrinadi", "innerHTML teglarni bajaradi: textContent ishlating."],
      }),
    },
    "js-news-prepend-remove": {
      title: "Tepaga qoʻshing, tugma bilan oʻchiring",
      description: "Yangi xabarlarni roʻyxat tepasiga qoʻying va har bir xabarni oʻchirish imkonini bering.",
      learningObjective: "prepend va remove ni ishlatish hamda sanagichni sahifa bilan mos tutish.",
      instructions:
        "addMessage(text) ni yozing.\n- U span ichida matni va Delete yozuvli tugmasi bor li yaratadi va uni id si messages boʻlgan roʻyxat tepasiga qoʻyadi.\n- Delete bosilganda faqat oʻsha li oʻchadi.\n- id si count boʻlgan element qoʻshishdan keyin ham, oʻchirishdan keyin ham roʻyxatdagi xabarlar sonini koʻrsatadi.\n- Boshida ikkita xabar qoʻshing: First, keyin Second.",
      checks: checkTexts({
        order: ["Yangi xabarlar tepada chiqadi", "list.prepend(item);"],
        button: ["Har bir xabarda Delete tugmasi bor", 'button yarating, textContent ini "Delete" qiling va li ga qoʻshing.'],
        remove: ["Delete faqat oʻz xabarini oʻchiradi", 'button.addEventListener("click", () => item.remove());'],
        count: ["Sanagich qoʻshish va oʻchirishdan keyin toʻgʻri", "Bitta updateCount() funksiyasini yozib, ikkala joyda chaqiring: list.children.length."],
      }),
    },
    "js-modal-window": {
      title: "Modal oyna",
      description: "Oynani tugma bilan oching va foydalanuvchi kutadigan ikki usulda yoping.",
      learningObjective: "Click hodisalarini boshqarish va event.target ni tinglayotgan elementdan ajratish.",
      instructions:
        "show class’i overlay ni koʻrinadigan qiladi.\n- id si open boʻlgan tugma bosilganda id si overlay boʻlgan elementga show class’i qoʻshiladi.\n- id si close boʻlgan tugma uni olib tashlaydi.\n- Qorongʻi overlay ning oʻzi bosilsa ham oyna yopiladi.\n- id si box boʻlgan oq quti ichini bosish uni yopmasligi kerak. event.target ni overlay bilan solishtiring.",
      checks: checkTexts({
        open: ["Ochish tugmasi oynani koʻrsatadi", 'overlay.classList.add("show");'],
        close: ["Yopish tugmasi yashiradi va oynani yana ochish mumkin", 'overlay.classList.remove("show");'],
        overlay: ["Overlay bosilsa oyna yopiladi", "Overlay ning oʻziga click tinglovchisi qoʻshing."],
        inside: ["Quti ichini bosish oynani yopmaydi", "Click overlay ga koʻtariladi (bubbling). Faqat if (event.target === overlay) boʻlsa yoping."],
      }),
    },
    "js-live-form": {
      title: "Darhol javob beradigan forma",
      description: "Jonli koʻrinishni chiqaring, parolni koʻrsating va xabarni Enter bilan yuboring.",
      learningObjective: "input va keydown hodisalari hamda event obyektini ishlatish.",
      instructions:
        "Sahifani jonlantiring.\n- Foydalanuvchi id si message boʻlgan maydonga yozayotganda id si preview boʻlgan element xuddi shu matnni koʻrsatadi.\n- id si toggle boʻlgan tugma id si password boʻlgan maydonni password va text turlari orasida almashtiradi. Parol yashirin paytda tugmada Show, koʻringan paytda Hide yoziladi.\n- Xabar maydonida Enter bosilsa matn id si sent boʻlgan roʻyxatga li boʻlib qoʻshiladi, keyin maydon va koʻrinish tozalanadi. Boshqa tugmalar hech narsa yubormaydi, boʻsh xabarda Enter ham (trim ishlating).",
      checks: checkTexts({
        preview: ["Koʻrinish yozuvga ergashadi", '"input" hodisasini tinglab, message.value ni preview.textContent ga koʻchiring.'],
        password: ["Tugma parolni koʻrsatadi va yashiradi", 'password.type = password.type === "password" ? "text" : "password";'],
        enter: ["Enter xabarni yuboradi va maydonni tozalaydi", 'keydown tinglovchisi ichida event.key === "Enter" ni tekshiring.'],
        ignore: ["Boshqa tugmalar va boʻsh xabar hech narsa yubormaydi", "Tugma Enter boʻlmasa yoki message.value.trim() boʻsh boʻlsa, erta qayting."],
      }),
    },
    "js-like-delegation": {
      title: "Barcha like uchun bitta tinglovchi",
      description: "Elementlari keyin ham qoʻshilishi mumkin boʻlgan roʻyxatda like’larni bitta tinglovchi bilan sanang.",
      learningObjective: "Har bir tugmaga alohida tinglovchi oʻrniga bubbling va delegation ishlatish.",
      instructions:
        "id si list boʻlgan roʻyxatdagi har bir li da like class’li tugma va likes class’li span bor.\n- Like tugmasi bosilsa shu li dagi span soni 1 ga oshadi.\n- li ning boshqa joyini bosish hech narsani oʻzgartirmaydi.\n- Roʻyxatga keyin qoʻshilgan elementlar ham ishlashi kerak, shuning uchun roʻyxatga bitta tinglovchi qoʻying va tugmani event.target orqali toping.\n- id si total boʻlgan element barcha like’lar yigʻindisini koʻrsatadi.",
      checks: checkTexts({
        like: ["Like oʻz elementining sonini oshiradi", 'const item = event.target.closest("li"); keyin item.querySelector(".likes") ni oʻzgartiring.'],
        nested: ["Tugma ichidagi matnni bosish ham hisoblanadi", 'event.target tugma ichidagi <b> boʻlishi mumkin: event.target.closest(".like") ishlating.'],
        elsewhere: ["Like tugmasidan tashqarini bosish hech narsani oʻzgartirmaydi", "closest tugma topmasa, erta qayting."],
        later: ["Keyin qoʻshilgan elementlar ishlaydi", "Har bir tugmani emas, roʻyxatni tinglang."],
        total: ["Umumiy son — barcha like’lar yigʻindisi", "Har bir like’dan keyin barcha .likes elementlari sonlarini qoʻshing."],
      }),
    },
    "js-carousel-next-prev": {
      title: "Keyingi va oldingi slayd",
      description: "Carousel yuragini quring: bitta indeks, bitta render funksiyasi va ikkita tugma.",
      learningObjective: "Holatni bitta oʻzgaruvchida saqlash va ikkala chetda aylantirish.",
      instructions:
        "slides array’ida slayd matnlari bor.\n- currentIndex 0 dan boshlang va birinchi slaydni id si slide boʻlgan elementda koʻrsating.\n- next tugmasi keyingi slaydni koʻrsatadi; oxirgisidan keyin birinchisi keladi.\n- prev tugmasi oldingisini koʻrsatadi; birinchisidan oldin oxirgisi keladi.\n- slides[currentIndex] ni sahifaga chiqaradigan bitta render() funksiyasini yozing va har oʻzgarishdan keyin chaqiring.",
      checks: checkTexts({
        first: ["Boshida birinchi slayd koʻrinadi", 'document.querySelector("#slide").textContent = slides[currentIndex];'],
        next: ["Next bitta slayd oldinga oʻtadi", "currentIndex ni oʻzgartirib, render() ni chaqiring."],
        "wrap-next": ["Oxirgi slayddan keyin birinchisi keladi", "currentIndex = (currentIndex + 1) % slides.length;"],
        prev: ["Previous orqaga, birinchidan esa oxirgi slaydga oʻtadi", "currentIndex = (currentIndex - 1 + slides.length) % slides.length;"],
      }),
    },
    "js-carousel-dots": {
      title: "Carousel indikatorlari",
      description: "Har bir slayd uchun nuqta yarating, joriysini ajrating va nuqtalarni bosiladigan qiling.",
      learningObjective: "Boshqaruv elementlarini maʼlumotdan yaratish va bitta faol elementni saqlash.",
      instructions:
        "Next va previous allaqachon ishlaydi. Nuqtalarni qoʻshing.\n- id si dots boʻlgan element ichida har bir slaydga bittadan button yarating. Ularni slides array’idan yarating.\n- Joriy slayd nuqtasida active class’i bor, boshqalarida yoʻq.\n- Nuqta bosilsa uning slaydi koʻrinadi.\n- Faol nuqta next va prev tugmalariga ham ergashadi.",
      checks: checkTexts({
        count: ["Har bir slaydga bitta nuqta bor", 'slides.forEach((text, index) => { const dot = document.createElement("button"); ... dots.append(dot); });'],
        active: ["Boshida faqat birinchi nuqta faol", 'render() ichida barcha nuqtalarni aylaning: classList.toggle("active", index === currentIndex).'],
        click: ["Nuqtani bosish uning slaydini koʻrsatadi", 'dot.addEventListener("click", () => show(index));'],
        follow: ["Faol nuqta next va prev ga ergashadi", "Nuqtalarni render() ichida yangilang, uni har bir oʻzgarish allaqachon chaqiradi."],
      }),
    },
    "js-carousel-autoplay": {
      title: "Pauzali autoplay",
      description: "Carousel oʻzi aylansin, lekin kimdir unga qarab turganda toʻxtab tursin.",
      learningObjective: "Bir vaqtda ikkita taymer ishlamaydigan qilib setInterval ni boshlash va toʻxtatish.",
      instructions:
        "show(index) allaqachon ishlaydi. Autoplay qoʻshing.\n- Har 3000 millisekundda keyingi slaydni koʻrsating va shunday davom eting.\n- Sichqoncha id si carousel boʻlgan elementga kirganda (mouseenter) toʻxtating.\n- Chiqqanda (mouseleave) davom ettiring: keyingi slayd 3000 millisekunddan keyin keladi.\n- Koʻp marta kirib-chiqish carousel’ni tezlashtirmasligi kerak: yangi intervaldan oldin clearInterval ni chaqiring.",
      checks: checkTexts({
        autoplay: ["Slayd har 3 soniyada almashadi", "setInterval(() => show(currentIndex + 1), 3000);"],
        pause: ["Sichqoncha carousel ustida turganda toʻxtaydi", 'carousel.addEventListener("mouseenter", stop); stop ichida clearInterval(timer).'],
        resume: ["Sichqoncha ketganda davom etadi", 'carousel.addEventListener("mouseleave", start);'],
        single: ["Koʻp marta kirib-chiqqanda tezlik oʻzgarmaydi", "start() boshida stop() ni chaqiring, shunda ikkinchi interval paydo boʻlmaydi."],
      }),
    },
    "js-json-storage": {
      title: "JSON bilan saqlang va oʻqing",
      description: "Vazifalar roʻyxatini brauzerda saqlang va uni xavfsiz qayta oʻqing.",
      learningObjective: "JSON.stringify va JSON.parse bilan maʼlumotni oʻzgartirish va localStorage ni zaxira qiymat bilan ishlatish.",
      instructions:
        "localStorage faqat matn saqlaydi, shuning uchun maʼlumotni oʻzgartirish kerak.\n- saveTodos(todos) array’ni todos kaliti ostida JSON qilib saqlaydi.\n- loadTodos() saqlangan array’ni qaytaradi. Hech narsa saqlanmagan boʻlsa boʻsh array qaytaradi.\n- Saqlangan matn buzuq JSON boʻlsa ham loadTodos() xato bilan toʻxtamay, boʻsh array qaytaradi (try va catch).\n- clearTodos() todos kalitini oʻchiradi.",
      checks: checkTexts({
        save: ["saveTodos todos kaliti ostida JSON saqlaydi", 'localStorage.setItem("todos", JSON.stringify(todos));'],
        load: ["loadTodos saqlangan array’ni qaytaradi", "JSON.parse matnni qayta array’ga aylantiradi."],
        empty: ["Saqlangan maʼlumot boʻlmasa natija boʻsh array", "getItem nomaʼlum kalit uchun null beradi: parse dan oldin yoki keyin tekshiring."],
        broken: ["Buzuq JSON xato emas, boʻsh array beradi", "JSON.parse ni try { } ichiga oling va catch dan [] qaytaring."],
        clear: ["clearTodos kalitni oʻchiradi", 'localStorage.removeItem("todos");'],
      }),
    },
    "js-todo-filter": {
      title: "Vazifalarni filtrlang va qidiring",
      description: "To-do ilovasi qaysi vazifalarni koʻrsatishini hal qiladigan funksiyalarni yozing.",
      learningObjective: "Holat filtri va matn qidiruvini birlashtirish hamda qolganini sanash.",
      instructions:
        "Vazifa — { id, text, done }.\n- filterTodos(todos, status, search) ikkalasiga ham mos vazifalarni qaytaradi. status — all, active (bajarilmagan) yoki done. search matnni vazifaning istalgan joyidan, katta-kichik harf va chetdagi boʻsh joylarga qaramay topadi; boʻsh qidiruv hammasiga mos keladi.\n- toggleTodo(todos, id) shu id li vazifaning done qiymati teskarisiga oʻzgargan yangi array qaytaradi. Berilgan array va obyektlar oʻzgarmaydi.\n- remaining(todos) bajarilmagan vazifalar sonini qaytaradi.",
      checks: checkTexts({
        status: ["all, active va done toʻgʻri vazifalarni tanlaydi", 'status === "all" boʻlsa filter dan true qaytaring; aks holda todo.done ni solishtiring.'],
        search: ["Qidiruv katta harf va chetdagi boʻsh joylarga qaramaydi", "todo.text.toLowerCase() va search.trim().toLowerCase() ni includes orqali solishtiring."],
        both: ["Holat va qidiruv birga ishlaydi", "Ikkala shartni && bilan birlashtiring."],
        toggle: ["toggleTodo yangi array’da bitta vazifani oʻzgartiradi", "todos.map((todo) => todo.id === id ? { ...todo, done: !todo.done } : todo)"],
        remaining: ["remaining bajarilmagan vazifalarni sanaydi", "Filtrlangan array uzunligi — bu son."],
      }),
    },
    "js-todo-app": {
      title: "Eslab qoladigan to-do ilova",
      description: "Toʻliq siklni quring: sahifa yangilanganda ham saqlanadigan vazifalarni yaratish, oʻqish, yangilash va oʻchirish.",
      learningObjective: "Bitta array’ni asosiy manba qilib, har oʻzgarishdan keyin render va save qilish.",
      instructions:
        "Ilovani berilgan sahifada quring.\n- add tugmasi bosilganda todo-input maydonidagi vazifa todo-list roʻyxatiga qoʻshiladi va maydon tozalanadi. Boʻsh matn hech narsa qoʻshmaydi.\n- Har bir vazifa — checkbox, matnli span va delete class’li tugmasi bor li.\n- Checkbox bosilsa vazifa bajarilgan va bajarilmagan orasida almashadi; bajarilgan li da completed class’i bor.\n- Oʻchirish tugmasi oʻz vazifasini olib tashlaydi.\n- Har oʻzgarishdan keyin { text, done } obyektlari array’ini localStorage da todos kaliti ostida saqlang.\n- Sahifa ochilganda avval saqlangan vazifalarni koʻrsating.",
      checks: checkTexts({
        create: ["Yangi vazifa paydo boʻladi va maydon tozalanadi", "todos ga { text, done: false } qoʻshing, keyin save() va render()."],
        blank: ["Boʻsh matn hech narsa qoʻshmaydi", 'if (input.value.trim() === "") return;'],
        update: ["Checkbox completed class’ini yoqadi va oʻchiradi", "todo.done = !todo.done; va render() da todo.done true boʻlsa class qoʻshing."],
        delete: ["Delete toʻgʻri vazifani oʻchiradi", "Uni array’dan olib tashlang (splice yoki filter), keyin qayta render qiling."],
        save: ["Har bir oʻzgarish localStorage da saqlanadi", "Qoʻshish, almashtirish va oʻchirishdan keyin save() ni chaqiring."],
        restore: ["Yangilashdan keyin saqlangan vazifalar qaytadi", 'JSON.parse(localStorage.getItem("todos")) ?? [] dan boshlang.'],
      }),
    },
    "js-callback-render": {
      title: "Funksiya oladigan funksiyalar",
      description: "Oʻz higher-order funksiyalaringizni yozing, tafsilotlarni esa callback hal qilsin.",
      learningObjective: "Funksiyani argument sifatida uzatish va uni kerakli paytda chaqirish.",
      instructions:
        "Uchta funksiyani yozing.\n- renderList(items, toText) bitta matn qaytaradi: har bir element uchun toText natijasi, vergul va boʻsh joy bilan birlashtirilgan. toText element va uning indeksini oladi.\n- repeat(times, action) action ni times marta 0, 1, 2 va hokazo bilan chaqiradi.\n- myFilter(items, test) filter kabi ishlaydi, lekin uni filter ni chaqirmasdan sikl bilan oʻzingiz yozing. U yangi array qaytaradi va items ni oʻzgartirmaydi.",
      checks: checkTexts({
        render: ["renderList har bir element uchun callback ni ishlatadi", 'items.map(toText).join(", ")'],
        repeat: ["repeat amalni 0, 1, 2… bilan chaqiradi", "for (let i = 0; i < times; i++) action(i);"],
        filter: ["myFilter testdan oʻtgan elementlarni qoldiradi", "test(item) truthy boʻlsa elementni yangi array’ga push qiling."],
        own: ["myFilter — oʻzingiz yozgan sikl", "Bu topshiriqda hech qayerda .filter( ) ni chaqirmang."],
      }),
    },
    "js-closure-counter": {
      title: "Xotirali sanagichlar",
      description: "Closure yordamida har bir sanagichga oʻz shaxsiy sonini bering.",
      learningObjective: "Ichki funksiya oʻzi yaratilgan scope’ni eslab qolishini tushuntirish va ishlatish.",
      instructions:
        "Ikkita funksiyani yozing.\n- createCounter(start) increment(), decrement() va value() bor obyekt qaytaradi. increment va decrement sonni 1 ga oʻzgartirib, yangi sonni qaytaradi; value uni oʻzini qaytaradi. Argumentsiz sanagich 0 dan boshlanadi.\n- Har bir sanagichning oʻz soni bor va bu sonni obyekt xususiyati sifatida oʻqib boʻlmasligi kerak.\n- createId(prefix) funksiya qaytaradi. Shu funksiyaning har chaqiruvi navbatdagi id ni beradi: user prefiksi uchun user-1, user-2 va hokazo.",
      checks: checkTexts({
        count: ["Sanagich oshadi va kamayadi", "return { increment() { count += 1; return count; }, ... }"],
        own: ["Ikki sanagich bir-biriga xalaqit bermaydi", "let count ni fayl boshida emas, createCounter ichida eʼlon qiling."],
        private: ["Son yashirin", "Uni local oʻzgaruvchida saqlang; qaytariladigan obyektda faqat uchta funksiya boʻlsin."],
        ids: ["createId mustaqil ketma-ket id lar beradi", "Local sonni oshirib, `${prefix}-${number}` qaytaradigan arrow funksiyani qaytaring."],
      }),
    },
    "js-pure-helpers": {
      title: "Pure funksiyalar toʻplami",
      description: "Loyihada helper.js da turadigan qayta ishlatiladigan yordamchilarni yozing, biri natijalarini eslab qolsin.",
      learningObjective: "Yon taʼsirsiz funksiyalar yozish va funksiyadan funksiya qaytarish.",
      instructions:
        "Uchta yordamchini yozing.\n- addItem(cart, item) element qoʻshilgan va narxi total ga kiritilgan yangi { items, total } savatini qaytaradi. Berilgan savat va uning items i oʻzgarmasligi kerak.\n- pipe(...fns) argumentini barcha funksiyalardan chapdan oʻngga oʻtkazadigan funksiya qaytaradi. Funksiyalarsiz argumentning oʻzini qaytaradi.\n- memoize(fn) bitta argumentli funksiya qaytaradi: u fn ni har bir har xil argument uchun faqat bir marta chaqiradi, keyin esa eslab qolingan natijani qaytaradi, hatto natija undefined yoki 0 boʻlsa ham.",
      checks: checkTexts({
        add: ["addItem toʻgʻri total li yangi savat qaytaradi", "return { items: [...cart.items, item], total: cart.total + item.price };"],
        pure: ["Eski savat oʻzgarmaydi", "push eski array’ni oʻzgartiradi: oʻrniga spread ishlating."],
        pipe: ["pipe funksiyalarni chapdan oʻngga bajaradi", "return (value) => fns.reduce((result, fn) => fn(result), value);"],
        memo: ["memoize fn ni har bir argumentga bir marta chaqiradi", "Closure ichida Map saqlang va cache.has(argument) ni tekshiring."],
        "memo-edge": ['undefined va 0 ham eslab qolinadi, 1 va "1" esa har xil', "Map kalit turini saqlaydi, has() esa har qanday saqlangan qiymat bilan ishlaydi."],
      }),
    },
    "js-student-class": {
      title: "Student va Course class’lari",
      description: "Maktabni birga ishlaydigan ikkita class bilan modellashtiring.",
      learningObjective: "Constructor va metodli class yozish va obyektlarni bir-biriga bogʻlash.",
      instructions:
        "Ikkita class yozing.\n- Course constructor (title, duration) ga ega va ikkalasini saqlaydi; duration — kunlar soni.\n- Student constructor (name, age) ga ega va ikkalasini saqlaydi, course esa null dan boshlanadi.\n- enroll(course) kursni oʻquvchida saqlaydi.\n- getInfo() kursga yozilgan oʻquvchi uchun Ali (14) - JavaScript, 90 days, undan oldin esa Ali (14) - no course qaytaradi.",
      checks: checkTexts({
        course: ["Course title va duration ni saqlaydi", "constructor(title, duration) { this.title = title; this.duration = duration; }"],
        student: ["Student name va age ni saqlaydi, boshida kursi yoʻq", "Constructor da this.course = null; deb yozing."],
        info: ["getInfo oʻquvchini yozilishdan oldin va keyin tasvirlaydi", "Avval this.course ni tekshiring, keyin matnni template literal bilan tuzing."],
        separate: ["Har bir oʻquvchining oʻz maʼlumoti bor", "Qiymatlarni class tashqarisidagi oʻzgaruvchida emas, this da saqlang."],
        class: ["Ikkalasi ham class bilan yozilgan", "class Course { } va class Student { } ishlating."],
      }),
    },
    "js-class-inheritance": {
      title: "Meros oling va kengaytiring",
      description: "Har biri ota class’iga nimadir qoʻshadigan class’lar oilasini quring.",
      learningObjective: "extends ishlatish, super ni constructor va metodda chaqirish.",
      instructions:
        "Uchta class yozing.\n- Person da name va age bor, introduce() esa I am Ali qaytaradi.\n- Student Person dan meros oladi va course qoʻshadi. Uning introduce() i ota matni, vergul va kursni qaytaradi: I am Ali, I study JavaScript.\n- PremiumStudent Student dan meros oladi va premium true ga teng. Uning introduce() i oxiriga boʻsh joy va yulduzcha qoʻshadi: I am Ali, I study JavaScript *.\nsuper ishlating, shunda Person matnidagi oʻzgarish hammasiga yetib boradi.",
      checks: checkTexts({
        student: ["Student odamga kurs qoʻshadi", "Constructor da this dan oldin super(name, age); ni chaqiring."],
        premium: ["PremiumStudent premium va yulduzcha qoʻshadi", "premium = true; maydoni uchun alohida constructor kerak emas."],
        chain: ["Class’lar haqiqatan bir-biridan meros oladi", "class PremiumStudent extends Student"],
        super: ["introduce() ota matnidan qayta foydalanadi", "return `${super.introduce()}, I study ${this.course}`;"],
      }),
    },
    "js-shopping-cart": {
      title: "Xarid savati",
      description: "Jami summasiga har doim ishonsa boʻladigan Product va Cart ni loyihalang.",
      learningObjective: "Maʼlumot va uning qoidalarini bir joyda saqlash (inkapsulyatsiya).",
      instructions:
        "Ikkita class yozing.\n- Product constructor (name, price) ga ega. Narx 0 dan katta son boʻlmasa Error tashlanadi.\n- Cart da addItem(product, quantity) bor: berilmasa quantity 1 ga teng. Xuddi shu nomli mahsulot yana qoʻshilsa, ikkinchi qator oʻrniga miqdori oshadi.\n- getCount() har xil mahsulotlar sonini, getTotal() esa price × quantity yigʻindisini qaytaradi.\n- removeItem(name) mahsulotni olib tashlab true, savatda boʻlmasa false qaytaradi.\n- Roʻyxat yashirin (# maydon) boʻlishi kerak: uni tashqaridan hech kim oʻzgartira olmasin.",
      checks: checkTexts({
        product: ["Product xato narxni rad etadi", 'if (typeof price !== "number" || !(price > 0)) throw new Error("Wrong price");'],
        total: ["getTotal narxni miqdorga koʻpaytiradi", "Elementlar ustida 0 dan boshlanadigan reduce ishlating."],
        merge: ["Bir xil mahsulot miqdorni oshiradi", "Yangisini push qilishdan oldin shu nomli elementni qidiring."],
        remove: ["removeItem biror narsa oʻchirilganini bildiradi", "Elementlar sonini oldin va keyin solishtiring yoki findIndex ishlating."],
        private: ["Roʻyxatga tashqaridan yetib boʻlmaydi", "Maydonni #items deb nomlang va array’ning oʻzini qaytarmang."],
        hash: ["Yashirin # maydon ishlatilgan", "Class boshida #items = []; ni eʼlon qiling va this.#items ni ishlating."],
      }),
    },
    "js-promise-server": {
      title: "Soxta server",
      description: "Biroz vaqtdan keyin, baʼzan xato bilan javob beradigan promise’lar yarating.",
      learningObjective: "setTimeout atrofida promise yaratish va uni resolve yoki reject bilan yakunlash.",
      instructions:
        "Ikkita funksiyani yozing.\n- wait(ms) ms millisekunddan keyin bajariladigan promise qaytaradi.\n- fetchData(shouldFail) 1500 millisekund davom etadigan promise qaytaradi. Odatda u { status: \"ok\", title: \"Data\" } obyekti bilan bajariladi. shouldFail true boʻlsa new Error(\"Server error\") bilan rad etiladi.\nFunksiyalar darhol qaytishi kerak; faqat natija keyin keladi. Tekshiruv taqlidiy soat ishlatadi, shuning uchun kutishingiz shart emas.",
      checks: checkTexts({
        wait: ["wait berilgan vaqtdan oldin emas, keyin bajariladi", "return new Promise((resolve) => setTimeout(resolve, ms));"],
        success: ["fetchData 1500 ms dan keyin maʼlumot beradi", 'setTimeout(() => resolve({ status: "ok", title: "Data" }), 1500);'],
        failure: ["fetchData(true) Server error bilan rad etiladi", 'resolve oʻrniga reject(new Error("Server error"));'],
      }),
    },
    "js-async-await": {
      title: "await, catch, finally",
      description: "Maʼlumotni async/await bilan yuklang va muvaffaqiyatda ham, xatoda ham har bir qadamni bildiring.",
      learningObjective: "Promise zanjiri oʻrniga async, await va try / catch / finally ishlatish.",
      instructions:
        "request — promise qaytaradigan funksiya; setStatus — matn koʻrsatadigan funksiya.\n- loadData(request, setStatus) avval setStatus(\"Loading...\") ni chaqiradi.\n- request() muvaffaqiyatli boʻlsa setStatus(\"Success!\") ni chaqirib, maʼlumotni qaytaradi.\n- Xato boʻlsa setStatus(\"Error: \" + error.message) ni chaqirib, null qaytaradi. Xato funksiyadan tashqariga chiqmasligi kerak.\n- Ikkala holatda ham oxirida setStatus(\"Done\") chaqiriladi.\n- loadAll(requests) barcha soʻrovlarni bir vaqtda boshlaydi va natijalarini tartib bilan qaytaradi (Promise.all).",
      checks: checkTexts({
        success: ["Muvaffaqiyatli soʻrov maʼlumotini qaytaradi", "const data = await request(); keyin return data;"],
        order: ["Holat Loading..., Success!, Done tartibida", 'setStatus("Done") ni finally ichiga qoʻying.'],
        loading: ["Loading... javob kelishidan oldin koʻrinadi", "setStatus ni await request() dan oldin chaqiring."],
        error: ["Xato soʻrov xato holati va null beradi", "Xatoni ushlang: catch (error) { setStatus(`Error: ${error.message}`); return null; }"],
        all: ["loadAll soʻrovlarni yonma-yon bajaradi", "return Promise.all(requests.map((request) => request()));"],
        syntax: ["await, try, catch va finally ishlatilgan", ".then( ) zanjirini try ichidagi await bilan almashtiring."],
      }),
    },
    "js-retry-interface": {
      title: "Loading, success, error, retry",
      description: "Ishonchsiz serverni foydalanuvchiga nima boʻlayotganini doim aytib turadigan sahifaga ulang.",
      learningObjective: "Asinxron jarayonning har bir holatini koʻrsatish va foydalanuvchiga qayta urinish imkonini berish.",
      instructions:
        "showData(request) ni yozing, bunda request — { title } obyektli promise qaytaradigan funksiya.\n- Boshida id si status boʻlgan elementda Loading... yoziladi, id si loader boʻlgan element koʻrinadi (hidden atributini oling), id si retry boʻlgan tugma yashirin.\n- Muvaffaqiyatda status maʼlumot sarlavhasini koʻrsatadi.\n- Xatoda status Error: va xabarni koʻrsatadi, retry tugmasi esa koʻrinadi.\n- Muvaffaqiyatdan keyin ham, xatodan keyin ham loader yana yashiriladi.\n- Retry bosilsa oxirgi soʻrov qayta bajariladi. Bir necha xatodan keyin ham bitta bosish roppa-rosa bitta soʻrov boshlaydi.\nhidden xususiyatini ishlating: element.hidden = true.",
      checks: checkTexts({
        loading: ["Kutish paytida sahifada Loading... va loader koʻrinadi", "Uchala elementni await request() dan oldin sozlang."],
        success: ["Muvaffaqiyat sarlavhani koʻrsatadi va loader’ni yashiradi", "Loader’ni finally da yashiring, shunda hech bir yoʻl uni unutmaydi."],
        error: ["Xato xabarini va retry tugmasini koʻrsatadi", "catch ichida matnni yozing va retry.hidden = false qiling."],
        retry: ["Retry soʻrovni qayta bajaradi", "Oxirgi soʻrovni oʻzgaruvchida eslab qoling va bosilganda showData(lastRequest) ni chaqiring."],
        once: ["Bir necha xatodan keyin ham bitta bosish bitta soʻrov boshlaydi", "Click tinglovchisini showData tashqarisida bir marta qoʻshing."],
      }),
    },
  },
};
