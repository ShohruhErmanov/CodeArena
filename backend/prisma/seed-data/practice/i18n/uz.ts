import { PRACTICE_BACKEND_UZ } from "../backend/index.js";
import { PRACTICE_EXPRESS_UZ } from "../express/index.js";
import { PRACTICE_JS_UZ } from "./js-uz.js";
import { PRACTICE_REACT_UZ } from "./react-uz.js";
import type { PracticeTranslation } from "./types.js";

const GIT_NOTE =
  "Git amaliyoti uchun terminal yoki repozitoriy sandboxi kerak, CodeArenada esa hozircha bunday imkoniyat yoʻq. " +
  "Shunday imkoniyat paydo boʻlmaguncha bu darsda topshiriqlar yoʻq; HTML/CSS topshiriqlari Git buyruqlari oʻrnini bosmaydi.";

/** Uzbek (Latin script) translation of the practice curriculum. */
export const PRACTICE_UZ: PracticeTranslation = {
  lessons: {
    ...PRACTICE_JS_UZ.lessons,
    ...PRACTICE_REACT_UZ.lessons,
    ...PRACTICE_BACKEND_UZ.lessons,
    ...PRACTICE_EXPRESS_UZ.lessons,
    1: { title: "Frontend dasturlashga kirish", summary: "Veb-sahifa nimalardan iborat: HTML hujjat, brauzer va ilk teglaringiz." },
    2: { title: "HTML tuzilmasi va kontent sahifalari", summary: "Sahifaga oʻqilishi oson tuzilma beradigan sarlavhalar, paragraflar, iqtiboslar va roʻyxatlar." },
    3: { title: "Havolalar, rasmlar va media elementlar", summary: "Sahifalarni havolalar bilan bogʻlang hamda rasm, video va audioni qulay (accessible) zaxira matnlar bilan qoʻshing." },
    4: { title: "Semantik HTML va koʻp sahifali saytlar", summary: "Sahifani tavsiflovchi landmark elementlar va bir nechta sahifani bogʻlovchi navigatsiya." },
    5: { title: "Jadvallar, formalar va xaritalar", summary: "Jadval maʼlumotlari, qulay formalar va aloqa sahifasiga joylangan xarita." },
    6: { title: "CSS asoslari va selektorlar", summary: "Stil faylini ulash, qoidalar yozish hamda teg, class, id va kombinator selektorlari bilan elementlarni tanlash." },
    7: { title: "Ranglar, fonlar va CSS oʻlchov birliklari", summary: "Rang formatlari, gradientlar va fon rasmlari hamda px, rem, % va viewport birliklarini qachon ishlatish." },
    8: { title: "Box model va professional kartalar", summary: "Content, padding, border va margin, box-sizing hamda puxta ishlangan karta komponentlari." },
    9: { title: "Display va Flexbox", summary: "Block, inline va inline-block, soʻng Flexbox bilan bir oʻlchamli joylashuvlar." },
    10: { title: "Flexbox boʻyicha ilgʻor amaliyot", summary: "flex-grow, flex-basis, order va gap yordamida markazlash, qatorga oʻtkazish (wrap) va sidebar joylashuvlari." },
    11: { title: "Figma dizaynlarini HTML tuzilmasiga aylantirish", summary: "Dizaynni oʻqish, uning qismlarini nomlash va joylashuv rejasi bilan toza HTMLga aylantirish." },
    12: { title: "Git va loyiha tarixi", summary: "Git yordamida loyiha tarixini yozib borish.", note: GIT_NOTE },
    13: {
      title: null,
      summary: "Vaqtinchalik oʻrin: 13-darsning nomi va mazmuni hali taqdim etilmagan.",
      note: "13-dars band qilib qoʻyilgan. Uning nomi va mazmuni taqdim etilmagan, shuning uchun unga topshiriqlar oʻylab topilmagan. Oʻquv dasturi egasi ularni taqdim etgach, prisma/seed-data/practice ichiga qoʻshing.",
    },
    14: { title: "CSS position va qatlamlar", summary: "relative, absolute, fixed va sticky joylashtirish hamda z-index bilan qatlamlash." },
    15: { title: "Psevdo-klasslar va psevdo-elementlar", summary: "Interaktiv holatlar, strukturaviy psevdo-klasslar va ::before hamda ::after bilan yaratiladigan kontent." },
    16: { title: "Flexbox va Grid uygʻunligi", summary: "CSS Grid bilan ikki oʻlchamli joylashuvlar va grid elementlari ichida Flexbox." },
    17: { title: "Moslashuvchan (responsive) dizayn", summary: "Viewport, moslashuvchan media va har qanday ekranda ishlaydigan joylashuvlar uchun media query." },
    18: { title: "Moslashuvchan navbar va komponentlar", summary: "Telefondan kompyutergacha moslashadigan navigatsiya panellari va komponentlar." },
    19: {
      title: "Psevdo-klasslar va psevdo-elementlar: ilgʻor amaliyot",
      summary: "Forma holatlari uchun psevdo-klasslar, CSS hisoblagichlari (counters) va atributlarga asoslangan tooltiplar (15-dars asoslaridan keyingi bosqich).",
    },
    20: { title: "Transform, transition va animatsiya", summary: "Transition bilan silliq holat oʻzgarishlari, keyframe animatsiyalari va kamaytirilgan harakat (reduced motion) sozlamasini hurmat qilish." },
    21: { title: "CSS arxitekturasi va BEM", summary: "Block, element, modifier nomlash, custom properties bilan dizayn tokenlari va qayta ishlatiladigan komponentlar." },
    22: { title: "Git va loyiha tarixi (2-qism)", summary: "Branchlar, merge va toza loyiha tarixi.", note: GIT_NOTE },
    23: {
      title: "GitHub va GitHub Pages",
      summary: "Repozitoriyni GitHubda va saytni GitHub Pagesda nashr qilish.",
      note: "Nashr qilish uchun haqiqiy GitHub akkaunti va repozitoriy kerak, CodeArena serveri esa yuborilgan havolalarni hech qachon ochmaydi, shuning uchun nashr qilingan saytni bu yerda tekshirib boʻlmaydi. Xavfsiz tekshirish usuli paydo boʻlmaguncha topshiriqlar yoʻq.",
    },
  },
  challenges: {
    ...PRACTICE_JS_UZ.challenges,
    ...PRACTICE_REACT_UZ.challenges,
    ...PRACTICE_BACKEND_UZ.challenges,
    ...PRACTICE_EXPRESS_UZ.challenges,
    // ─── Lesson 1 ───
    "html-first-document": {
      title: "Birinchi HTML hujjatingiz",
      description: "Boʻsh muharrirdan toʻliq va toʻgʻri HTML hujjat yozing.",
      learningObjective: "Har bir HTML hujjatga kerak boʻlgan qismlarni biling: doctype, html, head va body.",
      instructions: `HTML muharririda butun HTML sahifani noldan yozing.
- <!DOCTYPE html> eʼloni bilan boshlang.
- lang atributiga ega <html> elementini qoʻshing, masalan lang="en".
- <head> ichiga <meta charset="UTF-8"> va matnli <title> qoʻshing.
- <body> ichiga oʻzingizni tanishtiradigan <h1> sarlavha va <p> paragraf qoʻshing.
CSS muharririni boʻsh qoldiring.`,
      checks: {
        doctype: { label: "Hujjat <!DOCTYPE html> bilan boshlanadi", hint: "<!DOCTYPE html> ni eng birinchi qatorga yozing." },
        "html-lang": { label: "<html> elementida lang atributi bor", hint: '<html lang="en"> (yoki oʻz tilingiz kodini) yozing.' },
        charset: { label: "<head> UTF-8 belgilar toʻplamini eʼlon qiladi", hint: '<head> ichiga <meta charset="UTF-8"> qoʻshing.' },
        title: { label: "<head> ichida matnli <title> bor", hint: "<head> ichiga <title>My first page</title> qoʻshing." },
        h1: { label: "body ichida matnli <h1> sarlavha bor", hint: "<body> ichiga ismingiz yoki sahifa nomi yozilgan <h1> qoʻshing." },
        paragraph: { label: "body ichida matnli <p> paragraf bor", hint: "<body> ichiga oʻzingiz haqingizda bir gapdan iborat <p> qoʻshing." },
      },
    },
    "html-headings-hierarchy": {
      title: "Sarlavhalar va paragraflar",
      description: "Bitta asosiy sarlavha, kichik sarlavhalar va paragraflar bilan qisqa sahifa tuzing.",
      learningObjective: "Sarlavha darajalarini tartib bilan ishlating (avval h1, keyin h2) va har bir sarlavhani oʻz mazmuni bilan birga yozing.",
      instructions: `"Why I want to be a developer" ("Nega dasturchi boʻlmoqchiman") nomli qisqa sahifa yozing.
- Sahifa nomi uchun aynan bitta <h1> ishlating.
- Kamida ikkita <h2> kichik sarlavha qoʻshing.
- Har bir <h2> dan keyin darhol <p> paragraf qoʻying.
- Jami kamida uchta paragraf qoʻshing.`,
      checks: {
        "one-h1": { label: "Aynan bitta <h1> sarlavha", hint: "Sahifada bitta asosiy sarlavha boʻladi: faqat bitta <h1> qoldiring." },
        "two-h2": { label: "Kamida ikkita matnli <h2> kichik sarlavha", hint: "Boʻlimlar uchun ikki yoki undan ortiq <h2> element qoʻshing." },
        "h2-followed": { label: "Har bir <h2> dan keyin paragraf keladi", hint: "Har bir <h2> dan keyin darhol <p> qoʻying (h2 + p)." },
        "three-p": { label: "Kamida uchta paragraf", hint: "Kamida uchta <p> element yozing." },
      },
    },
    "html-text-formatting": {
      title: "Muhim soʻzlarni ajratib koʻrsating",
      description: "Muhim va urgʻuli soʻzlarni toʻgʻri matn darajasidagi elementlar bilan belgilang.",
      learningObjective: "<strong> (muhimlik) va <em> (urgʻu) farqini biling hamda mavzularni <hr> bilan ajrating.",
      instructions: `Dasturlashni oʻrganish haqida ikkita qisqa paragraf yozing.
- Bitta paragrafda muhim iborani <strong> bilan belgilang.
- Paragrafda bir soʻzni <em> bilan urgʻulang.
- Ikki paragrafni tematik ajratgich bilan ajrating: <hr>.`,
      checks: {
        "two-p": { label: "Kamida ikkita paragraf", hint: "Ikkita <p> element yozing." },
        strong: { label: "Paragrafda <strong> matn bor", hint: "<p> ichidagi muhim iborani <strong>…</strong> bilan oʻrang." },
        em: { label: "Paragrafda <em> matn bor", hint: "<p> ichidagi urgʻuli soʻzni <em>…</em> bilan oʻrang." },
        hr: { label: "<hr> paragraflarni ajratadi", hint: "Ikki paragraf orasiga <hr> qoʻying (p ~ hr ~ p)." },
      },
    },

    // ─── Lesson 2 ───
    "html-article-page": {
      title: "Kontent sahifasi: blog maqolasi",
      description: "Sarlavha, boʻlimlar, paragraflar va iqtibosdan iborat oʻqishga qulay maqola yarating.",
      learningObjective: "Uzun matnni sarlavhali boʻlimlarga ajrating va iqtiboslarni <blockquote> bilan belgilang.",
      instructions: `Sevimli texnologiyangiz haqida blog maqolasi yozing.
- Maqola nomi yozilgan bitta <h1>.
- Kamida ikkita <h2> boʻlim sarlavhasi.
- Kamida uchta matnli paragraf.
- <blockquote> ichidagi iqtibos (ichida paragraf yoki oddiy matn boʻlishi mumkin).`,
      checks: {
        "one-h1": { label: "Maqola nomi yozilgan aynan bitta <h1>", hint: "Faqat bitta <h1> qoldiring." },
        sections: { label: "Kamida ikkita <h2> boʻlim sarlavhasi", hint: "Ikki yoki undan ortiq <h2> sarlavha qoʻshing." },
        paragraphs: { label: "Haqiqiy matnli kamida uchta paragraf", hint: "Har biri kamida 20 belgidan iborat uchta <p> element yozing." },
        quote: { label: "Iqtibosli <blockquote>", hint: "Iqtibos matni bilan <blockquote>…</blockquote> qoʻshing." },
      },
    },
    "html-lists": {
      title: "Roʻyxatlar: retsept sahifasi",
      description: "Retsept sahifasida tartiblanmagan, tartiblangan va ichma-ich roʻyxatlardan foydalaning.",
      learningObjective: "Tartibsiz elementlar uchun <ul>, qadamlar uchun <ol> tanlang va roʻyxat elementi ichiga boshqa roʻyxat joylang.",
      instructions: `Retsept sahifasini yozing.
- "Ingredients" ("Masalliqlar") nomli <h2> va undan keyin kamida uchta <li> elementli <ul>.
- "Steps" ("Qadamlar") nomli <h2> va undan keyin kamida uchta <li> qadamli <ol>.
- Bitta roʻyxat elementi ichiga boshqa roʻyxat joylang (masalan, sous tarkibiy qismlari).`,
      checks: {
        headings: { label: "Kamida ikkita <h2> sarlavha", hint: "<h2>Ingredients</h2> va <h2>Steps</h2> qoʻshing." },
        ul: { label: "Kamida uchta elementli tartiblanmagan roʻyxat", hint: "Uch yoki undan ortiq <li> farzandli <ul> yozing." },
        ol: { label: "Kamida uchta qadamli tartiblangan roʻyxat", hint: "Uch yoki undan ortiq <li> farzandli <ol> yozing." },
        nested: { label: "Roʻyxat elementi ichidagi ichma-ich roʻyxat", hint: "<ul> yoki <ol> ni boshqa roʻyxatning bevosita ichiga emas, <li> ichiga joylang." },
      },
    },

    // ─── Lesson 3 ───
    "html-links": {
      title: "Havolalar: sahifa ichidagi, tashqi va email",
      description: "Veb-saytga kerak boʻladigan barcha turdagi ishlaydigan havolalarni yarating.",
      learningObjective: "Yangi tabda xavfsiz ochiladigan tashqi havolalar, email havolalari va shu sahifadagi boʻlimlarga havolalar yozing.",
      instructions: `Kichik "Useful links" ("Foydali havolalar") sahifasini yarating.
- Yangi tabda ochiladigan tashqi veb-saytga (https://…) havola: target="_blank" va rel="noopener" (yoki "noopener noreferrer").
- Email havolasi: href="mailto:…".
- Shu sahifadagi boʻlimga olib boruvchi mundarija havolasi: id="contact" ga ega elementga ishora qiluvchi href="#contact".
- Har bir havolada koʻrinadigan matn bor.`,
      checks: {
        external: { label: "Tashqi https:// havola yangi tabda xavfsiz ochiladi", hint: '<a href="https://…" target="_blank" rel="noopener"> dan foydalaning.' },
        mailto: { label: "mailto: bilan email havolasi", hint: '<a href="mailto:you@example.com">Email me</a> qoʻshing.' },
        anchors: { label: "Sahifa ichidagi havola shu id ga ega elementga ishora qiladi", hint: '<a href="#contact"> va id="contact" ga ega element qoʻshing.' },
        "link-text": { label: "Har bir havolada matn bor", hint: "<a> va </a> orasiga oʻqiladigan matn yozing." },
      },
    },
    "html-images": {
      title: "Izohli rasmlar galereyasi",
      description: "Muqobil matn va izohlar bilan uchta rasm koʻrsating.",
      learningObjective: "<figure>, alt matn va oʻlchamlarga ega <img> hamda <figcaption> dan foydalaning.",
      instructions: `Borishni xohlagan uchta joyingiz galereyasini yarating.
- Har bir joy <img> va <figcaption> ga ega <figure> boʻladi.
- Har bir <img> da src (istalgan yoʻl, masalan images/lake.jpg) va mazmunli alt matn bor.
- Har bir <img> da width va height atributlari bor (sonlar, masalan width="300" height="200").
Rasm fayli mavjud boʻlmasa, preview alt matnni koʻrsatadi: bu kutilgan holat.`,
      checks: {
        figures: { label: "Har birida <img> boʻlgan uchta <figure> element", hint: "Har bir <img> ni <figure> ichiga oling." },
        alt: { label: "Har bir rasmda mazmunli alt matn bor", hint: 'Har bir rasmni tasvirlab bering: alt="Lake at sunrise".' },
        captions: { label: "Har bir figure ichida matnli <figcaption> bor", hint: "Har bir <figure> ichiga <figcaption>…</figcaption> qoʻshing." },
        dimensions: { label: "Har bir rasmda raqamli width va height atributlari bor", hint: 'Har bir <img> ga width="300" height="200" qoʻshing.' },
      },
    },
    "html-media": {
      title: "Video va audio pleyerlar",
      description: "Video va audio klipni standart boshqaruv elementlari va zaxira matn bilan joylang.",
      learningObjective: "<video> va <audio> ni controls, <source> elementlari va zaxira matn bilan ishlating.",
      instructions: `"Lesson recordings" ("Dars yozuvlari") sahifasiga media qoʻshing.
- controls atributi va <source src="…" type="video/mp4"> ga ega <video>.
- Uni ijro eta olmaydigan brauzerlar uchun <video> ichida zaxira matn.
- controls va <source src="…" type="audio/mpeg"> ga ega <audio>.
Fayl yoʻllari istalgancha boʻlishi mumkin: fayllar mavjud boʻlishi shart emas.`,
      checks: {
        "video-controls": { label: "controls ga ega <video>", hint: "controls atributini qoʻshing: <video controls>." },
        "video-source": { label: "Videoda src va type ga ega <source> bor", hint: '<video> ichiga <source src="lesson.mp4" type="video/mp4"> qoʻshing.' },
        "video-fallback": { label: "Video ichida zaxira matn bor", hint: "Uni ijro eta olmaydigan brauzerlar uchun <video>…</video> ichiga bir gap yozing." },
        audio: { label: "controls va audio <source> ga ega <audio>", hint: '<audio controls><source src="talk.mp3" type="audio/mpeg"></audio> qoʻshing.' },
      },
    },

    // ─── Lesson 4 ───
    "html-semantic-layout": {
      title: "Semantik sahifa joylashuvi",
      description: "Nomsiz bloklardan iborat sahifani landmark elementlar bilan qayta quring.",
      learningObjective: "Sahifani header, nav, main, article/section, aside va footer bilan tavsiflang.",
      instructions: `Oddiy <div> lar oʻrniga semantik elementlar bilan shaxsiy blog sahifasini yarating.
- Sayt nomi va kamida uchta havolali <nav> joylashgan <header>.
- Ichida kamida bitta <article> yoki <section> boʻlgan aynan bitta <main>.
- Qoʻshimcha maʼlumotli <aside> (masalan, "About the author" — "Muallif haqida").
- Mualliflik huquqi qatori yozilgan <footer>.`,
      checks: {
        "header-nav": { label: "Kamida uchta havolali <nav> joylashgan <header>", hint: "Uchta <a> havolali <nav> ni <header> ichiga joylang." },
        "one-main": { label: "Aynan bitta <main>", hint: "Sahifada bitta <main> landmark boʻladi." },
        "main-content": { label: "<main> ichida <article> yoki <section> bor", hint: "Postingizni <main> ichidagi <article> (yoki <section>) ga oling." },
        aside: { label: "Mazmunli <aside>", hint: "Muallif haqida qisqa matnli <aside> qoʻshing." },
        footer: { label: "Matnli <footer>", hint: "<footer><p>© 2026 …</p></footer> qoʻshing." },
      },
    },
    "html-multipage-nav": {
      title: "Koʻp sahifali sayt uchun navigatsiya",
      description: "Uch sahifali veb-sayt sahifalarini bogʻlang va joriy sahifani belgilang.",
      learningObjective: "Sahifalar orasida nisbiy havolalardan va faol sahifani belgilash uchun aria-current dan foydalaning.",
      instructions: `Bu uch sahifali saytning about.html sahifasi: index.html, about.html va contact.html.
- Nisbiy yoʻllar (index.html, about.html, contact.html) bilan uchala sahifaga havolalar roʻyxati (<ul>) joylashgan <nav> qoʻshing.
- Joriy sahifaga havolani aria-current="page" bilan belgilang (aynan bitta havola).
- Sahifaning <h1> sarlavhasini saqlab qoling.`,
      checks: {
        "nav-list": { label: "Havolalar <ul> roʻyxati joylashgan <nav>", hint: "Menyuni <nav><ul><li><a …></a></li>…</ul></nav> koʻrinishida tuzing." },
        home: { label: "index.html ga havola", hint: '<a href="index.html">Home</a> qoʻshing.' },
        about: { label: "about.html ga havola", hint: '<a href="about.html">About</a> qoʻshing.' },
        contact: { label: "contact.html ga havola", hint: '<a href="contact.html">Contact</a> qoʻshing.' },
        current: { label: 'Aynan bitta havolada aria-current="page" bor va u About havolasida', hint: 'aria-current="page" ni faqat about.html havolasiga qoʻshing.' },
        h1: { label: "Sahifa oʻzining <h1> sarlavhasini saqlaydi", hint: "<h1>About me</h1> ni oʻchirmang." },
      },
    },

    // ─── Lesson 5 ───
    "html-table-schedule": {
      title: "Dars jadvali",
      description: "Haftalik jadvalni qulay (accessible) maʼlumotlar jadvali sifatida taqdim eting.",
      learningObjective: "Caption, scope ga ega sarlavha kataklari va qatorlardan iborat tanaga ega jadvallar tuzing.",
      instructions: `Haftalik dars jadvalini yarating.
- Uni tavsiflovchi <caption> ga ega <table>.
- Kamida uchta <th scope="col"> sarlavha katagiga ega <thead> qatori (masalan Day, Time, Subject).
- <td> maʼlumot kataklaridan iborat kamida uchta qatorga ega <tbody>.`,
      checks: {
        caption: { label: "Jadvalda <caption> bor", hint: "<table> ning birinchi farzandi sifatida <caption>Weekly schedule</caption> qoʻshing." },
        headers: { label: '<thead> ichida kamida uchta <th scope="col"> katak', hint: '<thead><tr><th scope="col">Day</th>…</tr></thead> yozing.' },
        rows: { label: "<tbody> ichida kamida uchta qator", hint: "<tbody> ichiga uchta <tr> qator qoʻshing." },
        cells: { label: "Qatorlarda <td> maʼlumot kataklari bor", hint: "Har bir qatorni <td> kataklar bilan toʻldiring." },
      },
    },
    "html-registration-form": {
      title: "Roʻyxatdan oʻtish formasi",
      description: "Brauzerning oʻrnatilgan tekshiruvi bilan qulay roʻyxatdan oʻtish formasini yarating.",
      learningObjective: "Har bir boshqaruv elementini label bilan bogʻlang va input turlari hamda tekshiruv atributlaridan foydalaning.",
      instructions: `Roʻyxatdan oʻtish formasini yarating.
- Ism uchun matnli input, email input (type="email", required) va minlength atributiga ega parol input (type="password").
- Kamida ikkita <option> ga ega <select> (masalan, yoʻnalish: Frontend, Backend).
- Har bir boshqaruv elementida <label> bor (boshqaruv elementining id siga mos label for="…" yoki uni oʻrab turgan label).
- Yuborish (submit) tugmasi.`,
      checks: {
        form: { label: "<form> elementi", hint: "Boshqaruv elementlarini <form>…</form> ichiga oling." },
        email: { label: "Majburiy email input", hint: '<input type="email" required> qoʻshing.' },
        password: { label: "minlength ga ega parol input", hint: '<input type="password" minlength="8"> qoʻshing.' },
        name: { label: "Ism uchun matnli input", hint: '<input type="text" name="name"> qoʻshing.' },
        select: { label: "Kamida ikkita variantli <select>", hint: "Ikki yoki undan ortiq <option> elementli <select> qoʻshing." },
        labels: { label: "Har bir boshqaruv elementida label bor", hint: 'Har bir boshqaruv elementiga id bering va <label for="that-id"> qoʻshing.' },
        submit: { label: "Yuborish (submit) tugmasi", hint: '<button type="submit">Create account</button> qoʻshing.' },
      },
    },
    "html-contact-map": {
      title: "Xaritali aloqa boʻlimi",
      description: "Manzil, telefon va email havolalari hamda joylangan xarita qoʻshing.",
      learningObjective: "Uchinchi tomon kontentini <iframe> bilan joylang va aloqa maʼlumotlarini <address> bilan belgilang.",
      instructions: `Dasturlash maktabi uchun aloqa boʻlimini yarating.
- Koʻcha manzili yozilgan <address> elementi.
- Telefon havolasi (href="tel:…") va email havolasi (href="mailto:…").
- Joylangan xarita: src si Google Maps embed (google.com/maps…) yoki OpenStreetMap embed (openstreetmap.org/…) boʻlgan va uni tavsiflovchi title atributiga ega <iframe>.
Preview skriptlarni bloklaydi, shuning uchun xaritaning oʻzi u yerda boʻsh koʻrinishi mumkin; tekshiriladigan narsa — kod.`,
      checks: {
        address: { label: "Manzil yozilgan <address>", hint: "Koʻcha manzilini <address>…</address> ichiga oling." },
        tel: { label: "tel: bilan telefon havolasi", hint: '<a href="tel:+998901234567">Call us</a> qoʻshing.' },
        mailto: { label: "mailto: bilan email havolasi", hint: '<a href="mailto:hello@example.com">Email us</a> qoʻshing.' },
        map: { label: "Google Maps yoki OpenStreetMap dan <iframe> xarita", hint: "Google Maps (Share → Embed a map) yoki OpenStreetMap dan embed kodini joylang." },
        "map-title": { label: "Xarita <iframe> ida title bor", hint: '<iframe> ga title="Map of our school" qoʻshing.' },
      },
    },

    // ─── Lesson 6 ───
    "css-first-styles": {
      title: "Birinchi sahifangizga stil bering",
      description: "Stil faylini ulang va ilk CSS qoidalaringizni yozing.",
      learningObjective: "Stil faylini sahifaga ulang va selektor, xususiyat va qiymatdan iborat qoidalar yozing.",
      instructions: `CSS muharriri — bu style.css fayli.
- HTML <head> ichida uni ulang: <link rel="stylesheet" href="style.css">.
- CSS da: body ga font-family bering.
- h1 ga matn rangi (color) bering.
- Paragraflarga line-height yoki font-size bering.`,
      checks: {
        link: { label: "Sahifa style.css ni ulaydi", hint: '<head> ichiga <link rel="stylesheet" href="style.css"> qoʻshing.' },
        font: { label: "body da font-family bor", hint: "body { font-family: system-ui, sans-serif; } yozing" },
        "h1-color": { label: "h1 da matn rangi bor", hint: "h1 { color: #1d4ed8; } yozing" },
        "p-text": { label: "Paragraflarda line-height yoki font-size bor", hint: "p { line-height: 1.6; } yozing" },
      },
    },
    "css-selectors": {
      title: "Class, id va descendant selektorlar",
      description: "Class, id va descendant (avlod) selektorlari bilan aynan kerakli elementlarni tanlang.",
      learningObjective: "Class, id va descendant selektorlari orasidan toʻgʻrisini tanlang.",
      instructions: `Berilgan sahifaga har bir vazifa uchun toʻgʻri selektordan foydalanib stil bering (HTML ni oʻzgartirmang).
- .highlight paragraflarga fon rangi berish uchun class selektoridan foydalaning.
- #intro paragrafini qalin qilish uchun id selektoridan foydalaning (font-weight: bold yoki 700).
- Navigatsiya havolalari tagidagi chiziqni olib tashlash uchun descendant selektoridan (nav a) foydalaning.`,
      checks: {
        class: { label: "Class selektori .highlight ga fon rangi beradi", hint: ".highlight { background-color: #fef3c7; } yozing" },
        id: { label: "Id selektori #intro ni qalin qiladi", hint: "#intro { font-weight: bold; } yozing" },
        descendant: { label: "Descendant selektori nav havolalari tagidagi chiziqni olib tashlaydi", hint: "nav a { text-decoration: none; } yozing" },
      },
    },
    "css-attribute-child-selectors": {
      title: "Atribut va child selektorlar",
      description: "Elementlarga ularning atributlari va bevosita ota elementi boʻyicha stil bering.",
      learningObjective: "Atribut selektorlari ([type=email], [href^=https]) va child kombinatoridan (>) foydalaning.",
      instructions: `Berilgan sahifaga class qoʻshmasdan stil bering.
- Email inputiga (input[type="email"]) border berish uchun atribut selektoridan foydalaning.
- href i https bilan boshlanadigan havolalarga rang berish uchun ^= li atribut selektoridan foydalaning.
- Faqat .menu ning bevosita <li> farzandlariga stil berish uchun child kombinatoridan (>) foydalaning (masalan list-style yoki padding).`,
      checks: {
        "attr-email": { label: 'Atribut selektori input[type="email"] ga border beradi', hint: 'input[type="email"] { border: 2px solid #2563eb; } yozing' },
        "attr-prefix": { label: "^= atribut selektori https havolalarini rangga boʻyaydi", hint: 'a[href^="https"] { color: green; } yozing' },
        child: { label: "Child selektori .menu ning bevosita <li> farzandlariga stil beradi", hint: ".menu > li { padding: 4px 0; } yozing" },
      },
    },

    // ─── Lesson 7 ───
    "css-colors-units": {
      title: "Ranglar va oʻlchov birliklari",
      description: "hex, rgb va hsl ranglardan foydalaning va nisbiy oʻlchov birliklarini tanlang.",
      learningObjective: "Ranglarni bir necha formatda yozing va matn hamda boʻshliqlar oʻlchamini rem bilan belgilang.",
      instructions: `Rang palitrasi sahifasiga stil bering.
- Biror joyda hex rang (#…) ishlating.
- Biror joyda rgb() yoki rgba() rang ishlating (rgba shaffof fonlar uchun juda qulay).
- Biror joyda hsl() yoki hsla() rang ishlating.
- h1 oʻlchamini rem bilan bering (masalan font-size: 2.5rem).
- .swatch ga rem yoki em da padding bering.`,
      checks: {
        hex: { label: "Hex rang ishlatilgan", hint: "#2563eb kabi rang yozing." },
        rgb: { label: "rgb() yoki rgba() rang ishlatilgan", hint: "rgba(37, 99, 235, 0.2) kabi rang yozing." },
        hsl: { label: "hsl() yoki hsla() rang ishlatilgan", hint: "hsl(160 84% 39%) kabi rang yozing." },
        "h1-rem": { label: "h1 ning font-size qiymati rem da", hint: "h1 { font-size: 2.5rem; } yozing" },
        "swatch-padding": { label: ".swatch da rem yoki em da padding bor", hint: ".swatch { padding: 1rem; } yozing" },
      },
    },
    "css-hero-background": {
      title: "Gradientli hero boʻlimi",
      description: "Gradient fonli va oʻqilishi oson matnli toʻliq balandlikdagi hero yarating.",
      learningObjective: "Gradient fonlar va viewport oʻlchov birliklaridan foydalaning.",
      instructions: `Hero boʻlimiga stil bering.
- .hero ga linear-gradient() fon bering (background yoki background-image).
- min-height ni vh da berib, uni kamida 60vh balandlikda qiling.
- Hero matniga gradient bilan kontrast hosil qiladigan rang (color) bering.
- .hero ga padding bering.`,
      checks: {
        gradient: { label: ".hero da linear-gradient fon bor", hint: ".hero { background: linear-gradient(135deg, #1e3a8a, #0f766e); } yozing" },
        height: { label: ".hero kamida 60vh balandlikda", hint: ".hero { min-height: 60vh; } yozing" },
        "text-color": { label: "Hero matnida rang bor", hint: ".hero { color: white; } yozing" },
        padding: { label: ".hero da padding bor", hint: ".hero { padding: 4rem 2rem; } yozing" },
      },
    },

    // ─── Lesson 8 ───
    "css-box-model": {
      title: "Box model",
      description: "Blok oʻlchamini padding, border, margin va box-sizing bilan boshqaring.",
      learningObjective: "Content, padding, border va margin ni tushuning hamda box-sizing: border-box nima uchun foydali ekanini biling.",
      instructions: `.box ga stil bering.
- Universal selektor (*) yordamida barcha elementlarga box-sizing: border-box bering.
- .box ga width (yoki max-width), padding, solid (yoki dashed/dotted) border va margin bering.`,
      checks: {
        "border-box": { label: "Barcha elementlar box-sizing: border-box dan foydalanadi", hint: "*, *::before, *::after { box-sizing: border-box; } yozing" },
        width: { label: ".box da width yoki max-width bor", hint: ".box { max-width: 320px; } yozing" },
        padding: { label: ".box da padding bor", hint: ".box { padding: 16px; } yozing" },
        border: { label: ".box da koʻrinadigan border bor", hint: ".box { border: 2px solid #334155; } yozing" },
        margin: { label: ".box da margin bor", hint: ".box { margin: 24px; } yozing" },
      },
    },
    "css-profile-card": {
      title: "Professional profil kartasi",
      description: "Puxta ishlangan dasturchi profil kartasi uchun HTML va CSS yozing.",
      learningObjective: "Padding, border-radius va box-shadow ni birlashtirib professional karta komponentini yarating.",
      instructions: `Profil kartasini noldan yarating.
HTML: alt matnli <img> rasm, <h2> ism, <p> lavozim va <a> havola (masalan, portfolioga) joylashgan <article class="card">.
CSS:
- .card: padding, yumaloq burchaklar (border-radius), box-shadow va max-width.
- Karta rasmi: uni yumaloq qiling (border-radius, masalan 50%).`,
      checks: {
        img: { label: "Kartada alt matnli rasm bor", hint: '.card ichiga <img src="me.jpg" alt="Portrait of …"> qoʻshing.' },
        name: { label: "Kartada <h2> ism bor", hint: ".card ichiga <h2>Your name</h2> qoʻshing." },
        role: { label: "Kartada <p> lavozim bor", hint: ".card ichiga <p>Frontend developer</p> qoʻshing." },
        link: { label: "Kartada havola bor", hint: '.card ichiga <a href="https://…">Portfolio</a> qoʻshing.' },
        padding: { label: ".card da padding bor", hint: ".card { padding: 1.5rem; } yozing" },
        radius: { label: ".card ning burchaklari yumaloq", hint: ".card { border-radius: 12px; } yozing" },
        shadow: { label: ".card da box-shadow bor", hint: ".card { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); } yozing" },
        "max-width": { label: ".card da max-width bor", hint: ".card { max-width: 320px; } yozing" },
        "round-img": { label: "Karta rasmi yumaloq", hint: ".card img { border-radius: 50%; } yozing" },
      },
    },

    // ─── Lesson 9 ───
    "css-display-basics": {
      title: "block, inline, inline-block va none",
      description: "display xususiyati bilan elementlarning oqimini oʻzgartiring.",
      learningObjective: "block, inline, inline-block va none qanday ishlashini biling.",
      instructions: `Sahifaga display bilan stil bering.
- Nav havolalarini inline-block qiling va ularga padding bering (inline elementlarda vertikal padding joylashuvga taʼsir qilmaydi).
- .badge ni inline-block (yoki inline-flex) qiling.
- .hidden ni display: none bilan yashiring.`,
      checks: {
        "inline-block": { label: "Nav havolalari inline-block", hint: "nav a { display: inline-block; } yozing" },
        "link-padding": { label: "Nav havolalarida padding bor", hint: "nav a { padding: 8px 12px; } yozing" },
        badge: { label: ".badge inline-block yoki inline-flex", hint: ".badge { display: inline-block; } yozing" },
        hidden: { label: ".hidden koʻrsatilmaydi", hint: ".hidden { display: none; } yozing" },
      },
    },
    "css-flex-navbar": {
      title: "Flexbox navigatsiya paneli",
      description: "Logotip va menyuni Flexbox bilan bir qatorga joylashtiring.",
      learningObjective: "display: flex, justify-content, align-items va gap dan foydalaning.",
      instructions: `Headerni navigatsiya paneliga aylantiring.
- .site-header: display flex, logotip chapda va menyu oʻngda (justify-content: space-between), vertikal markazda (align-items: center).
- Menyu roʻyxati (nav ul): display flex, markerlarsiz (list-style: none) va elementlar orasida boʻshliq (gap yoki elementlarga margin).`,
      checks: {
        "header-flex": { label: ".site-header display: flex dan foydalanadi", hint: ".site-header { display: flex; } yozing" },
        "space-between": { label: "Logotip va menyu ikki chetga surilgan", hint: ".site-header { justify-content: space-between; } yozing" },
        align: { label: "Elementlar vertikal markazlangan", hint: ".site-header { align-items: center; } yozing" },
        "menu-flex": { label: "Menyu roʻyxati flex qator", hint: "nav ul { display: flex; } yozing" },
        "no-bullets": { label: "Menyuda markerlar yoʻq", hint: "nav ul { list-style: none; } yozing" },
        spacing: { label: "Menyu elementlari orasida boʻshliq bor", hint: "nav ul { gap: 1rem; } yozing" },
      },
    },
    "css-flex-cards-row": {
      title: "Teng kartalar qatori",
      description: "Uchta kartani teng kenglikda yonma-yon joylashtiring.",
      learningObjective: "Flex elementlar orasida joyni flex-grow yoki flex qisqartmasi bilan taqsimlang.",
      instructions: `Uchta kartani bir qatorga joylashtiring.
- .cards: display flex va gap.
- Har bir .card qatordan teng ulush egallaydi (flex: 1 yoki flex-grow: 1).
- Har bir .card ga padding bering.`,
      checks: {
        flex: { label: ".cards display: flex dan foydalanadi", hint: ".cards { display: flex; } yozing" },
        gap: { label: ".cards da gap bor", hint: ".cards { gap: 1rem; } yozing" },
        grow: { label: "Har bir .card teng kengayadi", hint: ".card { flex: 1; } yozing" },
        padding: { label: "Har bir .card da padding bor", hint: ".card { padding: 1rem; } yozing" },
      },
    },

    // ─── Lesson 10 ───
    "css-flex-centering": {
      title: "Mukammal markazlash",
      description: "Dialog oynasini ekranning gorizontal va vertikal markaziga joylashtiring.",
      learningObjective: "Flexbox bilan kontentni ikkala oʻq boʻyicha markazlang.",
      instructions: `.dialog ni .screen ichida markazlang.
- .screen viewport balandligini toʻldiradi (vh da min-height, masalan 100vh).
- .screen — farzandini ikkala oʻq boʻyicha markazlaydigan flex konteyner (justify-content va align-items).`,
      checks: {
        height: { label: ".screen viewport balandligini toʻldiradi", hint: ".screen { min-height: 100vh; } yozing" },
        flex: { label: ".screen flex konteyner", hint: ".screen { display: flex; } yozing" },
        justify: { label: "Dialog gorizontal markazlangan", hint: ".screen { justify-content: center; } yozing" },
        align: { label: "Dialog vertikal markazlangan", hint: ".screen { align-items: center; } yozing" },
      },
    },
    "css-flex-wrap-gallery": {
      title: "Qatorga oʻtadigan fotogalereya",
      description: "Joy yetmay qolganda elementlari yangi qatorga oʻtadigan galereya.",
      learningObjective: "Elementlar cheksiz qisqarmasdan yangi qatorga oʻtishi uchun flex-wrap ni flex-basis bilan birga ishlating.",
      instructions: `Galereya elementlarini qatorga oʻtadigan qiling.
- .gallery: display flex, flex-wrap: wrap va gap.
- Joy qolmaganda yangi qatorga oʻtishi uchun har bir .photo ning asosiy oʻlchami bor: flex: 1 1 200px, flex-basis: 200px yoki width.`,
      checks: {
        flex: { label: ".gallery display: flex dan foydalanadi", hint: ".gallery { display: flex; } yozing" },
        wrap: { label: ".gallery elementlarini yangi qatorga oʻtkazadi", hint: ".gallery { flex-wrap: wrap; } yozing" },
        gap: { label: ".gallery da gap bor", hint: ".gallery { gap: 12px; } yozing" },
        basis: { label: "Har bir .photo ning asosiy oʻlchami bor", hint: ".photo { flex: 1 1 200px; } yozing" },
      },
    },
    "css-flex-sidebar-layout": {
      title: "Sidebar va kontent joylashuvi",
      description: "Qolgan joyni egallaydigan kontent yonida qatʼiy kenglikdagi sidebar.",
      learningObjective: "Qatʼiy va egiluvchan flex elementlarni birlashtiring va ularning tartibini order bilan oʻzgartiring.",
      instructions: `Ikki ustunli joylashuvni yarating.
- .layout: display flex va gap.
- .sidebar ning kengligi qatʼiy (width, flex-basis yoki flex: 0 0 240px).
- .content qolgan joyni egallaydi (flex: 1 yoki flex-grow: 1).
- HTML da sidebar birinchi turadi, lekin order yordamida uni oʻng tomonda koʻrsating.`,
      checks: {
        flex: { label: ".layout display: flex dan foydalanadi", hint: ".layout { display: flex; } yozing" },
        gap: { label: ".layout da gap bor", hint: ".layout { gap: 24px; } yozing" },
        "sidebar-width": { label: ".sidebar ning kengligi qatʼiy", hint: ".sidebar { flex: 0 0 240px; } yozing" },
        "content-grow": { label: ".content qolgan joyni egallaydi", hint: ".content { flex: 1; } yozing" },
        order: { label: "Sidebar order yordamida oʻngda koʻrsatiladi", hint: ".sidebar { order: 2; } yozing (yoki .content { order: -1; })" },
      },
    },

    // ─── Lesson 11 ───
    "figma-landing-hero": {
      title: "Dizayndan kodga: landing hero",
      description: "Tasvirlangan dizaynni semantik HTML va Flexbox joylashuviga aylantiring.",
      learningObjective: "CSS yozishdan oldin dizaynni oʻqing, uni bloklarga ajrating va ularni nomlang.",
      instructions: `Ushbu dizaynni yarating (desktop freym, kengligi 1200 px):

  ┌──────────────────────────────────────────────────────────┐
  │ [CodeArena]                     Learn   Practice   Login │  ← header
  ├──────────────────────────────────────────────────────────┤
  │  Become a frontend developer        ┌──────────────────┐ │
  │  Short paragraph under the title    │      image       │ │  ← .hero
  │  [ Start now ]  [ See courses ]     └──────────────────┘ │
  └──────────────────────────────────────────────────────────┘

HTML:
- Logotip havolasi (class="logo") va uchta havolali <nav> joylashgan <header>.
- Matn ustuni (h1, p va class="button" ga ega ikkita havola) hamda alt matnli <img> joylashgan <section class="hero">.
CSS:
- Header — flex qator (logotip chapda, nav oʻngda).
- .hero matn va rasmni yonma-yon joylashtiradi (Flexbox yoki Grid).`,
      checks: {
        logo: { label: "Headerda logo classiga ega logotip havolasi bor", hint: '<header><a class="logo" href="#">CodeArena</a>…</header>' },
        nav: { label: "Headerda uchta havolali <nav> bor", hint: "<header> ichiga uchta <a> havolali <nav> qoʻshing." },
        h1: { label: ".hero da <h1> sarlavha bor", hint: '<section class="hero"><h1>…</h1>' },
        p: { label: ".hero da paragraf bor", hint: "Sarlavha ostiga <p> qoʻshing." },
        buttons: { label: ".hero da button classiga ega ikkita havola bor", hint: '<a class="button" href="#">Start now</a> ni ikki marta qoʻshing.' },
        image: { label: ".hero da alt matnli rasm bor", hint: '.hero ga <img src="hero.png" alt="…"> qoʻshing.' },
        "header-flex": { label: "Header — flex qator", hint: "header { display: flex; justify-content: space-between; } yozing" },
        "hero-layout": { label: ".hero matn va rasmni yonma-yon joylashtiradi", hint: ".hero { display: flex; align-items: center; } yozing (yoki grid dan foydalaning)" },
      },
    },
    "figma-feature-grid": {
      title: "Dizayndan kodga: imkoniyatlar boʻlimi",
      description: "Maketdan uch ustunli imkoniyatlar (feature) boʻlimini qayta yarating.",
      learningObjective: "Dizayndagi takrorlanuvchi komponentlarni toping va ularni bir xil class nomlari bilan bir marta yarating.",
      instructions: `Ushbu boʻlimni yarating:

  ┌──────────────── max 1100 px, centered ────────────────┐
  │                 Why learn with us?                    │  ← h2
  │  ┌─────────┐      ┌─────────┐      ┌─────────┐        │
  │  │  icon   │      │  icon   │      │  icon   │        │
  │  │ Title   │      │ Title   │      │ Title   │        │  ← 3 × .feature
  │  │ Text    │      │ Text    │      │ Text    │        │
  │  └─────────┘      └─────────┘      └─────────┘        │
  └───────────────────────────────────────────────────────┘

HTML:
- <div class="container">, <h2> va .feature-list joylashgan <section class="features">.
- Har birida ikonka (alt ga ega <img>, inline <svg> yoki icon classiga ega element), <h3> va <p> boʻlgan uchta .feature elementi.
CSS:
- .container: max-width va gorizontal auto marginlar bilan markazlangan.
- .feature-list: Flexbox yoki Grid bilan uchta ustun va gap.`,
      checks: {
        section: { label: "<h2> ga ega section.features", hint: '<section class="features"><div class="container"><h2>…</h2>' },
        three: { label: ".feature-list ichida uchta .feature elementi", hint: '.feature-list ichiga uchta <article class="feature"> qoʻshing.' },
        icons: { label: "Har bir feature da ikonka bor", hint: '<img alt="…">, <svg> yoki <span class="icon"> dan foydalaning.' },
        titles: { label: "Har bir feature da <h3> bor", hint: "Har bir feature ga <h3> sarlavha qoʻshing." },
        texts: { label: "Har bir feature da paragraf bor", hint: "Har bir feature ga <p> qoʻshing." },
        "max-width": { label: ".container da max-width bor", hint: ".container { max-width: 1100px; } yozing" },
        centered: { label: ".container auto marginlar bilan markazlangan", hint: ".container { margin: 0 auto; } yozing" },
        columns: { label: ".feature-list feature larni ustunlarga joylashtiradi", hint: ".feature-list { display: grid; grid-template-columns: repeat(3, 1fr); } yozing (yoki flex)" },
        gap: { label: ".feature-list da gap bor", hint: ".feature-list { gap: 2rem; } yozing" },
      },
    },

    // ─── Lesson 14 ───
    "css-position-badge": {
      title: "Bildirishnoma belgisi (badge)",
      description: "Badge ni absolute joylashtirish bilan avatar burchagiga mahkamlang.",
      learningObjective: "Elementni eng yaqin joylashtirilgan (positioned) ajdodiga nisbatan joylashtiring.",
      instructions: `.badge ni .avatar ning yuqori oʻng burchagiga joylashtiring.
- .avatar joylashtirish konteksti boʻladi: position: relative.
- .badge oqimdan chiqariladi: position: absolute.
- Uni top/right (yoki inset) siljishlari bilan burchakka suring.
- Badge ni yumaloq qiling (border-radius).`,
      checks: {
        relative: { label: ".avatar position: relative", hint: ".avatar { position: relative; } yozing" },
        absolute: { label: ".badge position: absolute", hint: ".badge { position: absolute; } yozing" },
        offsets: { label: ".badge top/right (yoki inset) bilan surilgan", hint: ".badge { top: -6px; right: -6px; } yozing" },
        round: { label: ".badge yumaloq", hint: ".badge { border-radius: 999px; } yozing" },
      },
    },
    "css-sticky-header": {
      title: "Yopishqoq (sticky) header",
      description: "Sahifa aylantirilganda header koʻrinib tursin.",
      learningObjective: "position: sticky ni siljish, fon va z-index bilan birga ishlating.",
      instructions: `Preview ni aylantirganingizda header yuqoriga yopishib qolsin.
- header: position: sticky va top: 0.
- Kontent orqadan koʻrinmasligi uchun unga fon rangi bering.
- Kontentdan yuqorida turishi uchun unga z-index bering.`,
      checks: {
        sticky: { label: "header position: sticky", hint: "header { position: sticky; } yozing" },
        top: { label: "header top: 0 da yopishadi", hint: "header { top: 0; } yozing" },
        background: { label: "header da fon rangi bor", hint: "header { background: white; } yozing" },
        "z-index": { label: "header da musbat z-index bor", hint: "header { z-index: 10; } yozing" },
      },
    },
    "css-modal-overlay": {
      title: "Modal overlay va qatlamlar",
      description: "Sahifani yarim shaffof overlay bilan qoplang va ustiga modalni markazlab joylang.",
      learningObjective: "Qatlamlar yaratish uchun position: fixed, inset va z-index ni birlashtiring.",
      instructions: `Modalga stil bering.
- .overlay butun viewportni qoplaydi: position: fixed va inset: 0 (yoki top/right/bottom/left: 0).
- .overlay da yarim shaffof fon bor (rgba(), hsla() yoki 8 xonali hex rang).
- .overlay sahifadan yuqorida turadi: z-index.
- .overlay .modal ni Flexbox bilan markazlaydi (display: flex, justify-content va align-items: center).`,
      checks: {
        fixed: { label: ".overlay position: fixed", hint: ".overlay { position: fixed; } yozing" },
        cover: { label: ".overlay viewportni qoplaydi", hint: ".overlay { inset: 0; } yozing" },
        translucent: { label: ".overlay da yarim shaffof fon bor", hint: ".overlay { background: rgba(15, 23, 42, 0.6); } yozing" },
        "z-index": { label: ".overlay da musbat z-index bor", hint: ".overlay { z-index: 100; } yozing" },
        center: { label: ".overlay modalni Flexbox bilan markazlaydi", hint: ".overlay { display: flex; align-items: center; justify-content: center; } yozing" },
      },
    },

    // ─── Lesson 15 ───
    "css-link-states": {
      title: "Havola va tugma holatlari",
      description: "Interaktiv elementlarga aniq hover va klaviatura focus stillarini bering.",
      learningObjective: ":hover va :focus-visible holatlariga stil bering va klaviatura focusini koʻrinadigan holda saqlang.",
      instructions: `Interaktiv holatlarga stil bering.
- Havolalar :hover da rangini oʻzgartiradi.
- .button :hover da fonini oʻzgartiradi.
- .button klaviatura bilan focus qilinganda aniq outline koʻrsatadi (:focus-visible yoki :focus).`,
      checks: {
        "link-hover": { label: "Havolalar :hover da rangini oʻzgartiradi", hint: "a:hover { color: #1e40af; } yozing" },
        "button-hover": { label: ".button :hover da fonini oʻzgartiradi", hint: ".button:hover { background: #1d4ed8; } yozing" },
        "button-focus": { label: ".button da klaviatura focusi uchun koʻrinadigan outline bor", hint: ".button:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; } yozing" },
      },
    },
    "css-structural-pseudo": {
      title: "Strukturaviy psevdo-klasslar bilan zebra roʻyxat",
      description: "Roʻyxat elementlariga qoʻshimcha classlarsiz, ularning oʻrniga qarab stil bering.",
      learningObjective: ":nth-child, :first-child va :last-child dan foydalaning.",
      instructions: `HTML ga class qoʻshmasdan reyting jadvaliga (leaderboard) stil bering.
- Har ikkinchi qator fon oladi: li:nth-child(odd) yoki li:nth-child(even) (2n / 2n+1 ham ishlaydi).
- Birinchi qator qalin: li:first-child.
- Oxirgi qatorda pastki border yoʻq: li:last-child.`,
      checks: {
        zebra: { label: "Navbatma-navbat qatorlar :nth-child bilan fon oladi", hint: ".leaderboard li:nth-child(even) { background: #f1f5f9; } yozing" },
        first: { label: "Birinchi qator :first-child bilan qalin", hint: ".leaderboard li:first-child { font-weight: 700; } yozing" },
        last: { label: "Oxirgi qatorda :last-child bilan pastki border yoʻq", hint: ".leaderboard li:last-child { border-bottom: none; } yozing" },
      },
    },
    "css-before-after": {
      title: "::before va ::after bilan bezaklar",
      description: "HTML ni oʻzgartirmasdan generatsiya qilinadigan kontent qoʻshing.",
      learningObjective: "::before va ::after hamda content xususiyati bilan bezak kontentini yarating.",
      instructions: `Faqat CSS bilan bezaklar qoʻshing.
- Har bir .quote oldiga ::before bilan katta ochuvchi qoʻshtirnoq qoʻying (content: "“").
- Oʻsha ::before ga stil bering (color yoki font-size).
- Har bir .required label dan keyin ::after bilan qizil yulduzcha qoʻshing (content: "*").`,
      checks: {
        "quote-before": { label: ".quote da ::before content bor", hint: '.quote::before { content: "“"; } yozing' },
        "quote-style": { label: "::before ga stil berilgan (color yoki font-size)", hint: ".quote::before { font-size: 2rem; color: #2563eb; } yozing" },
        "required-after": { label: ".required da ::after content bor", hint: '.required::after { content: "*"; color: #dc2626; } yozing' },
      },
    },

    // ─── Lesson 16 ───
    "css-grid-gallery": {
      title: "Grid galereya",
      description: "Plitkalarni CSS Grid bilan qator va ustunlarga joylashtiring.",
      learningObjective: "Ustunlarni grid-template-columns, fr birliklari va repeat() bilan belgilang.",
      instructions: `.grid ni uch ustunli gridga aylantiring.
- .grid: display: grid.
- Ustunlarni grid-template-columns bilan fr birliklari yoki repeat() yordamida belgilang (masalan repeat(3, 1fr)).
- Plitkalar orasiga gap qoʻshing.`,
      checks: {
        grid: { label: ".grid display: grid dan foydalanadi", hint: ".grid { display: grid; } yozing" },
        columns: { label: "Ustunlar fr birliklari yoki repeat() dan foydalanadi", hint: ".grid { grid-template-columns: repeat(3, 1fr); } yozing" },
        gap: { label: ".grid da gap bor", hint: ".grid { gap: 1rem; } yozing" },
      },
    },
    "css-grid-areas": {
      title: "Grid hududlari bilan sahifa joylashuvi",
      description: "Sahifa hududlarini nomlang va ularni grid-template-areas bilan joylashtiring.",
      learningObjective: "Butun sahifa joylashuvini grid-template-areas va grid-area bilan tavsiflang.",
      instructions: `Sahifani nomlangan hududlar bilan joylashtiring.
- .page: display: grid va header, sidebar, main hamda footer hududlariga ega grid-template-areas.
- header, aside, main va footer ning har biriga grid-area bering.
- Ustun oʻlchamlarini belgilang (grid-template-columns), masalan 220px 1fr.`,
      checks: {
        grid: { label: ".page display: grid dan foydalanadi", hint: ".page { display: grid; } yozing" },
        areas: { label: ".page grid-template-areas ni belgilaydi", hint: '.page { grid-template-areas: "header header" "sidebar main" "footer footer"; } yozing' },
        columns: { label: ".page ustun oʻlchamlarini belgilaydi", hint: ".page { grid-template-columns: 220px 1fr; } yozing" },
        "header-area": { label: "header da grid-area bor", hint: "header { grid-area: header; } yozing" },
        "aside-area": { label: "aside da grid-area bor", hint: "aside { grid-area: sidebar; } yozing" },
        "main-area": { label: "main da grid-area bor", hint: "main { grid-area: main; } yozing" },
        "footer-area": { label: "footer da grid-area bor", hint: "footer { grid-area: footer; } yozing" },
      },
    },
    "css-grid-flex-dashboard": {
      title: "Dashboard: tashqarida Grid, ichkarida Flexbox",
      description: "Kartalari kontentini Flexbox bilan tekislaydigan moslashuvchan kartalar gridi.",
      learningObjective: "Sahifa tuzilmasi uchun Grid, komponentlarning ichki qismi uchun Flexbox tanlang.",
      instructions: `Dashboard joylashuvini yarating.
- .dashboard: moslashuvchan ustunli display: grid: repeat(auto-fit, minmax(220px, 1fr)) (auto-fill ham ishlaydi) va gap.
- .card--wide ikki ustunni egallaydi (grid-column: span 2).
- Har bir .card — flex ustun (display: flex; flex-direction: column).
- .card__action oʻz kartasining pastki qismiga suriladi (margin-top: auto).`,
      checks: {
        grid: { label: ".dashboard display: grid dan foydalanadi", hint: ".dashboard { display: grid; } yozing" },
        "auto-fit": { label: "Ustunlar repeat(auto-fit|auto-fill, minmax(…)) bilan moslashadi", hint: "grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); yozing" },
        gap: { label: ".dashboard da gap bor", hint: ".dashboard { gap: 1rem; } yozing" },
        span: { label: ".card--wide ikki ustunni egallaydi", hint: ".card--wide { grid-column: span 2; } yozing" },
        "card-flex": { label: "Kartalar flex ustunlar", hint: ".card { display: flex; flex-direction: column; } yozing" },
        "card-display": { label: "Kartalar display: flex dan foydalanadi", hint: ".card { display: flex; } yozing" },
        push: { label: ".card__action pastga surilgan", hint: ".card__action { margin-top: auto; } yozing" },
      },
    },

    // ─── Lesson 17 ───
    "css-responsive-basics": {
      title: "Moslashuvchan dizayn asoslari",
      description: "Sahifani har qanday ekran oʻlchamiga tayyorlang.",
      learningObjective: "Viewport meta tegi, moslashuvchan rasmlar, moslashuvchan konteyner va birinchi media query dan foydalaning.",
      instructions: `Maqola sahifasini moslashuvchan (responsive) qiling.
- Viewport meta tegini qoʻshing: <meta name="viewport" content="width=device-width, initial-scale=1">.
- Rasmlar hech qachon chegaradan chiqmaydi: img { max-width: 100%; } (height: auto proporsiyalarni saqlaydi).
- .container da max-width va moslashuvchan kenglik bor.
- Viewport kengligi boʻyicha (max-width yoki min-width) biror narsani oʻzgartiradigan media query qoʻshing, masalan h1 ning font-size qiymatini yoki konteyner padding ini.
Tekshirish uchun preview oʻlchamini kenglik tugmalari bilan oʻzgartiring.`,
      checks: {
        viewport: { label: "Sahifada viewport meta tegi bor", hint: '<head> ichiga <meta name="viewport" content="width=device-width, initial-scale=1"> qoʻshing.' },
        "fluid-img": { label: "Rasmlarda max-width: 100% bor", hint: "img { max-width: 100%; height: auto; } yozing" },
        container: { label: ".container da max-width bor", hint: ".container { max-width: 960px; margin: 0 auto; } yozing" },
        media: { label: "Viewport kengligi boʻyicha media query joylashuv yoki matnni oʻzgartiradi", hint: "@media (max-width: 600px) { h1 { font-size: 1.75rem; } } yozing" },
      },
    },
    "css-responsive-cards": {
      title: "Ekranga moslashadigan kartalar",
      description: "Telefonlarda kartalarni ustma-ust, keng ekranlarda yonma-yon koʻrsating.",
      learningObjective: "Breakpointda joylashuvni media query bilan oʻzgartiring (mobile-first yoki desktop-first).",
      instructions: `Kartalarni moslashuvchan qiling. Ikkala yondashuv ham toʻgʻri:
- Mobile-first: standart holatda bitta ustun, soʻng @media (min-width: …) ichida koʻproq ustunlar.
- Desktop-first: standart holatda bir nechta ustun, soʻng @media (max-width: …) ichida bitta ustun.
Grid (grid-template-columns) yoki Flexbox (flex-direction / flex-basis) dan foydalaning. .cards joylashuvi kenglik boʻyicha media query ichida oʻzgarishi shart.`,
      checks: {
        layout: { label: ".cards grid yoki flex konteyner", hint: ".cards { display: grid; gap: 1rem; } yozing" },
        gap: { label: ".cards da gap bor", hint: ".cards { gap: 1rem; } yozing" },
        breakpoint: { label: "Kartalar joylashuvi kenglik boʻyicha media query ichida oʻzgaradi", hint: "@media (min-width: 700px) { .cards { grid-template-columns: repeat(3, 1fr); } } yozing" },
      },
    },

    // ─── Lesson 18 ───
    "css-navbar-stack": {
      title: "Telefonlarda ustma-ust turadigan navbar",
      description: "Kichik ekranlarda vertikal menyuga aylanadigan gorizontal navbar.",
      learningObjective: "Breakpointda flex joylashuvning yoʻnalishini oʻzgartiring.",
      instructions: `Navbarga stil bering:
- .site-header va menyu (nav ul) keng ekranlarda flex qatorlar.
- Tor ekranlarda menyu elementlari vertikal ustma-ust turadi: @media (max-width: …) ichida nav ul ga (yoki .site-header ga) flex-direction: column bering.
(Mobile-first ham ishlaydi: standart holatda column, @media (min-width: …) ichida row.)`,
      checks: {
        "header-flex": { label: ".site-header flex konteyner", hint: ".site-header { display: flex; } yozing" },
        "menu-flex": { label: "Menyu (nav ul) flex konteyner", hint: "nav ul { display: flex; gap: 1rem; } yozing" },
        stack: { label: "Tor ekranlarda menyu vertikal ustma-ust turadi", hint: "@media (max-width: 640px) { nav ul { flex-direction: column; } } yozing" },
      },
    },
    "css-navbar-toggle": {
      title: "Faqat CSS bilan mobil menyu tugmasi",
      description: "JavaScriptsiz ochiladigan va yopiladigan hamburger menyu.",
      learningObjective: "Komponentni ochib-yopish uchun checkbox, uning labeli, :checked va sibling kombinatorini birlashtiring.",
      instructions: `Telefonlarda tugma bilan ochiladigan menyu yarating.
HTML (allaqachon boshlangan): checkbox <input type="checkbox" id="menu-toggle">, <label for="menu-toggle"> tugmasi va <nav class="menu">.
CSS:
- Checkboxni vizual yashiring (position: absolute bilan opacity: 0 yoki shunga oʻxshash), label esa tugma boʻlib qolsin.
- .menu standart holatda yashirin (display: none).
- Checkbox belgilanganda menyuni koʻrsating: #menu-toggle:checked ~ .menu { display: block; } (yoki flex).
- Keng ekranlarda (@media (min-width: …)) .menu ni doim koʻrsating va labelni yashiring.`,
      checks: {
        checkbox: { label: "menu-toggle id siga ega checkbox saqlangan", hint: '<input type="checkbox" id="menu-toggle"> ni saqlab qoling.' },
        label: { label: "menu-toggle uchun label tugma vazifasini bajaradi", hint: '<label for="menu-toggle">Menu</label> ni saqlab qoling.' },
        "hide-checkbox": { label: "Checkbox vizual yashirilgan", hint: "#menu-toggle { position: absolute; opacity: 0; } yozing" },
        "menu-hidden": { label: ".menu standart holatda yashirin", hint: ".menu { display: none; } yozing" },
        "menu-open": { label: "#menu-toggle:checked ~ .menu menyuni koʻrsatadi", hint: "#menu-toggle:checked ~ .menu { display: block; } yozing" },
        "desktop-menu": { label: "Keng ekranlarda .menu doim koʻrinadi", hint: "@media (min-width: 768px) { .menu { display: flex; } } yozing" },
        "desktop-label": { label: "Keng ekranlarda menyu tugmasi yashirin", hint: "@media (min-width: 768px) { .menu-button { display: none; } } yozing" },
      },
    },

    // ─── Lesson 19 ───
    "css-form-states": {
      title: "Psevdo-klasslar bilan forma holatlari",
      description: "Forma maydonlariga focus, toʻgʻrilik, placeholder va oʻchirilgan tugmalar uchun vizual javob bering.",
      learningObjective: ":focus-within, :invalid/:valid, ::placeholder va :disabled dan foydalaning.",
      instructions: `Roʻyxatdan oʻtish formasiga stil bering (HTML ni oʻzgartirmang).
- .field:focus-within tahrirlanayotgan maydon labelini ajratib koʻrsatadi (color).
- input:invalid (yoki :user-invalid) qizil border rangini oladi; input:valid — yashil.
- Placeholderlar xira rangda: input::placeholder.
- Oʻchirilgan (disabled) tugma ishlamaydigandek koʻrinadi: opacity yoki cursor: not-allowed bilan button:disabled.`,
      checks: {
        "focus-within": { label: ".field:focus-within label rangini oʻzgartiradi", hint: ".field:focus-within label { color: #2563eb; } yozing" },
        invalid: { label: "Notoʻgʻri inputlar border rangini oladi", hint: "input:invalid { border-color: #dc2626; } yozing" },
        valid: { label: "Toʻgʻri inputlar border rangini oladi", hint: "input:valid { border-color: #16a34a; } yozing" },
        placeholder: { label: "Placeholderlarga ::placeholder bilan stil berilgan", hint: "input::placeholder { color: #94a3b8; } yozing" },
        disabled: { label: "Oʻchirilgan tugmalar ishlamaydigandek koʻrinadi", hint: "button:disabled { opacity: 0.5; cursor: not-allowed; } yozing" },
      },
    },
    "css-counters": {
      title: "CSS hisoblagichlari bilan raqamlangan qadamlar",
      description: "Qadamlar roʻyxatini oʻzingiz stil bergan hisoblagichlar bilan raqamlang.",
      learningObjective: "counter-reset, counter-increment va ::before ichida counter() dan foydalaning.",
      instructions: `Standart roʻyxat raqamlarini stil berilgan "Step 1", "Step 2"… bilan almashtiring.
- .steps ning standart markerlarini olib tashlang (list-style: none).
- .steps da hisoblagichni nolga qaytaring (counter-reset: step).
- Uni har bir .steps li da oshiring (counter-increment: step).
- Uni .steps li::before { content: "Step " counter(step); } bilan koʻrsating.`,
      checks: {
        "no-markers": { label: ".steps da standart markerlar yoʻq", hint: ".steps { list-style: none; } yozing" },
        reset: { label: ".steps hisoblagichni nolga qaytaradi", hint: ".steps { counter-reset: step; } yozing" },
        increment: { label: "Har bir element hisoblagichni oshiradi", hint: ".steps li { counter-increment: step; } yozing" },
        content: { label: "li::before hisoblagichni counter() bilan koʻrsatadi", hint: '.steps li::before { content: "Step " counter(step) ": "; } yozing' },
      },
    },
    "css-tooltip": {
      title: "Sof CSS tooltip",
      description: "Hover va focus da data atributidan olingan tooltipni koʻrsating.",
      learningObjective: "Generatsiya qilinadigan kontentda attr() dan foydalaning va uni :hover/:focus-visible da koʻrsating.",
      instructions: `data-tooltip atributiga ega elementlar uchun tooltiplar yarating.
- [data-tooltip] joylashtirish konteksti (position: relative).
- [data-tooltip]::after matnni koʻrsatadi: content: attr(data-tooltip); va absolute joylashtirilgan.
- Tooltip standart holatda yashirin (opacity: 0 yoki visibility: hidden) …
- … va hover da koʻrinadi: [data-tooltip]:hover::after (klaviatura foydalanuvchilari uchun :focus-visible ni ham qoʻshing).`,
      checks: {
        relative: { label: "[data-tooltip] position: relative", hint: "[data-tooltip] { position: relative; } yozing" },
        attr: { label: "::after attr(data-tooltip) ni koʻrsatadi", hint: "[data-tooltip]::after { content: attr(data-tooltip); } yozing" },
        absolute: { label: "Tooltip absolute joylashtirilgan", hint: "[data-tooltip]::after { position: absolute; bottom: 100%; } yozing" },
        hidden: { label: "Tooltip standart holatda yashirin", hint: "[data-tooltip]::after { opacity: 0; } yozing" },
        shown: { label: "Tooltip :hover da paydo boʻladi", hint: "[data-tooltip]:hover::after { opacity: 1; } yozing" },
      },
    },

    // ─── Lesson 20 ───
    "css-hover-transition": {
      title: "Hover da koʻtariladigan karta",
      description: "Hover qilinganda karta silliq koʻtarilsin.",
      learningObjective: "Holat oʻzgarishlarini transition va transform bilan animatsiya qiling.",
      instructions: `.card sichqonchaga javob beradigan qiling.
- .card da transition bor (masalan transition: transform 200ms ease, box-shadow 200ms ease).
- .card:hover da uni transform bilan suring yoki kattalashtiring (translateY(-4px) yoki scale(1.03)).
- .card:hover da unga kuchliroq box-shadow bering.`,
      checks: {
        transition: { label: ".card da transition bor", hint: ".card { transition: transform 200ms ease, box-shadow 200ms ease; } yozing" },
        transform: { label: ".card:hover kartani suradi yoki kattalashtiradi", hint: ".card:hover { transform: translateY(-4px); } yozing" },
        shadow: { label: ".card:hover da kuchliroq box-shadow bor", hint: ".card:hover { box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2); } yozing" },
      },
    },
    "css-keyframes-spinner": {
      title: "Yuklanish spinneri",
      description: "@keyframes bilan cheksiz aylanadigan yuklanish spinnerini yarating.",
      learningObjective: "@keyframes ni belgilang va uni animation xususiyati bilan ishga tushiring.",
      instructions: `.spinner ni aylanadigan yuklagichga aylantiring.
- Uni doira qiling: teng width va height, border-radius: 50% va bir tomoni rangli border (masalan border-top-color).
- @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } ni belgilang (istalgan nom ishlaydi).
- Uni cheksiz ishga tushiring: animation: spin 1s linear infinite.`,
      checks: {
        circle: { label: ".spinner doira shaklida", hint: ".spinner { border-radius: 50%; } yozing" },
        border: { label: ".spinner da border bor", hint: ".spinner { border: 4px solid #e2e8f0; border-top-color: #2563eb; } yozing" },
        keyframes: { label: "@keyframes animatsiyasi belgilangan va ishlatilgan", hint: "@keyframes spin { … } ni belgilang va uni animation: spin 1s linear infinite; bilan ishlating" },
        infinite: { label: "Animatsiya cheksiz takrorlanadi", hint: ".spinner { animation: spin 1s linear infinite; } yozing" },
      },
    },
    "css-reduced-motion": {
      title: "Kamaytirilgan harakatni hurmat qiladigan animatsiya",
      description: "Bildirishnoma nuqtasini animatsiya qiling va kamroq harakat soʻragan foydalanuvchilar uchun animatsiyani oʻchiring.",
      learningObjective: "Animatsiyalarni qulay (accessible) qilish uchun prefers-reduced-motion dan foydalaning.",
      instructions: `.pulse nuqtasini animatsiya qiling va uni qulay qiling.
- Kamida ikki qadamli @keyframes animatsiyasini belgilang (masalan kattalashish va xiralashish) va uni .pulse da animation bilan ishga tushiring.
- @media (prefers-reduced-motion: reduce) ichida uni .pulse uchun oʻchiring (animation: none).`,
      checks: {
        keyframes: { label: "@keyframes animatsiyasi belgilangan va ishlatilgan", hint: "@keyframes pulse { from { … } to { … } } ni belgilang va uni .pulse da ishga tushiring." },
        animated: { label: ".pulse animatsiyani ishga tushiradi", hint: ".pulse { animation: pulse 1.2s ease-in-out infinite; } yozing" },
        reduced: { label: "prefers-reduced-motion: reduce animatsiyani oʻchiradi", hint: "@media (prefers-reduced-motion: reduce) { .pulse { animation: none; } } yozing" },
      },
    },

    // ─── Lesson 21 ───
    "css-bem-card": {
      title: "Kartani BEM ga oʻtkazing",
      description: "Tartibsiz komponentni Block__Element--Modifier classlari va tekis selektorlar bilan qayta nomlang.",
      learningObjective: "Komponentlarni BEM boʻyicha nomlang va ularga id va chuqur ichma-ich selektorlar oʻrniga bitta classli selektorlar bilan stil bering.",
      instructions: `Karta ishlaydi, lekin nomlanishi tartibsiz (camelCase, id, chuqur selektorlar). HTML va CSS ni refaktor qiling:
- Har bir class BEM ga amal qiladi: block (card), elementlar (card__image, card__title, card__text, card__button) va modifier (card--featured). Kichik harfli soʻzlar bitta defis bilan bogʻlanadi.
- Ajratilgan (featured) karta id="featured" oʻrniga card--featured modifier classini oladi.
- CSS da id selektorlari yoʻq.
- .card--featured ga boshqacha stil bering (masalan border-color yoki background).`,
      checks: {
        "bem-names": { label: "Har bir class nomi BEM ga amal qiladi (block__element--modifier, kichik harflarda)", hint: "cardTitle kabi classlarni card__title ga qayta nomlang." },
        elements: { label: "Kartalar card__image, card__title, card__text va card__button dan foydalanadi", hint: 'Har bir .card ichida class="card__title" va boshqa element classlaridan foydalaning.' },
        modifier: { label: "Ajratilgan karta card--featured modifieridan foydalanadi", hint: 'Ajratilgan kartaga class="card card--featured" yozing.' },
        "no-id": { label: 'Ajratilgan karta endi id="featured" dan foydalanmaydi', hint: 'HTML dan id="featured" ni olib tashlang.' },
        "no-id-selectors": { label: "CSS da id selektorlari ishlatilmagan", hint: "#featured ni .card--featured bilan almashtiring." },
        "featured-style": { label: ".card--featured ga stil berilgan", hint: ".card--featured { border-color: #f59e0b; } yozing" },
      },
    },
    "css-design-tokens": {
      title: "Custom properties bilan dizayn tokenlari",
      description: "Sahifaga CSS custom properties va dark modifier yordamida mavzu (theme) bering.",
      learningObjective: "Ranglar va boʻshliqlarni custom properties yordamida bir joyda saqlang va ularni qayta belgilab mavzularni almashtiring.",
      instructions: `Qattiq yozilgan qiymatlarni dizayn tokenlariga aylantiring.
- :root da kamida toʻrtta custom property belgilang (masalan --color-bg, --color-text, --color-accent, --space-md).
- Ularni kamida toʻrtta deklaratsiyada var() bilan ishlating (body, .button…).
- Rang tokenlarining bir qismini qayta belgilaydigan .theme--dark modifier classini qoʻshing va uni HTML dagi ikkinchi <section> ga qoʻying.`,
      checks: {
        "root-tokens": { label: "Custom properties :root da belgilangan", hint: ":root { --color-bg: #ffffff; … } yozing" },
        "tokens-used": { label: "Kamida toʻrtta token, kamida toʻrtta deklaratsiyada var() bilan ishlatilgan", hint: ".theme { background: var(--color-bg); color: var(--color-text); } va hokazo yozing." },
        "dark-modifier": { label: ".theme--dark tokenlarni qayta belgilaydi", hint: ".theme--dark { --color-bg: #0f172a; --color-text: #f8fafc; } yozing" },
        "dark-used": { label: "Ikkinchi section theme--dark dan foydalanadi", hint: '<section class="theme theme--dark"> yozing.' },
      },
    },
    "css-button-component": {
      title: "Qayta ishlatiladigan tugma komponenti",
      description: "Bir martalik stillar oʻrniga variantlarga ega bitta tugma blokini yarating.",
      learningObjective: "Asosiy class, modifierlar va holatlarga ega qayta ishlatiladigan komponent loyihalang.",
      instructions: `Uch marta ishlatiladigan tugma komponentini yarating.
- HTML: har birida class="button" va modifier boʻlgan uchta havola yoki tugma: button--primary, button--secondary va button--danger (har biridan bittadan).
- CSS: .button umumiy stillarni saqlaydi (padding va border-radius).
- Har bir modifier faqat farq qiladigan narsani oʻzgartiradi (masalan background yoki border rangi).
- .button da :hover holati bor.
- Selektorlarni tekis saqlang: a.button kabi elementga bogʻlangan selektorlar boʻlmasin.
- Barcha class nomlari BEM ga amal qiladi.`,
      checks: {
        three: { label: "Uchta element .button classidan foydalanadi", hint: 'class="button button--primary" va hokazo yozing.' },
        primary: { label: "Tugmalardan biri button--primary dan foydalanadi", hint: 'class="button button--primary" qoʻshing.' },
        secondary: { label: "Tugmalardan biri button--secondary dan foydalanadi", hint: 'class="button button--secondary" qoʻshing.' },
        danger: { label: "Tugmalardan biri button--danger dan foydalanadi", hint: 'class="button button--danger" qoʻshing.' },
        base: { label: ".button da umumiy padding bor", hint: ".button { padding: 0.5rem 1rem; } yozing" },
        radius: { label: ".button da border-radius bor", hint: ".button { border-radius: 8px; } yozing" },
        variants: { label: "Modifierlar background yoki border rangini oʻzgartiradi", hint: ".button--primary { background: #2563eb; } yozing" },
        hover: { label: ".button da :hover holati bor", hint: ".button:hover { filter: brightness(1.1); } yozing" },
        flat: { label: "a.button kabi elementga bogʻlangan selektorlar yoʻq", hint: ".button yozing, a.button yoki button.button emas." },
        bem: { label: "Barcha class nomlari BEM ga amal qiladi", hint: "Kichik harfli block__element--modifier nomlaridan foydalaning." },
      },
    },
  },
};
