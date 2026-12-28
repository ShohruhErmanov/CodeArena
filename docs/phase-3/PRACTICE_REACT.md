# React practice module

React is the fourth topic of the frontend practice, next to HTML, CSS and JavaScript. It uses the same tables, endpoints,
XP ledger and pages; there is no second practice system. Tables and JSON samples were generated on 2026-12-19 from a local API on the test database; `backend/prisma/seed-data/practice/` stays the source of truth.

- 20 lessons (42–61), 49 challenges, 1,820 XP.
- Pages: `/practice/frontend` (catalogue) and `/practice/frontend/:code` (workspace). No new routes.

| Document | For |
|---|---|
| this file | how the module works, the content, how to extend it |
| [PRACTICE_REACT_API_INTEGRATION_GUIDE.md](PRACTICE_REACT_API_INTEGRATION_GUIDE.md) | endpoints, requests, responses, errors |
| [PRACTICE_REACT_3D_INTEGRATION_GUIDE.md](PRACTICE_REACT_3D_INTEGRATION_GUIDE.md) | the developer of the 3D city |
| [PRACTICE_REACT_MAPPING_GUIDE.md](PRACTICE_REACT_MAPPING_GUIDE.md) | neighborhood, building and object tables |
| [PRACTICE_REACT_RELEASE_READINESS.md](PRACTICE_REACT_RELEASE_READINESS.md) | checks, database steps, open points |

## 1. Architecture

```
App.jsx in the browser ── live preview (feedback only) ── iframe sandbox="allow-scripts"
        │ submit: only the code
        ▼
PracticeService ── reactProgram() ── Docker CodeRunner: compile JSX, render in jsdom, run the test steps
        │                                   │ returned values
        ▼                                   ▼
gradeReact() compares with the expected values ── submission, completion and XP in one transaction
```

| Part | Files |
|---|---|
| Grading | `backend/src/modules/practice/react/` (`react-grader`, `react-harness`, `react-libraries`, `react-source`) |
| Service wiring | `backend/src/modules/practice/practice.service.ts` (`environmentOf`, `gradeScript`) |
| Content | `backend/prisma/seed-data/practice/react-{basics,state,task,dashboard}-challenges.ts`, `lessons.ts` |
| Translations | `backend/prisma/seed-data/practice/i18n/react-uz.ts`, `react-ru.ts` |
| Database | `backend/prisma/migrations/20261219120000_practice_react/` |
| Editor | `src/features/practice/editor/reactMode.ts`, `jsxTools.ts`, `routerTypes.txt` |
| Live preview | `src/features/practice/react/` (`compileJsx`, `compile.worker`, `compiler`, `libraries`, `reactDocument`, `ReactPreview`) |

No dependency was added. The code is stored in the existing `js` column and shown as `App.jsx`.

## 2. What a learner can use

- `import` from `react`, `react-dom`, `react-dom/client`, `react-router` and `react-router-dom`. A `.css` import is allowed
  and does nothing. Anything else gives a clear error.
- `export default` is the app; it is put into `#root` like `main.jsx` does. If the code calls `createRoot` itself, it is not
  mounted a second time (`react-root-render` practises this).
- `fetch` answers from the JSON in `<script type="application/json" id="api">` of the challenge's `index.html`, after 300 ms.
  `$status`, `$offline`, `$delay` and `$body` describe errors and slow answers; `"POST /path"` is a key for another method.
- `localStorage` works. In the preview it lives as long as the page is open.

## 3. Security

**Grading.** JSX is compiled and run only inside the existing Docker sandbox: no network, read-only filesystem, no
capabilities, non-root, process, CPU, time and output limits. React runs get 384 MB and 1 CPU, because the compiler and the
development build of React need it. The libraries are read-only mounts of exactly the needed packages. The container gets
the code, the page and the test steps. **Expected values never enter it**; the API compares. The API process never compiles
or runs learner code. As with JavaScript practice, code that breaks out of jsdom could read the test steps and forge
return values, but finds no secrets, expected values or network.

**How jsdom reaches the container** (2026-12-27, JavaScript lessons with a page and React). jsdom opens over 900 small files, and each costs about 35 ms in a
folder mounted from Windows: 33 to 38 s, more than the 15 s a run may last. So the API writes jsdom and its dependencies, unchanged, into one file on
first use (`practice/javascript/library-pack.ts`, 15 MB, `backend/node_modules/.cache/codearena-judge/`, a new one when a version changes) and mounts that
read-only. The harness reads modules from it (`libraryRequire`): 1.2 to 1.5 s. Both ways load the same 1,121 modules. Limits and isolation are as before.

