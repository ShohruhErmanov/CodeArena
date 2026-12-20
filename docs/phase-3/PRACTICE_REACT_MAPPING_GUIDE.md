# React practice: mapping guide

How the React content maps to the 3D city. Tables and JSON samples were generated on 2026-12-19 from a local API on the test database; `backend/prisma/seed-data/practice/` stays the source of truth.
The rules for using it are in [PRACTICE_REACT_3D_INTEGRATION_GUIDE.md](PRACTICE_REACT_3D_INTEGRATION_GUIDE.md).

## 1. Identifiers

| Level | Identifier | Source |
|---|---|---|
| Area | `frontend` | constant of the 3D client |
| Neighborhood | `react` | constant of the 3D client, from `lesson.track === "REACT"`. **The API has no neighborhood field** |
| Building | lesson `number`, 42–61 | `GET /api/practice/lessons` |
| Interactive object | challenge `code` | `GET /api/practice/lessons` |
| Label | `title` | API, translated; **never an identifier** |
| Click | `/practice/frontend/<code>` | existing route |

Lesson numbers continue the shared numbering: 1–23 HTML, CSS and others, 24–41 JavaScript, 42–61 React. Lesson 1 of the React
course is number 42, so course lesson = `number` − 41.

```
react
├── building 42: react-first-component, react-root-render
├── building 43: react-jsx-profile, react-portfolio-components
├── building 44: react-course-card, react-button-variants
├── building 45: react-counter, react-reaction-panel
├── building 46: react-welcome-panel, react-user-cabinet
├── building 47: react-news-list, react-news-filter
├── building 48: react-signup-form, react-form-validation
├── building 49: react-temperature-sync, react-shopping-cart
├── building 50: react-title-effect, react-live-timer, react-pomodoro
├── building 51: react-countries-load, react-countries-explorer
├── building 52: react-router-pages, react-router-news-detail
├── building 53: react-theme-context, react-user-context
├── building 54: react-use-toggle, react-use-local-storage
├── building 55: react-task-add, react-task-toggle-delete, react-task-edit
├── building 56: react-task-priority, react-task-filter-stats, react-task-reducer
├── building 57: react-prompt-builder, react-ai-landing, react-ai-code-review
├── building 58: react-admin-sidebar, react-data-table, react-admin-students
├── building 59: react-expense-balance, react-expense-form, react-expense-manager
├── building 60: react-catalog-load, react-catalog-filters, react-catalog-favorites
└── building 61: react-news-home, react-news-article, react-news-comments, react-news-platform
```

## 2. Buildings

