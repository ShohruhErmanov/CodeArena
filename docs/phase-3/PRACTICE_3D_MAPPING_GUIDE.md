# Practice ↔ 3D city: mapping guide

Audience: the developer who will place the HTML, CSS and JavaScript practice inside the 3D city. This is a
contract, not an implementation: no 3D code was changed for it. The API it relies on is described
in [PRACTICE_API_INTEGRATION_GUIDE.md](PRACTICE_API_INTEGRATION_GUIDE.md). The tables below were
generated from the seed files (`backend/prisma/seed-data/practice/`, including `i18n/uz.ts` and
`i18n/ru.ts`) on 2026-12-18; the seed files stay the source of truth.

Updated 2026-12-19: JavaScript practice (lessons 24–41, track `JAVASCRIPT`) was added to the tables from the
same seed files on branch `feat/assessment-authoring`, and the `learning-academy` building is now a Blender-made model.

## 1. The hierarchy

```
City
└── FRONTEND (parent area, one per city)
    ├── html        neighborhood: lessons 1–5   (13 challenges)
    ├── css         neighborhood: lessons 6–11, 14–21 (37 challenges)
    ├── javascript  neighborhood: lessons 24–41 (49 challenges)
    └── react       neighborhood: no lessons yet (reserved)
        └── Building = one lesson        (key: lesson number)
            └── Interactive object = one challenge (key: challenge code)
```

The conceptual chain the brief asked for, with the identifiers that exist today:

```
3D building  →  lesson key  →  lesson         →  challenge code       →  challenge
learning-…      number: 6      CatalogLesson     "css-first-styles"      /practice/frontend/css-first-styles
```

Rules:

- **FRONTEND is one area.** HTML, CSS and JavaScript are neighborhoods inside it, not separate cities.
  React is a future neighborhood of the same area; do not add a city per technology.
- **Neighborhood comes from the lesson's `track`** (`HTML` → `html`, `CSS` → `css`, `JAVASCRIPT` → `javascript`). The API has no
  neighborhood field; derive it with a fixed client-side table (section 6). A future technology
  needs a new `PracticeTrack` enum value on the server first (a schema change, see section 8).
- **Never key anything by a display name.** Titles are translated per request and may be edited;
  `number` and `code` do not change.