**Preview.** The iframe has `sandbox="allow-scripts"` and nothing else, so its origin is opaque: no cookies, no access to
the CodeArena page, no popups, forms or top navigation. Never add `allow-same-origin`. Its policy blocks every request,
which is why the libraries are part of the document. Loops get a guard that stops them after 2 seconds. Messages from the
frame are checked (source, run number, type, size) and only fill the console, the tab title and the preview's own
`localStorage`. A preview can still use a lot of memory in the learner's own tab; the guard does not limit memory.

**Trust.** The client sends code only. Unknown fields such as `passed` or `xpAwarded` are rejected with 400.

## 4. Grading

Two kinds of checks, the same as in JavaScript practice, so one set of rules judges both:

- `run`: each case gets a fresh page with its own copy of React and a simulated clock. It clicks, types and waits like a user,
  and returns what is on the page. Timers, effects and `fetch` are deterministic.
- `source`: the code uses (or avoids) a construct, for example `useReducer`.

Visible cases are quoted in the feedback. Hidden cases, which defeat hardcoded answers, only show a hint. Every challenge
also has the requirement that the code compiles and runs without errors.

## 5. XP and unlocking

| Difficulty | Challenges | XP each | XP |
|---|---|---|---|
| BEGINNER | 3 | 10 | 30 |
| EASY | 7 | 20 | 140 |
| INTERMEDIATE | 20 | 35 | 700 |
| ADVANCED | 19 | 50 | 950 |
| **Total** | **49** | | **1820** |

- `react-first-component` is open for every signed-in learner: HTML, CSS and JavaScript are not required. Every other
  challenge requires the one before it, across lessons too.
- XP is granted once per learner and challenge by `XpLedgerService.grantOnce`, in the transaction of the first passing
  submission. The server checks the lock on `GET` and on submit.

## 6. Lessons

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

## 7. Challenges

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

## 8. Source material

Each lesson stores the link of its presentation (`practice_lessons.material_url`). It is an internal reference and is not
in any API response.

| Lesson | Title | Presentation |
|---|---|---|
| 42 | React and Vite | https://canva.link/874qwldrtif5w6v |
| 43 | JSX and Components | https://canva.link/w9bws4hdcb7gdw5 |
| 44 | Props | https://canva.link/hyw65gs9z3z1jwg |
| 45 | State and useState | https://canva.link/m2qsgo6wvbisk5i |
| 46 | Conditional Rendering | https://canva.link/zm6ze6anvuiztak |
| 47 | Lists, map and key | https://canva.link/fv42chi57e5ps4r |
| 48 | Controlled Forms | https://canva.link/cu63p12o0iq2108 |
| 49 | Component Architecture and Lifting State Up | https://canva.link/rczl3nch7co22dg |
| 50 | useEffect | https://canva.link/tbm0i4acvaooq6w |
| 51 | React and APIs | https://canva.link/rqd43a5tnvmcctv |
| 52 | React Router | https://canva.link/ut1xgq4pgp5xnax |
| 53 | Context API | https://canva.link/wkmho35n1kq0ilq |
| 54 | Custom Hooks | https://canva.link/28x59gduhsf1id2 |
| 55 | Task Manager, Part 1 | https://canva.link/4uvrxo5fzywsv2j |
| 56 | Task Manager, Part 2 | https://canva.link/4uvrxo5fzywsv2j |
| 57 | React and AI Prompts | https://canva.link/24dl8zosnwqj3yh |
| 58 | Admin Dashboard | https://canva.link/o609jnwlmvdbg25 |
| 59 | Expense Tracker | https://canva.link/24m5o3vml96etmx |
| 60 | Product Catalog | https://canva.link/lf24uwh2ot2tbz7 |
| 61 | News Platform | https://canva.link/sx3xuabza3n8f |

What was and was not seen when the content was written:

- The decks are images and were read as slide thumbnails, so small text may have been missed. These slides did not load:
  lesson 44, slides 16–24; lesson 45, slides 14 and 16–24; lessons 50 and 60, slides 22–24; lesson 57, slides 16–24.
- **Lesson 61 (News Platform): the link answers 404.** The lesson is based on its title only. Check it against the real deck.
- Lesson 42: most slides of the deck are about Git and GitHub. The challenges cover React and Vite, as the title says.
- Lessons 55 and 56 share one presentation. They are two lessons with different work.
- `npm`, the Vite command line and files split over several modules cannot be practised in a one-file workspace.

## 9. Adding or changing a challenge

1. Add it to the right `react-*-challenges.ts` file. Never rename a published `code`: progress refers to it.
2. Add Uzbek and Russian text to `i18n/react-uz.ts` and `react-ru.ts`.
3. Add a reference solution to `backend/test/unit/practice-react-solutions.ts`.
4. Run `npm run api:test`: it checks that the solution passes, the starter fails and the translations are complete.
5. Build and seed (see the release document). The seed updates by code and never deletes progress.

The import rules, messages and fetch delay exist twice: in `react-harness.ts` (grading) and in `reactDocument.ts` (preview).
Change both; `reactPreview.test.ts` compares the messages and the delay.