| Building (lesson `number`) | Title (en / uz / ru) | Objects (challenge `code`, in order) | XP |
|---|---|---|---|
| 42 | React and Vite / React va Vite / React и Vite | `react-first-component`, `react-root-render` | 20 |
| 43 | JSX and Components / JSX va komponentlar / JSX и компоненты | `react-jsx-profile`, `react-portfolio-components` | 30 |
| 44 | Props / Props / Props | `react-course-card`, `react-button-variants` | 40 |
| 45 | State and useState / State va useState asoslari / State и основы useState | `react-counter`, `react-reaction-panel` | 55 |
| 46 | Conditional Rendering / Conditional Rendering / Условный рендеринг | `react-welcome-panel`, `react-user-cabinet` | 55 |
| 47 | Lists, map and key / List, map va key / Списки, map и key | `react-news-list`, `react-news-filter` | 55 |
| 48 | Controlled Forms / Controlled Forms / Управляемые формы | `react-signup-form`, `react-form-validation` | 55 |
| 49 | Component Architecture and Lifting State Up / Component Architecture va Lifting State Up / Архитектура компонентов и подъём состояния | `react-temperature-sync`, `react-shopping-cart` | 85 |
| 50 | useEffect / useEffect / useEffect | `react-title-effect`, `react-live-timer`, `react-pomodoro` | 120 |
| 51 | React and APIs / React bilan API ishlatish / React и работа с API | `react-countries-load`, `react-countries-explorer` | 85 |
| 52 | React Router / React Router / React Router | `react-router-pages`, `react-router-news-detail` | 85 |
| 53 | Context API / Context API / Context API | `react-theme-context`, `react-user-context` | 85 |
| 54 | Custom Hooks / Custom Hooks / Пользовательские хуки | `react-use-toggle`, `react-use-local-storage` | 85 |
| 55 | Task Manager, Part 1 / Task Manager, 1-qism / Task Manager, часть 1 | `react-task-add`, `react-task-toggle-delete`, `react-task-edit` | 120 |
| 56 | Task Manager, Part 2 / Task Manager, 2-qism / Task Manager, часть 2 | `react-task-priority`, `react-task-filter-stats`, `react-task-reducer` | 135 |
| 57 | React and AI Prompts / React va AI Prompt / React и AI-промпты | `react-prompt-builder`, `react-ai-landing`, `react-ai-code-review` | 120 |
| 58 | Admin Dashboard / Admin Dashboard / Admin Dashboard | `react-admin-sidebar`, `react-data-table`, `react-admin-students` | 135 |
| 59 | Expense Tracker / Expense Tracker / Expense Tracker | `react-expense-balance`, `react-expense-form`, `react-expense-manager` | 135 |
| 60 | Product Catalog / Product Catalog / Product Catalog | `react-catalog-load`, `react-catalog-filters`, `react-catalog-favorites` | 135 |
| 61 | News Platform / News Platform / News Platform | `react-news-home`, `react-news-article`, `react-news-comments`, `react-news-platform` | 185 |

## 3. Objects