- **The 3D layer only reads.** It never submits, never computes XP, never decides locks itself
  (it shows the server's `state`), and never writes completions.

## 2. Stable identifiers

| Level | Identifier | Where it comes from | Stability |
|---|---|---|---|
| Parent area | `frontend` | client constant; matches the route `/practice/frontend` | stable (client-owned) |
| Neighborhood | `html`, `css`, `javascript` (`react` reserved) | derived from lesson `track` (`HTML`, `CSS`, `JAVASCRIPT`) | stable; the enum is in the DB schema |
| Lesson / building | `number` (1–41) | `practice_lessons.number`, unique; the seed upserts by it | stable; the seed never renumbers |
| Challenge / object | `code`, e.g. `css-first-styles` | `practice_challenges.code`, unique, `^[a-z0-9-]{3,80}$` | stable: "never rename a published challenge" (progress refers to it) |
| Display label | `title` | API response, localized by `Accept-Language` | **not** an identifier |

There is **no lesson code/slug** today. Use the number. A 3D object id can be derived, for example
`frontend/css/lesson-6` and `frontend/css/lesson-6/css-first-styles`, but that string is the 3D
layer's own and must be built from `number` and `code`, never from titles.

## 3. Lessons (buildings)

| Lesson | Track (from API) | Neighborhood | Status | Challenges | Title (en / uz / ru) |
|---|---|---|---|---|---|
| 1 | HTML | `html` | ACTIVE | 3 | Introduction to Frontend Development / Frontend dasturlashga kirish / Введение во фронтенд-разработку |
| 2 | HTML | `html` | ACTIVE | 2 | HTML Structure and Content Pages / HTML tuzilmasi va kontent sahifalari / Структура HTML и контентные страницы |
| 3 | HTML | `html` | ACTIVE | 3 | Links, Images and Media Elements / Havolalar, rasmlar va media elementlar / Ссылки, изображения и медиаэлементы |
| 4 | HTML | `html` | ACTIVE | 2 | Semantic HTML and Multi-page Websites / Semantik HTML va koʻp sahifali saytlar / Семантический HTML и многостраничные сайты |
| 5 | HTML | `html` | ACTIVE | 3 | Tables, Forms and Maps / Jadvallar, formalar va xaritalar / Таблицы, формы и карты |
| 6 | CSS | `css` | ACTIVE | 3 | CSS Fundamentals and Selectors / CSS asoslari va selektorlar / Основы CSS и селекторы |
| 7 | CSS | `css` | ACTIVE | 2 | Colors, Backgrounds and CSS Units / Ranglar, fonlar va CSS oʻlchov birliklari / Цвета, фоны и единицы измерения CSS |
| 8 | CSS | `css` | ACTIVE | 2 | Box Model and Professional Cards / Box model va professional kartalar / Блочная модель и профессиональные карточки |
| 9 | CSS | `css` | ACTIVE | 3 | Display and Flexbox / Display va Flexbox / Display и Flexbox |
| 10 | CSS | `css` | ACTIVE | 3 | Advanced Flexbox Practice / Flexbox boʻyicha ilgʻor amaliyot / Продвинутая практика Flexbox |
| 11 | CSS | `css` | ACTIVE | 2 | Converting Figma Designs into HTML Structures / Figma dizaynlarini HTML tuzilmasiga aylantirish / Перевод макетов Figma в HTML-структуру |
| 12 | GIT | none | UNSUPPORTED | 0 | Git and Project History / Git va loyiha tarixi / Git и история проекта |
| 13 | null | none | PLACEHOLDER | 0 | — / — / — |
| 14 | CSS | `css` | ACTIVE | 3 | CSS Position and Layers / CSS position va qatlamlar / Позиционирование в CSS и слои |
| 15 | CSS | `css` | ACTIVE | 3 | Pseudo-classes and Pseudo-elements / Psevdo-klasslar va psevdo-elementlar / Псевдоклассы и псевдоэлементы |
| 16 | CSS | `css` | ACTIVE | 3 | Flexbox and Grid Combination / Flexbox va Grid uygʻunligi / Сочетание Flexbox и Grid |
| 17 | CSS | `css` | ACTIVE | 2 | Responsive Design / Moslashuvchan (responsive) dizayn / Адаптивный дизайн |
| 18 | CSS | `css` | ACTIVE | 2 | Responsive Navbar and Components / Moslashuvchan navbar va komponentlar / Адаптивная навигационная панель и компоненты |
| 19 | CSS | `css` | ACTIVE | 3 | Pseudo-classes and Pseudo-elements: Advanced Practice / Psevdo-klasslar va psevdo-elementlar: ilgʻor amaliyot / Псевдоклассы и псевдоэлементы: продвинутая практика |
| 20 | CSS | `css` | ACTIVE | 3 | Transform, Transition and Animation / Transform, transition va animatsiya / Transform, Transition и Animation |
| 21 | CSS | `css` | ACTIVE | 3 | CSS Architecture and BEM / CSS arxitekturasi va BEM / Архитектура CSS и BEM |
| 22 | GIT | none | UNSUPPORTED | 0 | Git and Project History (Part 2) / Git va loyiha tarixi (2-qism) / Git и история проекта (часть 2) |
| 23 | GIT | none | UNSUPPORTED | 0 | GitHub and GitHub Pages / GitHub va GitHub Pages / GitHub и GitHub Pages |
| 24 | JAVASCRIPT | `javascript` | ACTIVE | 2 | Introduction to JavaScript / JavaScript bilan tanishuv / Знакомство с JavaScript |
| 25 | JAVASCRIPT | `javascript` | ACTIVE | 2 | Variables and Data Types / Oʻzgaruvchilar va maʼlumot turlari / Переменные и типы данных |
| 26 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Operators / Operatorlar / Операторы |
| 27 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Conditional Statements / Shart operatorlari / Условные операторы |
| 28 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Loops / Sikllar / Циклы |
| 29 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Functions and Scope / Funksiyalar va scope / Функции и область видимости |
| 30 | JAVASCRIPT | `javascript` | ACTIVE | 2 | Practice: Form Validation / Amaliyot: forma tekshiruvi / Практика: проверка формы |
| 31 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Modern Array Methods / Zamonaviy array metodlari / Современные методы массивов |
| 32 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Objects / Obyektlar / Объекты |
| 33 | JAVASCRIPT | `javascript` | ACTIVE | 2 | Modern JavaScript: ES6+ and Quiz / Zamonaviy JavaScript: ES6+ va Quiz / Современный JavaScript: ES6+ и викторина |
| 34 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Selecting Page Elements with the DOM / DOM: sahifa elementlarini tanlash / DOM: выбор элементов страницы |
| 35 | JAVASCRIPT | `javascript` | ACTIVE | 2 | Creating Elements / Element yaratish / Создание элементов |
| 36 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Responding to User Actions / Foydalanuvchi harakatiga javob berish / Реакция на действия пользователя |
| 37 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Building a Carousel / Carousel yaratish / Создание карусели |
| 38 | JAVASCRIPT | `javascript` | ACTIVE | 3 | JSON and LocalStorage / JSON va LocalStorage / JSON и LocalStorage |
| 39 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Advanced Functions / Advanced Functions / Продвинутые функции |
| 40 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Classes and Object-Oriented Programming / Class va OOP asoslari / Классы и основы ООП |
| 41 | JAVASCRIPT | `javascript` | ACTIVE | 3 | Asynchronous JavaScript / Asinxron JavaScript / Асинхронный JavaScript |

Special lessons:

- **12, 22, 23 (`GIT`, `UNSUPPORTED`)**: listed by the API with an explanatory `note` and no
  challenges (Git needs a terminal sandbox that does not exist yet). Git is not HTML or CSS and is
  arguably not a frontend neighborhood. **Open decision for the product owner:** hide these, or show
  them as a closed "coming later" building outside the html/css neighborhoods. Do not invent
  challenges for them.
- **13 (`PLACEHOLDER`, `track: null`, `title: null`)**: reserved; its content was never supplied.
  Do not give it a neighborhood or invent a title. Hide it, or show a neutral "reserved" plot.
- Lesson numbers have gaps inside a neighborhood (css: 6–11, then 14–21). Place buildings by number
  order, not by assuming consecutive numbers. The `javascript` lessons are 24–41.

## 4. Challenges (interactive objects)

Display labels are shown en / uz / ru exactly as the API returns them for that language. The
prerequisite column is the unlock order; the server enforces it.

| Parent area | Neighborhood | Lesson | Challenge code | Display label (en / uz / ru) | Prerequisites | XP |
|---|---|---|---|---|---|---|
| `frontend` | `html` | 1 | `html-first-document` | Your first HTML document / Birinchi HTML hujjatingiz / Ваш первый HTML-документ | none | 10 |
| `frontend` | `html` | 1 | `html-headings-hierarchy` | Headings and paragraphs / Sarlavhalar va paragraflar / Заголовки и абзацы | `html-first-document` | 10 |
| `frontend` | `html` | 1 | `html-text-formatting` | Emphasise important words / Muhim soʻzlarni ajratib koʻrsating / Выделите важные слова | `html-first-document` | 10 |
| `frontend` | `html` | 2 | `html-article-page` | A content page: blog article / Kontent sahifasi: blog maqolasi / Контентная страница: статья в блоге | `html-first-document` | 10 |
| `frontend` | `html` | 2 | `html-lists` | Lists: a recipe page / Roʻyxatlar: retsept sahifasi / Списки: страница с рецептом | `html-article-page` | 10 |
| `frontend` | `html` | 3 | `html-links` | Links: in-page, external and email / Havolalar: sahifa ichidagi, tashqi va email / Ссылки: внутри страницы, внешние и на почту | `html-article-page` | 20 |
| `frontend` | `html` | 3 | `html-images` | Image gallery with captions / Izohli rasmlar galereyasi / Галерея изображений с подписями | `html-links` | 20 |
| `frontend` | `html` | 3 | `html-media` | Video and audio players / Video va audio pleyerlar / Видео- и аудиоплееры | `html-links` | 20 |
| `frontend` | `html` | 4 | `html-semantic-layout` | Semantic page layout / Semantik sahifa joylashuvi / Семантическая разметка страницы | `html-lists` | 20 |
| `frontend` | `html` | 4 | `html-multipage-nav` | Navigation for a multi-page site / Koʻp sahifali sayt uchun navigatsiya / Навигация для многостраничного сайта | `html-semantic-layout` | 20 |
| `frontend` | `html` | 5 | `html-table-schedule` | Class schedule table / Dars jadvali / Таблица с расписанием занятий | `html-semantic-layout` | 20 |
| `frontend` | `html` | 5 | `html-registration-form` | Registration form / Roʻyxatdan oʻtish formasi / Форма регистрации | `html-table-schedule` | 20 |
| `frontend` | `html` | 5 | `html-contact-map` | Contact section with a map / Xaritali aloqa boʻlimi / Раздел контактов с картой | `html-table-schedule` | 20 |
| `frontend` | `css` | 6 | `css-first-styles` | Style your first page / Birinchi sahifangizga stil bering / Стилизуйте свою первую страницу | `html-table-schedule` | 20 |
| `frontend` | `css` | 6 | `css-selectors` | Class, id and descendant selectors / Class, id va descendant selektorlar / Селекторы по классу, id и потомку | `css-first-styles` | 20 |
| `frontend` | `css` | 6 | `css-attribute-child-selectors` | Attribute and child selectors / Atribut va child selektorlar / Селекторы атрибутов и дочерних элементов | `css-first-styles` | 20 |
| `frontend` | `css` | 7 | `css-colors-units` | Colours and units / Ranglar va oʻlchov birliklari / Цвета и единицы измерения | `css-first-styles` | 20 |
| `frontend` | `css` | 7 | `css-hero-background` | Hero section with a gradient / Gradientli hero boʻlimi / Hero-секция с градиентом | `css-colors-units` | 20 |
| `frontend` | `css` | 8 | `css-box-model` | The box model / Box model / Блочная модель | `css-colors-units` | 20 |
| `frontend` | `css` | 8 | `css-profile-card` | Professional profile card / Professional profil kartasi / Профессиональная карточка профиля | `css-box-model` | 20 |
| `frontend` | `css` | 9 | `css-display-basics` | block, inline, inline-block and none / block, inline, inline-block va none / block, inline, inline-block и none | `css-box-model` | 20 |
| `frontend` | `css` | 9 | `css-flex-navbar` | Flexbox navigation bar / Flexbox navigatsiya paneli / Навигационная панель на Flexbox | `css-display-basics` | 35 |
| `frontend` | `css` | 9 | `css-flex-cards-row` | A row of equal cards / Teng kartalar qatori / Ряд одинаковых карточек | `css-display-basics` | 35 |
| `frontend` | `css` | 10 | `css-flex-centering` | Perfect centering / Mukammal markazlash / Идеальное центрирование | `css-flex-navbar` | 35 |
| `frontend` | `css` | 10 | `css-flex-wrap-gallery` | Wrapping photo gallery / Qatorga oʻtadigan fotogalereya / Фотогалерея с переносом | `css-flex-centering` | 35 |
| `frontend` | `css` | 10 | `css-flex-sidebar-layout` | Sidebar and content layout / Sidebar va kontent joylashuvi / Раскладка с боковой панелью и контентом | `css-flex-centering` | 35 |
| `frontend` | `css` | 11 | `figma-landing-hero` | From design to code: landing hero / Dizayndan kodga: landing hero / От макета к коду: hero лендинга | `css-flex-centering` | 35 |
| `frontend` | `css` | 11 | `figma-feature-grid` | From design to code: feature section / Dizayndan kodga: imkoniyatlar boʻlimi / От макета к коду: секция преимуществ | `figma-landing-hero` | 35 |
| — | none | 12 (UNSUPPORTED) | — | Git and Project History | — | — |
| — | none | 13 (PLACEHOLDER) | — | — | — | — |
| `frontend` | `css` | 14 | `css-position-badge` | Notification badge / Bildirishnoma belgisi (badge) / Значок уведомлений | `figma-landing-hero` | 35 |
| `frontend` | `css` | 14 | `css-sticky-header` | Sticky header / Yopishqoq (sticky) header / Липкая шапка | `css-position-badge` | 35 |
| `frontend` | `css` | 14 | `css-modal-overlay` | Modal overlay and layers / Modal overlay va qatlamlar / Оверлей модального окна и слои | `css-position-badge` | 35 |
| `frontend` | `css` | 15 | `css-link-states` | Link and button states / Havola va tugma holatlari / Состояния ссылок и кнопок | `css-position-badge` | 35 |
| `frontend` | `css` | 15 | `css-structural-pseudo` | Zebra list with structural pseudo-classes / Strukturaviy psevdo-klasslar bilan zebra roʻyxat / Полосатый список со структурными псевдоклассами | `css-link-states` | 35 |
| `frontend` | `css` | 15 | `css-before-after` | Decorations with ::before and ::after / ::before va ::after bilan bezaklar / Украшения с ::before и ::after | `css-link-states` | 35 |
| `frontend` | `css` | 16 | `css-grid-gallery` | Grid gallery / Grid galereya / Галерея на Grid | `css-link-states` | 35 |
| `frontend` | `css` | 16 | `css-grid-areas` | Page layout with grid areas / Grid hududlari bilan sahifa joylashuvi / Раскладка страницы с grid-областями | `css-grid-gallery` | 35 |
| `frontend` | `css` | 16 | `css-grid-flex-dashboard` | Dashboard: Grid outside, Flexbox inside / Dashboard: tashqarida Grid, ichkarida Flexbox / Дашборд: Grid снаружи, Flexbox внутри | `css-grid-gallery`, `css-flex-cards-row` | 50 |
| `frontend` | `css` | 17 | `css-responsive-basics` | Responsive basics / Moslashuvchan dizayn asoslari / Основы адаптивности | `css-grid-gallery` | 35 |
| `frontend` | `css` | 17 | `css-responsive-cards` | Cards that adapt to the screen / Ekranga moslashadigan kartalar / Карточки, которые подстраиваются под экран | `css-responsive-basics` | 35 |
| `frontend` | `css` | 18 | `css-navbar-stack` | Navbar that stacks on phones / Telefonlarda ustma-ust turadigan navbar / Навигационная панель, которая складывается на телефонах | `css-responsive-basics`, `css-flex-navbar` | 35 |
| `frontend` | `css` | 18 | `css-navbar-toggle` | CSS-only mobile menu toggle / Faqat CSS bilan mobil menyu tugmasi / Мобильное меню-переключатель на чистом CSS | `css-navbar-stack` | 50 |
| `frontend` | `css` | 19 | `css-form-states` | Form states with pseudo-classes / Psevdo-klasslar bilan forma holatlari / Состояния формы с псевдоклассами | `css-navbar-stack` | 35 |
| `frontend` | `css` | 19 | `css-counters` | Numbered steps with CSS counters / CSS hisoblagichlari bilan raqamlangan qadamlar / Нумерованные шаги с CSS-счётчиками | `css-form-states` | 50 |
| `frontend` | `css` | 19 | `css-tooltip` | Pure CSS tooltip / Sof CSS tooltip / Всплывающая подсказка на чистом CSS | `css-form-states` | 50 |
| `frontend` | `css` | 20 | `css-hover-transition` | Hover lift card / Hover da koʻtariladigan karta / Карточка, приподнимающаяся при наведении | `css-form-states` | 35 |
| `frontend` | `css` | 20 | `css-keyframes-spinner` | Loading spinner / Yuklanish spinneri / Индикатор загрузки | `css-hover-transition` | 35 |
| `frontend` | `css` | 20 | `css-reduced-motion` | Animation that respects reduced motion / Kamaytirilgan harakatni hurmat qiladigan animatsiya / Анимация с учётом уменьшения движения | `css-hover-transition` | 50 |
| `frontend` | `css` | 21 | `css-bem-card` | Refactor a card to BEM / Kartani BEM ga oʻtkazing / Переведите карточку на BEM | `css-hover-transition` | 50 |
| `frontend` | `css` | 21 | `css-design-tokens` | Design tokens with custom properties / Custom properties bilan dizayn tokenlari / Дизайн-токены на пользовательских свойствах | `css-bem-card` | 50 |
| `frontend` | `css` | 21 | `css-button-component` | Reusable button component / Qayta ishlatiladigan tugma komponenti / Переиспользуемый компонент кнопки | `css-bem-card` | 50 |
| — | none | 22 (UNSUPPORTED) | — | Git and Project History (Part 2) | — | — |
| — | none | 23 (UNSUPPORTED) | — | GitHub and GitHub Pages | — | — |
| `frontend` | `javascript` | 24 | `js-first-output` | Say hello to the console / Konsolga salom bering / Поздоровайтесь с консолью | none | 10 |
| `frontend` | `javascript` | 24 | `js-about-me` | Five facts about me / Men haqimda beshta fakt / Пять фактов обо мне | `js-first-output` | 10 |
| `frontend` | `javascript` | 25 | `js-profile-variables` | A student profile in variables / Oʻzgaruvchilarda oʻquvchi profili / Профиль ученика в переменных | `js-first-output` | 10 |
| `frontend` | `javascript` | 25 | `js-typeof-product` | Which type is it? / Bu qaysi tur? / Какой это тип? | `js-profile-variables` | 10 |
| `frontend` | `javascript` | 26 | `js-order-total` | The price of an order / Buyurtma narxi / Стоимость заказа | `js-profile-variables` | 10 |
| `frontend` | `javascript` | 26 | `js-convert-types` | Text from a form, numbers for maths / Formadan matn, hisobga son / Текст из формы, числа для расчётов | `js-order-total` | 10 |
| `frontend` | `javascript` | 26 | `js-course-receipt` | A course receipt / Kurs cheki / Чек за курс | `js-order-total` | 20 |
| `frontend` | `javascript` | 27 | `js-login-check` | Check a login / Loginni tekshiring / Проверка входа | `js-order-total` | 20 |
| `frontend` | `javascript` | 27 | `js-grade-letter` | From score to grade / Balldan bahoga / От баллов к оценке | `js-login-check` | 20 |
| `frontend` | `javascript` | 27 | `js-weekday-switch` | Name the day / Hafta kunini ayting / Назовите день | `js-login-check` | 20 |
| `frontend` | `javascript` | 28 | `js-sum-range` | Add up the numbers / Sonlarni qoʻshing / Сложите числа | `js-login-check` | 20 |
| `frontend` | `javascript` | 28 | `js-multiplication-table` | Print a multiplication table / Koʻpaytirish jadvalini chiqaring / Напечатайте таблицу умножения | `js-sum-range` | 20 |
| `frontend` | `javascript` | 28 | `js-break-continue` | Skip one, stop early / Birini tashlab ket, erta toʻxta / Пропустить одно, остановиться раньше | `js-sum-range` | 20 |
| `frontend` | `javascript` | 29 | `js-calculator` | A calculator of functions / Funksiyalardan kalkulyator / Калькулятор из функций | `js-sum-range` | 20 |
| `frontend` | `javascript` | 29 | `js-arrow-greeting` | Arrows and default values / Arrow funksiya va default qiymat / Стрелки и значения по умолчанию | `js-calculator` | 20 |
| `frontend` | `javascript` | 29 | `js-currency-scope` | A currency converter with clean scope / Toza scope’li valyuta konvertori / Конвертер валют с чистой областью видимости | `js-calculator` | 35 |
| `frontend` | `javascript` | 30 | `js-validate-fields` | Is this field valid? / Bu maydon toʻgʻrimi? / Верно ли заполнено поле? | `js-calculator` | 20 |
| `frontend` | `javascript` | 30 | `js-validate-form` | Errors for the whole form / Butun forma uchun xatolar / Ошибки всей формы | `js-validate-fields` | 35 |
| `frontend` | `javascript` | 31 | `js-map-filter` | New prices, cheap products / Yangi narxlar, arzon mahsulotlar / Новые цены, дешёвые товары | `js-validate-fields` | 20 |
| `frontend` | `javascript` | 31 | `js-find-some-every` | Ask questions about a list / Roʻyxatga savol bering / Задайте вопросы списку | `js-map-filter` | 20 |
| `frontend` | `javascript` | 31 | `js-sales-report` | The shop report / Doʻkon hisoboti / Отчёт магазина | `js-map-filter` | 35 |
| `frontend` | `javascript` | 32 | `js-news-object` | One news item as an object / Bitta yangilik — bitta obyekt / Новость как объект | `js-map-filter` | 20 |
| `frontend` | `javascript` | 32 | `js-dynamic-keys` | Keys you do not know yet / Hali nomaʼlum kalitlar / Ключи, которые ещё неизвестны | `js-news-object` | 20 |
| `frontend` | `javascript` | 32 | `js-news-statistics` | Statistics of a news list / Yangiliklar statistikasi / Статистика списка новостей | `js-news-object` | 35 |
| `frontend` | `javascript` | 33 | `js-es6-toolkit` | The ES6+ toolkit / ES6+ asboblari / Набор инструментов ES6+ | `js-news-object` | 20 |
| `frontend` | `javascript` | 33 | `js-quiz-engine` | The engine of a quiz / Quiz dvigateli / Движок викторины | `js-es6-toolkit` | 35 |
| `frontend` | `javascript` | 34 | `js-dom-edit-card` | Change a profile card / Profil kartasini oʻzgartiring / Измените карточку профиля | `js-es6-toolkit` | 20 |
| `frontend` | `javascript` | 34 | `js-dom-query-all` | Mark every product on sale / Chegirmadagi mahsulotlarni belgilang / Отметьте все товары со скидкой | `js-dom-edit-card` | 20 |
| `frontend` | `javascript` | 34 | `js-theme-toggle` | A dark mode button / Dark mode tugmasi / Кнопка тёмной темы | `js-dom-edit-card` | 35 |
| `frontend` | `javascript` | 35 | `js-render-news` | Cards from an array / Array’dan kartalar / Карточки из массива | `js-dom-edit-card` | 35 |
| `frontend` | `javascript` | 35 | `js-news-prepend-remove` | Add on top, remove with a button / Tepaga qoʻshing, tugma bilan oʻchiring / Добавить сверху, удалить кнопкой | `js-render-news` | 35 |
| `frontend` | `javascript` | 36 | `js-modal-window` | A modal window / Modal oyna / Модальное окно | `js-render-news` | 35 |
| `frontend` | `javascript` | 36 | `js-live-form` | A form that reacts at once / Darhol javob beradigan forma / Форма, которая реагирует сразу | `js-modal-window` | 35 |
| `frontend` | `javascript` | 36 | `js-like-delegation` | One listener for every like / Barcha like uchun bitta tinglovchi / Один обработчик на все лайки | `js-modal-window` | 50 |
| `frontend` | `javascript` | 37 | `js-carousel-next-prev` | Next and previous slides / Keyingi va oldingi slayd / Следующий и предыдущий слайд | `js-modal-window` | 35 |
| `frontend` | `javascript` | 37 | `js-carousel-dots` | Carousel indicators / Carousel indikatorlari / Индикаторы карусели | `js-carousel-next-prev` | 35 |
| `frontend` | `javascript` | 37 | `js-carousel-autoplay` | Autoplay with a pause / Pauzali autoplay / Автопрокрутка с паузой | `js-carousel-next-prev` | 50 |
| `frontend` | `javascript` | 38 | `js-json-storage` | Save and load with JSON / JSON bilan saqlang va oʻqing / Сохраняйте и загружайте через JSON | `js-carousel-next-prev` | 35 |
| `frontend` | `javascript` | 38 | `js-todo-filter` | Filter and search tasks / Vazifalarni filtrlang va qidiring / Фильтр и поиск задач | `js-json-storage` | 35 |
| `frontend` | `javascript` | 38 | `js-todo-app` | A to-do app that remembers / Eslab qoladigan to-do ilova / Список задач, который всё помнит | `js-json-storage` | 50 |
| `frontend` | `javascript` | 39 | `js-callback-render` | Functions that take functions / Funksiya oladigan funksiyalar / Функции, принимающие функции | `js-json-storage` | 35 |
| `frontend` | `javascript` | 39 | `js-closure-counter` | Counters with a memory / Xotirali sanagichlar / Счётчики с памятью | `js-callback-render` | 35 |
| `frontend` | `javascript` | 39 | `js-pure-helpers` | A helper library of pure functions / Pure funksiyalar toʻplami / Библиотека чистых функций | `js-callback-render` | 50 |
| `frontend` | `javascript` | 40 | `js-student-class` | Student and Course classes / Student va Course class’lari / Классы Student и Course | `js-callback-render` | 35 |
| `frontend` | `javascript` | 40 | `js-class-inheritance` | Inherit and extend / Meros oling va kengaytiring / Наследуйте и расширяйте | `js-student-class` | 35 |
| `frontend` | `javascript` | 40 | `js-shopping-cart` | A shopping cart / Xarid savati / Корзина покупок | `js-student-class` | 50 |
| `frontend` | `javascript` | 41 | `js-promise-server` | A pretend server / Soxta server / Понарошечный сервер | `js-student-class` | 35 |
| `frontend` | `javascript` | 41 | `js-async-await` | await, catch, finally / await, catch, finally / await, catch, finally | `js-promise-server` | 35 |
| `frontend` | `javascript` | 41 | `js-retry-interface` | Loading, success, error, retry / Loading, success, error, retry / Загрузка, успех, ошибка, повтор | `js-promise-server` | 50 |

Totals: 99 challenges (13 html, 37 css, 49 javascript), 2,905 XP (BEGINNER 10, EASY 20, INTERMEDIATE 35,
ADVANCED 50, awarded once per user and challenge). On 2026-12-18, before JavaScript, it was 50 challenges and 1,505 XP.

## 5. States: how each one should look

Use the `state` the API returns for the signed-in user. Do not recompute it from prerequisites.

| API data | Object state | Suggested presentation | On interact |
|---|---|---|---|
| `state: "COMPLETED"`, `completedAt` set | Completed | Lit / checkmark / earned colour; show `xpReward` as earned | Open `/practice/frontend/:code` (learner can review and resubmit; no extra XP) |
| `state: "AVAILABLE"` | Available | Normal, highlighted as "next"; show `xpReward` and `estimatedMinutes` | Open `/practice/frontend/:code` |
| `state: "LOCKED"` | Locked | Dimmed / padlock; list `prerequisites[].title` where `completed === false` | Do not open; show what to finish first. If opened anyway, the page shows the server's lock message |
| `authorAccess: true` (admins) | Same as above | Optionally mark that locks are bypassed | Locked challenges open for admins |
| Lesson `status !== "ACTIVE"` | Building closed | Show `note` (already localized) | Nothing to open |

Building-level state can be derived from its challenges: completed when every challenge is
`COMPLETED`, available when any is `AVAILABLE`, otherwise locked. Neighborhood progress can be
summed the same way; global practice progress is `progress` in the catalogue.

Refresh: states change only after a submission on the Practice page. Refetch the catalogue when the
player returns to the city (or on focus); do not update states optimistically.

## 6. Recommended client-side mapping (not implemented)

A single typed table owned by the 3D feature, keyed by identifiers only:

```ts
// Illustrative; not in the codebase.
type FrontendNeighborhood = "html" | "css" | "javascript" | "react";

const NEIGHBORHOOD_BY_TRACK: Partial<Record<PracticeTrack, FrontendNeighborhood>> = {
  HTML: "html",
  CSS: "css",
  JAVASCRIPT: "javascript",
  // GIT: deliberately unmapped (see lessons 12, 22, 23)
};

interface LessonPlacement {
  lessonNumber: number;          // practice_lessons.number
  neighborhood: FrontendNeighborhood;
  buildingId: string;            // the 3D layer's own id, e.g. "frontend-css-lesson-6"
}
```

Join at runtime: `catalog.lessons` → `NEIGHBORHOOD_BY_TRACK[lesson.track]` → placement by
`lesson.number` → objects for `lesson.challenges` by `code`. A lesson in the API that has no
placement should be skipped (and logged in development), so new seed content never breaks the city.
A placement whose lesson is missing from the API should render as closed.

Implemented on 2026-12-19 as the FRONTEND city in the Learning District: see
[docs/3d/FRONTEND_CITY.md](../3d/FRONTEND_CITY.md). The paragraph below describes the world before that.

Relation to the existing world (read-only inspection): the city has a `learning` district
(`src/features/world/config/districts.ts`, status `placeholder`, planned phase 3) with one building,
`learning-academy`, whose location panel is a `"preview"`. Since 2026-12-15 that building is a Blender-made model
(`public/assets/3d/buildings/learning-academy.glb`, asset id `learningAcademy` in
`src/three/loaders/assetRegistry.ts`, made by `scripts/blender/landmark_buildings.py`); its id, footprint and door
point did not change. The FRONTEND area naturally
lives in that district; adding real buildings follows the steps in
[`docs/3d/DISTRICT_SYSTEM.md`](../3d/DISTRICT_SYSTEM.md) ("Expansion plan") and
`InteractiveLocation` in `src/features/locations/registry/locations.ts` (a new panel kind would be
needed for "open challenge"). Where exactly the area sits is the 3D developer's decision.

## 7. Language and labels

- Labels come from the API in the current language: the shared client sends `Accept-Language` from
  `useLocaleStore` (`codearena.locale` in `localStorage`; `en` default, `uz`, `ru`).
- After a language change, refetch the catalogue and replace the labels; identifiers, states and
  placements stay the same. Never translate or match titles on the client.
- Labels of the area and neighborhoods ("Frontend", "HTML", "CSS") are UI text and belong in
  `src/i18n/messages/<area>.ts` (en/uz/ru side by side, `Translation<T>` enforces the keys).
- 3D text labels must render Uzbek ʻ ʼ (U+02BB/U+02BC) and Cyrillic. Reuse the setup in
  `src/features/world/districts/DistrictLabels.tsx` (Chakra Petch for Latin, bundled IBM Plex Sans
  Cyrillic as troika's fallback, nothing fetched from a CDN) and check ʻ ʼ visually.

## 8. Recommendations that need approval (not done)

1. **Optional stable lesson slug.** If the 3D team wants string keys, add a unique `slug` to
   `practice_lessons` (migration + seed + API field). Not needed for correctness: `number` is stable.
2. **Neighborhood on the server.** `JAVASCRIPT` was added to `PracticeTrack` by migration
   `20261218120000_practice_javascript`. When React content arrives, add `REACT` and, if useful, return a
   neighborhood/area field from `GET /api/practice/lessons`. Both are schema/API changes requiring approval and a
   dev-DB backup.
3. **Git lessons.** Decide where (or whether) Git lessons appear in the city.
