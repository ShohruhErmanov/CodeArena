import { PRACTICE_BACKEND_RU } from "../backend/index.js";
import { PRACTICE_EXPRESS_RU } from "../express/index.js";
import { PRACTICE_JS_RU } from "./js-ru.js";
import { PRACTICE_REACT_RU } from "./react-ru.js";
import type { PracticeTranslation } from "./types.js";

const GIT_NOTE_RU =
  "Для практики Git нужен терминал или песочница с репозиторием, которых в CodeArena пока нет. " +
  "До их появления в этом уроке нет заданий; задания по HTML/CSS не заменяют команды Git.";

export const PRACTICE_RU: PracticeTranslation = {
  lessons: {
    ...PRACTICE_JS_RU.lessons,
    ...PRACTICE_REACT_RU.lessons,
    ...PRACTICE_BACKEND_RU.lessons,
    ...PRACTICE_EXPRESS_RU.lessons,
    1: { title: "Введение во фронтенд-разработку", summary: "Из чего состоит веб-страница: HTML-документ, браузер и ваши первые теги." },
    2: { title: "Структура HTML и контентные страницы", summary: "Заголовки, абзацы, цитаты и списки, которые делают страницу удобной для чтения." },
    3: { title: "Ссылки, изображения и медиаэлементы", summary: "Связывайте страницы ссылками и добавляйте изображения, видео и аудио с доступными альтернативами." },
    4: { title: "Семантический HTML и многостраничные сайты", summary: "Элементы-ориентиры, описывающие страницу, и навигация, связывающая несколько страниц." },
    5: { title: "Таблицы, формы и карты", summary: "Табличные данные, доступные формы и встроенная карта на странице контактов." },
    6: { title: "Основы CSS и селекторы", summary: "Подключение таблицы стилей, написание правил и выбор элементов селекторами по тегу, классу, id и комбинаторами." },
    7: { title: "Цвета, фоны и единицы измерения CSS", summary: "Форматы цвета, градиенты и фоновые изображения, а также когда использовать px, rem, % и единицы вьюпорта." },
    8: { title: "Блочная модель и профессиональные карточки", summary: "Содержимое, padding, border и margin, box-sizing и аккуратные компоненты-карточки." },
    9: { title: "Display и Flexbox", summary: "Block, inline и inline-block, а затем одномерные раскладки на Flexbox." },
    10: { title: "Продвинутая практика Flexbox", summary: "Центрирование, перенос и раскладки с боковой панелью с помощью flex-grow, flex-basis, order и gap." },
    11: { title: "Перевод макетов Figma в HTML-структуру", summary: "Чтение макета, именование его частей и превращение его в чистый HTML с планом раскладки." },
    12: { title: "Git и история проекта", summary: "Запись истории проекта с помощью Git.", note: GIT_NOTE_RU },
    13: {
      title: null,
      summary: "Заглушка: название и содержание урока 13 пока не предоставлены.",
      note: "Урок 13 зарезервирован. Его название и содержание не были предоставлены, поэтому задания для него не придумывались. Добавьте их в prisma/seed-data/practice, когда автор учебной программы их передаст.",
    },
    14: { title: "Позиционирование в CSS и слои", summary: "Позиционирование relative, absolute, fixed и sticky, а также наложение слоёв с помощью z-index." },
    15: { title: "Псевдоклассы и псевдоэлементы", summary: "Состояния взаимодействия, структурные псевдоклассы и генерируемый контент с ::before и ::after." },
    16: { title: "Сочетание Flexbox и Grid", summary: "Двумерные раскладки на CSS Grid и Flexbox внутри grid-элементов." },
    17: { title: "Адаптивный дизайн", summary: "Вьюпорт, резиновые медиа и медиазапросы для раскладок, которые работают на любом экране." },
    18: { title: "Адаптивная навигационная панель и компоненты", summary: "Навигационные панели и компоненты, которые адаптируются от телефона до десктопа." },
    19: {
      title: "Псевдоклассы и псевдоэлементы: продвинутая практика",
      summary: "Псевдоклассы состояний формы, CSS-счётчики и всплывающие подсказки на основе атрибутов (за пределами основ урока 15).",
    },
    20: { title: "Transform, Transition и Animation", summary: "Плавная смена состояний с помощью переходов, анимации на ключевых кадрах и учёт настройки уменьшения движения." },
    21: { title: "Архитектура CSS и BEM", summary: "Именование блоков, элементов и модификаторов, дизайн-токены на пользовательских свойствах и переиспользуемые компоненты." },
    22: { title: "Git и история проекта (часть 2)", summary: "Ветки, слияния и чистая история проекта.", note: GIT_NOTE_RU },
    23: {
      title: "GitHub и GitHub Pages",
      summary: "Публикация репозитория на GitHub и сайта на GitHub Pages.",
      note: "Для публикации нужны настоящие аккаунт и репозиторий на GitHub, а сервер CodeArena никогда не загружает присланные ссылки, поэтому опубликованный сайт здесь проверить нельзя. Заданий не будет, пока не появится безопасный способ проверки.",
    },
  },
  challenges: {
    ...PRACTICE_JS_RU.challenges,
    ...PRACTICE_REACT_RU.challenges,
    ...PRACTICE_BACKEND_RU.challenges,
    ...PRACTICE_EXPRESS_RU.challenges,
    // ─── Lesson 1 ───
    "html-first-document": {
      title: "Ваш первый HTML-документ",
      description: "Напишите полный корректный HTML-документ в пустом редакторе.",
      learningObjective: "Знать части, которые нужны каждому HTML-документу: doctype, html, head и body.",
      instructions: `Напишите целую HTML-страницу с нуля в HTML-редакторе.
- Начните с объявления <!DOCTYPE html>.
- Добавьте элемент <html> с атрибутом lang, например lang="en".
- В <head> добавьте <meta charset="UTF-8"> и <title> с текстом.
- В <body> добавьте заголовок <h1> и абзац <p>, в которых вы представляете себя.
Оставьте CSS-редактор пустым.`,
      checks: {
        doctype: { label: "Документ начинается с <!DOCTYPE html>", hint: "Напишите <!DOCTYPE html> в самой первой строке." },
        "html-lang": { label: "У элемента <html> есть атрибут lang", hint: `Напишите <html lang="en"> (или код вашего языка).` },
        charset: { label: "В <head> указана кодировка UTF-8", hint: `Добавьте <meta charset="UTF-8"> внутрь <head>.` },
        title: { label: "В <head> есть <title> с текстом", hint: "Добавьте <title>My first page</title> внутрь <head>." },
        h1: { label: "В body есть заголовок <h1> с текстом", hint: "Добавьте внутрь <body> заголовок <h1> с вашим именем или названием страницы." },
        paragraph: { label: "В body есть абзац <p> с текстом", hint: "Добавьте внутрь <body> абзац <p> с предложением о себе." },
      },
    },
    "html-headings-hierarchy": {
      title: "Заголовки и абзацы",
      description: "Структурируйте короткую страницу с одним главным заголовком, подзаголовками и абзацами.",
      learningObjective: "Использовать уровни заголовков по порядку (h1, затем h2) и сопровождать каждый заголовок его содержимым.",
      instructions: `Напишите короткую страницу «Почему я хочу стать разработчиком».
- Используйте ровно один <h1> для заголовка страницы.
- Добавьте не менее двух подзаголовков <h2>.
- Поставьте абзац <p> сразу после каждого <h2>.
- Всего добавьте не менее трёх абзацев.`,
      checks: {
        "one-h1": { label: "Ровно один заголовок <h1>", hint: "У страницы один главный заголовок: оставьте единственный <h1>." },
        "two-h2": { label: "Не менее двух подзаголовков <h2> с текстом", hint: "Добавьте два или больше элементов <h2> для разделов." },
        "h2-followed": { label: "После каждого <h2> идёт абзац", hint: "Поставьте <p> сразу после каждого <h2> (h2 + p)." },
        "three-p": { label: "Не менее трёх абзацев", hint: "Напишите не менее трёх элементов <p>." },
      },
    },
    "html-text-formatting": {
      title: "Выделите важные слова",
      description: "Отметьте важные и акцентированные слова подходящими строчными элементами.",
      learningObjective: "Различать <strong> (важность) и <em> (смысловое ударение) и разделять темы с помощью <hr>.",
      instructions: `Напишите два коротких абзаца об изучении программирования.
- В одном абзаце выделите важную фразу с помощью <strong>.
- В абзаце сделайте смысловое ударение на слове с помощью <em>.
- Разделите два абзаца тематическим разрывом: <hr>.`,
      checks: {
        "two-p": { label: "Не менее двух абзацев", hint: "Напишите два элемента <p>." },
        strong: { label: "Абзац содержит текст в <strong>", hint: "Оберните важную фразу внутри <p> в <strong>…</strong>." },
        em: { label: "Абзац содержит текст в <em>", hint: "Оберните акцентированное слово внутри <p> в <em>…</em>." },
        hr: { label: "Абзацы разделены элементом <hr>", hint: "Поставьте <hr> между двумя абзацами (p ~ hr ~ p)." },
      },
    },
    // ─── Lesson 2 ───
    "html-article-page": {
      title: "Контентная страница: статья в блоге",
      description: "Создайте удобную для чтения статью с заголовком, разделами, абзацами и цитатой.",
      learningObjective: "Разбивать длинный текст на разделы с заголовками и оформлять цитаты с помощью <blockquote>.",
      instructions: `Напишите статью для блога о вашей любимой технологии.
- Один <h1> с заголовком статьи.
- Не менее двух заголовков разделов <h2>.
- Не менее трёх абзацев текста.
- Цитата в <blockquote> (с абзацем внутри или просто текстом).`,
      checks: {
        "one-h1": { label: "Ровно один <h1> с заголовком статьи", hint: "Оставьте единственный <h1>." },
        sections: { label: "Не менее двух заголовков разделов <h2>", hint: "Добавьте два или больше заголовков <h2>." },
        paragraphs: { label: "Не менее трёх абзацев с настоящим текстом", hint: "Напишите три элемента <p> длиной не менее 20 символов." },
        quote: { label: "Элемент <blockquote> с цитатой", hint: "Добавьте <blockquote>…</blockquote> с текстом цитаты." },
      },
    },
    "html-lists": {
      title: "Списки: страница с рецептом",
      description: "Используйте маркированные, нумерованные и вложенные списки на странице с рецептом.",
      learningObjective: "Выбирать <ul> для неупорядоченных пунктов, <ol> для шагов и вкладывать список в пункт списка.",
      instructions: `Напишите страницу с рецептом.
- <h2> «Ingredients» (Ингредиенты), а за ним <ul> не менее чем с тремя пунктами <li>.
- <h2> «Steps» (Шаги), а за ним <ol> не менее чем с тремя шагами <li>.
- Внутрь одного из пунктов списка вложите другой список (например, составляющие соуса).`,
      checks: {
        headings: { label: "Не менее двух заголовков <h2>", hint: "Добавьте <h2>Ingredients</h2> и <h2>Steps</h2>." },
        ul: { label: "Маркированный список не менее чем из трёх пунктов", hint: "Напишите <ul> с тремя или более дочерними <li>." },
        ol: { label: "Нумерованный список не менее чем из трёх шагов", hint: "Напишите <ol> с тремя или более дочерними <li>." },
        nested: { label: "Список вложен в пункт списка", hint: "Поместите <ul> или <ol> внутрь <li>, а не прямо в другой список." },
      },
    },
    // ─── Lesson 3 ───
    "html-links": {
      title: "Ссылки: внутри страницы, внешние и на почту",
      description: "Создайте рабочие ссылки всех видов, которые нужны сайту.",
      learningObjective: "Писать внешние ссылки, безопасно открывающиеся в новой вкладке, ссылки на почту и ссылки на разделы той же страницы.",
      instructions: `Создайте небольшую страницу «Полезные ссылки».
- Ссылка на внешний сайт (https://…), которая открывается в новой вкладке: target="_blank" с rel="noopener" (или "noopener noreferrer").
- Ссылка на почту: href="mailto:…".
- Ссылка из оглавления на раздел той же страницы: href="#contact", указывающая на элемент с id="contact".
- У каждой ссылки есть видимый текст.`,
      checks: {
        external: { label: "Внешняя ссылка https:// безопасно открывается в новой вкладке", hint: `Используйте <a href="https://…" target="_blank" rel="noopener">.` },
        mailto: { label: "Ссылка на почту с mailto:", hint: `Добавьте <a href="mailto:you@example.com">Email me</a>.` },
        anchors: { label: "Ссылка внутри страницы указывает на элемент с этим id", hint: `Добавьте <a href="#contact"> и элемент с id="contact".` },
        "link-text": { label: "У каждой ссылки есть текст", hint: "Напишите понятный текст между <a> и </a>." },
      },
    },
    "html-images": {
      title: "Галерея изображений с подписями",
      description: "Покажите три изображения с альтернативным текстом и подписями.",
      learningObjective: "Использовать <figure>, <img> с alt-текстом и размерами, а также <figcaption>.",
      instructions: `Создайте галерею из трёх мест, которые вы хотели бы посетить.
- Каждое место — это <figure> с <img> и <figcaption>.
- У каждого <img> есть src (любой путь, например images/lake.jpg) и осмысленный alt-текст.
- У каждого <img> есть атрибуты width и height (числа, например width="300" height="200").
Если файла изображения нет, в превью отображается alt-текст: так и должно быть.`,
      checks: {
        figures: { label: "Три элемента <figure>, в каждом есть <img>", hint: "Оберните каждый <img> в <figure>." },
        alt: { label: "У каждого изображения осмысленный alt-текст", hint: `Опишите каждое изображение: alt="Lake at sunrise".` },
        captions: { label: "В каждом <figure> есть <figcaption> с текстом", hint: "Добавьте <figcaption>…</figcaption> внутрь каждого <figure>." },
        dimensions: { label: "У каждого изображения есть числовые атрибуты width и height", hint: `Добавьте width="300" height="200" к каждому <img>.` },
      },
    },
    "html-media": {
      title: "Видео- и аудиоплееры",
      description: "Встройте видео и аудиозапись со встроенными элементами управления и запасным содержимым.",
      learningObjective: "Использовать <video> и <audio> с controls, элементами <source> и запасным текстом.",
      instructions: `Добавьте медиа на страницу «Записи уроков».
- <video> с атрибутом controls и <source src="…" type="video/mp4">.
- Запасной текст внутри <video> для браузеров, которые не могут его воспроизвести.
- <audio> с controls и <source src="…" type="audio/mpeg">.
Подойдут любые пути к файлам: сами файлы могут не существовать.`,
      checks: {
        "video-controls": { label: "Элемент <video> с controls", hint: "Добавьте атрибут controls: <video controls>." },
        "video-source": { label: "У видео есть <source> с src и type", hint: `Внутри <video> добавьте <source src="lesson.mp4" type="video/mp4">.` },
        "video-fallback": { label: "Видео содержит запасной текст", hint: "Напишите предложение внутри <video>…</video> для браузеров, которые не могут его воспроизвести." },
        audio: { label: "Элемент <audio> с controls и аудио-<source>", hint: `Добавьте <audio controls><source src="talk.mp3" type="audio/mpeg"></audio>.` },
      },
    },
    // ─── Lesson 4 ───
    "html-semantic-layout": {
      title: "Семантическая разметка страницы",
      description: "Перестройте страницу из безымянных блоков с помощью элементов-ориентиров.",
      learningObjective: "Описывать страницу с помощью header, nav, main, article/section, aside и footer.",
      instructions: `Создайте страницу личного блога на семантических элементах вместо обычных <div>.
- <header>, содержащий название сайта и <nav> не менее чем с тремя ссылками.
- Ровно один <main>, внутри которого есть хотя бы один <article> или <section>.
- <aside> с дополнительной информацией (например, «Об авторе»).
- <footer> со строкой об авторских правах.`,
      checks: {
        "header-nav": { label: "<header> содержит <nav> не менее чем с тремя ссылками", hint: "Поместите <nav> с тремя ссылками <a> внутрь <header>." },
        "one-main": { label: "Ровно один <main>", hint: "На странице один ориентир <main>." },
        "main-content": { label: "<main> содержит <article> или <section>", hint: "Оберните свой пост в <article> (или <section>) внутри <main>." },
        aside: { label: "Элемент <aside> с содержимым", hint: "Добавьте <aside> с коротким текстом об авторе." },
        footer: { label: "Элемент <footer> с текстом", hint: "Добавьте <footer><p>© 2026 …</p></footer>." },
      },
    },
    "html-multipage-nav": {
      title: "Навигация для многостраничного сайта",
      description: "Свяжите страницы сайта из трёх страниц и отметьте текущую.",
      learningObjective: "Использовать относительные ссылки между страницами и aria-current для отметки активной страницы.",
      instructions: `Это страница about.html сайта из трёх страниц: index.html, about.html и contact.html.
- Добавьте <nav> со списком (<ul>) ссылок на все три страницы с относительными путями (index.html, about.html, contact.html).
- Отметьте ссылку на текущую страницу атрибутом aria-current="page" (ровно одну ссылку).
- Сохраните <h1> страницы.`,
      checks: {
        "nav-list": { label: "Элемент <nav> со списком ссылок <ul>", hint: "Постройте меню так: <nav><ul><li><a …></a></li>…</ul></nav>." },
        home: { label: "Ссылка на index.html", hint: `Добавьте <a href="index.html">Home</a>.` },
        about: { label: "Ссылка на about.html", hint: `Добавьте <a href="about.html">About</a>.` },
        contact: { label: "Ссылка на contact.html", hint: `Добавьте <a href="contact.html">Contact</a>.` },
        current: { label: `Ровно у одной ссылки, ссылки About, есть aria-current="page"`, hint: `Добавьте aria-current="page" только к ссылке на about.html.` },
        h1: { label: "На странице сохранён <h1>", hint: "Не удаляйте <h1>About me</h1>." },
      },
    },
    // ─── Lesson 5 ───
    "html-table-schedule": {
      title: "Таблица с расписанием занятий",
      description: "Представьте недельное расписание в виде доступной таблицы данных.",
      learningObjective: "Создавать таблицы с подписью, ячейками заголовков со scope и телом из строк.",
      instructions: `Создайте недельное расписание занятий.
- <table> с <caption>, описывающим таблицу.
- Строка в <thead> не менее чем с тремя ячейками заголовков <th scope="col"> (например, Day, Time, Subject).
- <tbody> не менее чем с тремя строками ячеек данных <td>.`,
      checks: {
        caption: { label: "У таблицы есть <caption>", hint: "Добавьте <caption>Weekly schedule</caption> первым дочерним элементом <table>." },
        headers: { label: `Не менее трёх ячеек <th scope="col"> в <thead>`, hint: `Напишите <thead><tr><th scope="col">Day</th>…</tr></thead>.` },
        rows: { label: "Не менее трёх строк в <tbody>", hint: "Добавьте три строки <tr> внутрь <tbody>." },
        cells: { label: "Строки содержат ячейки данных <td>", hint: "Заполните каждую строку ячейками <td>." },
      },
    },
    "html-registration-form": {
      title: "Форма регистрации",
      description: "Создайте доступную форму регистрации со встроенной валидацией.",
      learningObjective: "Связывать каждый элемент управления с подписью и использовать типы полей и атрибуты валидации.",
      instructions: `Создайте форму регистрации.
- Текстовое поле для имени, поле email (type="email", required) и поле пароля (type="password") с атрибутом minlength.
- <select> не менее чем с двумя <option> (например, направление: Frontend, Backend).
- У каждого элемента управления есть <label> (label for="…", совпадающий с id элемента, или оборачивающий label).
- Кнопка отправки.`,
      checks: {
        form: { label: "Элемент <form>", hint: "Оберните элементы управления в <form>…</form>." },
        email: { label: "Обязательное поле email", hint: `Добавьте <input type="email" required>.` },
        password: { label: "Поле пароля с minlength", hint: `Добавьте <input type="password" minlength="8">.` },
        name: { label: "Текстовое поле для имени", hint: `Добавьте <input type="text" name="name">.` },
        select: { label: "Элемент <select> не менее чем с двумя вариантами", hint: "Добавьте <select> с двумя или более элементами <option>." },
        labels: { label: "У каждого элемента управления есть подпись", hint: `Задайте каждому элементу управления id и добавьте <label for="that-id">.` },
        submit: { label: "Кнопка отправки", hint: `Добавьте <button type="submit">Create account</button>.` },
      },
    },
    "html-contact-map": {
      title: "Раздел контактов с картой",
      description: "Добавьте адрес, ссылки на телефон и почту и встроенную карту.",
      learningObjective: "Встраивать сторонний контент с помощью <iframe> и размечать контактные данные элементом <address>.",
      instructions: `Создайте раздел контактов для школы программирования.
- Элемент <address> с почтовым адресом.
- Ссылка на телефон (href="tel:…") и ссылка на почту (href="mailto:…").
- Встроенная карта: <iframe>, у которого src — это встраиваемая карта Google Maps (google.com/maps…) или OpenStreetMap (openstreetmap.org/…), с атрибутом title, описывающим её.
В превью скрипты заблокированы, поэтому сама карта там может остаться пустой; проверяется код.`,
      checks: {
        address: { label: "Элемент <address> с адресом", hint: "Оберните почтовый адрес в <address>…</address>." },
        tel: { label: "Ссылка на телефон с tel:", hint: `Добавьте <a href="tel:+998901234567">Call us</a>.` },
        mailto: { label: "Ссылка на почту с mailto:", hint: `Добавьте <a href="mailto:hello@example.com">Email us</a>.` },
        map: { label: "Карта в <iframe> из Google Maps или OpenStreetMap", hint: "Вставьте код встраивания из Google Maps (Поделиться → Встраивание карт) или OpenStreetMap." },
        "map-title": { label: "У <iframe> с картой есть title", hint: `Добавьте title="Map of our school" к <iframe>.` },
      },
    },
    // ─── Lesson 6 ───
    "css-first-styles": {
      title: "Стилизуйте свою первую страницу",
      description: "Подключите таблицу стилей и напишите свои первые CSS-правила.",
      learningObjective: "Подключать таблицу стилей к странице и писать правила с селектором, свойством и значением.",
      instructions: `CSS-редактор — это файл style.css.
- В <head> HTML-документа подключите его: <link rel="stylesheet" href="style.css">.
- В CSS: задайте для body свойство font-family.
- Задайте h1 цвет текста.
- Задайте абзацам line-height или font-size.`,
      checks: {
        link: { label: "Страница подключает style.css", hint: `Добавьте <link rel="stylesheet" href="style.css"> внутрь <head>.` },
        font: { label: "У body задан font-family", hint: "Напишите body { font-family: system-ui, sans-serif; }" },
        "h1-color": { label: "У h1 задан цвет текста", hint: "Напишите h1 { color: #1d4ed8; }" },
        "p-text": { label: "У абзацев задан line-height или font-size", hint: "Напишите p { line-height: 1.6; }" },
      },
    },
    "css-selectors": {
      title: "Селекторы по классу, id и потомку",
      description: "Выбирайте именно нужные элементы селекторами по классу, id и потомку.",
      learningObjective: "Выбирать между селекторами по классу, по id и селекторами потомков.",
      instructions: `Стилизуйте данную страницу, используя для каждой задачи подходящий селектор (не меняйте HTML).
- С помощью селектора класса задайте абзацам .highlight цвет фона.
- С помощью селектора id сделайте абзац #intro жирным (font-weight: bold или 700).
- С помощью селектора потомка (nav a) уберите подчёркивание у навигационных ссылок.`,
      checks: {
        class: { label: "Селектор класса задаёт .highlight цвет фона", hint: "Напишите .highlight { background-color: #fef3c7; }" },
        id: { label: "Селектор id делает #intro жирным", hint: "Напишите #intro { font-weight: bold; }" },
        descendant: { label: "Селектор потомка убирает подчёркивание у ссылок в nav", hint: "Напишите nav a { text-decoration: none; }" },
      },
    },
    "css-attribute-child-selectors": {
      title: "Селекторы атрибутов и дочерних элементов",
      description: "Стилизуйте элементы по их атрибутам и по их непосредственному родителю.",
      learningObjective: "Использовать селекторы атрибутов ([type=email], [href^=https]) и дочерний комбинатор (>).",
      instructions: `Стилизуйте данную страницу, не добавляя классов.
- С помощью селектора атрибута задайте полю email (input[type="email"]) рамку.
- С помощью селектора атрибута с ^= задайте цвет ссылкам, у которых href начинается с https.
- С помощью дочернего комбинатора (>) стилизуйте только непосредственные дочерние <li> элемента .menu (например, list-style или padding).`,
      checks: {
        "attr-email": { label: `Селектор атрибута задаёт input[type="email"] рамку`, hint: `Напишите input[type="email"] { border: 2px solid #2563eb; }` },
        "attr-prefix": { label: "Селектор атрибута с ^= окрашивает https-ссылки", hint: `Напишите a[href^="https"] { color: green; }` },
        child: { label: "Дочерний селектор стилизует непосредственные дочерние <li> элемента .menu", hint: "Напишите .menu > li { padding: 4px 0; }" },
      },
    },
    // ─── Lesson 7 ───
    "css-colors-units": {
      title: "Цвета и единицы измерения",
      description: "Используйте цвета hex, rgb и hsl и выбирайте относительные единицы.",
      learningObjective: "Записывать цвета в нескольких форматах и задавать размеры текста и отступов в rem.",
      instructions: `Стилизуйте страницу с цветовой палитрой.
- Где-нибудь используйте цвет в hex (#…).
- Где-нибудь используйте цвет rgb() или rgba() (rgba отлично подходит для прозрачных фонов).
- Где-нибудь используйте цвет hsl() или hsla().
- Задайте размер h1 в rem (например, font-size: 2.5rem).
- Задайте .swatch padding в rem или em.`,
      checks: {
        hex: { label: "Используется цвет в hex", hint: "Напишите цвет, например #2563eb." },
        rgb: { label: "Используется цвет rgb() или rgba()", hint: "Напишите цвет, например rgba(37, 99, 235, 0.2)." },
        hsl: { label: "Используется цвет hsl() или hsla()", hint: "Напишите цвет, например hsl(160 84% 39%)." },
        "h1-rem": { label: "font-size у h1 задан в rem", hint: "Напишите h1 { font-size: 2.5rem; }" },
        "swatch-padding": { label: "У .swatch задан padding в rem или em", hint: "Напишите .swatch { padding: 1rem; }" },
      },
    },
    "css-hero-background": {
      title: "Hero-секция с градиентом",
      description: "Создайте hero-секцию на всю высоту с градиентным фоном и читаемым текстом.",
      learningObjective: "Использовать градиентные фоны и единицы вьюпорта.",
      instructions: `Стилизуйте hero-секцию.
- Задайте .hero фон linear-gradient() (background или background-image).
- Сделайте её высотой не менее 60vh с помощью min-height в vh.
- Задайте тексту в hero цвет, контрастный градиенту.
- Задайте .hero padding.`,
      checks: {
        gradient: { label: "У .hero фон linear-gradient", hint: "Напишите .hero { background: linear-gradient(135deg, #1e3a8a, #0f766e); }" },
        height: { label: "Высота .hero не менее 60vh", hint: "Напишите .hero { min-height: 60vh; }" },
        "text-color": { label: "У текста в hero задан цвет", hint: "Напишите .hero { color: white; }" },
        padding: { label: "У .hero задан padding", hint: "Напишите .hero { padding: 4rem 2rem; }" },
      },
    },
    // ─── Lesson 8 ───
    "css-box-model": {
      title: "Блочная модель",
      description: "Управляйте размером блока с помощью padding, border, margin и box-sizing.",
      learningObjective: "Понимать content, padding, border и margin и то, чем помогает box-sizing: border-box.",
      instructions: `Стилизуйте .box.
- Сделайте так, чтобы все элементы использовали box-sizing: border-box (с универсальным селектором *).
- Задайте .box ширину (или max-width), padding, сплошную (или пунктирную/точечную) рамку и margin.`,
      checks: {
        "border-box": { label: "Все элементы используют box-sizing: border-box", hint: "Напишите *, *::before, *::after { box-sizing: border-box; }" },
        width: { label: "У .box задан width или max-width", hint: "Напишите .box { max-width: 320px; }" },
        padding: { label: "У .box задан padding", hint: "Напишите .box { padding: 16px; }" },
        border: { label: "У .box есть видимая рамка", hint: "Напишите .box { border: 2px solid #334155; }" },
        margin: { label: "У .box задан margin", hint: "Напишите .box { margin: 24px; }" },
      },
    },
    "css-profile-card": {
      title: "Профессиональная карточка профиля",
      description: "Напишите HTML и CSS для аккуратной карточки профиля разработчика.",
      learningObjective: "Сочетать padding, border-radius и box-shadow в профессиональном компоненте-карточке.",
      instructions: `Создайте карточку профиля с нуля.
HTML: <article class="card">, содержащий фото <img> с alt-текстом, имя в <h2>, должность в <p> и ссылку <a> (например, на портфолио).
CSS:
- .card: padding, скруглённые углы (border-radius), box-shadow и max-width.
- Изображение в карточке: скруглите его (border-radius, например 50%).`,
      checks: {
        img: { label: "В карточке есть изображение с alt-текстом", hint: `Добавьте <img src="me.jpg" alt="Portrait of …"> внутрь .card.` },
        name: { label: "В карточке есть имя в <h2>", hint: "Добавьте <h2>Your name</h2> внутрь .card." },
        role: { label: "В карточке есть должность в <p>", hint: "Добавьте <p>Frontend developer</p> внутрь .card." },
        link: { label: "В карточке есть ссылка", hint: `Добавьте <a href="https://…">Portfolio</a> внутрь .card.` },
        padding: { label: "У .card задан padding", hint: "Напишите .card { padding: 1.5rem; }" },
        radius: { label: "У .card скруглённые углы", hint: "Напишите .card { border-radius: 12px; }" },
        shadow: { label: "У .card есть box-shadow", hint: "Напишите .card { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); }" },
        "max-width": { label: "У .card задан max-width", hint: "Напишите .card { max-width: 320px; }" },
        "round-img": { label: "Изображение в карточке скруглено", hint: "Напишите .card img { border-radius: 50%; }" },
      },
    },
    // ─── Lesson 9 ───
    "css-display-basics": {
      title: "block, inline, inline-block и none",
      description: "Измените поведение элементов в потоке с помощью свойства display.",
      learningObjective: "Знать, как ведут себя block, inline, inline-block и none.",
      instructions: `Стилизуйте страницу с помощью display.
- Сделайте навигационные ссылки inline-block и задайте им padding (строчные элементы игнорируют вертикальный padding при раскладке).
- Сделайте .badge inline-block (или inline-flex).
- Скройте .hidden с помощью display: none.`,
      checks: {
        "inline-block": { label: "Навигационные ссылки — inline-block", hint: "Напишите nav a { display: inline-block; }" },
        "link-padding": { label: "У навигационных ссылок задан padding", hint: "Напишите nav a { padding: 8px 12px; }" },
        badge: { label: ".badge — inline-block или inline-flex", hint: "Напишите .badge { display: inline-block; }" },
        hidden: { label: ".hidden не отображается", hint: "Напишите .hidden { display: none; }" },
      },
    },
    "css-flex-navbar": {
      title: "Навигационная панель на Flexbox",
      description: "Расположите логотип и меню в одну строку с помощью Flexbox.",
      learningObjective: "Использовать display: flex, justify-content, align-items и gap.",
      instructions: `Превратите шапку в навигационную панель.
- .site-header: display flex, логотип слева, меню справа (justify-content: space-between), выравнивание по центру по вертикали (align-items: center).
- Список меню (nav ul): display flex, без маркеров (list-style: none) и с промежутками между пунктами (gap или margin у пунктов).`,
      checks: {
        "header-flex": { label: ".site-header использует display: flex", hint: "Напишите .site-header { display: flex; }" },
        "space-between": { label: "Логотип и меню разнесены в стороны", hint: "Напишите .site-header { justify-content: space-between; }" },
        align: { label: "Элементы выровнены по центру по вертикали", hint: "Напишите .site-header { align-items: center; }" },
        "menu-flex": { label: "Список меню — flex-строка", hint: "Напишите nav ul { display: flex; }" },
        "no-bullets": { label: "У меню нет маркеров", hint: "Напишите nav ul { list-style: none; }" },
        spacing: { label: "Между пунктами меню есть промежутки", hint: "Напишите nav ul { gap: 1rem; }" },
      },
    },
    "css-flex-cards-row": {
      title: "Ряд одинаковых карточек",
      description: "Расположите три карточки рядом с одинаковой шириной.",
      learningObjective: "Распределять пространство между flex-элементами с помощью flex-grow или сокращённого свойства flex.",
      instructions: `Расположите три карточки в один ряд.
- .cards: display flex с gap.
- Каждая .card растягивается и занимает равную долю ряда (flex: 1 или flex-grow: 1).
- Задайте каждой .card padding.`,
      checks: {
        flex: { label: ".cards использует display: flex", hint: "Напишите .cards { display: flex; }" },
        gap: { label: "У .cards задан gap", hint: "Напишите .cards { gap: 1rem; }" },
        grow: { label: "Каждая .card растягивается одинаково", hint: "Напишите .card { flex: 1; }" },
        padding: { label: "У каждой .card задан padding", hint: "Напишите .card { padding: 1rem; }" },
      },
    },
    // ─── Lesson 10 ───
    "css-flex-centering": {
      title: "Идеальное центрирование",
      description: "Отцентрируйте диалоговое окно на экране по горизонтали и вертикали.",
      learningObjective: "Центрировать содержимое по обеим осям с помощью Flexbox.",
      instructions: `Отцентрируйте .dialog внутри .screen.
- .screen занимает всю высоту вьюпорта (min-height в vh, например 100vh).
- .screen — flex-контейнер, который центрирует дочерний элемент по обеим осям (justify-content и align-items).`,
      checks: {
        height: { label: ".screen занимает всю высоту вьюпорта", hint: "Напишите .screen { min-height: 100vh; }" },
        flex: { label: ".screen — flex-контейнер", hint: "Напишите .screen { display: flex; }" },
        justify: { label: "Диалог отцентрирован по горизонтали", hint: "Напишите .screen { justify-content: center; }" },
        align: { label: "Диалог отцентрирован по вертикали", hint: "Напишите .screen { align-items: center; }" },
      },
    },
    "css-flex-wrap-gallery": {
      title: "Фотогалерея с переносом",
      description: "Галерея, элементы которой переносятся на новые строки, когда заканчивается место.",
      learningObjective: "Использовать flex-wrap вместе с flex-basis, чтобы элементы переносились, а не сжимались бесконечно.",
      instructions: `Сделайте так, чтобы галерея переносила элементы.
- .gallery: display flex, flex-wrap: wrap и gap.
- У каждого .photo есть базовый размер, чтобы он переносился, когда не хватает места: flex: 1 1 200px, flex-basis: 200px или width.`,
      checks: {
        flex: { label: ".gallery использует display: flex", hint: "Напишите .gallery { display: flex; }" },
        wrap: { label: ".gallery переносит свои элементы", hint: "Напишите .gallery { flex-wrap: wrap; }" },
        gap: { label: "У .gallery задан gap", hint: "Напишите .gallery { gap: 12px; }" },
        basis: { label: "У каждого .photo есть базовый размер", hint: "Напишите .photo { flex: 1 1 200px; }" },
      },
    },
    "css-flex-sidebar-layout": {
      title: "Раскладка с боковой панелью и контентом",
      description: "Боковая панель фиксированной ширины рядом с контентом, который занимает оставшееся место.",
      learningObjective: "Сочетать фиксированные и гибкие flex-элементы и менять их порядок с помощью order.",
      instructions: `Создайте двухколоночную раскладку.
- .layout: display flex с gap.
- У .sidebar фиксированная ширина (width, flex-basis или flex: 0 0 240px).
- .content занимает оставшееся место (flex: 1 или flex-grow: 1).
- В HTML боковая панель идёт первой, но покажите её справа с помощью order.`,
      checks: {
        flex: { label: ".layout использует display: flex", hint: "Напишите .layout { display: flex; }" },
        gap: { label: "У .layout задан gap", hint: "Напишите .layout { gap: 24px; }" },
        "sidebar-width": { label: "У .sidebar фиксированная ширина", hint: "Напишите .sidebar { flex: 0 0 240px; }" },
        "content-grow": { label: ".content занимает оставшееся место", hint: "Напишите .content { flex: 1; }" },
        order: { label: "Боковая панель показана справа с помощью order", hint: "Напишите .sidebar { order: 2; } (или .content { order: -1; })" },
      },
    },
    // ─── Lesson 11 ───
    "figma-landing-hero": {
      title: "От макета к коду: hero лендинга",
      description: "Превратите описанный макет в семантический HTML и раскладку на Flexbox.",
      learningObjective: "Читать макет, разбивать его на блоки и давать им имена до написания CSS.",
      instructions: `Сверстайте этот макет (десктопный фрейм шириной 1200 px):

  ┌──────────────────────────────────────────────────────────┐
  │ [CodeArena]                     Learn   Practice   Login │  ← header
  ├──────────────────────────────────────────────────────────┤
  │  Become a frontend developer        ┌──────────────────┐ │
  │  Short paragraph under the title    │      image       │ │  ← .hero
  │  [ Start now ]  [ See courses ]     └──────────────────┘ │
  └──────────────────────────────────────────────────────────┘

HTML:
- <header> со ссылкой-логотипом (class="logo") и <nav> с тремя ссылками.
- <section class="hero"> с текстовой колонкой (h1, p и две ссылки с class="button") и <img> с alt-текстом.
CSS:
- Шапка — flex-строка (логотип слева, nav справа).
- .hero располагает текст и изображение рядом (Flexbox или Grid).`,
      checks: {
        logo: { label: "В шапке есть ссылка-логотип с классом logo", hint: `<header><a class="logo" href="#">CodeArena</a>…</header>` },
        nav: { label: "В шапке есть <nav> с тремя ссылками", hint: "Добавьте <nav> с тремя ссылками <a> внутрь <header>." },
        h1: { label: "В .hero есть заголовок <h1>", hint: `<section class="hero"><h1>…</h1>` },
        p: { label: "В .hero есть абзац", hint: "Добавьте <p> под заголовком." },
        buttons: { label: "В .hero есть две ссылки с классом button", hint: `Добавьте <a class="button" href="#">Start now</a> дважды.` },
        image: { label: "В .hero есть изображение с alt-текстом", hint: `Добавьте <img src="hero.png" alt="…"> в .hero.` },
        "header-flex": { label: "Шапка — flex-строка", hint: "Напишите header { display: flex; justify-content: space-between; }" },
        "hero-layout": { label: ".hero располагает текст и изображение рядом", hint: "Напишите .hero { display: flex; align-items: center; } (или используйте grid)" },
      },
    },
    "figma-feature-grid": {
      title: "От макета к коду: секция преимуществ",
      description: "Воссоздайте по макету секцию преимуществ из трёх колонок.",
      learningObjective: "Находить повторяющиеся компоненты в макете и создавать их один раз с единообразными именами классов.",
      instructions: `Сверстайте эту секцию:

  ┌──────────────── max 1100 px, centered ────────────────┐
  │                 Why learn with us?                    │  ← h2
  │  ┌─────────┐      ┌─────────┐      ┌─────────┐        │
  │  │  icon   │      │  icon   │      │  icon   │        │
  │  │ Title   │      │ Title   │      │ Title   │        │  ← 3 × .feature
  │  │ Text    │      │ Text    │      │ Text    │        │
  │  └─────────┘      └─────────┘      └─────────┘        │
  └───────────────────────────────────────────────────────┘

HTML:
- <section class="features"> с <div class="container">, <h2> и .feature-list.
- Три элемента .feature, в каждом иконка (<img> с alt, встроенный <svg> или элемент с классом icon), <h3> и <p>.
CSS:
- .container: max-width и центрирование автоматическими горизонтальными отступами (margin: auto).
- .feature-list: три колонки на Flexbox или Grid и gap.`,
      checks: {
        section: { label: "Элемент section.features с <h2>", hint: `<section class="features"><div class="container"><h2>…</h2>` },
        three: { label: "Три элемента .feature в .feature-list", hint: `Добавьте три <article class="feature"> внутрь .feature-list.` },
        icons: { label: "У каждого преимущества есть иконка", hint: `Используйте <img alt="…">, <svg> или <span class="icon">.` },
        titles: { label: "У каждого преимущества есть <h3>", hint: "Добавьте заголовок <h3> к каждому преимуществу." },
        texts: { label: "У каждого преимущества есть абзац", hint: "Добавьте <p> к каждому преимуществу." },
        "max-width": { label: "У .container задан max-width", hint: "Напишите .container { max-width: 1100px; }" },
        centered: { label: ".container отцентрирован автоматическими отступами", hint: "Напишите .container { margin: 0 auto; }" },
        columns: { label: ".feature-list располагает преимущества в колонки", hint: "Напишите .feature-list { display: grid; grid-template-columns: repeat(3, 1fr); } (или flex)" },
        gap: { label: "У .feature-list задан gap", hint: "Напишите .feature-list { gap: 2rem; }" },
      },
    },
    // ─── Lesson 14 ───
    "css-position-badge": {
      title: "Значок уведомлений",
      description: "Закрепите значок в углу аватара с помощью абсолютного позиционирования.",
      learningObjective: "Позиционировать элемент относительно ближайшего позиционированного предка.",
      instructions: `Поместите .badge в правый верхний угол .avatar.
- .avatar становится контекстом позиционирования: position: relative.
- .badge выносится из потока: position: absolute.
- Сместите его в угол с помощью смещений top/right (или inset).
- Сделайте значок круглым (border-radius).`,
      checks: {
        relative: { label: ".avatar имеет position: relative", hint: "Напишите .avatar { position: relative; }" },
        absolute: { label: ".badge имеет position: absolute", hint: "Напишите .badge { position: absolute; }" },
        offsets: { label: ".badge смещён с помощью top/right (или inset)", hint: "Напишите .badge { top: -6px; right: -6px; }" },
        round: { label: ".badge круглый", hint: "Напишите .badge { border-radius: 999px; }" },
      },
    },
    "css-sticky-header": {
      title: "Липкая шапка",
      description: "Сделайте так, чтобы шапка оставалась видимой при прокрутке страницы.",
      learningObjective: "Использовать position: sticky со смещением, фоном и z-index.",
      instructions: `Сделайте так, чтобы шапка прилипала к верху при прокрутке превью.
- header: position: sticky с top: 0.
- Задайте ей цвет фона, чтобы контент не просвечивал.
- Задайте ей z-index, чтобы она оставалась поверх контента.`,
      checks: {
        sticky: { label: "header имеет position: sticky", hint: "Напишите header { position: sticky; }" },
        top: { label: "header прилипает при top: 0", hint: "Напишите header { top: 0; }" },
        background: { label: "У header задан цвет фона", hint: "Напишите header { background: white; }" },
        "z-index": { label: "У header положительный z-index", hint: "Напишите header { z-index: 10; }" },
      },
    },
    "css-modal-overlay": {
      title: "Оверлей модального окна и слои",
      description: "Накройте страницу полупрозрачным оверлеем и отцентрируйте поверх него модальное окно.",
      learningObjective: "Сочетать position: fixed, inset и z-index для построения слоёв.",
      instructions: `Стилизуйте модальное окно.
- .overlay покрывает весь вьюпорт: position: fixed и inset: 0 (или top/right/bottom/left: 0).
- У .overlay полупрозрачный фон (rgba(), hsla() или 8-значный hex-цвет).
- .overlay находится поверх страницы: z-index.
- .overlay центрирует .modal с помощью Flexbox (display: flex, justify-content и align-items: center).`,
      checks: {
        fixed: { label: ".overlay имеет position: fixed", hint: "Напишите .overlay { position: fixed; }" },
        cover: { label: ".overlay покрывает вьюпорт", hint: "Напишите .overlay { inset: 0; }" },
        translucent: { label: "У .overlay полупрозрачный фон", hint: "Напишите .overlay { background: rgba(15, 23, 42, 0.6); }" },
        "z-index": { label: "У .overlay положительный z-index", hint: "Напишите .overlay { z-index: 100; }" },
        center: { label: ".overlay центрирует модальное окно с помощью Flexbox", hint: "Напишите .overlay { display: flex; align-items: center; justify-content: center; }" },
      },
    },
    // ─── Lesson 15 ───
    "css-link-states": {
      title: "Состояния ссылок и кнопок",
      description: "Задайте интерактивным элементам понятные стили при наведении и фокусе с клавиатуры.",
      learningObjective: "Стилизовать состояния :hover и :focus-visible, сохраняя видимость фокуса с клавиатуры.",
      instructions: `Стилизуйте состояния взаимодействия.
- Ссылки меняют цвет при :hover.
- .button меняет фон при :hover.
- .button показывает чёткую обводку при фокусе с клавиатуры (:focus-visible или :focus).`,
      checks: {
        "link-hover": { label: "Ссылки меняют цвет при :hover", hint: "Напишите a:hover { color: #1e40af; }" },
        "button-hover": { label: ".button меняет фон при :hover", hint: "Напишите .button:hover { background: #1d4ed8; }" },
        "button-focus": { label: "У .button видимая обводка фокуса с клавиатуры", hint: "Напишите .button:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }" },
      },
    },
    "css-structural-pseudo": {
      title: "Полосатый список со структурными псевдоклассами",
      description: "Стилизуйте пункты списка по их позиции, без дополнительных классов.",
      learningObjective: "Использовать :nth-child, :first-child и :last-child.",
      instructions: `Стилизуйте таблицу лидеров, не добавляя классы в HTML.
- Каждая вторая строка получает фон: li:nth-child(odd) или li:nth-child(even) (2n / 2n+1 тоже подходят).
- Первая строка жирная: li:first-child.
- У последней строки нет нижней рамки: li:last-child.`,
      checks: {
        zebra: { label: "Чередующиеся строки получают фон с помощью :nth-child", hint: "Напишите .leaderboard li:nth-child(even) { background: #f1f5f9; }" },
        first: { label: "Первая строка жирная благодаря :first-child", hint: "Напишите .leaderboard li:first-child { font-weight: 700; }" },
        last: { label: "У последней строки нет нижней рамки благодаря :last-child", hint: "Напишите .leaderboard li:last-child { border-bottom: none; }" },
      },
    },
    "css-before-after": {
      title: "Украшения с ::before и ::after",
      description: "Добавьте генерируемый контент, не меняя HTML.",
      learningObjective: "Создавать декоративный контент с помощью ::before, ::after и свойства content.",
      instructions: `Добавьте украшения только с помощью CSS.
- Поставьте большую открывающую кавычку перед каждым .quote с помощью ::before (content: "“").
- Стилизуйте этот ::before (color или font-size).
- Добавьте красную звёздочку после каждой подписи .required с помощью ::after (content: "*").`,
      checks: {
        "quote-before": { label: "У .quote есть content в ::before", hint: `Напишите .quote::before { content: "“"; }` },
        "quote-style": { label: "::before стилизован (color или font-size)", hint: "Напишите .quote::before { font-size: 2rem; color: #2563eb; }" },
        "required-after": { label: "У .required есть content в ::after", hint: `Напишите .required::after { content: "*"; color: #dc2626; }` },
      },
    },
    // ─── Lesson 16 ───
    "css-grid-gallery": {
      title: "Галерея на Grid",
      description: "Расположите плитки по строкам и колонкам с помощью CSS Grid.",
      learningObjective: "Задавать колонки с помощью grid-template-columns, единиц fr и repeat().",
      instructions: `Превратите .grid в сетку из трёх колонок.
- .grid: display: grid.
- Задайте колонки через grid-template-columns с единицами fr или repeat() (например, repeat(3, 1fr)).
- Добавьте gap между плитками.`,
      checks: {
        grid: { label: ".grid использует display: grid", hint: "Напишите .grid { display: grid; }" },
        columns: { label: "Колонки заданы в единицах fr или через repeat()", hint: "Напишите .grid { grid-template-columns: repeat(3, 1fr); }" },
        gap: { label: "У .grid задан gap", hint: "Напишите .grid { gap: 1rem; }" },
      },
    },
    "css-grid-areas": {
      title: "Раскладка страницы с grid-областями",
      description: "Назовите области страницы и разместите их с помощью grid-template-areas.",
      learningObjective: "Описывать раскладку всей страницы с помощью grid-template-areas и grid-area.",
      instructions: `Сверстайте страницу с именованными областями.
- .page: display: grid и grid-template-areas с областями header, sidebar, main и footer.
- Задайте header, aside, main и footer по grid-area.
- Задайте размеры колонок (grid-template-columns), например 220px 1fr.`,
      checks: {
        grid: { label: ".page использует display: grid", hint: "Напишите .page { display: grid; }" },
        areas: { label: ".page задаёт grid-template-areas", hint: `Напишите .page { grid-template-areas: "header header" "sidebar main" "footer footer"; }` },
        columns: { label: ".page задаёт размеры колонок", hint: "Напишите .page { grid-template-columns: 220px 1fr; }" },
        "header-area": { label: "У header задан grid-area", hint: "Напишите header { grid-area: header; }" },
        "aside-area": { label: "У aside задан grid-area", hint: "Напишите aside { grid-area: sidebar; }" },
        "main-area": { label: "У main задан grid-area", hint: "Напишите main { grid-area: main; }" },
        "footer-area": { label: "У footer задан grid-area", hint: "Напишите footer { grid-area: footer; }" },
      },
    },
    "css-grid-flex-dashboard": {
      title: "Дашборд: Grid снаружи, Flexbox внутри",
      description: "Адаптивная сетка карточек, содержимое которых выравнивается с помощью Flexbox.",
      learningObjective: "Выбирать Grid для структуры страницы и Flexbox для внутреннего устройства компонентов.",
      instructions: `Создайте раскладку дашборда.
- .dashboard: display: grid с адаптивными колонками: repeat(auto-fit, minmax(220px, 1fr)) (auto-fill тоже подходит) и gap.
- .card--wide занимает две колонки (grid-column: span 2).
- Каждая .card — flex-колонка (display: flex; flex-direction: column).
- .card__action прижат к низу своей карточки (margin-top: auto).`,
      checks: {
        grid: { label: ".dashboard использует display: grid", hint: "Напишите .dashboard { display: grid; }" },
        "auto-fit": { label: "Колонки адаптируются с помощью repeat(auto-fit|auto-fill, minmax(…))", hint: "Напишите grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));" },
        gap: { label: "У .dashboard задан gap", hint: "Напишите .dashboard { gap: 1rem; }" },
        span: { label: ".card--wide занимает две колонки", hint: "Напишите .card--wide { grid-column: span 2; }" },
        "card-flex": { label: "Карточки — flex-колонки", hint: "Напишите .card { display: flex; flex-direction: column; }" },
        "card-display": { label: "Карточки используют display: flex", hint: "Напишите .card { display: flex; }" },
        push: { label: ".card__action прижат к низу", hint: "Напишите .card__action { margin-top: auto; }" },
      },
    },
    // ─── Lesson 17 ───
    "css-responsive-basics": {
      title: "Основы адаптивности",
      description: "Подготовьте страницу к любому размеру экрана.",
      learningObjective: "Использовать мета-тег viewport, резиновые изображения, резиновый контейнер и первый медиазапрос.",
      instructions: `Сделайте страницу статьи адаптивной.
- Добавьте мета-тег viewport: <meta name="viewport" content="width=device-width, initial-scale=1">.
- Изображения никогда не выходят за границы: img { max-width: 100%; } (height: auto сохраняет пропорции).
- У .container есть max-width и резиновая ширина.
- Добавьте медиазапрос по ширине вьюпорта (max-width или min-width), который что-то меняет, например font-size у h1 или padding контейнера.
Чтобы проверить результат, меняйте ширину превью кнопками ширины.`,
      checks: {
        viewport: { label: "На странице есть мета-тег viewport", hint: `Добавьте <meta name="viewport" content="width=device-width, initial-scale=1"> в <head>.` },
        "fluid-img": { label: "У изображений задан max-width: 100%", hint: "Напишите img { max-width: 100%; height: auto; }" },
        container: { label: "У .container задан max-width", hint: "Напишите .container { max-width: 960px; margin: 0 auto; }" },
        media: { label: "Медиазапрос по ширине вьюпорта меняет раскладку или текст", hint: "Напишите @media (max-width: 600px) { h1 { font-size: 1.75rem; } }" },
      },
    },
    "css-responsive-cards": {
      title: "Карточки, которые подстраиваются под экран",
      description: "Выстройте карточки в столбик на телефонах и покажите их рядом на широких экранах.",
      learningObjective: "Менять раскладку на брейкпоинте с помощью медиазапроса (mobile-first или desktop-first).",
      instructions: `Сделайте карточки адаптивными. Подойдёт любой подход:
- Mobile-first: по умолчанию одна колонка, затем больше колонок внутри @media (min-width: …).
- Desktop-first: по умолчанию несколько колонок, затем одна колонка внутри @media (max-width: …).
Используйте Grid (grid-template-columns) или Flexbox (flex-direction / flex-basis). Раскладка .cards должна меняться внутри медиазапроса по ширине.`,
      checks: {
        layout: { label: ".cards — grid- или flex-контейнер", hint: "Напишите .cards { display: grid; gap: 1rem; }" },
        gap: { label: "У .cards задан gap", hint: "Напишите .cards { gap: 1rem; }" },
        breakpoint: { label: "Раскладка карточек меняется внутри медиазапроса по ширине", hint: "Напишите @media (min-width: 700px) { .cards { grid-template-columns: repeat(3, 1fr); } }" },
      },
    },
    // ─── Lesson 18 ───
    "css-navbar-stack": {
      title: "Навигационная панель, которая складывается на телефонах",
      description: "Горизонтальная навигационная панель, которая становится вертикальным меню на маленьких экранах.",
      learningObjective: "Менять направление flex-раскладки на брейкпоинте.",
      instructions: `Стилизуйте навигационную панель:
- .site-header и меню (nav ul) — flex-строки на широких экранах.
- На узких экранах пункты меню выстраиваются вертикально: внутри @media (max-width: …) задайте flex-direction: column для nav ul (или для .site-header).
(Mobile-first тоже подходит: колонка по умолчанию, строка внутри @media (min-width: …).)`,
      checks: {
        "header-flex": { label: ".site-header — flex-контейнер", hint: "Напишите .site-header { display: flex; }" },
        "menu-flex": { label: "Меню (nav ul) — flex-контейнер", hint: "Напишите nav ul { display: flex; gap: 1rem; }" },
        stack: { label: "На узких экранах меню выстраивается вертикально", hint: "Напишите @media (max-width: 640px) { nav ul { flex-direction: column; } }" },
      },
    },
    "css-navbar-toggle": {
      title: "Мобильное меню-переключатель на чистом CSS",
      description: "Меню-«гамбургер», которое открывается и закрывается без JavaScript.",
      learningObjective: "Сочетать чекбокс, его label, :checked и комбинатор соседних элементов, чтобы переключать компонент.",
      instructions: `Создайте меню, которое на телефонах открывается кнопкой.
HTML (уже начат): чекбокс <input type="checkbox" id="menu-toggle">, кнопка <label for="menu-toggle"> и <nav class="menu">.
CSS:
- Визуально скройте чекбокс (opacity: 0 вместе с position: absolute или аналогично), оставив label в роли кнопки.
- .menu по умолчанию скрыто (display: none).
- Когда чекбокс отмечен, покажите меню: #menu-toggle:checked ~ .menu { display: block; } (или flex).
- На широких экранах (@media (min-width: …)) всегда показывайте .menu и скрывайте label.`,
      checks: {
        checkbox: { label: "Чекбокс с id menu-toggle сохранён", hint: `Сохраните <input type="checkbox" id="menu-toggle">.` },
        label: { label: "label для menu-toggle работает как кнопка", hint: `Сохраните <label for="menu-toggle">Menu</label>.` },
        "hide-checkbox": { label: "Чекбокс визуально скрыт", hint: "Напишите #menu-toggle { position: absolute; opacity: 0; }" },
        "menu-hidden": { label: ".menu по умолчанию скрыто", hint: "Напишите .menu { display: none; }" },
        "menu-open": { label: "#menu-toggle:checked ~ .menu показывает меню", hint: "Напишите #menu-toggle:checked ~ .menu { display: block; }" },
        "desktop-menu": { label: "На широких экранах .menu всегда показано", hint: "Напишите @media (min-width: 768px) { .menu { display: flex; } }" },
        "desktop-label": { label: "На широких экранах кнопка меню скрыта", hint: "Напишите @media (min-width: 768px) { .menu-button { display: none; } }" },
      },
    },
    // ─── Lesson 19 ───
    "css-form-states": {
      title: "Состояния формы с псевдоклассами",
      description: "Дайте полям формы обратную связь при фокусе, проверке корректности, для плейсхолдеров и неактивных кнопок.",
      learningObjective: "Использовать :focus-within, :invalid/:valid, ::placeholder и :disabled.",
      instructions: `Стилизуйте форму регистрации (не меняйте HTML).
- .field:focus-within выделяет подпись редактируемого поля (color).
- input:invalid (или :user-invalid) получает красный цвет рамки, input:valid — зелёный.
- Плейсхолдеры приглушённого цвета: input::placeholder.
- Неактивная кнопка выглядит недоступной: button:disabled с opacity или cursor: not-allowed.`,
      checks: {
        "focus-within": { label: ".field:focus-within меняет цвет подписи", hint: "Напишите .field:focus-within label { color: #2563eb; }" },
        invalid: { label: "Некорректные поля получают цвет рамки", hint: "Напишите input:invalid { border-color: #dc2626; }" },
        valid: { label: "Корректные поля получают цвет рамки", hint: "Напишите input:valid { border-color: #16a34a; }" },
        placeholder: { label: "Плейсхолдеры стилизованы через ::placeholder", hint: "Напишите input::placeholder { color: #94a3b8; }" },
        disabled: { label: "Неактивные кнопки выглядят недоступными", hint: "Напишите button:disabled { opacity: 0.5; cursor: not-allowed; }" },
      },
    },
    "css-counters": {
      title: "Нумерованные шаги с CSS-счётчиками",
      description: "Пронумеруйте список шагов собственными стилизованными счётчиками.",
      learningObjective: "Использовать counter-reset, counter-increment и counter() в ::before.",
      instructions: `Замените стандартные номера списка стилизованными "Step 1", "Step 2"…
- Уберите стандартные маркеры у .steps (list-style: none).
- Сбросьте счётчик на .steps (counter-reset: step).
- Увеличивайте его на каждом .steps li (counter-increment: step).
- Выведите его с помощью .steps li::before { content: "Step " counter(step); }.`,
      checks: {
        "no-markers": { label: "У .steps нет стандартных маркеров", hint: "Напишите .steps { list-style: none; }" },
        reset: { label: ".steps сбрасывает счётчик", hint: "Напишите .steps { counter-reset: step; }" },
        increment: { label: "Каждый пункт увеличивает счётчик", hint: "Напишите .steps li { counter-increment: step; }" },
        content: { label: "li::before выводит счётчик через counter()", hint: `Напишите .steps li::before { content: "Step " counter(step) ": "; }` },
      },
    },
    "css-tooltip": {
      title: "Всплывающая подсказка на чистом CSS",
      description: "Показывайте подсказку из data-атрибута при наведении и фокусе.",
      learningObjective: "Использовать attr() в генерируемом контенте и показывать его при :hover/:focus-visible.",
      instructions: `Создайте всплывающие подсказки для элементов с атрибутом data-tooltip.
- [data-tooltip] — контекст позиционирования (position: relative).
- [data-tooltip]::after выводит текст: content: attr(data-tooltip); и позиционирован абсолютно.
- По умолчанию подсказка скрыта (opacity: 0 или visibility: hidden) …
- … и видна при наведении: [data-tooltip]:hover::after (добавьте и :focus-visible для пользователей клавиатуры).`,
      checks: {
        relative: { label: "[data-tooltip] имеет position: relative", hint: "Напишите [data-tooltip] { position: relative; }" },
        attr: { label: "::after выводит attr(data-tooltip)", hint: "Напишите [data-tooltip]::after { content: attr(data-tooltip); }" },
        absolute: { label: "Подсказка позиционирована абсолютно", hint: "Напишите [data-tooltip]::after { position: absolute; bottom: 100%; }" },
        hidden: { label: "По умолчанию подсказка скрыта", hint: "Напишите [data-tooltip]::after { opacity: 0; }" },
        shown: { label: "Подсказка появляется при :hover", hint: "Напишите [data-tooltip]:hover::after { opacity: 1; }" },
      },
    },
    // ─── Lesson 20 ───
    "css-hover-transition": {
      title: "Карточка, приподнимающаяся при наведении",
      description: "Сделайте так, чтобы карточка плавно приподнималась при наведении.",
      learningObjective: "Анимировать смену состояний с помощью transition и transform.",
      instructions: `Сделайте так, чтобы .card реагировала на мышь.
- У .card есть transition (например, transition: transform 200ms ease, box-shadow 200ms ease).
- При .card:hover сдвиньте или масштабируйте её с помощью transform (translateY(-4px) или scale(1.03)).
- При .card:hover задайте ей более сильную box-shadow.`,
      checks: {
        transition: { label: "У .card задан transition", hint: "Напишите .card { transition: transform 200ms ease, box-shadow 200ms ease; }" },
        transform: { label: ".card:hover сдвигает или масштабирует карточку", hint: "Напишите .card:hover { transform: translateY(-4px); }" },
        shadow: { label: "У .card:hover более сильная box-shadow", hint: "Напишите .card:hover { box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2); }" },
      },
    },
    "css-keyframes-spinner": {
      title: "Индикатор загрузки",
      description: "Создайте бесконечный индикатор загрузки с помощью @keyframes.",
      learningObjective: "Определять @keyframes и запускать их с помощью свойства animation.",
      instructions: `Превратите .spinner во вращающийся индикатор загрузки.
- Сделайте его кругом: одинаковые width и height, border-radius: 50% и рамка, у которой одна сторона окрашена (например, border-top-color).
- Определите @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } (подойдёт любое имя).
- Запустите её бесконечно: animation: spin 1s linear infinite.`,
      checks: {
        circle: { label: ".spinner — круг", hint: "Напишите .spinner { border-radius: 50%; }" },
        border: { label: "У .spinner есть рамка", hint: "Напишите .spinner { border: 4px solid #e2e8f0; border-top-color: #2563eb; }" },
        keyframes: { label: "Анимация @keyframes определена и используется", hint: "Определите @keyframes spin { … } и используйте её: animation: spin 1s linear infinite;" },
        infinite: { label: "Анимация повторяется бесконечно", hint: "Напишите .spinner { animation: spin 1s linear infinite; }" },
      },
    },
    "css-reduced-motion": {
      title: "Анимация с учётом уменьшения движения",
      description: "Анимируйте точку уведомления и отключите анимацию для тех, кто просит меньше движения.",
      learningObjective: "Использовать prefers-reduced-motion, чтобы сделать анимации доступными.",
      instructions: `Анимируйте точку .pulse и сделайте её доступной.
- Определите анимацию @keyframes (например, масштаб и затухание) не менее чем с двумя шагами и запустите её на .pulse через animation.
- Внутри @media (prefers-reduced-motion: reduce) отключите её для .pulse (animation: none).`,
      checks: {
        keyframes: { label: "Анимация @keyframes определена и используется", hint: "Определите @keyframes pulse { from { … } to { … } } и запустите её на .pulse." },
        animated: { label: ".pulse запускает анимацию", hint: "Напишите .pulse { animation: pulse 1.2s ease-in-out infinite; }" },
        reduced: { label: "prefers-reduced-motion: reduce отключает анимацию", hint: "Напишите @media (prefers-reduced-motion: reduce) { .pulse { animation: none; } }" },
      },
    },
    // ─── Lesson 21 ───
    "css-bem-card": {
      title: "Переведите карточку на BEM",
      description: "Переименуйте запутанный компонент с помощью классов Block__Element--Modifier и плоских селекторов.",
      learningObjective: "Именовать компоненты по BEM (БЭМ) и стилизовать их селекторами из одного класса вместо id и глубокой вложенности.",
      instructions: `Карточка работает, но её именование запутано (camelCase, id, глубокие селекторы). Переработайте HTML и CSS:
- Все классы следуют BEM: блок (card), элементы (card__image, card__title, card__text, card__button) и модификатор (card--featured). Слова в нижнем регистре, соединённые одиночными дефисами.
- Выделенная карточка получает класс-модификатор card--featured вместо id="featured".
- В CSS нет селекторов по id.
- Стилизуйте .card--featured по-другому (например, border-color или background).`,
      checks: {
        "bem-names": { label: "Каждое имя класса следует BEM (block__element--modifier, нижний регистр)", hint: "Переименуйте классы вроде cardTitle в card__title." },
        elements: { label: "Карточки используют card__image, card__title, card__text и card__button", hint: `Используйте class="card__title" и другие классы элементов внутри каждой .card.` },
        modifier: { label: "Выделенная карточка использует модификатор card--featured", hint: `Напишите class="card card--featured" у выделенной карточки.` },
        "no-id": { label: `Выделенная карточка больше не использует id="featured"`, hint: `Удалите id="featured" из HTML.` },
        "no-id-selectors": { label: "В CSS нет селекторов по id", hint: "Замените #featured на .card--featured." },
        "featured-style": { label: ".card--featured стилизован", hint: "Напишите .card--featured { border-color: #f59e0b; }" },
      },
    },
    "css-design-tokens": {
      title: "Дизайн-токены на пользовательских свойствах",
      description: "Оформите тему страницы с помощью пользовательских свойств CSS и тёмного модификатора.",
      learningObjective: "Хранить цвета и отступы в одном месте с помощью пользовательских свойств и переключать темы, переопределяя их.",
      instructions: `Превратите жёстко заданные значения в дизайн-токены.
- На :root определите не менее четырёх пользовательских свойств (например, --color-bg, --color-text, --color-accent, --space-md).
- Используйте их через var() не менее чем в четырёх объявлениях (body, .button…).
- Добавьте класс-модификатор .theme--dark, который переопределяет часть цветовых токенов, и примените его ко второму <section> в HTML.`,
      checks: {
        "root-tokens": { label: "Пользовательские свойства определены на :root", hint: "Напишите :root { --color-bg: #ffffff; … }" },
        "tokens-used": { label: "Не менее четырёх токенов, используемых через var() не менее чем в четырёх объявлениях", hint: "Напишите .theme { background: var(--color-bg); color: var(--color-text); } и так далее." },
        "dark-modifier": { label: ".theme--dark переопределяет токены", hint: "Напишите .theme--dark { --color-bg: #0f172a; --color-text: #f8fafc; }" },
        "dark-used": { label: "Второй section использует theme--dark", hint: `Напишите <section class="theme theme--dark">.` },
      },
    },
    "css-button-component": {
      title: "Переиспользуемый компонент кнопки",
      description: "Создайте один блок кнопки с вариантами вместо разовых стилей.",
      learningObjective: "Проектировать переиспользуемый компонент с базовым классом, модификаторами и состояниями.",
      instructions: `Создайте компонент кнопки, который используется три раза.
- HTML: три ссылки или кнопки, у каждой class="button" плюс модификатор: button--primary, button--secondary и button--danger (по одному каждого).
- CSS: .button содержит общие стили (padding и border-radius).
- Каждый модификатор меняет только то, что отличается (например, background или цвет рамки).
- У .button есть состояние :hover.
- Селекторы должны быть плоскими: никаких селекторов с уточнением по элементу вроде a.button.
- Все имена классов следуют BEM.`,
      checks: {
        three: { label: "Три элемента используют класс .button", hint: `Напишите class="button button--primary" и так далее.` },
        primary: { label: "Одна кнопка использует button--primary", hint: `Добавьте class="button button--primary".` },
        secondary: { label: "Одна кнопка использует button--secondary", hint: `Добавьте class="button button--secondary".` },
        danger: { label: "Одна кнопка использует button--danger", hint: `Добавьте class="button button--danger".` },
        base: { label: "У .button общий padding", hint: "Напишите .button { padding: 0.5rem 1rem; }" },
        radius: { label: "У .button задан border-radius", hint: "Напишите .button { border-radius: 8px; }" },
        variants: { label: "Модификаторы меняют background или цвет рамки", hint: "Напишите .button--primary { background: #2563eb; }" },
        hover: { label: "У .button есть состояние :hover", hint: "Напишите .button:hover { filter: brightness(1.1); }" },
        flat: { label: "Нет селекторов с уточнением по элементу вроде a.button", hint: "Пишите .button, а не a.button или button.button." },
        bem: { label: "Все имена классов следуют BEM", hint: "Используйте имена block__element--modifier в нижнем регистре." },
      },
    },
  },
};