| # | Lesson | `code` | Label (en / uz / ru) | Difficulty | Requires | XP |
|---|---|---|---|---|---|---|
| 1 | 42 | `react-first-component` | Your first component / Birinchi komponentingiz / Ваш первый компонент | BEGINNER | none | 10 |
| 2 | 42 | `react-root-render` | Start the app yourself / Ilovani oʻzingiz ishga tushiring / Запустите приложение сами | BEGINNER | `react-first-component` | 10 |
| 3 | 43 | `react-jsx-profile` | From HTML to JSX / HTML’dan JSX’ga / От HTML к JSX | BEGINNER | `react-root-render` | 10 |
| 4 | 43 | `react-portfolio-components` | A portfolio from parts / Boʻlaklardan yigʻilgan portfolio / Портфолио из частей | EASY | `react-jsx-profile` | 20 |
| 5 | 44 | `react-course-card` | One card, many courses / Bitta karta, koʻp kurs / Одна карточка, много курсов | EASY | `react-portfolio-components` | 20 |
| 6 | 44 | `react-button-variants` | A button for every place / Har joyga mos tugma / Кнопка для любого места | EASY | `react-course-card` | 20 |
| 7 | 45 | `react-counter` | A counter with a limit / Chegarasi bor sanagich / Счётчик с границей | EASY | `react-button-variants` | 20 |
| 8 | 45 | `react-reaction-panel` | Likes, details and +3 / Layklar, tafsilot va +3 / Лайки, подробности и +3 | INTERMEDIATE | `react-counter` | 35 |
| 9 | 46 | `react-welcome-panel` | Guest or student? / Mehmonmi yoki oʻquvchi? / Гость или ученик? | EASY | `react-reaction-panel` | 20 |
| 10 | 46 | `react-user-cabinet` | The user cabinet / Foydalanuvchi kabineti / Личный кабинет | INTERMEDIATE | `react-welcome-panel` | 35 |
| 11 | 47 | `react-news-list` | A news list from data / Maʼlumotdan yangiliklar roʻyxati / Список новостей из данных | EASY | `react-user-cabinet` | 20 |
| 12 | 47 | `react-news-filter` | Search, filter and top 3 / Qidiruv, filtr va top 3 / Поиск, фильтр и топ-3 | INTERMEDIATE | `react-news-list` | 35 |
| 13 | 48 | `react-signup-form` | One object, one handler / Bitta obyekt, bitta handler / Один объект, один обработчик | EASY | `react-news-filter` | 20 |
| 14 | 48 | `react-form-validation` | Academy sign-up with validation / Tekshiruvli akademiya formasi / Запись в академию с проверкой | INTERMEDIATE | `react-signup-form` | 35 |
| 15 | 49 | `react-temperature-sync` | Two fields, one truth / Ikki maydon, bitta haqiqat / Два поля, одна истина | INTERMEDIATE | `react-form-validation` | 35 |
| 16 | 49 | `react-shopping-cart` | A shopping cart / Xarid savatchasi / Корзина покупок | ADVANCED | `react-temperature-sync` | 50 |
| 17 | 50 | `react-title-effect` | An effect with the right dependencies / Dependencies’i toʻgʻri effekt / Эффект с правильными зависимостями | INTERMEDIATE | `react-shopping-cart` | 35 |
| 18 | 50 | `react-live-timer` | A timer that cleans up / Ortidan tozalaydigan taymer / Таймер, который убирает за собой | INTERMEDIATE | `react-title-effect` | 35 |
| 19 | 50 | `react-pomodoro` | Pomodoro timer / Pomodoro taymeri / Таймер Pomodoro | ADVANCED | `react-live-timer` | 50 |
| 20 | 51 | `react-countries-load` | Load countries from an API / Davlatlarni API’dan yuklash / Загрузка стран из API | INTERMEDIATE | `react-pomodoro` | 35 |
| 21 | 51 | `react-countries-explorer` | Countries Explorer / Countries Explorer / Countries Explorer | ADVANCED | `react-countries-load` | 50 |
| 22 | 52 | `react-router-pages` | Pages without reloading / Qayta yuklanmaydigan sahifalar / Страницы без перезагрузки | INTERMEDIATE | `react-countries-explorer` | 35 |
| 23 | 52 | `react-router-news-detail` | One route, every article / Bitta route, barcha maqolalar / Один маршрут для всех статей | ADVANCED | `react-router-pages` | 50 |
| 24 | 53 | `react-theme-context` | A theme for the whole app / Butun ilova uchun mavzu / Тема для всего приложения | INTERMEDIATE | `react-router-news-detail` | 35 |
| 25 | 53 | `react-user-context` | Who is signed in? / Kim tizimga kirgan? / Кто вошёл в систему? | ADVANCED | `react-theme-context` | 50 |
| 26 | 54 | `react-use-toggle` | Your first own hooks / Birinchi oʻz hook’laringiz / Ваши первые собственные хуки | INTERMEDIATE | `react-user-context` | 35 |
| 27 | 54 | `react-use-local-storage` | Saved news that survive a refresh / Yangilashdan keyin ham qoladigan yangiliklar / Новости, которые переживают обновление | ADVANCED | `react-use-toggle` | 50 |
| 28 | 55 | `react-task-add` | Task Manager: add tasks / Task Manager: vazifa qoʻshish / Task Manager: добавление задач | INTERMEDIATE | `react-use-local-storage` | 35 |
| 29 | 55 | `react-task-toggle-delete` | Task Manager: complete and delete / Task Manager: bajarish va oʻchirish / Task Manager: выполнение и удаление | INTERMEDIATE | `react-task-add` | 35 |
| 30 | 55 | `react-task-edit` | Task Manager: edit in place / Task Manager: joyida tahrirlash / Task Manager: правка на месте | ADVANCED | `react-task-toggle-delete` | 50 |
| 31 | 56 | `react-task-priority` | Task Manager: priority and deadline / Task Manager: muhimlik va muddat / Task Manager: приоритет и срок | INTERMEDIATE | `react-task-edit` | 35 |
| 32 | 56 | `react-task-filter-stats` | Task Manager: search and statistics / Task Manager: qidiruv va statistika / Task Manager: поиск и статистика | ADVANCED | `react-task-priority` | 50 |
| 33 | 56 | `react-task-reducer` | Task Manager: one reducer, saved data / Task Manager: bitta reducer, saqlangan maʼlumot / Task Manager: один reducer и сохранение | ADVANCED | `react-task-filter-stats` | 50 |
| 34 | 57 | `react-prompt-builder` | Prompt builder / Prompt konstruktori / Конструктор промптов | INTERMEDIATE | `react-task-reducer` | 35 |
| 35 | 57 | `react-ai-landing` | A landing page from a brief / Topshiriqdan landing sahifa / Лендинг по заданию | INTERMEDIATE | `react-prompt-builder` | 35 |
| 36 | 57 | `react-ai-code-review` | Review code written by AI / AI yozgan kodni tekshiring / Проверьте код, написанный AI | ADVANCED | `react-ai-landing` | 50 |
| 37 | 58 | `react-admin-sidebar` | Dashboard: sidebar and top bar / Dashboard: yon panel va yuqori panel / Dashboard: боковая и верхняя панели | INTERMEDIATE | `react-ai-code-review` | 35 |
| 38 | 58 | `react-data-table` | Dashboard: one table for everything / Dashboard: hammasi uchun bitta jadval / Dashboard: одна таблица для всего | ADVANCED | `react-admin-sidebar` | 50 |
| 39 | 58 | `react-admin-students` | Dashboard: students page / Dashboard: oʻquvchilar sahifasi / Dashboard: страница учеников | ADVANCED | `react-data-table` | 50 |
| 40 | 59 | `react-expense-balance` | Expense tracker: the balance / Expense tracker: balans / Expense tracker: баланс | INTERMEDIATE | `react-admin-students` | 35 |
| 41 | 59 | `react-expense-form` | Expense tracker: add transactions / Expense tracker: tranzaksiya qoʻshish / Expense tracker: добавление операций | ADVANCED | `react-expense-balance` | 50 |
| 42 | 59 | `react-expense-manager` | Expense tracker: edit, categories, storage / Expense tracker: tahrirlash, kategoriyalar, saqlash / Expense tracker: правка, категории, хранение | ADVANCED | `react-expense-form` | 50 |
| 43 | 60 | `react-catalog-load` | Catalog: products from an API / Katalog: API’dan mahsulotlar / Каталог: товары из API | INTERMEDIATE | `react-expense-manager` | 35 |
| 44 | 60 | `react-catalog-filters` | Catalog: search, category, sort / Katalog: qidiruv, kategoriya, saralash / Каталог: поиск, категория, сортировка | ADVANCED | `react-catalog-load` | 50 |
| 45 | 60 | `react-catalog-favorites` | Catalog: details and favorites / Katalog: tafsilot va sevimlilar / Каталог: подробности и избранное | ADVANCED | `react-catalog-filters` | 50 |
| 46 | 61 | `react-news-home` | News platform: home and categories / Yangiliklar platformasi: bosh sahifa va kategoriyalar / Новостная платформа: главная и категории | INTERMEDIATE | `react-catalog-favorites` | 35 |
| 47 | 61 | `react-news-article` | News platform: the article page / Yangiliklar platformasi: maqola sahifasi / Новостная платформа: страница статьи | ADVANCED | `react-news-home` | 50 |
| 48 | 61 | `react-news-comments` | News platform: comments / Yangiliklar platformasi: izohlar / Новостная платформа: комментарии | ADVANCED | `react-news-article` | 50 |
| 49 | 61 | `react-news-platform` | News platform: the final app / Yangiliklar platformasi: yakuniy ilova / Новостная платформа: готовое приложение | ADVANCED | `react-news-comments` | 50 |

The "Requires" column is for level design. At runtime use `state` from the API.
