import type { AssessmentTranslation } from "./types.js";

/** The skill assessments in Uzbek. Order and number of questions and options follow the seed; tests compare them. */
export const ASSESSMENTS_UZ: AssessmentTranslation = {
  instructions: {
    "Answer every question. Some questions accept several answers and say so. You need 80% to pass.":
      "Har bir savolga javob bering. Baʼzi savollarda bir nechta javob toʻgʻri, bu savolning oʻzida aytiladi. Oʻtish uchun 80% kerak.",
    "Choose one answer for each engineering decision. Consider all constraints in the scenario.":
      "Har bir muhandislik qarori uchun bitta javob tanlang. Vaziyatdagi barcha shartlarni hisobga oling.",
    "Choose one answer per scenario. Each decision is worth one point. At least three of four must be correct. A mentor reviews your passing attempt.":
      "Har bir vaziyat uchun bitta javob tanlang. Har bir qaror bir ball. Toʻrttadan kamida uchtasi toʻgʻri boʻlishi kerak. Muvaffaqiyatli urinishingizni mentor koʻrib chiqadi.",
    "Implement the named JavaScript function. Return the result synchronously. Examples count once and hidden cases count twice.":
      "Nomi berilgan JavaScript funksiyasini yozing. Natijani sinxron qaytaring. Koʻrinadigan misollar bir marta, yashirin holatlar ikki marta hisoblanadi.",
  },
  assessments: {
    "html-css-advanced": {
      title: "Moslashuvchan boshqaruv panelidagi xatoni toping",
      questions: [
        ["Grid 1fr 18rem dan foydalanadi. Birinchi ustundagi boʻlinmaydigan uzun identifikator butun sahifani kengaytirib yuboradi. Qaysi taʼrif ustunga mazmunining eng kichik kengligidan ham torayishga ruxsat beradi?"],
        ["Bir xil maqola kartasi bitta ekranda ham tor yon panelda, ham keng lentada turibdi. Uning ichki elementlari qachon joylashuvini oʻzgartirishini nima belgilashi kerak?", "Oynaning tomonlari nisbati", "Karta konteyneriga yozilgan inline-size soʻrovi", "Qurilmaning piksel nisbati"],
        ["Koʻrinishda tartibi almashtirilgan formada Tab endi kutilmagan ketma-ketlikda yuradi. Qaysi tuzatish yordamchi texnologiyalar uchun oʻqish tartibini ham saqlaydi?", "Koʻrinish tartibida musbat tabindex qiymatlari berish", "Har bir maydonga aria-label qoʻshish", "Elementlarni DOM’da mantiqiy tartibda qoʻyib, joylashuvni shunga moslash"],
      ],
    },
    "html-css-expert": {
      title: "Chizish narxi va hammaga qulay boshqaruv",
      questions: [
        ["Virtual lenta ekrandan tashqaridagi, chizilmagan kartalarning balandligini taxmin qiladi. Qaysi juftlik brauzerga chizishni oʻtkazib yuborish va taxminiy joyni band qilish imkonini beradi?", "display:none va min-height", "content-visibility:auto va contain-intrinsic-size", "opacity:0 va will-change"],
        ["Tashqi kutubxonaning oddiy eʼlonlarida juda aniq selektorlar ishlatilgan. Import sizning qoʻlingizda va ilovaning aniqligi past qoidalari ustun chiqishi kerak. Ikkalasi ham muallif uslublari. Qaysi usul ishlaydi?", "Kutubxona CSS’ini oldingi kaskad qatlamiga import qilib, ilova qoidalarini keyingi qatlamga qoʻyish", "Ilova selektorlarini :where() ichiga olish", "Kutubxona CSS’ini qatlamlardan tashqarida qoldirib, ilova qoidalarini qatlamga joylash"],
        ["Modal oyna transform berilgan va chetlari kesiladigan ota element ichida chiziladi. Qaysi tabiiy usul shu qatlamlar kontekstidan chiqadi va orqadagi boshqaruvlarni faolsizlantiradi?", "z-index qiymati eng katta boʻlgan fixed div", "Faqat open atributi bor dialog", "showModal() bilan ochilgan dialog"],
      ],
    },
    "nodejs-advanced": {
      title: "Yuklama ostidagi Node oqimlari",
      questions: [
        ["Ishlab chiqaruvchi fayl oqimi ulgurganidan tezroq yozadi. write() false qaytaradi. Buferning cheksiz oʻsishining oldini nima oladi?", "Oʻsha boʻlakni darhol qayta yozish", "drain hodisasigacha ishlab chiqarishni toʻxtatib, soʻng keyingi boʻlakdan davom etish", "Har bir yozishda high water mark qiymatini oshirish"],
        ["Protsessorni koʻp band qiladigan tahlilchi event loop’dagi barcha HTTP soʻrovlarni toʻxtatib qoʻyadi. Koʻp yadroli serverda boshqa soʻrovlar qanday qilib tez javob olishda davom etadi?", "Tahlilchini Promise.resolve orqali ishga tushirish", "Tahlilchini async funksiyaga aylantirish", "Tahlilni hajmi cheklangan worker thread’lar guruhiga berish"],
        ["CSV yozuvi bir nechta kelayotgan Buffer boʻlagiga, hatto UTF-8 belgisi oʻrtasidan boʻlinib tushishi mumkin. Qaysi tahlilchi toʻgʻri?", "Bosqichma-bosqich dekoder ishlatib, tugallanmagan yozuv holatini keyingi boʻlakka olib oʻtadigani", "Har bir boʻlakni alohida dekodlab, yangi qator belgisidan boʻladigani", "Oqimning high water mark qiymati yozuvlarni tekislab beradi deb hisoblaydigani"],
      ],
    },
    "nodejs-expert": {
      title: "Xizmatni toʻxtatish va ortiqcha yuklama",
      questions: [
        ["Yangi versiya chiqarilayotganda bajarilayotgan soʻrovlar 30 soniya ichida yakunlanishi kerak. Qaysi toʻxtash ketma-ketligi bu shartga mos?", "SIGTERM kelishi bilan darhol chiqish", "Yangi soʻrovlarni toʻxtatishdan oldin maʼlumotlar bazasi ulanishlarini yopish", "Yangi soʻrovlarni qabul qilmay qoʻyish, borlarini muddat ichida yakunlash, keyin bogʻliq xizmatlarni yopish"],
        ["Bir nechta xizmatga tarqaladigan endpoint uchun jami 500 ms ajratilgan. Mijoz uzilib qolgach, quyi xizmatlardagi ishni qaysi qoida cheklaydi?", "Bekor qilish signalini va qolgan muddatni har bir amalga uzatish", "Vaqt chegarasini faqat Promise.all bilan poyga qildirish", "Har bir qayta urinishga alohida 500 ms berish"],
        ["Ulanishlar guruhi toʻla band, protsessor esa boʻsh. Kutayotgan mijozlar tugallangan ishlardan tezroq koʻpaymoqda. Qaysi birinchi oʻzgarish baza yuklamasini oshirmasdan xotirani cheklaydi?", "Har bir soʻrovning kutish vaqtini ikki baravar oshirish", "Navbatdagi soʻrovlar sonini cheklab, ortiqchasini darhol rad etish", "Har bir soʻrov uchun alohida ulanishlar guruhini yaratish"],
      ],
    },
    "rest-api-design-advanced": {
      title: "Resurslarni ishonchli yangilash",
      questions: [
        ["Ikki muharrir bir xil versiyani oʻqidi. Qaysi soʻrov sharti serverga eskirgan maʼlumotga asoslangan yangilanishni rad etish imkonini beradi?", null, "Versiyaning kuchli ETag qiymati bilan If-Match", null],
        ["Mijoz vaqt tugagach buyurtma POST soʻrovini qayta yuboradi. Server ikkinchi buyurtma yaratmasdan dastlabki natijani qanday qaytaradi?", "Har bir qayta urinishga yangi korrelyatsiya ID berish", "keep-alive oraligʻini uzaytirish", "Chaqiruvchiga bogʻlangan idempotentlik kalitini soʻrov mazmuni izi va natijasi bilan birga atomar saqlash"],
        ["Eksport qabul qilindi, lekin tayyor boʻlishiga bir necha daqiqa ketadi. Qaysi javob qabul qilinganini bildiradi va jarayonni kuzatish yoʻlini beradi?", "202 va vazifa holati URL’i", "Eksport mazmuni bilan 204", "Hali birorta bayt tayyor boʻlmay turib 206"],
      ],
    },
    "rest-api-design-expert": {
      title: "Sahifalash va kesh toʻgʻriligi",
      questions: [
        ["Xabarlar oʻzgarmas created_at va id boʻyicha, ikkalasi ham kamayish tartibida saralanadi. Bir nechtasining vaqti bir xil. Qaysi kursor bir xil vaqtli yozuvlarni tushirib qoldirmaydi?", "Faqat created_at", "Joriy natija boshidan siljish", "Ikkala maydon, qatʼiy leksikografik chegara bilan"],
        ["Umumiy kesh Accept-Language boʻyicha tarjima qilingan ochiq javoblarni saqlaydi. Qaysi sarlavha keshga variantlarni ajratishni aytadi?", null, "Faqat Content-Language", "Barcha tarjimalar uchun umumiy ETag"],
        ["Yozuvlar oʻzgarib turganda roʻyxat bir nechta sahifaga choʻziladi. Mijozga aniq bir paytdagi holat eksporti kerak. Barqaror kursordan tashqari yana qanday kafolat zarur?", "Sahifa hajmini kattalashtirish", "Kursorga bogʻlangan izchil snapshot yoki oldindan tayyorlangan eksport", "Har bir alohida sahifaga ETag"],
      ],
    },
    "sql-fundamentals-advanced": {
      title: "Soʻrov toʻgʻriligi va indeks tuzish",
      questions: [
        ["Hisobotga toʻlangan buyurtmasi yoʻq mijozlar ham kirishi kerak. Buyurtma ID’larini sanaganda toʻlanganlik sharti qayerga yoziladi?", "LEFT JOIN shartiga", "LEFT JOIN dan keyingi WHERE ga", "HAVING count(*) > 0 ga"],
        ["Katta PostgreSQL jadvali uchun qaysi B-tree WHERE tenant_id = ? ORDER BY created_at DESC, id DESC LIMIT 20 soʻroviga eng mos?"],
        ["Hisob-faktura qatorlarini bir nechta toʻlov bilan birlashtirish har bir qator summasini koʻpaytirib yuboradi. Summani tuzatib, qiymati teng qatorlarni ham saqlaydigan yoʻl qaysi?", null, "Oxirida SELECT DISTINCT", "Birlashtirishdan oldin har bir bola toʻplamni hisob-faktura boʻyicha jamlash"],
      ],
    },
    "sql-fundamentals-expert": {
      title: "PostgreSQL’da parallellik va izchillik",
      questions: [
        ["Ikki tranzaksiya umumiy shartni tekshirish uchun turli qatorlarni oʻqiydi, keyin bir-biriga tegishli boʻlmagan qatorlarni yangilaydi. PostgreSQL’da qaysi usul ochiq qulflarsiz write skew muammosini hal qiladi?", "Uzunroq tranzaksiyalar bilan READ COMMITTED", "SERIALIZABLE va serializatsiya xatosida butun tranzaksiyani qayta bajarish", "Oxirida mahalliy tekshiruvi bor REPEATABLE READ"],
        ["Ishchilar guruhi kutayotgan qatorlarni band qiladi. Ishchi boshqalar qulflagan ishni oʻtkazib yuborishi mumkin. Qaysi usul birinchi qulflangan ishni kutmasdan bir vaqtda band qilishga imkon beradi?", "SELECT FOR UPDATE SKIP LOCKED va oʻsha tranzaksiyaning oʻzida band deb belgilash", "SELECT LIMIT 1, keyin boshqa tranzaksiyada yangilash", "Band qilish yangilanishisiz REPEATABLE READ ostida oʻqish"],
        ["Yigʻilib boruvchi summa vaqti teng yozuvlarda ham bittadan qator oldinga siljishi kerak. Qaysi oyna taʼrifi har doim bir xil natija beradi?", "Standart freym bilan faqat ORDER BY ts", "RANGE va faqat ORDER BY ts", null],
      ],
    },
    "data-modeling-advanced": {
      title: "Oʻzgaruvchan bogʻlanishlarni modellash",
      questions: [
        ["Talabalar koʻp kursga yozilishi mumkin, har bir kursga yozilgan sana har xil. Bu sana qayerda turishi kerak?", "Talabada", "Talaba va kurs bogʻlanishida", "Kursda"],
        ["Mahsulot nomi va narxi oʻzgarib turadi. Hisob-faktura esa doim xarid paytidagi aniq nom va narxni koʻrsatishi kerak. Nima saqlanadi?", "Faqat joriy mahsulotga tashqi kalit", "Mahsulot oxirgi yangilangan vaqt", "Har bir hisob-faktura qatorida xarid paytidagi nom va narxning oʻzgarmas nusxasi"],
        ["Bola qator oʻsha tenant ichidagi ota qatorga ishora qilishi shart. Ota ID’lari faqat tenant ichida yagona. Qaysi cheklov buni taʼminlaydi?", "Tenant va ota ID’dan iborat, mos yagona kalitga qaratilgan qoʻshma tashqi kalit", "Faqat tenant boʻyicha indeks", "Tenant uchun va global ota ID uchun alohida tashqi kalitlar"],
      ],
    },
    "data-modeling-expert": {
      title: "Vaqtga bogʻliq yozuvlar va ishonchli proyeksiyalar",
      questions: [
        ["PostgreSQL’da xona band qilish yarim ochiq vaqt oraliqlari bilan yoziladi. Bazaning qaysi mexanizmi bir xona uchun ustma-ust tushgan bandlovlarni, jumladan bir vaqtdagi yozuvlarni ham rad etadi?", "Xona va boshlanish vaqtining yagonaligi", "Tugash vaqti boshlanishdan keyin ekanini tekshirish", "Xona tengligi va oraliqlar kesishuvini birlashtirgan istisno cheklovi (exclusion constraint)"],
        ["Tuzatish bugun maʼlum boʻldi, lekin oʻtgan oydan kuchga kirgan. Hisobotlar ham oʻsha paytda maʼlum boʻlganini, ham hozir amalda boʻlganini tiklay olishi kerak. Qaysi tuzilma ikkalasini saqlaydi?", "Tizim vaqti va amal qilish vaqti uchun alohida oraliqlar", "Bitta last_updated vaqti", "Oxirgi yozuv va oʻchirilganlik belgisi"],
        ["Hodisalar kamida bir marta yetib keladi. Proyeksiya hisob jami summasini oshiradi. Qaysi saqlash usuli takroriy hodisa summani ikki marta oshirishining oldini oladi?", "Qayta ishga tushganda tozalanadigan xotiradagi kesh", "Proyeksiya yangilanishi bilan birga atomar saqlanadigan, qayta ishlangan hodisaning yagona yozuvi", "Hisobdagi kunlik yangilanish vaqti"],
      ],
    },
    "git-workflow-advanced": {
      title: "Umumiy reliz tarixini tuzatish",
      questions: [
        ["Umumiy branchdagi xato commitdan keyin yaxshi commitlar bor. Eʼlon qilingan tarixni saqlagan holda faqat xato oʻzgarishni qanday bekor qilasiz?", "Uning otasiga hard reset qilish", "Shu commitni revert qilib, konfliktlarni hal qilish", "Branchni uning otasiga rebase qilib, force-push qilish"],
        ["Qoʻllab-quvvatlash branchiga main’dan bitta mustaqil tuzatish kerak, oradagi yangi imkoniyatlar kerak emas. Qaysi amal faqat shu tuzatishni yangi commit qilib qoʻshadi?", "main’ni merge qilish", "main’ga fast-forward qilish", "Tuzatishni cherry-pick qilish"],
        ["Takrorlanadigan xato maʼlum yaxshi va yomon versiyalar orasida paydo boʻlgan. Uzun chiziqli tarixda yigʻishlar sonini qanday kamaytirasiz?", "git bisect’ni xatoni aniqlaydigan tekshiruv bilan avtomatlashtirish", "Eng eskisidan boshlab har bir versiyani sinash", "Faqat eng yangi faylning blame’ini koʻrish"],
      ],
    },
    "git-workflow-expert": {
      title: "Ajralib ketgan branchlarni xavfsiz birlashtirish",
      questions: [
        ["Siz merge’ni toʻgʻri mainline ota bilan revert qildingiz. Nega oʻsha oʻzgarmagan mavzu branchini qayta merge qilish hech qanday kodni qaytarmasligi mumkin?", "Mavzu branchi oʻchirilgan", "Revert bu fayllarni tahrirlashni butunlay taqiqlaydi", "Asl commitlar ajdod boʻlib qoladi va Git yangi mavzu commitlarini koʻrmaydi"],
        ["Mavzu branchi tasdiqlangan holda qayta yozildi, lekin remote koʻrib chiqilgan uchidan oldinga ketgan boʻlishi mumkin. Qaysi push sharti aynan koʻrib chiqilgan uchni himoya qiladi?", "Kutilgan remote obyekt ID’si aniq koʻrsatilgan lease", "fetch’dan keyin shartsiz force", "Mahalliy fayllar vaqtini solishtirish"],
        ["Yuqori branchdagi rebase barcha commit ID’larini oʻzgartirdi. Bitta patchlar toʻplamining ikki nusxasini solishtirib, oʻzgargan patchlarni eng yaxshi nima koʻrsatadi?", "Faqat ikkala oxirgi daraxtni solishtirish", "Ikkala commit oraligʻiga git range-diff ishlatish", "Commitlar sonini solishtirish"],
      ],
    },
    "containers-advanced": {
      title: "Kichik image’larni yigʻish va ishlatish",
      questions: [
        ["Image’ga yigʻish paytida kompilyatorlar kerak, ishga tushganda esa faqat binar fayl va runtime kutubxonalari. Qaysi usul kompilyator qatlamlarini joylashtiriladigan image’dan chiqarib tashlaydi?", "Kompilyatorni keyingi qatlamda oʻchirish", "Koʻp bosqichli yigʻish: runtime fayllarini yakuniy image’ga koʻchirish", "Yigʻish keshini oʻchirib qoʻyish"],
        ["Manba kodi har safar tahrirlanganda bogʻliqliklar qaytadan oʻrnatiladi. Bogʻliqliklar roʻyxati esa kam oʻzgaradi. Qaysi qatlamlar tartibi keshdan yaxshiroq foydalanadi?", "Manifest va lockfile’ni koʻchirish, bogʻliqliklarni oʻrnatish, keyin manba kodini koʻchirish", "Oʻrnatishdan oldin butun manba kodini koʻchirish", "Oʻrnatishni entrypoint’ga oʻtkazish"],
        ["Shell oʻrami ishga tushirgan xizmat toʻxtash signallarini olmayapti. Ishga tushgach oʻramning boshqa vazifasi yoʻq. U xizmatni qanday ishga tushirishi kerak?", "Fonda ishga tushirib, oʻzi chiqib ketish", "Ikkinchi shell ostida ishga tushirish", "Xizmat shell oʻrnini egallashi uchun exec ishlatish"],
      ],
    },
    "containers-expert": {
      title: "Qisman nosozlik paytida yangilash",
      questions: [
        ["Xizmat tirik, lekin keshlarini toʻldirayotgani uchun vaqtincha trafik qabul qila olmaydi. Orkestrator nimani koʻrishi kerak?", "Muvaffaqiyatsiz liveness va darhol qayta ishga tushirish", "Muvaffaqiyatli liveness va muvaffaqiyatsiz readiness", "Birinchi soʻrov xato berguncha muvaffaqiyatli readiness"],
        ["Reliz tegi oʻzgarishi mumkin boʻlsa ham, orqaga qaytarish aynan avval sinalgan baytlarni joylashtirishi kerak. Nima yozib qoʻyiladi?", "Yigʻilgan sana", "Repozitoriyning latest tegi", "Oʻzgarmas image digest’i va maqsad platformasi"],
        ["Bosqichli yangilash paytida eski va yangi ilova konteynerlari birga ishlaydi. Majburiy baza ustunining nomini oʻzgartirishni qanday kiritish kerak?", "Mos yangi ustun qoʻshish, oʻquvchi va yozuvchilarni koʻchirish, eski ustunni keyinroq olib tashlash", "Birinchi nusxa ishga tushishidan oldin nomini oʻzgartirish", "Birinchi yangi nusxa readiness’dan oʻtgach eski ustunni oʻchirish"],
      ],
    },
    "web-security-fundamentals-advanced": {
      title: "Ilova maʼlumotlari chegaralarini himoyalash",
      questions: [
        ["Yordam xizmati paneli ishonchsiz izohlarni oddiy matn sifatida koʻrsatadi. Qaysi chiqarish usuli toʻgʻri?", "Boʻsh joylarni kesib, HTML sifatida qoʻyish", "Matn tuguni yoki freymvorkning matn bogʻlanishi orqali yozish", "URL kodlashdan oʻtkazib, belgilash tili sifatida chiqarish"],
        ["Tizimga kirgan foydalanuvchi shaxsiy hisob-fakturani soʻraydi. Maʼlumot qaytarilishini nima hal qilishi kerak?", "Foydalanuvchining joriy tenantdagi shu hisob-fakturaga ruxsati, server tekshirgan holda", "Hisob-faktura ID’si toʻgʻri koʻrinishda ekani", "Frontend havolani koʻrsatgan-koʻrsatmagani"],
        ["Cookie bilan autentifikatsiya qilinadigan SPA oʻzgartirish soʻrovlarida maxsus sarlavha yuboradi. Qaysi cross-origin sozlamasi moʻljallangan ishonch chegarasini saqlaydi?", "Har bir soʻrovchi origin’ni qaytarib berish", "Mijozlar boshqaradigan barcha domenlarga credentials’ga ruxsat berish", "Faqat aniq ishonilgan ilova origin’lariga ruxsat berish"],
      ],
    },
    "web-security-fundamentals-expert": {
      title: "Umumiy infratuzilmada maxfiylik",
      questions: [
        ["Umumiy edge server HTTP keshlarida hech qachon saqlanmasligi kerak boʻlgan shaxsiy hisobotlarni beradi. Bu talabni qaysi javob direktivasi ifodalaydi?"],
        ["Yordam xodimlariga soʻrovlarni bir-biriga bogʻlash kerak, lekin formadagi maxfiy maydonlar saqlanmasligi lozim. Qaysi log tuzilmasi mos?", "Xom soʻrovlarni qidiriladigan loglarda saqlash", "Korrelyatsiya ID’si va maxfiy boʻlmagan hodisa maydonlarining ruxsat roʻyxati", "Barcha mazmunni yozib, faqat paneldagi koʻrinishini yashirish"],
        ["Tizimga kirgan foydalanuvchi bir nechta tashkilotga aʼzo. Ruxsatlar keshi bekor qilishlarni darhol aks ettirishi kerak. Nima shart?", "Tizimdan chiqquncha faqat foydalanuvchi boʻyicha keshlash", "Kesh kaliti sifatida faqat tashkilot nomini ishlatish", "Foydalanuvchi, tenant va amal boʻyicha ajratish va siyosat oʻzgarganda keshni bekor qilish"],
      ],
    },
    "secure-authentication-advanced": {
      title: "Sessiya va hisobni tiklash qarorlari",
      questions: [
        ["Xizmat parol xeshlash narxini oshirmoqda. Mavjud foydalanuvchilar ochiq parolni saqlamasdan asta-sekin qanday koʻchadi?", "Muvaffaqiyatli kirishda berilgan paroldan qayta xesh olish", "Mavjud xeshlarni shifrlab, yangi xesh deb hisoblash", "Qayta hisoblamasdan yozilgan narxni oʻzgartirish"],
        ["Hisobni tiklashning ikkita tasdigʻi bir vaqtda keldi. Qaysi mexanizm tiklash ruxsatini bir martalik qiladi?", "Muvaffaqiyatdan keyin formani olib tashlash", "Tranzaksiya boshlanishidan oldin ishlatilmaganlik belgisini oʻqish", "Bitta tranzaksiyada muddati oʻtmagan ruxsatni atomar ishlatib, hisobni yangilash"],
        ["Brauzer sessiyasi HTTPS soʻrovlari bilan yuborilishi va brauzer skriptlariga yopiq boʻlishi kerak. Qaysi cookie atributlari ikkala maqsadga javob beradi?", "Faqat SameSite", "Secure va HttpOnly", "Path va Max-Age"],
      ],
    },
    "secure-authentication-expert": {
      title: "Katta tizimda identifikatsiya davri",
      questions: [
        ["Mahsulotda bitta qurilmadan chiqish kerak, boshqa qurilmalar faol qolaveradi. Qaysi holat modeli buni taʼminlaydi?", "Faqat bitta umumiy sessiya versiyasi", "Autentifikatsiyalangan soʻrovlarda tekshiriladigan, bekor qilsa boʻladigan har bir qurilma sessiyasi yozuvi", "Hisob darajasidagi bitta oxirgi kirish vaqti"],
        ["Bir nechta mustaqil issuer bir xil subject identifikatorini ishlatishi mumkin. Qaysi doimiy kalit ularning foydalanuvchilarini ajratadi?", "Koʻrsatiladigan ism va til", "Faqat subject", "Ishonchli issuer va subject birgalikda"],
        ["Nozik amal uchun oxirgi besh daqiqa ichida autentifikatsiya talab qilinadi. Token hozirgina yangilandi. Siyosat qaysi dalilni baholashi kerak?", "Ishonchli autentifikatsiya vaqti va talab qilingan ishonch darajasi, eskirgan boʻlsa qayta autentifikatsiya", "Faqat yangilangan token berilgan vaqt", "Brauzer aytgan sessiya yaratilgan sana"],
      ],
    },
    "javascript-advanced": {
      title: "Hodisa nusxalarini moslashtirish",
      description: "Har bir hodisa: [satr ID, butun son versiya, qiymat]. Har bir ID uchun bitta asl hodisani ID’lar birinchi uchragan tartibda qaytaring. Eng katta versiyani tanlang, teng boʻlsa oxirgi kelganini. Qiymat null boʻlishi mumkin. ID’larni maʼnosi yoʻq oddiy satr deb hisoblang.",
    },
    "javascript-expert": {
      title: "Bir-biriga bogʻliq shablonlarni ochish",
      description: "Taʼriflar kalitlarni tokenlar massiviga bogʻlaydi. Satr token oʻzgarishsiz olinadi. Bir elementli [name] massivi boshqa taʼrifga ishora qiladi. key dan boshlab rekursiv birlashtiring. Yetib boriladigan sikl yoki nomaʼlum kalit uchun null qaytaring. Yetib borilmaydigan xatolarni eʼtiborga olmang, takroriy ishoralarni qoʻllab-quvvatlang. Kalitlar faqat obyektning oʻz xossalari.",
    },
    "data-structures-advanced": {
      title: "Eng uzoq ishlatilmagan yozuvlarni kuzatish",
      description: "Boshida boʻsh. Har bir satr murojaat yoʻq kalitni qoʻshadi yoki bor kalitni eng yangi qiladi. Joy toshib ketsa, eng uzoq ishlatilmagan kalitni chiqarib tashlang. Chiqarilgan kalitlarni tartibi bilan qaytaring. Sigʻim nol boʻlsa, har bir murojaat oʻz kalitini darhol chiqaradi.",
    },
    "data-structures-expert": {
      title: "Aniq yigʻish tartibini tuzish",
      description: "Vazifalar takrorlanmaydigan, kichik harfli ASCII nomlar. Har bir [a,b] juftlik a vazifa b dan oldin tugashi kerakligini bildiradi. Har qadamda bajarish mumkin boʻlganlar ichidan leksikografik eng kichigini tanlab, toʻgʻri tartibni qaytaring. Takroriy bogʻlanishlarni eʼtiborga olmang. Har qanday siklda null qaytaring. Juftliklardagi barcha nomlar mavjud.",
    },
    "problem-solving-advanced": {
      title: "Bir vaqtdagi eng koʻp bandlovni topish",
      description: "Bandlovlar butun sonli [start,end) vaqt juftliklari, start <= end. Bir vaqtdagi eng koʻp bandlovlar sonini va shunga birinchi erishilgan vaqtni [count,time] koʻrinishida qaytaring. Uzunligi nol boʻlgan bandlovlarni eʼtiborga olmang. Hech narsa qolmasa [0,null] qaytaring.",
    },
    "problem-solving-expert": {
      title: "Taʼmirlash jadvalini optimallashtirish",
      description: "Har bir ish [start,end,reward], butun sonlar, start < end. Ustma-ust tushmaydigan ishlardan olinadigan umumiy mukofotni eng katta qiling. Chegaralari tutashgan ishlar birga boʻlishi mumkin. Hamma ishni oʻtkazib yuborsa ham boʻladi. Kirish tartibiga bogʻliq boʻlmagan eng katta summani qaytaring. O(n log n) ga intiling.",
    },
    "html-css-intermediate": {
      title: "Moslashuvchan buyurtma formasini tuzatish",
      questions: [
        ["Yetkazib berish formasi manzil maydonlarini toʻlov uchun takrorlaydi. Ikkala koʻcha yorligʻi ham birinchi maydonga fokus beradi. Juftliklarni qanday bogʻlash kerak?", "id umumiy boʻlsin, name qiymatlari har xil", "Har bir maydonga yagona id berib, yorligʻining for atributini unga moslash", "Ikkala yorliqni olib tashlab, har xil placeholder ishlatish"],
        ["width: 100% berilgan maydon ustundan aynan gorizontal padding va border kengligicha chiqib ketadi. Qaysi oʻzgarish ikkalasini ham shu 100% ichiga kiritadi?", "Maydonga box-sizing: border-box berish", "content-box bilan max-width: 100% berish", "Ustunga overflow: hidden berish"],
        ["Yetkazib berish usuli tugmalari bitta flex qatorda turibdi. Telefonda ular eng kichik kengligini saqlab, keyingi qatorlarga oʻtishi kerak. Qaysi oʻzgarish bunga imkon beradi?", "justify-content: space-between ishlatish", "Har bir tugmaga flex-shrink: 0 berish", "Konteynerga flex-wrap: wrap berish"],
        ["Forma ichida Show fees tugmasi bor. Uni bosish tekshiruv tugamasdan buyurtmani yuborib yuboradi. Qaysi belgilash tugmani klaviaturadan ishlaydigan holda qoldirib, formani yubormaydi?", "type=button berilgan button", "formnovalidate berilgan button", "onclick hodisasi bor span"],
      ],
    },
    "nodejs-intermediate": {
      title: "Node.js ishga tushirish sozlamalarini tekshirish",
      instructions: "readConfig(env) ni sof funksiya qilib yozing. Faqat berilgan obyektdan foydalaning. Har bir holat bir ball. 10 tadan 8 tasi bilan oʻtasiz, keyin mentor koʻrib chiqishiga yuborasiz.",
      description: "Xizmat sozlamalarini satr koʻrinishida oladi. Son va mantiqiy qiymatdan iborat { port, debug } qaytaring. PORT yoʻq boʻlsa 3000, DEBUG yoʻq boʻlsa false oling. Berilgan qiymatlarning chetidagi boʻsh joylarni kesing. PORT faqat oʻnlik raqamlardan iborat va 1–65535 oraligʻida boʻlishi kerak (boshidagi nollar mumkin). DEBUG harf katta-kichikligidan qatʼi nazar true yoki false boʻlishi kerak. Har qanday notoʻgʻri sozlama, jumladan ataylab berilgan boʻsh satr uchun null qaytaring. Boshqa kalitlarni eʼtiborga olmang. Port satrini toʻliq tekshiring, shunda raqam bilan boshlangan qiymat xatoni yashirmaydi. DEBUG ni aniq oʻgiring, chunki hatto 'false' satri ham truthy.",
    },
    "rest-api-design-intermediate": {
      title: "Joʻnatmalarni kuzatish API’sini loyihalash",
      questions: [
        ["Yordam xizmatiga 17-hisobning yetkazilgan joʻnatmalari uchun ulashsa boʻladigan, faqat oʻqiladigan URL kerak. Qaysi soʻrov buni filtrlangan toʻplam sifatida ifodalaydi?", "JSON filtr bilan POST /accounts/17/shipments/search", "Filtri soʻrov tanasida boʻlgan GET /shipments/17", null],
        ["Operator faqat yetkazish izohini tahrirlaydi. API’da PUT toʻliq almashtirish deb belgilangan va JSON Merge Patch qoʻllab-quvvatlanadi. Qaysi soʻrov koʻrsatilmagan maydonlarni oʻz holicha qoldiradi?", "Joʻnatma URL’iga faqat izohni PUT qilish", "Izoh yozilgan merge hujjati bilan joʻnatmani PATCH qilish", "Izohni joʻnatmalar toʻplamiga POST qilish"],
        ["Bekor qilish faqat olib ketilgunga qadar mumkin. Toʻgʻri tuzilgan soʻrov kuryer posilkani olgandan keyin keldi. Qaysi javob xatoni eng yaxshi tushuntiradi?", "409 Conflict va joʻnatmaning joriy holati", null, "Mavjud joʻnatma uchun 404 Not Found"],
        ["DELETE bajarildi, lekin javob yoʻqoldi. Qayta soʻrov 404 qaytardi, chunki joʻnatma allaqachon yoʻq. Bu idempotentlik haqida nimani bildiradi?", "Qayta soʻrov oʻchirishdan oldin yozuvni qayta yaratishi kerak", "Idempotent boʻlish uchun ikkala javob ham 204 boʻlishi kerak", "Amal idempotent boʻlishi mumkin, chunki moʻljallangan yakuniy holat oʻzgarmagan"],
      ],
    },
    "sql-fundamentals-intermediate": {
      title: "Oylik savdo hisobotini tekshirish",
      questions: [
        ["PostgreSQL hisobotiga kamida uchta toʻlangan buyurtmasi bor mijozlar kerak. Qaysi boʻlak faqat toʻlangan buyurtmalarni sanab, keyin kichik guruhlarni olib tashlaydi?"],
        ["Savdo qatorida amount 40, discount esa NULL, yaʼni chegirma yoʻq. SUM(amount - discount) bu qatorni tushirib qoldiradi. Qaysi ifoda barcha savdolarni toʻgʻri hisoblaydi?"],
        ["Bitta buyurtmada uchta qator bor. Hisobot buyurtmalarni qatorlar bilan birlashtiradi va tanlangan mahsulot guruhi bor turli buyurtmalar sonini bilishi kerak. Nimani sanash kerak?"],
        ["Savdo vaqti UTC’da soniya ulushlari bilan yozilgan. Qaysi UTC oraligʻi 2026-yil iyunini toʻliq qamrab, qoʻshni hisobotlarda iyul qatorlarini sanamaydi?", "BETWEEN 1-iyun 00:00 va 30-iyun 23:59:59", "BETWEEN 1-iyun 00:00 va 1-iyul 00:00", "1-iyun 00:00 yoki undan keyin va 1-iyul 00:00 dan qatʼiy oldin"],
      ],
    },
    "data-modeling-intermediate": {
      title: "Ombor maʼlumotlari sifatini taʼminlash",
      questions: [
        ["Yetkazib beruvchining SKU kodi faqat shu yetkazib beruvchi ichida yagona. Ikkala maydon ham majburiy. Qaysi cheklov takrorlanishning oldini oladi va ikki yetkazib beruvchiga bir xil SKU ishlatishga ruxsat beradi?", null, "supplier_id va sku uchun alohida UNIQUE cheklovlari", "UNIQUE(supplier_id, sku), ikkala ustun NOT NULL"],
        ["Har bir mahsulot qatorida yetkazib beruvchining joriy aloqa manzili takrorlanadi. Manzil oʻzgarsa, minglab mahsulotni tahrirlash kerak. Qaysi tuzilma bu yangilash anomaliyasini yoʻqotadi?", "Manzilni Supplier’da bir marta saqlab, Product’dan uning ID’siga ishora qilish", "Product’dagi koʻchirilgan manzilga yagona indeks qoʻshish", "Solishtirish uchun manzilni mahsulotning ikkinchi ustuniga ham koʻchirish"],
        ["PostgreSQL’dagi miqdor doim maʼlum va manfiy boʻlmasligi kerak. Qaysi taʼrif ham yoʻq, ham manfiy qiymatlarning oldini oladi?"],
        ["Hisob-fakturalar mahsulotga toʻgʻri ishorani yetti yil saqlashi shart. Sotuvdan chiqqan mahsulotlar buyurtma formasida koʻrinmasligi kerak. Qaysi qoida ikkalasini ham bajaradi?", "Mahsulotni oʻchirishda hisob-faktura qatorlarini ham kaskad oʻchirish", "Mahsulotni oʻchirib, hisob-fakturadagi ishorani NULL qilish", "Oʻchirishni taqiqlash, mahsulotni nofaol deb belgilash va yangi buyurtmalarda filtrlash"],
      ],
    },
    "git-workflow-intermediate": {
      title: "Bitta maqsadli pull request tayyorlash",
      questions: [
        ["Bitta manba faylida xato tuzatish va alohida log tajribasi turli boʻlaklarda (hunk) turibdi. Tajribani yoʻqotmasdan faqat tuzatishni koʻrib chiqishga qanday tayyorlaysiz?", "git add -p ishlatib, faqat tuzatish boʻlagini tanlash", "Butun faylni stage qilib, git diff ishga tushirish", "Xabarida faqat tuzatish yozilgan git commit -a ishlatish"],
        ["Faylni stage qilgandan keyin uni yana tahrirladingiz. Qaysi solishtirish oddiy git commit HEAD’ga nisbatan aynan nimani olishini koʻrsatadi?"],
        ["Hamkasbingiz remote main branchiga tuzatishlarni push qildi. Ularni qoʻshish-qoʻshmaslikni hal qilishdan oldin koʻrib chiqmoqchisiz. Joriy branchga qoʻshmasdan origin/main’ni nima yangilaydi?"],
        ["Avtomatik yaratiladigan hisobot allaqachon Git kuzatuvida. Uni .gitignore’ga qoʻshish oʻzgarishlar chiqishini toʻxtatmadi. Mahalliy nusxani saqlab, keyingi commitlarda uni kuzatishni qanday toʻxtatasiz?", "Ignore qoidasini qoldirib, hisobotga git rm --cached ishlatish va indeks oʻzgarishini commit qilish", "Oʻsha yoʻlni global ignore fayliga qoʻshish", "Uni assume-unchanged deb belgilab, faqat ignore qoidasini commit qilish"],
      ],
    },
    "containers-intermediate": {
      title: "Compose joylashtiruvidagi nosozlikni topish",
      questions: [
        ["API va db nomli maʼlumotlar bazasi bitta Compose tarmogʻida. Baza 5432 portini tinglaydi va hostda 15432 portini ochgan. API konteyneri qaysi manzilni ishlatishi kerak?"],
        ["API oʻz konteyneri ichidagi soʻrovlarga javob beradi, lekin ochilgan port orqali unga yetib boʻlmaydi. U konteyner ichida 127.0.0.1 ni tinglaydi. Uni faqat dasturchining oʻz hostidan ochiq qilish uchun nima qilasiz?", "Loopback tinglovchini qoldirib, EXPOSE qoʻshish", "Portni hostning barcha interfeyslarida ochib, loopback tinglovchini qoldirish", "Ichkarida 0.0.0.0 ni tinglab, host portini 127.0.0.1 da ochish"],
        ["Konteynerning yoziladigan qatlamiga yozilgan hisobotlar u qayta yaratilganda yoʻqoladi. Qaysi saqlash usuli ularni oʻsha hostda konteyner almashganda ham saqlab qoladi?", "Hisobotlar papkasiga nomlangan volume ulash va uni qayta ishlatish", "Hisobotlar papkasiga tmpfs ulash", "Yangi konteynerga oʻsha nomni berish"],
        ["Baza jarayoni API’dan oldin boshlanadi, lekin tayyor boʻlguncha API’ning birinchi ulanishlarini rad etadi. Qaysi tuzilma oʻzgaruvchan ishga tushish vaqtini ham, keyingi qayta ulanishlarni ham hisobga oladi?", "Besh soniyalik qatʼiy kutish qoʻshish", "Bazaning readiness tekshiruvi va mijozda oraligʻi oʻsib boruvchi, soni cheklangan qayta urinishlar", "Faqat konteynerlar yaratilish tartibiga tayanish"],
      ],
    },
    "web-security-fundamentals-intermediate": {
      title: "Veb-relizni maxfiylik boʻyicha koʻrib chiqish",
      questions: [
        ["Xato haqidagi xabarda muvaffaqiyatsiz soʻrovni server loglari bilan bogʻlash kerak. Soʻrovda shaxsiy forma maydonlari va sessiya cookie’si bor. Nima yozib olinadi?", "Saqlash muddati qisqartirilgan toʻliq soʻrov", "Cookie qiymati va forma maydonlarining nomlari", "Soʻrov ID’si, amal, natija kodi va ruxsat etilgan diagnostika maydonlari"],
        ["Ochiq HTTPS sahifa hanuz uslublar faylini oddiy HTTP orqali chaqiradi. Brauzer uni bloklaydi. Qaysi oʻzgarish uzatish himoyasini saqlaydi?", "Uslublar faylini HTTPS orqali berib, URL’ini yangilash", "HTTP javobining keshlanish muddatini uzaytirish", "HTTP havolani sahifa ichidagi uslub importiga koʻchirish"],
        ["Profil formasida koʻrsatiladigan ism va sarlavhani tahrirlash mumkin. Foydalanuvchi yozuvida rol va tasdiqlanganlik holati ham saqlanadi. API soʻrovni yangilanishga qanday oʻtkazishi kerak?", "Soʻrovni yozuvga toʻliq koʻchirib, formadagi yashirin elementlarga ishonish", "Faqat ikkita tahrirlanadigan maydonni tekshirib koʻchirish va kutilmagan xossalarni rad etish", "Yozuvda bor boʻlgan har qanday maydonni qabul qilish"],
        ["Cookie bilan autentifikatsiya qilinadigan ilova obunani bekor qilish uchun GET havolalardan foydalanadi. Havolani oldindan koʻrish kimnidir obunadan chiqarib yubordi. Qaysi tuzilma bu kutilmagan amalni bartaraf qiladi?", "GET’ni qoldirib, havolani brauzerdagi tasdiqlash oynasi ortiga yashirish", "Mavjud havola uchun sessiya muddatini qisqartirish", "Tasdiqlash sahifasi uchun GET, haqiqiy oʻzgarish uchun CSRF’dan himoyalangan POST ishlatish"],
      ],
    },
    "secure-authentication-intermediate": {
      title: "Hisob sozlamalari jarayonini koʻrib chiqish",
      questions: [
        ["Mehmonning anonim savat sessiyasi bor. U tizimga kiradi va savati saqlanishi kerak. Sessiyani qanday almashtirish toʻgʻri?", "Anonim sessiya identifikatorini qoldirib, unga hisobni biriktirish", "Savatni yangi berilgan autentifikatsiyalangan sessiyaga koʻchirib, eski identifikatorni bekor qilish", "Ikkala identifikatorni bir xil huquqlar bilan faol qoldirish"],
        ["Hisob egasi uzoq vaqtdan beri ochiq sessiyadan tiklash emailini oʻzgartiradi. Oʻzgarishdan oldin qaysi qoʻshimcha tekshiruv shaxsni yangidan tasdiqlaydi?", "Mavjud ishonchli omil bilan qayta autentifikatsiyani talab qilish", "Tasdiqni faqat taklif qilingan yangi manzilga yuborish", "Hisobning ochiq koʻrinadigan ismini soʻrash"],
        ["Foydalanuvchi umumiy kompyuterda tizimdan chiqadi. Ilova server tomonidagi sessiyalarni maʼnosiz cookie kaliti bilan saqlaydi. Qaysi amal shu sessiyani darhol tugatadi?", "Faqat React holatini tozalash", "Cookie’ni mahalliy oʻchirib, serverdagi yozuvni amalda qoldirish", "Joriy server sessiyasini bekor qilib, brauzer cookie’sini muddati oʻtgan qilish"],
        ["Xodimlar vositasiga hali hech bir rolga ruxsat berilmagan eksport amali qoʻshildi. Tizimga kirgan xodim vositani ochdi. Server qanday qaror qilishi kerak?", "Vositaga kira oladigan har kimga ruxsat berish", "Siyosat bu amalga aniq ruxsat bermaguncha eksportni rad etish", "Xulosani koʻrish ruxsatidan eksport huquqini keltirib chiqarish"],
      ],
    },
    "html-css-beginner": {
      questions: [
        ["Sahifaning asosiy navigatsiya havolalari uchun qaysi element eng mos?"],
        ["CSS box modelida qaysi xossa element chegarasi (border) ichida boʻsh joy qoʻshadi?"],
        ["Qaysi selektorning aniqligi (specificity) eng yuqori?"],
        ["Konteynerdagi `display: flex` nima qiladi?", "Ichki elementlarni yashiradi", "Bevosita ichki elementlarni asosiy oʻq boʻylab joylashtiradi", "Elementni chapga suzdiradi", "Matnni qalin qiladi"],
        ["Qaysi atribut ekran oʻqigichlar uchun rasmga matnli muqobil beradi?"],
      ],
    },
    "javascript-beginner": {
      questions: [
        ["`typeof null` nima qaytaradi?"],
        ["Qaysi eʼlon blok ichida amal qiladigan va qayta qiymat berib boʻlmaydigan oʻzgaruvchi yaratadi?"],
        ["`[1, 2, 3].map(n => n * 2)` natijasi nima?"],
        ["Qaysi operator ham qiymatni, ham turni solishtiradi?"],
        ["JavaScript’da falsy boʻlgan barcha qiymatlarni tanlang."],
      ],
    },
    "nodejs-beginner": {
      questions: [
        ["Node.js nima?", "Veb-brauzer", "V8 dvigateli asosidagi JavaScript ishga tushirish muhiti", "Maʼlumotlar bazasi", "CSS freymvorki"],
        ["Qaysi faylda Node.js loyihasining bogʻliqliklari va skriptlari yoziladi?"],
        ["Nega veb-server fayllarni odatda asinxron API bilan oʻqishi kerak?", "Ular kichikroq fayl qaytaradi", "Ular kiritish-chiqarishni kutayotganda event loop’ni toʻsmaydi", "Ular faqat Linux’da ishlaydi", "Ular faylni shifrlaydi"],
        ["Qaysi global obyekt muhit oʻzgaruvchilariga yoʻl beradi?"],
        ["Qaysi buyruq aynan package-lock.json da yozilgan versiyalarni oʻrnatadi?"],
      ],
    },
    "rest-api-design-beginner": {
      questions: [
        ["Toʻplamda yangi resurs yaratish uchun odatda qaysi HTTP metodi ishlatiladi?"],
        ["Qaysi holat kodi soʻrov tushunilganini, lekin foydalanuvchiga ruxsat yoʻqligini bildiradi?"],
        ["Qaysi metodlar taʼrifiga koʻra idempotent?"],
        ["ID’si 42 boʻlgan buyurtmani qaysi URL eng yaxshi ifodalaydi?"],
        ["Muvaffaqiyatli yaratishga qaysi holat kodi mos?"],
      ],
    },
    "sql-fundamentals-beginner": {
      questions: [
        ["Qaysi band qatorlarni guruhlashdan oldin filtrlaydi?"],
        ["Qaysi birlashtirish faqat ikkala jadvalda ham mosi bor qatorlarni qaytaradi?"],
        ["PRIMARY KEY nimani kafolatlaydi?", "Qiymatlar yagona va null emas", "Qiymatlar saralangan", "Ustun xeshlangan", "Qiymatlar shifrlangan"],
        ["Qaysi buyruq shartga mos qatorlarni oʻchiradi?"],
        ["Nega foydalanuvchi kiritgan matnni SQL’ga ulash oʻrniga parametrli soʻrov ishlatiladi?", "Ular har doim tezroq", "Ular kiritilgan matnni maʼlumot sifatida saqlab, SQL injection’ning oldini oladi", "Ular natijani siqadi", "SQL sintaksisi shuni talab qiladi"],
      ],
    },
    "data-modeling-beginner": {
      questions: [
        ["Foydalanuvchining koʻp buyurtmasi bor, har bir buyurtma bitta foydalanuvchiga tegishli. Tashqi kalit qayerda boʻladi?", null, null, "Alohida jadval kerak", "Ikkala jadvalda"],
        ["Talabalar va kurslar kabi koʻpga-koʻp bogʻlanish odatda qanday modellanadi?", "Vergul bilan ajratilgan roʻyxat ustuni", "Ikkita tashqi kaliti bor bogʻlovchi jadval", "Ikkala jadvalda takroriy qatorlar", "Har bir qatorda JSON massiv"],
        ["Normallashtirish asosan nima uchun kerak?", "Soʻrovlarni sekinlashtirish", "Takroriy maʼlumot va yangilash anomaliyalarini kamaytirish", "Jadvallarni shifrlash", "Zaxira nusxa yaratish"],
        ["Qaysi cheklov buyurtmaning mavjud boʻlmagan foydalanuvchiga ishora qilishiga yoʻl qoʻymaydi?"],
        ["Tangalar kabi butun miqdorlarni qaysi ustun turi aniq saqlaydi?", null, "INTEGER yoki BIGINT", null, null],
      ],
    },
    "git-workflow-beginner": {
      questions: [
        ["`git commit` nima qiladi?", "Oʻzgarishlarni GitHub’ga yuklaydi", "Stage qilingan oʻzgarishlarni mahalliy tarixga yozadi", "Kuzatilmayotgan fayllarni oʻchiradi", "Branch yaratadi"],
        ["Qaysi buyruq feature nomli yangi branch yaratib, unga oʻtadi?"],
        [".gitignore fayli nima uchun kerak?", "Git kuzatmasligi kerak boʻlgan fayllarni yozish", "Oʻchiriladigan branchlarni yozish", "Parollarni xavfsiz saqlash", "Remote’ni sozlash"],
        ["Siz ichida maxfiy kalit bor commitni push qildingiz. Toʻgʻri birinchi qadam qaysi?", "Yangi commitda faylni oʻchirish", "Maxfiy kalitni bekor qilib, yangisiga almashtirish", "Repozitoriy nomini oʻzgartirish", "Hech narsa qilmaslik"],
        ["Qaysi buyruq hali stage qilinmagan oʻzgarishlarni koʻrsatadi?"],
      ],
    },
    "containers-beginner": {
      questions: [
        ["Docker image nima?", "Ishlayotgan jarayon", "Konteynerlar yaratiladigan, faqat oʻqiladigan shablon", "Virtual mashina diski", "Konteynerning ekran surati"],
        ["Qaysi Dockerfile koʻrsatmasi asos image’ni belgilaydi?"],
        ["Nega konteynerlarni root sifatida ishga tushirmaslik kerak?", "Root sekinroq", "Konteyner buzilsa, zarar cheklanadi", "Root tarmoqdan foydalana olmaydi", "Image’larda root boʻlishi mumkin emas"],
        ["`docker run` buyrugʻidagi `-p 8080:80` nima qiladi?", "Konteynerning 80-portini hostning 8080-portida ochadi", "Protsessorni 80% bilan cheklaydi", "8080 ta jarayon boshlaydi", "Volume ulaydi"],
        ["Konteyner ishlayotganda maxfiy qiymatlarini qayerdan olishi kerak?", "Dockerfile ichiga yozib qoʻyilgan joydan", "Image’dan emas, muhit oʻzgaruvchilari yoki maxfiy qiymatlar omboridan", "Image tegidan", "Ochiq README’dan"],
      ],
    },
    "web-security-fundamentals-beginner": {
      questions: [
        ["Cross-site scripting (XSS) nima?", "Boshqa foydalanuvchilar brauzerida ishlaydigan skriptni kiritish", "Serverni soʻrovlarga koʻmib tashlash", "Parollarni taxmin qilish", "Qurilmani oʻgʻirlash"],
        ["Qaysi himoya SQL injection’ni toʻxtatadi?", "Xato xabarlarini yashirish", "Parametrli soʻrovlar", "HTTPS ishlatish", "Uzunroq parollar"],
        ["HTTPS nima beradi?", "Trafikni shifrlash va server haqiqiyligini tekshirish", "Serversiz sahifalar", "XSS’dan toʻliq himoya", "Parollarni saqlash"],
        ["Cookie’dagi HttpOnly belgisi nima qiladi?", "Cookie’ni sahifadagi JavaScript’dan yashiradi", "Uni faqat oddiy HTTP orqali yuboradi", "Bitta soʻrovdan keyin oʻchiradi", "Uni shifrlaydi"],
        ["Parollarni saqlashda qaysilari yaxshi amaliyot?", "scrypt, bcrypt yoki Argon2 kabi sekin, tuzli xesh", "Qaytarsa boʻladigan shifrlash", "Yopiq jadvalda ochiq matn", "Har bir parol uchun alohida tuz (salt)"],
      ],
    },
    "secure-authentication-beginner": {
      questions: [
        ["Autentifikatsiya va avtorizatsiyaning farqi nima?", "Autentifikatsiya kimligingizni tekshiradi, avtorizatsiya nima qila olishingizni hal qiladi", "Ular bir narsa", "Avtorizatsiya shaxsni tekshiradi", "Autentifikatsiya faqat administratorlarga tegishli"],
        ["Nega kirish xatosi email yoki parolning qaysi biri notoʻgʻriligini oshkor qilmasligi kerak?", "Bu qaysi hisoblar borligini saralab topishning oldini oladi", "Bu tezroq", "Bu xatolarni yashiradi", "Brauzerlar shuni talab qiladi"],
        ["Kirish endpoint’ida soʻrovlar sonini cheklash nimadan himoya qiladi?", "Parolni saralab topish va oʻgʻirlangan login-parollarni sinashdan", "XSS’dan", "SQL injection’dan", "Clickjacking’dan"],
        ["Parol oʻzgargach foydalanuvchi sessiyalari bilan nima boʻlishi kerak?", "Ular bekor qilinishi kerak", "Hech narsa", "Muddati uzaytirilishi kerak", "Boshqalar bilan ulashilishi kerak"],
        ["Faqat administratorga berilgan ruxsat qayerda tekshirilishi shart?", "Serverda, har bir soʻrovda", "Faqat tugmani yashirish bilan", "localStorage’da", "CSS’da"],
      ],
    },
    "data-structures-beginner": {
      questions: [
        ["Qaysi tuzilma kalit boʻyicha oʻrtacha O(1) da topadi?", "Massivni boshidan qarab chiqish", "Xesh-jadval", "Bogʻlangan roʻyxat", "Chiziqli qidiruvli saralangan massiv"],
        ["Stek elementlarni qaysi tartibda qayta ishlaydi?", "Birinchi kirgan birinchi chiqadi", "Oxirgi kirgan birinchi chiqadi", "Tasodifiy", "Ustuvorlik boʻyicha"],
        ["Qaysi tuzilmada birinchi kirgan element birinchi chiqadi?", "Navbat (queue)", "Stek (stack)", "Toʻplam (set)", "Daraxt (tree)"],
        ["Massivdan arr[i] ni oʻqishning vaqt murakkabligi qanday?"],
        ["Qaysi tuzilma faqat takrorlanmas qiymatlarni saqlaydi?", "Toʻplam (set)", "Massiv (array)", "Navbat (queue)", "Stek (stack)"],
      ],
    },
    "problem-solving-beginner": {
      questions: [
        ["Saralangan massivda ikkilik qidiruvning vaqt murakkabligi qanday?"],
        ["Ikkilik qidiruv ishlashi uchun massiv qanday boʻlishi shart?", "Saralangan", "Qiymatlari takrorlanmas", "Uzunligi juft", "Faqat sonlardan iborat"],
        ["Rekursiv funksiya toʻxtashi uchun unda nima boʻlishi kerak?", "Tayanch holat", "Global oʻzgaruvchi", "Sikl", "async kalit soʻzi"],
        ["Oʻsha n ta element ustidagi ikkita ichma-ich sikl odatda qanchaga tushadi?"],
        ["Yigʻindisi berilgan songa teng juftlikni qaysi usul bir oʻtishda topadi?", "Koʻrilgan sonlarni xesh-toʻplamda saqlab borish", "Saralab, keyin teskari oʻgirish", "Tasodifiy juftliklarni sinash", "Eslab qolishsiz rekursiya"],
      ],
    },
    "javascript-intermediate": {
      instructions: "groupBy(items, key) funksiyasini yozing. U har bir turli item[key] qiymatini shu qiymatga ega elementlar massiviga bogʻlaydigan obyekt qaytaradi, elementlar dastlabki tartibida qoladi. Kirish maʼlumotini oʻzgartirmang.",
    },
    "data-structures-intermediate": {
      instructions: "isBalanced(text) funksiyasini yozing. text ichidagi har bir (), [] va {} qavs toʻgʻri tartibda yopilgan boʻlsa true, aks holda false qaytaradi. Boshqa belgilar eʼtiborga olinmaydi.",
    },
    "problem-solving-intermediate": {
      instructions: "twoSum(nums, target) funksiyasini yozing. U nums[i] + nums[j] === target va i < j boʻlgan [i, j] ni, bunday juftlik boʻlmasa null qaytaradi. Har bir testda koʻpi bilan bitta toʻgʻri juftlik bor. Bir oʻtishda yechishga intiling.",
    },
    "rank-junior-technical": {
      instructions: "API, maʼlumotlar bazasi, testlash va kod sifati boʻyicha sakkizta savol. Oʻtish uchun 75% kerak. Bu testdan oʻtish Junior Developer darajasining texnik baholash talabini bajaradi.",
      questions: [
        ["Endpoint joriy foydalanuvchining oʻz maʼlumotini qaytarishi kerak. Foydalanuvchi ID’si qayerdan olinadi?", "Serverdagi autentifikatsiyalangan sessiyadan", "Soʻrov parametridan", "localStorage’dan", "Soʻrov tanasidan"],
        ["async funksiya ichida `await` nima qiladi?", "Promise yakunlanguncha shu funksiyani toʻxtatib turadi", "Butun Node.js jarayonini toʻsadi", "Kodni boshqa oqimda bajaradi", "Promise’ni bekor qiladi"],
        ["Tanasi tekshiruvdan oʻtmagan soʻrovga qaysi holat kodi mos?"],
        ["Katta jadvalni email boʻyicha filtrlaydigan soʻrov sekin. Avval nimani sinab koʻrish kerak?", "email boʻyicha indeks qoʻshish", "Hamma qatorni yuklab, kodda filtrlash", "Brauzerga RAM qoʻshish", "Ustun nomini oʻzgartirish"],
        ["Funksiya oʻziga berilgan massivni kutilmaganda oʻzgartirib qoʻyadi. Eng yaxshi tuzatish qaysi?", "Kirishni oʻzgartirish oʻrniga yangi massiv qaytarish", "Izoh qoʻshish", "Funksiya nomini oʻzgartirish", "Uni try/catch ichiga olish"],
        ["Bulardan qaysilari versiyalar nazoratida turishi kerak?", "Manba kodi", "Maʼlumotlar bazasi migratsiya fayllari", "Haqiqiy maxfiy kalitlari bor .env fayli", null],
        ["Unit test nimani tekshiradi?", "Kodning kichik boʻlagini alohida holda", "Joylashtirilgan butun tizimni", "Tarmoq tezligini", "Interfeys ranglarini"],
        ["Ikkita soʻrov bir vaqtda bitta balansni yangilaydi. Yoʻqolgan yangilanishning oldini nima oladi?", "Qulfli tranzaksiya yoki shartli yangilash", "Ular hech qachon toʻqnashmaydi deb umid qilish", "Mijoz tomonidagi tekshiruv", "Log yozish"],
      ],
    },
  },
};
