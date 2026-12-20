import { checkTexts, type PracticeTranslation } from "./types.js";

/** Russian text of the React lessons (42–61). Code, names and the texts a page must show stay as in the English original. */
export const PRACTICE_REACT_RU: PracticeTranslation = {
  lessons: {
    42: { title: "React и Vite", summary: "Что делают React и Vite, первый компонент и как приложение запускается на странице." },
    43: { title: "JSX и компоненты", summary: "Правила JSX, выражения в фигурных скобках и сборка страницы из функций-компонентов." },
    44: { title: "Props", summary: "Передача данных от родителя к потомку, значения по умолчанию, children и переиспользуемые компоненты." },
    45: { title: "State и основы useState", summary: "Значения, которые помнятся между рендерами, события, границы, переключатели и функциональное обновление." },
    46: { title: "Условный рендеринг", summary: "Тернарный оператор, &&, ранний return и экраны для гостей, ролей, загрузки и ошибок." },
    47: { title: "Списки, map и key", summary: "Вывод массивов, стабильные ключи, поиск, фильтры, сортировка и пустое состояние." },
    48: { title: "Управляемые формы", summary: "Поля, которыми управляет state, один обработчик на всю форму, проверка, ошибки и очистка." },
    49: { title: "Архитектура компонентов и подъём состояния", summary: "Дерево компонентов, общий state в ближайшем родителе и колбэки на примере корзины." },
    50: { title: "useEffect", summary: "Работа вне рендера: зависимости, интервалы, очистка и таймер Pomodoro." },
    51: { title: "React и работа с API", summary: "fetch в эффекте, состояния загрузки, ошибки, пустого ответа и повтора на примере справочника стран." },
    52: { title: "React Router", summary: "Страницы, NavLink, layout, динамические адреса, переходы из кода и страница 404." },
    53: { title: "Context API", summary: "Общая тема и пользователь без prop drilling: createContext, провайдеры и useContext." },
    54: { title: "Пользовательские хуки", summary: "Переиспользуемая логика в useToggle, useDocumentTitle и useLocalStorage." },
    55: { title: "Task Manager, часть 1", summary: "CRUD-основа приложения: добавление, выполнение, удаление и редактирование задач." },
    56: { title: "Task Manager, часть 2", summary: "Приоритеты, сроки, поиск, статистика, reducer и сохранённые данные." },
    57: { title: "React и AI-промпты", summary: "Формула промпта, лендинг, спланированный от данных, и проверка кода, написанного AI." },
    58: { title: "Admin Dashboard", summary: "Боковая панель, переиспользуемая таблица, статистика, фильтры и страницы." },
    59: { title: "Expense Tracker", summary: "Доходы, расходы и баланс: формы, редактирование, категории и сохранённые данные." },
    60: { title: "Product Catalog", summary: "Товары из API: состояния загрузки, фильтры, страница товара и избранное." },
    61: { title: "News Platform", summary: "Итоговый проект: страницы, живые данные, комментарии, закладки и тема в одном приложении." },
  },
  challenges: {
    "react-first-component": {
      title: "Ваш первый компонент",
      description: "Напишите компонент, с которого начинается любой проект на Vite: App.",
      learningObjective: "Знать, что компонент — это функция, возвращающая JSX, и что React показывает то, что она вернула.",
      instructions: `React строит страницу из компонентов — функций, которые возвращают JSX. Vite запускает проект и сразу показывает изменения. Здесь редактор играет роль src/App.jsx.
- Внутри div добавьте h1 с текстом Hello, React!
- Под ним добавьте p с текстом Built with Vite. Слово Vite возьмите из переменной tool в фигурных скобках: {tool}.
- Оставьте "export default": страница показывает тот компонент, который вы экспортируете.`,
      checks: checkTexts({
        heading: ["В h1 написано Hello, React!", "Напишите <h1>Hello, React!</h1> внутри div."],
        paragraph: ["В абзаце написано Built with Vite", "Напишите <p>Built with {tool}</p> под h1."],
        expression: ["Слово Vite взято из переменной tool", "Чтобы показать переменную в JSX, используйте фигурные скобки: {tool}."],
      }),
    },
    "react-root-render": {
      title: "Запустите приложение сами",
      description: "Подключите React к странице так, как это делает main.jsx в проекте на Vite.",
      learningObjective: "Использовать createRoot и render, чтобы показать компонент внутри элемента #root.",
      instructions: `В проекте на Vite файл src/main.jsx находит пустой <div id="root"> из index.html и просит React нарисовать там приложение. В этой практике это обычно делает CodeArena. В этот раз сделайте сами.
- Импортируйте createRoot из "react-dom/client" и StrictMode из "react".
- Создайте root для document.getElementById("root").
- Отрендерите <App /> внутри <StrictMode>.`,
      checks: checkTexts({
        "create-root": ["Ваш код создаёт root и рендерит в него", 'В конце файла вызовите createRoot(document.getElementById("root")).render(…).'],
        "app-shown": ["На странице виден компонент App", "Передайте в render компонент <App /> внутри <StrictMode>."],
        "strict-mode": ["App обёрнут в StrictMode", 'Импортируйте { StrictMode } из "react" и напишите <StrictMode><App /></StrictMode>.'],
      }),
    },
    "react-jsx-profile": {
      title: "От HTML к JSX",
      description: "Превратите фрагмент HTML в правильный JSX и заполните его данными.",
      learningObjective: "Знать отличия JSX от HTML: className, htmlFor, закрытые теги, один родитель и {выражения}.",
      instructions: `В комментарии в редакторе лежит обычный HTML. Запишите его как JSX внутри section.
- class становится className, for — htmlFor, readonly — readOnly, и каждый тег закрыт (<input />).
- В h2 покажите полное имя из объекта user: Ali Karimov.
- В p.next-year вычислите возраст из объекта: Next year: 15.
- В консоли не должно остаться предупреждений.`,
      checks: checkTexts({
        name: ["h2.name показывает полное имя", 'Напишите <h2 className="name">{user.firstName} {user.lastName}</h2>.'],
        "next-year": ["p.next-year показывает Next year: 15", "Вычисляйте внутри скобок: {user.age + 1}."],
        label: ["Label относится к полю city, в котором стоит Tashkent", 'Используйте htmlFor="city" у label и id="city" value={user.city} у input.'],
        "from-object": ["Имя и возраст взяты из объекта user", "Используйте user.firstName, user.lastName и user.age в фигурных скобках."],
        "no-warnings": ["React не выводит предупреждений", "Прочитайте консоль: там назван атрибут, которого React не знает, или недостающий readOnly."],
      }),
    },
    "react-portfolio-components": {
      title: "Портфолио из частей",
      description: "Разделите страницу на Header, Hero, Skills и Footer и соберите их в App.",
      learningObjective: "Написать несколько функций-компонентов и собрать их внутри Fragment.",
      instructions: `Настоящая страница — это дерево маленьких компонентов. Соберите портфолио из четырёх. Имена компонентов начинаются с заглавной буквы.
- Header возвращает элемент header с текстом Ali.dev.
- Hero возвращает section с классом hero: h1 Frontend developer и кнопку Contact me.
- Skills возвращает section с классом skills: ul ровно с тремя li: HTML, CSS, React.
- Footer возвращает footer с любым текстом.
- App показывает четыре компонента в этом порядке внутри Fragment (<>…</>), без лишнего div.`,
      checks: checkTexts({
        hero: ["В Hero есть h1 и кнопка", 'Верните <section className="hero"> с h1 и button внутри.'],
        skills: ["Skills перечисляет HTML, CSS и React", "Поместите три элемента li в ul внутри section.skills."],
        footer: ["В Footer есть текст", "Верните <footer> с коротким текстом."],
        composition: ["App показывает четыре части по порядку и без обёртки", "Замените div на Fragment: <> <Header /> <Hero /> <Skills /> <Footer /> </>."],
      }),
    },
    "react-course-card": {
      title: "Одна карточка, много курсов",
      description: "Напишите CourseCard, который получает всё, что показывает, через props.",
      learningObjective: "Передавать данные от родителя к потомку через props, деструктурировать их и задать значение по умолчанию.",
      instructions: `Props — это данные, которые родитель отдаёт потомку. Потомок их только читает.
- CourseCard принимает title, price и duration. Деструктурируйте их в списке параметров.
- Он возвращает article с классом course-card: название в h3, длительность в p.duration и цену в p.price, например 450000 UZS.
- Если duration не передан, покажите 3 months: используйте значение по умолчанию.
- App показывает три карточки с разными названиями и ценами. Хотя бы в одной из них duration не указан.`,
      checks: checkTexts({
        props: ["Карточка показывает полученные название, длительность и цену", 'Используйте props: <h3>{title}</h3>, <p className="duration">{duration}</p>, <p className="price">{price} UZS</p>.'],
        default: ["Без длительности карточка показывает 3 months", 'Задайте значение по умолчанию: { title, price, duration = "3 months" }.'],
        three: ["App показывает три разных курса", "Используйте <CourseCard … /> три раза с разными props."],
        "uses-default": ["Одна из карточек в App полагается на длительность по умолчанию", "Не указывайте duration в одной из трёх карточек."],
      }),
    },
    "react-button-variants": {
      title: "Кнопка для любого места",
      description: "Создайте переиспользуемые Button и Panel, которые оборачивают любое содержимое через children.",
      learningObjective: "Использовать children, проп variant и функцию-проп, чтобы компоненты можно было переиспользовать.",
      instructions: `Хорошие компоненты используют снова и снова с разными props.
- Button принимает children, variant, disabled и onClick. Вариант по умолчанию — primary.
- Он возвращает button с классом btn и btn-{variant}, например btn btn-danger, передаёт дальше disabled и onClick и показывает children.
- Panel принимает title и children и возвращает section с классом panel: заголовок в h2, затем children.
- App показывает Panel с primary-кнопкой Save и danger-кнопкой Delete.`,
      checks: checkTexts({
        variant: ["Класс соответствует варианту, по умолчанию — primary", 'Соберите класс из пропа: className={`btn btn-${variant}`}, где variant = "primary".'],
        children: ["Button показывает children", "Поместите {children} между <button> и </button>."],
        click: ["Клик вызывает проп onClick, если кнопка не отключена", "Передайте props дальше: <button onClick={onClick} disabled={disabled}>."],
        panel: ["Panel показывает заголовок и всё, что внутри", 'Верните <section className="panel"><h2>{title}</h2>{children}</section>.'],
        app: ["App показывает Save и danger-кнопку Delete внутри панели", "Поместите обе кнопки между <Panel title=…> и </Panel>."],
      }),
    },
    "react-counter": {
      title: "Счётчик с границей",
      description: "Запоминайте число между рендерами и меняйте его кнопками.",
      learningObjective: "Использовать useState, обрабатывать клики и понять, почему изменение state снова рендерит компонент.",
      instructions: `Обычная переменная забывается при следующем рендере. State помнится, а его изменение обновляет страницу.
- Храните число в state. Оно начинается с 0.
- Показывайте его в p.count.
- Три кнопки: +1, -1 и Reset.
- Число никогда не опускается ниже 0.
- Когда число равно 0, кнопки -1 и Reset отключены.`,
      checks: checkTexts({
        plus: ["+1 каждый раз прибавляет единицу", "const [count, setCount] = useState(0); и onClick={() => setCount(count + 1)}."],
        minus: ["-1 вычитает единицу", "Добавьте кнопку -1, которая устанавливает count - 1."],
        limit: ["При 0 кнопки -1 и Reset отключены", "Используйте атрибут disabled: disabled={count === 0}."],
        reset: ["Reset возвращает к 0", "onClick={() => setCount(0)}."],
        "use-state": ["Число хранится через useState", 'Импортируйте useState из "react" и вызовите его внутри App.'],
      }),
    },
    "react-reaction-panel": {
      title: "Лайки, подробности и +3",
      description: "Поработайте с несколькими state и обновите один из них несколько раз подряд.",
      learningObjective: "Переключать логические значения, вычислять значения из state и использовать форму setX(previous => …).",
      instructions: `Статье нужны три реакции.
- Кнопка с классом like показывает число лайков. Оно начинается с 12: первый клик даёт 13, следующий — снова 12. Пока статья отмечена, её aria-pressed равен true. Вычисляйте число из state liked: второй state для него не нужен.
- Кнопка Show details открывает p.details с любым текстом и после этого называется Hide details. Закрыто — значит, p.details нет на странице.
- Кнопка +3 points вызывает готовую функцию addPoint три раза. p.points должен вырасти ровно на 3. Исправьте addPoint: setPoints(points + 1) каждый раз видит старое значение.`,
      checks: checkTexts({
        like: ["Кнопка лайка переключается между 12 и 13", "Храните liked в state и показывайте LIKES + (liked ? 1 : 0)."],
        details: ["Подробности открываются и закрываются", 'Храните open в state: {open && <p className="details">…</p>} — и по нему же выбирайте текст кнопки.'],
        three: ["+3 points прибавляет ровно 3", "Используйте функциональную форму: setPoints((previous) => previous + 1)."],
        functional: ["addPoint использует предыдущее значение", "Передайте в setPoints функцию, а не число."],
      }),
    },
    "react-welcome-panel": {
      title: "Гость или ученик?",
      description: "Покажите разные панели гостю и вошедшему ученику.",
      learningObjective: "Выбирать, что рендерить, с помощью тернарного оператора и && и не показывать лишний 0.",
      instructions: `WelcomePanel принимает user (объект или null) и unread (число).
- Без пользователя: текст Please sign in в h2 и кнопка Sign in.
- С пользователем: в h2 написано Welcome, Ali! (имя пользователя), на кнопке — Sign out.
- С пользователем и хотя бы одним непрочитанным сообщением: span.badge показывает, например, 3 new.
- Если непрочитанных сообщений 0, для них не показывается ничего: ни значка, ни цифры 0.
- В App кнопка переключает между гостем и учеником Ali с 3 непрочитанными сообщениями. Передайте клик через проп onToggle.`,
      checks: checkTexts({
        guest: ["Гость видит Please sign in и кнопку Sign in", "Проверьте пользователя: user ? … : …"],
        student: ["Ученика приветствуют по имени, и он может выйти", "Если пользователь есть, покажите <h2>Welcome, {user.name}!</h2> и кнопку Sign out."],
        badge: ["О непрочитанных сообщениях говорит значок", 'В панели ученика: {unread > 0 && <span className="badge">{unread} new</span>}.'],
        "no-zero": ["При 0 непрочитанных не показывается ничего", "unread && … выведет 0. Сравнивайте: unread > 0 && …"],
        toggle: ["В App кнопка выполняет вход и выход", "Дайте кнопке onClick={onToggle}."],
      }),
    },
    "react-user-cabinet": {
      title: "Личный кабинет",
      description: "Один компонент, шесть ситуаций: загрузка, ошибка, гость, блокировка и две роли.",
      learningObjective: "Использовать ранний return для особых ситуаций и объект или switch для ролей.",
      instructions: `Cabinet принимает status ("loading", "error" или "ready") и user (null или { name, role, blocked }). Сначала обработайте особые ситуации, каждую — отдельным ранним return.
- loading: p.loading с текстом Loading…
- error: элемент с role="alert" и текстом Something went wrong.
- ready без пользователя: h2 Guest.
- заблокированный пользователь: h2 Account blocked, какой бы ни была роль.
- student: имя в h2 и список (ul) с My courses и My homework.
- admin: имя в h2 и список с Users, Payments и Settings.
- App показывает <Cabinet> для ученика в состоянии ready.`,
      checks: checkTexts({
        states: ["У загрузки и ошибки свои экраны", 'Начните с if (status === "loading") return …; и так же для "error".'],
        guest: ["Без пользователя в кабинете написано Guest", "После проверок статуса: if (!user) return <h2>Guest</h2>;"],
        blocked: ["Заблокированный пользователь видит только Account blocked", "Проверяйте user.blocked раньше ролей."],
        roles: ["Ученик и админ видят свои меню", "Выберите список по user.role и покажите user.name в h2."],
      }),
    },
    "react-news-list": {
      title: "Список новостей из данных",
      description: "Превратите массив в карточки с помощью map и дайте каждой стабильный key.",
      learningObjective: "Выводить массив через map, выбирать правильный key и учитывать пустой список.",
      instructions: `NewsList принимает items — массив объектов { id, title, category, views }.
- Для каждого элемента покажите article с классом news-card: заголовок в h3, категорию в span.badge и просмотры в p.views, например 120 views.
- Дайте каждой article key: id элемента, а не его индекс.
- Если массив пуст, покажите только p.empty с текстом No news yet.
- App передаёт в NewsList данный массив news.`,
      checks: checkTexts({
        cards: ["Каждый элемент становится карточкой с заголовком, категорией и просмотрами", 'Используйте items.map((item) => <article className="news-card" key={item.id}>…</article>).'],
        key: ["У каждой карточки есть key", "Поставьте key={item.id} на самый внешний элемент внутри map."],
        "stable-key": ["Key — это id: при смене порядка карточки остаются собой", "При перестановке списка индекс меняется. Используйте item.id."],
        empty: ["Для пустого списка написано No news yet", 'if (items.length === 0) return <p className="empty">No news yet</p>;'],
      }),
    },
    "react-news-filter": {
      title: "Поиск, фильтр и топ-3",
      description: "Добавьте поле поиска, фильтр по категории и список самых читаемых новостей.",
      learningObjective: "Вычислять видимый список из state через filter и sort, не меняя исходный массив.",
      instructions: `В state храните только текст поиска и категорию. Всё остальное вычисляется при рендере.
- input с type="search" фильтрует по заголовку. Регистр и пробелы вокруг текста не важны.
- select предлагает All и все категории. Оба фильтра работают вместе.
- Видимые новости — это элементы li в ul.results, в исходном порядке.
- Если ничего не подошло, вместо списка покажите p.empty с текстом Nothing found.
- ol.popular всегда показывает заголовки 3 самых просматриваемых новостей, начиная с самой популярной. sort меняет массив, поэтому сортируйте копию.`,
      checks: checkTexts({
        search: ["Поиск находит заголовки без учёта регистра и крайних пробелов", "Сравнивайте item.title.toLowerCase().includes(query.trim().toLowerCase())."],
        category: ["select фильтрует по категории, а All показывает всё", "select управляемый: value={category} и onChange. Оставляйте элемент, если категория равна All или совпадает."],
        together: ["Оба фильтра работают вместе", "Соедините два условия через && в одном filter."],
        empty: ["Без совпадений на странице написано Nothing found", "Проверьте длину отфильтрованного списка."],
        popular: ["Топ-3 отсортирован по просмотрам и не портит список", "[...news].sort((a, b) => b.views - a.views).slice(0, 3)"],
      }),
    },
    "react-signup-form": {
      title: "Один объект, один обработчик",
      description: "Создайте управляемую форму записи на курс с живым предпросмотром.",
      learningObjective: "Хранить всю форму в одном объекте state и обновлять её одним handleChange.",
      instructions: `В управляемой форме единственный источник значений полей — state React: value приходит из state, а onChange его меняет.
- Храните все поля в одном объекте в state: name, course и agree.
- Поля: input name="name", select name="course" с Frontend, Backend и Design (Frontend первый) и checkbox name="agree".
- Используйте один handleChange для всех трёх. Читайте name, type, value и checked из event.target.
- p.preview показывает имя и курс во время ввода, например Ali · Design.
- Кнопка Sign up отключена, пока не отмечен checkbox.
- Отправка формы не перезагружает страницу (preventDefault) и показывает p.sent с любым текстом.`,
      checks: checkTexts({
        preview: ["Предпросмотр следует за именем и курсом", "Покажите {form.name} · {form.course} в p.preview и дайте каждому полю value и onChange."],
        controlled: ["Всеми тремя полями управляет state", "Используйте value={form.name}, value={form.course} и checked={form.agree}, каждое с onChange={handleChange}."],
        "one-handler": ["Один обработчик обновляет поле по его имени", 'setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));'],
        consent: ["Sign up доступна только с отмеченным checkbox", "disabled={!form.agree}"],
        submit: ["Отправка не перезагружает страницу и показывает подтверждение", "В onSubmit вызовите event.preventDefault() и установите state sent."],
      }),
    },
    "react-form-validation": {
      title: "Запись в академию с проверкой",
      description: "Проверьте пять полей, покажите сообщение под каждым неверным и очистите форму после успеха.",
      learningObjective: "Проверять форму при отправке чистой функцией, которая возвращает объект ошибок.",
      instructions: `В данной форме пять управляемых полей: name, phone, age, password и confirm. Добавьте проверку.
- Напишите validate(form). Она возвращает объект с одним сообщением для каждого неверного поля, а если всё верно — пустой объект.
- name: не менее 2 символов, не считая пробелов по краям.
- phone: +998 и затем ровно 9 цифр.
- age: целое число от 12 до 17.
- password: не менее 6 символов. confirm: совпадает с password.
- При отправке покажите каждое сообщение в p.error с id {field}-error, например name-error, сразу после его label.
- Без ошибок покажите p.success и очистите все поля. Новая попытка с ошибками снова скрывает p.success.`,
      checks: checkTexts({
        rules: ["validate находит именно неверные поля", "Проверяйте по одному правилу на поле. Для телефона используйте /^\\+998\\d{9}$/."],
        messages: ["Отправка пустой формы показывает сообщения для неверных полей", 'Храните errors в state, задавайте их в handleSubmit и показывайте {errors[field] && <p className="error" id={`${field}-error`}>…}.'],
        fixed: ["У исправленного поля сообщение исчезает при следующей попытке", "Заменяйте весь объект errors новым результатом validate(form)."],
        success: ["Верная форма показывает успех и очищается", "Если Object.keys(errors).length === 0, установите state успеха и вызовите setForm(EMPTY)."],
        "success-hides": ["Сообщение об успехе исчезает после неверной попытки", "Если есть ошибки, установите state успеха в false."],
      }),
    },
    "react-temperature-sync": {
      title: "Два поля, одна истина",
      description: "Согласуйте поля Цельсия и Фаренгейта, перенеся state в их родителя.",
      learningObjective: "Поднимать состояние: значением владеет родитель, а потомки получают его и колбэк через props.",
      instructions: `Сейчас у каждого поля свой state, поэтому они ничего не знают друг о друге. Двум компонентам, которым нужны одни данные, должен давать их ближайший общий родитель.
- Уберите state из TemperatureInput. Он принимает id, label, value и onChange и вызывает onChange с новым текстом.
- App хранит один источник истины, например { value, scale }, и вычисляет из него вторую температуру.
- Формулы: F = C × 9 / 5 + 32 и C = (F − 32) × 5 / 9. Округляйте до одного знака: Math.round(x * 10) / 10.
- Если одно поле пустое, пустое и второе.
- p.state говорит Water boils от 100 °C и Water does not boil ниже. Пока поля пустые, там ничего нет.`,
      checks: checkTexts({
        "to-fahrenheit": ["Ввод в Цельсиях заполняет Фаренгейт", "Когда scale равен c, поле Фаренгейта получает вычисленное значение."],
        "to-celsius": ["Ввод в Фаренгейтах заполняет Цельсий с округлением до одного знака", "Math.round(((f - 32) * 5 / 9) * 10) / 10"],
        empty: ["Очистка одного поля очищает второе", "Если текст пустой, верните пустую строку до вычислений."],
        boiling: ["Фраза следует за температурой из любого поля", "Один раз вычислите значение в Цельсиях и сравните его со 100."],
        lifted: ["TemperatureInput показывает только то, что дал родитель", "Удалите useState из TemperatureInput: используйте props value и onChange."],
      }),
    },
    "react-shopping-cart": {
      title: "Корзина покупок",
      description: "Products и Cart используют один state в App: добавить, изменить количество, удалить, очистить.",
      learningObjective: "Спроектировать дерево компонентов, где данные идут вниз через props, а изменения — вверх через колбэки.",
      instructions: `Products и Cart — соседи, поэтому корзина живёт в App. Напишите оба компонента и передайте им данные и колбэки.
- Products показывает каждый товар как li.product с названием, ценой и кнопкой Add.
- Cart показывает каждый выбранный товар как li.cart-item с названием, количеством в span.qty и кнопками −, + и Remove.
- Добавление товара, который уже в корзине, увеличивает количество, а не создаёт вторую строку.
- − при количестве 1 убирает товар.
- p.total показывает сумму в виде Total: 250. Кнопка Clear очищает корзину.
- Для пустой корзины покажите только p.empty с текстом Cart is empty: без суммы и без Clear.
- Никогда не меняйте старый массив и его объекты: создавайте новые через map, filter и {...item}.`,
      checks: checkTexts({
        add: ["Add кладёт товар в корзину и увеличивает количество повторного", "Если id уже в корзине, увеличьте quantity через map, иначе [...cart, { ...product, quantity: 1 }]."],
        quantity: ["+ и − меняют количество, а − при 1 убирает строку", "После уменьшения отфильтруйте товары с quantity 0."],
        remove: ["Remove удаляет только свой товар", "cart.filter((item) => item.id !== id)"],
        total: ["Сумма следует за каждым изменением", "Вычисляйте её при рендере: cart.reduce((sum, item) => sum + item.price * item.quantity, 0)."],
        clear: ["Clear очищает корзину, а у пустой корзины нет суммы", "Вызовите setCart([]) и, если товаров нет, рано верните сообщение о пустой корзине."],
        immutable: ["Массив корзины не меняется на месте", "Не используйте для корзины push, splice или quantity++. Создавайте новый массив."],
      }),
    },
    "react-title-effect": {
      title: "Эффект с правильными зависимостями",
      description: "Меняйте заголовок вкладки браузера, только когда меняется число сообщений.",
      learningObjective: "Знать, когда запускается эффект и как им управляет массив зависимостей.",
      instructions: `Эффект нужен для работы вне рендера: заголовок вкладки, таймеры, запросы. Массив после него говорит, какие значения запускают его снова.
- Напишите эффект, который записывает в document.title текст (2) Messages с текущим count и выводит title updated через console.log.
- Он запускается при первом рендере и при каждом изменении count. Ввод в текстовое поле не должен его запускать.
- Напишите второй эффект, который запускается один раз при появлении компонента: он выводит ready.
- Не задавайте заголовок вне эффекта.`,
      checks: checkTexts({
        title: ["Заголовок вкладки показывает текущее число", "useEffect(() => { document.title = `(${count}) Messages`; }, [count]);"],
        dependencies: ["Ввод текста не запускает эффект заголовка", "Укажите в массиве зависимостей только count."],
        once: ["ready выводится один раз, в начале", "Дайте второму эффекту пустой массив: useEffect(() => { … }, []);"],
        effects: ["Есть два отдельных эффекта", "Вызовите useEffect дважды, каждый со своим массивом зависимостей."],
      }),
    },
    "react-live-timer": {
      title: "Таймер, который убирает за собой",
      description: "Считайте секунды через setInterval и останавливайте интервал, когда таймер исчезает.",
      learningObjective: "Запускать что-то в эффекте и отменять это в функции очистки.",
      instructions: `Интервал продолжает работать и после того, как его компонент ушёл со страницы. Это утечка памяти. Функция, которую возвращает эффект, — его очистка.
- Timer начинает с 0 и прибавляет единицу каждую секунду. p.time показывает время как 00:07 (минуты:секунды, по две цифры).
- Запустите интервал в эффекте и остановите его через clearInterval в очистке.
- В интервале используйте функциональную форму setSeconds((s) => s + 1), тогда одного интервала хватит на всю жизнь таймера.
- На каждом тике выводите tick через console.log.
- Кнопка в App показывает и скрывает таймер. После скрытия ничего не тикает, а снова показанный таймер начинается с 00:00.`,
      checks: checkTexts({
        counts: ["Время растёт каждую секунду", "useEffect(() => { const id = setInterval(…, 1000); return () => clearInterval(id); }, []);"],
        format: ["Через 75 секунд показано 01:15", 'Math.floor(seconds / 60) и seconds % 60, каждое через String(x).padStart(2, "0").'],
        cleanup: ["Скрытый таймер перестаёт тикать", "Верните из эффекта функцию, которая вызывает clearInterval."],
        "one-interval": ["Создаётся только один интервал", "Используйте пустой массив зависимостей и функциональную форму setSeconds."],
        restart: ["Снова показанный таймер начинается с 00:00", "Храните секунды в state компонента Timer, а не App."],
      }),
    },
    "react-pomodoro": {
      title: "Таймер Pomodoro",
      description: "Таймер работы и отдыха со стартом, паузой и сбросом.",
      learningObjective: "Управлять эффектом через state и менять несколько значений в нужный момент.",
      instructions: `Работайте 25 минут, отдыхайте 5. Используйте константы WORK и BREAK (в секундах).
- p.mode показывает Work или Break, p.time — оставшееся время: в начале 25:00.
- Start запускает отсчёт, по шагу в секунду, и кнопка начинает называться Pause. Pause сохраняет время. Start продолжает с него.
- Reset останавливает таймер и возвращает Work и 25:00.
- Когда время вышло, таймер сразу продолжает в другом режиме: после 25 минут Work показывает Break 05:00, ещё через 5 минут — Work 25:00.
- Пока таймер идёт, заголовок вкладки — это время и режим, например 24:59 Work. Когда не идёт, заголовок — Pomodoro.`,
      checks: checkTexts({
        start: ["До Start ничего не движется, затем идёт обратный отсчёт", "Храните running в state и запускайте интервал в эффекте, только когда running равен true."],
        pause: ["Pause сохраняет время, Start продолжает", "Добавьте running в массив зависимостей: интервал остановит очистка."],
        switch: ["Work сменяется на Break и обратно", "Когда оставшееся время дошло до 0, смените режим и задайте время нового режима."],
        reset: ["Reset останавливает и возвращает Work 25:00", "Установите running в false, режим в Work, а время в WORK."],
        title: ["Заголовок вкладки следует за идущим таймером", "Напишите отдельный эффект, который задаёт document.title из running, времени и режима."],
      }),
    },
    "react-countries-load": {
      title: "Загрузка стран из API",
      description: "Запросите данные при открытии страницы и покажите загрузку, ошибку и результат.",
      learningObjective: "Использовать fetch с async/await внутри эффекта и описывать запрос через state.",
      instructions: `Адрес /api/countries отвечает массивом объектов { code, name, capital, population }. Данные лежат в конце index.html. Ответ приходит не сразу, как в настоящей сети.
- Запросите данные один раз, при появлении компонента.
- Во время ожидания покажите p.loading с текстом Loading…
- Затем покажите каждую страну как li.country: название в strong, столица в span.capital.
- Сам fetch не считает ошибочный ответ сервера ошибкой: проверяйте response.ok.
- Если сервер ответил ошибкой или сети нет, покажите role="alert" с текстом Could not load countries. Загрузка тоже должна исчезнуть.`,
      checks: checkTexts({
        loading: ["Loading… видно, пока не пришёл ответ", "Начните с loading = true и установите false в finally."],
        data: ["Каждая страна показана с названием и столицей", "const data = await response.json(); setCountries(data); затем map."],
        once: ["Запрос отправляется один раз", "Дайте эффекту пустой массив зависимостей."],
        errors: ["И ошибка сервера, и потеря сети показывают сообщение", "if (!response.ok) throw new Error(…); и ловите оба случая через try/catch."],
      }),
    },
    "react-countries-explorer": {
      title: "Countries Explorer",
      description: "Поиск, фильтр по региону, повтор после ошибки и открытие страны.",
      learningObjective: "Соединить состояние запроса и состояние интерфейса в одной рабочей странице.",
      instructions: `Продолжите страницу загрузки. Теперь у каждой страны есть и region.
- input type="search" фильтрует по названию без учёта регистра. select предлагает All и регионы, которые есть в данных, без повторов.
- li.country показывает название в кнопке. Клик открывает section.detail с названием в h2, столицей и населением, например 36 million. Close закрывает её.
- Ничего не подошло: p.empty с текстом Nothing found.
- После ошибки покажите role="alert" и кнопку Try again. Она отправляет запрос снова: сообщение исчезает и видно Loading…
- Поиск и фильтр не отправляют новых запросов.`,
      checks: checkTexts({
        filters: ["Поиск и регион работают вместе, без новых запросов", "Фильтруйте загруженный массив при рендере."],
        regions: ["В select есть All и каждый регион по одному разу", '["All", ...new Set(countries.map((c) => c.region))]'],
        detail: ["Страна открывается со столицей и населением и закрывается", "Храните выбранную страну (или её код) в state, null — если ничего не открыто."],
        empty: ["Без совпадений видно Nothing found, но не во время загрузки", "Показывайте сообщение, только если status равен ready и список пуст."],
        retry: ["Try again повторяет запрос, и он может удаться", "Вынесите запрос в функцию load и вызывайте её из эффекта и из кнопки."],
      }),
    },
    "react-router-pages": {
      title: "Страницы без перезагрузки",
      description: "Добавьте сайту три страницы, меню, показывающее, где вы, и страницу 404.",
      learningObjective: "Настроить BrowserRouter, Routes, Route и NavLink и обработать неизвестные адреса.",
      instructions: `React Router показывает для каждого адреса свой компонент, не загружая новую страницу. Импортируйте из "react-router" (старые проекты используют "react-router-dom", здесь работают оба имени). Предпросмотр показывает страницы, но не адресную строку.
- Оберните приложение в BrowserRouter.
- Маршруты: / показывает Home, /news — News, /about — About. Название страницы стоит в h1.
- В nav три элемента NavLink с теми же названиями. NavLink сам добавляет класс active. Дайте Home проп end, иначе она будет активна везде.
- Любой другой адрес показывает h1 Page not found и Link Go home.
- Не используйте <a href>: он перезагружает страницу.`,
      checks: checkTexts({
        navigate: ["Меню открывает три страницы и меняет адрес", 'Поместите <Route path="/news" element={<News />} /> и остальные внутрь <Routes>.'],
        direct: ["Прямой переход по адресу показывает его страницу", "Проверьте path у маршрутов."],
        active: ["В меню активен ровно один пункт", 'Используйте NavLink, а для Home — <NavLink to="/" end>.'],
        "not-found": ["Неизвестный адрес показывает Page not found и путь домой", '<Route path="*" element={<NotFound />} />'],
        "no-anchor": ["Ссылки сделаны через Link и NavLink", "Замените <a href> на <Link to>."],
      }),
    },
    "react-router-news-detail": {
      title: "Один маршрут для всех статей",
      description: "Добавьте общий layout, страницу для каждой статьи и страницу категории.",
      learningObjective: "Использовать вложенные маршруты с Outlet, useParams и useNavigate.",
      instructions: `Одного динамического маршрута хватает для любого числа статей: /news/:id.
- Layout показывает header, затем текущую страницу через <Outlet />, затем footer. Его используют все страницы. В header есть Link News.
- /news выводит все заголовки ссылками на /news/{id}.
- /news/:id показывает заголовок в h1, текст в p.text и кнопку Back, которая возвращает на предыдущую страницу: navigate(-1). Помните, что параметр — строка, а id в данных — число.
- /category/:name показывает название категории в h1 и только её новости. На странице статьи категория — ссылка на неё.
- Неизвестный id показывает h1 News not found.
- / отправляет посетителя на /news: <Navigate to="/news" replace />.`,
      checks: checkTexts({
        layout: ["Каждая страница показана между header и footer", "В Layout поместите <Outlet /> между header и footer."],
        detail: ["Статья открывается и из списка, и по прямому адресу", "const { id } = useParams(); news.find((item) => item.id === Number(id))"],
        back: ["Back возвращает на предыдущую страницу", "const navigate = useNavigate(); <button onClick={() => navigate(-1)}>Back</button>"],
        category: ["На странице категории только её новости", "В маршруте /category/:name фильтруйте по параметру name."],
        unknown: ["Неизвестный id показывает News not found", "Если find вернул undefined, верните <h1>News not found</h1> до обращения к статье."],
      }),
    },
    "react-theme-context": {
      title: "Тема для всего приложения",
      description: "Делитесь темой через context, а не передавайте её через каждый компонент.",
      learningObjective: "Создать context и провайдер, читать его хуком и хранить выбор в localStorage.",
      instructions: `Передача пропа через компоненты, которым он не нужен, называется prop drilling. Context отдаёт значение напрямую тому, кто его запросит.
- Создайте ThemeContext и ThemeProvider, который хранит theme ("light" или "dark") в state и отдаёт потомкам theme и toggleTheme.
- Напишите useTheme, который возвращает значение контекста.
- Page берёт класс из темы: <main className={theme}>.
- ThemeButton показывает Dark mode в светлой теме и Light mode в тёмной и переключает тему.
- Header остаётся без props: он ничего не знает о теме.
- Сохраняйте тему в localStorage под ключом theme обычным текстом и начинайте с сохранённой. Если её нет, начните с light.`,
      checks: checkTexts({
        toggle: ["Кнопка меняет тему страницы и собственный текст", "Читайте { theme, toggleTheme } из useTheme() и в Page, и в ThemeButton."],
        save: ["Выбор сохраняется в localStorage", 'В эффекте с [theme]: localStorage.setItem("theme", theme);'],
        restore: ["Приложение начинает с сохранённой темы", 'useState(() => localStorage.getItem("theme") ?? "light")'],
        hook: ["useTheme отдаёт тему и функцию, которая её меняет", "function useTheme() { return useContext(ThemeContext); }"],
        context: ["Тема передаётся через context, а Header не принимает props", "Используйте createContext и useContext и оставьте function Header() без параметров."],
      }),
    },
    "react-user-context": {
      title: "Кто вошёл в систему?",
      description: "Добавьте контекст пользователя со входом и выходом, которым пользуются несколько частей страницы.",
      learningObjective: "Спроектировать контекст с действиями, отделить его от других и защитить от неверного использования.",
      instructions: `Пользователь нужен и навбару, и профилю, и дашборду. Поместите его в отдельный контекст.
- UserProvider хранит user (в начале null) и отдаёт потомкам user, login(name) и logout.
- login игнорирует пустое имя и убирает пробелы по краям. Пользователь — это { name, role: "student" }.
- useUser возвращает значение контекста. Вне UserProvider он выбрасывает Error, в сообщении которого упомянут UserProvider. Так ошибка находится сразу.
- Navbar показывает Guest в span.who или имя пользователя с кнопкой Sign out.
- В LoginForm есть input и кнопка Sign in. Форма видна только гостям.
- Dashboard показывает гостям p.locked с текстом Sign in to see your courses, а вошедшему — h2 {name}'s courses, например Ali's courses.`,
      checks: checkTexts({
        guest: ["Гость видит форму и закрытый дашборд", "Показывайте LoginForm и p.locked, когда user равен null."],
        login: ["После входа пользователя знают все части", "При отправке вызовите login(name) и читайте user через useUser() в Navbar и Dashboard."],
        "empty-name": ["С пустым именем войти нельзя", "В login проверьте name.trim(), прежде чем задавать пользователя."],
        logout: ["Выход возвращает страницу гостя", "logout устанавливает user в null."],
        guarded: ["useUser вне провайдера объясняет ошибку", 'const value = useContext(UserContext); if (value === null) throw new Error("useUser must be used inside UserProvider");'],
      }),
    },
    "react-use-toggle": {
      title: "Ваши первые собственные хуки",
      description: "Вынесите повторяющуюся логику в useToggle и useDocumentTitle.",
      learningObjective: "Писать пользовательские хуки — функции, имя которых начинается с use и которые вызывают другие хуки.",
      instructions: `Меню и тёмный режим в App используют одну и ту же логику true/false. Запишите её один раз как хук.
- useToggle(initial = false) возвращает массив: значение и функцию toggle, которая меняет его на противоположное.
- useDocumentTitle(title) задаёт document.title при каждом изменении title.
- Используйте useToggle в App дважды. Кнопка Menu открывает и закрывает nav хотя бы с одной ссылкой или текстом, кнопка Theme переключает класс main между light и dark. Они не должны мешать друг другу.
- С помощью useDocumentTitle заголовок вкладки — Menu open, пока меню открыто, и CodeArena, пока закрыто.`,
      checks: checkTexts({
        "toggle-hook": ["useToggle начинает с данного значения и меняет его на противоположное", "const [value, setValue] = useState(initial); const toggle = () => setValue((v) => !v); return [value, toggle];"],
        "title-hook": ["useDocumentTitle следует за своим аргументом", "useEffect(() => { document.title = title; }, [title]);"],
        independent: ["Меню и тема меняются независимо", "Вызовите useToggle дважды: у каждого вызова свой state."],
        "app-title": ["Заголовок вкладки говорит, открыто ли меню", 'useDocumentTitle(menuOpen ? "Menu open" : "CodeArena");'],
        reused: ["useToggle вызван в App дважды", "const [menuOpen, toggleMenu] = useToggle(); const [dark, toggleDark] = useToggle();"],
      }),
    },
    "react-use-local-storage": {
      title: "Новости, которые переживают обновление",
      description: "Напишите useLocalStorage и постройте на нём список сохранённых новостей.",
      learningObjective: "Объединить state, эффект и JSON в хуке, который не боится повреждённых данных.",
      instructions: `useLocalStorage(key, initial) работает как useState, но значение остаётся и после обновления страницы.
- Он возвращает [value, setValue]. setValue, как и обычный, принимает значение или функцию.
- В начале он читает ключ через JSON.parse. Если значения нет или сохранённый текст повреждён, он использует initial: оберните чтение в try/catch.
- Каждое изменение сохраняется через JSON.stringify.
- В App храните id сохранённых новостей под ключом saved. У каждой li.news есть кнопка Save, которая превращается в Saved; повторное нажатие убирает id.
- p.count показывает Saved: 2. ul.saved перечисляет заголовки сохранённых новостей. Если ничего не сохранено, вместо него покажите p.empty с текстом Nothing saved yet.`,
      checks: checkTexts({
        hook: ["Хук сохраняет каждое изменение как JSON и принимает функцию", "useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);"],
        reads: ["Он начинает с сохранённого значения, а при повреждённом тексте — с initial", "Читайте внутри useState(() => { try { … JSON.parse … } catch { return initial; } })."],
        save: ["Save и Saved переключаются, список и счётчик следуют", "saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]"],
        refresh: ["После обновления сохранённые новости на месте", 'Используйте в App useLocalStorage("saved", []).'],
      }),
    },
    "react-task-add": {
      title: "Task Manager: добавление задач",
      description: "Начните менеджер задач: форма, которая добавляет в список задачи с категорией.",
      learningObjective: "Связать управляемую форму со списком в state и дать каждой задаче уникальный id.",
      instructions: `Первый шаг CRUD — Create.
- В форме есть input name="title", select name="category" с Study, Home и Sport (Study первый) и кнопка Add task.
- Отправка добавляет в конец списка объект { id, title, category, done: false }. Уберите пробелы по краям заголовка.
- Пустой заголовок ничего не добавляет и показывает p.error. Ошибка исчезает после следующего успешного добавления.
- После добавления поле заголовка снова пустое, а категория остаётся выбранной.
- Каждая задача — это li.task с заголовком в span.title и категорией в span.badge.
- Если задач нет, покажите p.empty с текстом No tasks yet.
- У двух задач может быть одинаковый заголовок, поэтому id должен быть уникальным: crypto.randomUUID(), счётчик или время со счётчиком.`,
      checks: checkTexts({
        add: ["Форма добавляет задачи в конец списка", "В onSubmit: event.preventDefault(); setTasks([...tasks, { id, title: title.trim(), category, done: false }]);"],
        clear: ["Заголовок очищается, категория остаётся", 'После добавления вызовите setTitle("") и не трогайте категорию.'],
        "empty-title": ["Пустой заголовок показывает ошибку и ничего не добавляет", "Если title.trim() пуст, установите ошибку и выйдите до добавления."],
        "empty-list": ["Без задач на странице написано No tasks yet", '{tasks.length === 0 && <p className="empty">No tasks yet</p>}'],
        unique: ["Задачи с одинаковым заголовком уживаются без предупреждений о key", "Используйте как key уникальный id, а не заголовок."],
      }),
    },
    "react-task-toggle-delete": {
      title: "Task Manager: выполнение и удаление",
      description: "Отмечайте задачи выполненными, удаляйте по одной и убирайте завершённые.",
      learningObjective: "Обновлять и удалять элементы по id, не меняя старый массив.",
      instructions: `Список готов. Добавьте Update (выполнено или нет) и Delete. Вынесите строку в компонент TaskItem с props task, onToggle и onDelete.
- В каждой li.task есть checkbox, который показывает и меняет done. У выполненной задачи на li стоит класс done.
- Кнопка Delete удаляет только свою задачу.
- p.left говорит, сколько задач не завершено: 2 tasks left, но 1 task left.
- Кнопка Clear completed убирает все завершённые задачи. Если их нет, она отключена.
- У TaskItem нет state: он вызывает onToggle(task.id) и onDelete(task.id).`,
      checks: checkTexts({
        toggle: ["Checkbox показывает и меняет done", '<input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} /> и map с { ...task, done: !task.done }.'],
        delete: ["Delete удаляет только свою задачу", "setTasks(tasks.filter((task) => task.id !== id))"],
        left: ["Счётчик следует за списком: task для одной, tasks для остальных", "const left = tasks.filter((task) => !task.done).length; затем выберите слово."],
        clear: ["Clear completed убирает завершённые и отключена без них", "disabled={!tasks.some((task) => task.done)}"],
        item: ["TaskItem сообщает о кликах через props", "В TaskItem вызывайте onToggle(task.id) и onDelete(task.id)."],
      }),
    },
    "react-task-edit": {
      title: "Task Manager: правка на месте",
      description: "Превращайте задачу в текстовое поле и обратно, с сохранением и отменой.",
      learningObjective: "Держать временное состояние правки отдельно от сохранённых данных и обрабатывать клавиатуру.",
      instructions: `Редактирование — самая тонкая часть CRUD: пока пользователь не сохранил, сама задача не должна меняться.
- Каждая li.task показывает заголовок в span.title и кнопку Edit.
- После Edit в li вместо них видны input.edit с текущим заголовком и кнопки Save и Cancel.
- Save сохраняет текст без крайних пробелов. Cancel возвращает старый заголовок.
- Enter в поле сохраняет, Escape отменяет.
- Пустой заголовок не сохраняется: поле остаётся открытым.
- Одновременно редактируется только одна задача: начало правки другой закрывает первую без сохранения. Храните id редактируемой задачи в App.
- Отменённый текст не должен возвращаться: следующий Edit снова начинается с сохранённого заголовка.`,
      checks: checkTexts({
        open: ["Edit открывает поле с текущим заголовком", "Когда editingId === task.id, показывайте вместо заголовка поле и кнопки Save и Cancel."],
        save: ["Save и Enter сохраняют заголовок без крайних пробелов", "Через map замените заголовок редактируемой задачи. Для Enter слушайте onKeyDown."],
        cancel: ["Cancel и Escape сохраняют старый заголовок и забывают текст", "Каждый раз при начале правки берите черновик из task.title."],
        empty: ["Пустой заголовок не сохраняется", "Выходите из save, если draft.trim() пуст."],
        one: ["Одновременно редактируется только одна задача", "Достаточно одного editingId в App: открытие другой задачи его заменяет."],
      }),
    },
    "react-task-priority": {
      title: "Task Manager: приоритет и срок",
      description: "Поставьте срочные задачи первыми и отметьте просроченные.",
      learningObjective: "Сортировать в своём порядке, сравнивать даты и показывать результат классами.",
      instructions: `TaskBoard принимает tasks и today (текст вида 2026-05-20). Даты в этом формате можно сравнивать как текст через <.
- Каждая задача — li.task с заголовком в span.title, приоритетом в span с классами badge и priority-high, priority-medium или priority-low и сроком в элементе time.
- Сначала приоритет high, затем medium, затем low. Внутри одного приоритета раньше идёт более близкий срок.
- Задача просрочена, если она не выполнена и её срок раньше today. Срок сегодня — не просрочка. У просроченных на li стоит класс overdue и есть span.warning с текстом Overdue.
- p.overdue-count показывает, например, Overdue: 1.
- Не меняйте проп tasks: сортируйте копию.`,
      checks: checkTexts({
        order: ["Задачи отсортированы по приоритету, затем по сроку", "[...tasks].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || a.deadline.localeCompare(b.deadline))"],
        badge: ["У каждой задачи видны приоритет и срок", "className={`badge priority-${task.priority}`} и <time dateTime={task.deadline}>{task.deadline}</time>."],
        overdue: ["Просрочены только незавершённые задачи со сроком до сегодня", "const overdue = !task.done && task.deadline < today;"],
        copy: ["Проп tasks не изменён", "sort меняет массив, на котором вызван. Сначала скопируйте: [...tasks]."],
      }),
    },
    "react-task-filter-stats": {
      title: "Task Manager: поиск и статистика",
      description: "Находите задачи по тексту и статусу и показывайте общий прогресс.",
      learningObjective: "Получать отфильтрованные списки и статистику из одного state, не храня копий.",
      instructions: `В state лежат только tasks, текст поиска и статус. Списки и числа вычисляются.
- input type="search" фильтрует по заголовку без учёта регистра.
- Три кнопки: All, Active, Done. У выбранной aria-pressed="true", у остальных "false". Active — значит не выполнена.
- Поиск и статус работают вместе. Результат — элементы li.task, в каждом checkbox, который меняет done.
- p.stats показывает Total: 4, Done: 1, Active: 3 по всем задачам, а не только по видимым.
- Элемент progress с max 100 показывает долю выполненного, а p.percent — её же целым числом: 25%. Без задач это 0%, а не NaN%.
- Если ничего не подошло, покажите p.empty с текстом Nothing found.
- Напишите App так, чтобы первые задачи приходили из пропа: function App({ initial = START }).`,
      checks: checkTexts({
        status: ["Кнопки статуса фильтруют и показывают, какая выбрана", 'Храните status в state и задайте кнопкам aria-pressed={status === "Active"}.'],
        search: ["Поиск работает вместе со статусом", "Используйте оба условия в одном filter."],
        stats: ["Статистика учитывает все задачи и следует за чекбоксами", "Вычисляйте из tasks, а не из отфильтрованного списка."],
        rounding: ["Процент целый, а без задач — 0%", "total === 0 ? 0 : Math.round((done / total) * 100)"],
        derived: ["Отфильтрованный список не хранится в state", "Не вызывайте setTasks с отфильтрованным списком: вычислите его в переменной при рендере."],
      }),
    },
    "react-task-reducer": {
      title: "Task Manager: один reducer и сохранение",
      description: "Перенесите все изменения в чистый reducer и сохраните задачи после обновления страницы.",
      learningObjective: "Использовать useReducer для связанных изменений и синхронизировать state с localStorage.",
      instructions: `Когда много обработчиков меняют один state, reducer собирает правила в одном месте: (state, action) => новый state.
- tasksReducer(state, action) знает четыре действия: { type: "add", id, title }, { type: "toggle", id }, { type: "delete", id } и { type: "clear" } (убирает выполненные задачи). Для любого другого type он возвращает тот же state.
- Он чистый: не меняет ни state, ни его объекты и не создаёт id.
- App использует useReducer. Список начинается с localStorage, ключ tasks, или пуст, если ничего не сохранено или текст повреждён.
- Каждое изменение сохраняется под тем же ключом.
- На странице есть форма с одним input и кнопкой Add, li.task с checkbox и кнопкой Delete и кнопка Clear done.`,
      checks: checkTexts({
        reducer: ["Reducer обрабатывает add, toggle, delete и clear", "В каждом случае возвращайте новый массив: [...state, task], state.map(…), state.filter(…)."],
        pure: ["Reducer ничего не меняет в старом state", "Используйте { ...task, done: !task.done }, а не меняйте task.done."],
        page: ["Страница работает через reducer", 'dispatch({ type: "add", id: crypto.randomUUID(), title: title.trim() }) и похожие вызовы для остальных кнопок.'],
        saved: ["Изменения сохраняются в localStorage", 'useEffect(() => { localStorage.setItem("tasks", JSON.stringify(tasks)); }, [tasks]);'],
        restored: ["Сохранённые задачи возвращаются, а повреждённые данные не ломают приложение", "Дайте useReducer третий аргумент: функцию, которая читает localStorage внутри try/catch."],
      }),
    },
    "react-prompt-builder": {
      title: "Конструктор промптов",
      description: "Создайте форму, которая собирает хороший AI-промпт из пяти частей.",
      learningObjective: "Знать формулу промпта и получать текст из состояния формы.",
      instructions: `У хорошего промпта пять частей: Context, Task, Constraints, Format и Criteria. Их описывает массив PARTS. Стройте форму из массива, а не вручную.
- Для каждой части покажите label и textarea, у которой name равен key этой части.
- pre.prompt показывает готовый промпт: для каждой заполненной части одна строка вида Task: Write a Hero component. Разделяйте строки переводом строки (\\n). Пропускайте пустые части и убирайте пробелы по краям текста.
- p.progress показывает, сколько частей заполнено, например 2 / 5.
- Если Task пуст, промпт не имеет смысла: покажите p.error с текстом Describe the task. Иначе ошибки нет.
- Кнопка Clear очищает все поля.`,
      checks: checkTexts({
        fields: ["Для каждой из пяти частей есть поле с label", "PARTS.map((part) => <label key={part.key}>{part.label}<textarea name={part.key} … /></label>)"],
        prompt: ["Промпт соединяет заполненные части по порядку, каждую с новой строки", 'Отфильтруйте заполненные части, превратите в `${label}: ${value.trim()}` и вызовите join("\\n").'],
        progress: ["Считаются только заполненные части", "Считайте части, у которых текст без крайних пробелов не пуст."],
        "task-needed": ["Без задачи страница просит её описать", "Показывайте ошибку, только пока task пуст."],
        clear: ["Clear очищает каждое поле", 'Дайте каждой textarea value={values[part.key] ?? ""} и установите state в {}.'],
      }),
    },
    "react-ai-landing": {
      title: "Лендинг по заданию",
      description: "Постройте разделы лендинга IT-компании из одной модели данных.",
      learningObjective: "Превращать задание в дерево компонентов и модель данных и переиспользовать маленькие компоненты.",
      instructions: `Вы попросили у AI-помощника план, и вот согласованное задание: объект data и четыре компонента. Код тоже может написать помощник, но проверить каждое требование должны вы.
- Hero принимает title и cta и возвращает section.hero с h1 и ссылкой с классом cta, ведущей на #contact.
- Services принимает items и возвращает section.services: каждый элемент — article с h3 и p.
- Stats принимает items и возвращает dl.stats: для каждого элемента dt с label и dd со value.
- Testimonials принимает items: каждый — blockquote с текстом и cite с именем; оценка показана звёздами в span.stars, например ★★★★☆ для 4. Дайте звёздам aria-label 4 of 5.
- Пустой список скрывает весь раздел: компонент возвращает null.
- App собирает страницу из объекта data и заканчивается section с id contact.`,
      checks: checkTexts({
        hero: ["Hero показывает заголовок и ссылку на #contact", '<a className="cta" href="#contact">{cta}</a>'],
        services: ["Services и Stats построены из своих элементов", "Используйте map в обоих. В Stats оберните каждую пару dt и dd в div или Fragment с key."],
        stars: ["Testimonials показывает цитату, имя и звёзды", '"★".repeat(rating) + "☆".repeat(5 - rating)'],
        empty: ["Пустой список скрывает свой раздел", "if (items.length === 0) return null;"],
        page: ["App собирает всю страницу из данных", 'Отрендерите в App Hero, Services, Stats, Testimonials и <section id="contact">.'],
      }),
    },
    "react-ai-code-review": {
      title: "Проверьте код, написанный AI",
      description: "Код выглядит верным и запускается, но в нём пять ошибок. Найдите и исправьте их.",
      learningObjective: "Проверять сгенерированный код на типичные ошибки React, а не доверять ему.",
      instructions: `Это приложение для заметок написал помощник. Оно запускается без ошибок, но пользователи жалуются. Почините его, не убирая возможностей.
- Add иногда ничего не делает: массив меняется на месте. Создайте новый массив.
- После удаления первой заметки текст из поля комментария одной заметки оказывается у другой: key — это индекс.
- Без заметок страница показывает 0 вместо p.empty с текстом No notes.
- Часы в p.clock идут всё быстрее: эффект после каждого рендера запускает новый интервал и не останавливает старый.
- Число символов в p.length отстаёт на шаг: оно копируется в отдельный state из старого текста. Вычисляйте его при рендере.
- Оставьте страницу прежней: те же классы, кнопки и поля.`,
      checks: checkTexts({
        mutation: ["Add всегда показывает новую заметку", "setNotes([...notes, newNote]) вместо push."],
        key: ["После удаления комментарий остаётся у своей заметки", "Используйте key={note.id}."],
        zero: ["Без заметок на странице написано No notes", 'Сравните длину: notes.length > 0 ? <ul>…</ul> : <p className="empty">No notes</p>'],
        clock: ["У часов один интервал, и в конце он останавливается", "Используйте пустой массив зависимостей, форму setSeconds((s) => s + 1) и clearInterval в очистке."],
        length: ["Длина всегда актуальна", "Показывайте {text.length} и удалите state length."],
      }),
    },
    "react-admin-sidebar": {
      title: "Dashboard: боковая и верхняя панели",
      description: "Постройте каркас админ-панели с меню, которое работает и на телефоне.",
      learningObjective: "Делить активную страницу между боковой панелью и содержимым и открывать меню доступно.",
      instructions: `В каркасе три части: Sidebar, Topbar и содержимое. Активная страница живёт в их родителе.
- Sidebar — это nav с кнопкой для каждой страницы из массива PAGES. У активной кнопки aria-current="page", у остальных этого атрибута нет.
- Клик по кнопке открывает страницу: её название видно в h1 содержимого. В начале открыт Dashboard.
- В Topbar есть кнопка Menu для телефонов. Она открывает и закрывает боковую панель: nav получает или теряет класс open, а у кнопки aria-expanded равен true или false. В начале панель закрыта.
- Выбор страницы закрывает панель.
- Клавиша Escape, нажатая в любом месте страницы, тоже закрывает панель. Слушайте document в эффекте и удаляйте слушатель в его очистке.`,
      checks: checkTexts({
        pages: ["Боковая панель перечисляет все страницы и открывает их", "PAGES.map((page) => <button key={page} onClick={() => onSelect(page)}>{page}</button>)"],
        current: ["aria-current есть только у активной страницы", 'aria-current={page === active ? "page" : undefined}'],
        menu: ["Menu открывает и закрывает боковую панель", 'className={open ? "open" : ""} у nav и aria-expanded={open} у кнопки.'],
        closes: ["Выбор страницы и Escape закрывают панель", 'document.addEventListener("keydown", …) в эффекте и setOpen(false) при выборе страницы.'],
        cleanup: ["Слушатель клавиатуры удаляется вместе с приложением", 'return () => document.removeEventListener("keydown", handler);'],
      }),
    },
    "react-data-table": {
      title: "Dashboard: одна таблица для всего",
      description: "Напишите DataTable, которая может показать учеников, курсы или платежи.",
      learningObjective: "Спроектировать компонент, который настраивается данными: столбцы, строки и необязательные функции render.",
      instructions: `В дашборде много таблиц. DataTable принимает columns, rows и emptyText.
- Столбец — это { key, label, render }. В шапке label стоят в элементах th. Ячейка показывает row[key] или, если у столбца есть функция render, результат render(row).
- У каждой строки есть id. Используйте его как key.
- Без строк вместо таблицы покажите p.empty с текстом emptyText.
- В каждом th есть кнопка с label. Клик сортирует строки по этому столбцу от меньшего к большему, следующий — от большего к меньшему. Другой столбец снова начинает от меньшего к большему.
- У отсортированного th aria-sort="ascending" или "descending", у остальных его нет.
- Числа сравниваются как числа, тексты — через localeCompare. Не меняйте проп rows.`,
      checks: checkTexts({
        cells: ["Таблица показывает любые столбцы и строки, с render там, где он задан", "В каждой строке пройдите по columns: <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>."],
        empty: ["Без строк есть сообщение и нет таблицы", 'После хуков: if (rows.length === 0) return <p className="empty">{emptyText}</p>;'],
        sort: ["Клик по заголовку сортирует, следующий меняет порядок на обратный", "Храните { key, direction } в state и сортируйте копию rows."],
        numbers: ["Числа сортируются как числа", 'typeof a === "number" ? a - b : String(a).localeCompare(String(b))'],
        aria: ["aria-sort говорит, какой столбец и как отсортирован", "aria-sort={sort.key === column.key ? sort.direction : undefined}"],
        pure: ["Проп rows сохраняет свой порядок", "[...rows].sort(…)"],
      }),
    },
    "react-admin-students": {
      title: "Dashboard: страница учеников",
      description: "Статистика, поиск, два фильтра и страницы результатов на одном экране.",
      learningObjective: "Объединить несколько фильтров с постраничным выводом и держать их согласованными.",
      instructions: `Страница работает с данным массивом students. PER_PAGE равен 3.
- StatCard принимает label и value и возвращает article.stat с label в h3 и value в p. На странице их три: Students (все), Active (статус active) и Average score (целое число, по всем ученикам).
- input type="search" фильтрует по имени без учёта регистра. select name="course" предлагает All и курсы. select name="status" предлагает All, active и paused. Все фильтры работают вместе.
- Результаты — строки tbody с именем в первой ячейке, по 3 на страницу.
- p.page показывает, например, Page 1 of 3. Кнопки Previous и Next меняют страницу и отключены на краях.
- Изменение любого фильтра возвращает на страницу 1. Иначе короткий результат может спрятаться на несуществующей странице.
- Без результатов покажите p.empty с текстом No students и Page 1 of 1.`,
      checks: checkTexts({
        stats: ["Три карточки показывают статистику всех учеников", "Вычисляйте из students, а не из отфильтрованного списка: Math.round(sum / students.length)."],
        pages: ["Результаты разбиты на страницы по три", "filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)"],
        filters: ["Поиск, курс и статус работают вместе", "Соедините три условия через &&."],
        "first-page": ["Изменённый фильтр возвращает на страницу 1", "Вызывайте setPage(1) в обработчике каждого фильтра."],
        empty: ["Без результатов страница остаётся в порядке", "Math.max(1, Math.ceil(filtered.length / PER_PAGE))"],
      }),
    },
    "react-expense-balance": {
      title: "Expense tracker: баланс",
      description: "Покажите операции и вычислите по ним доходы, расходы и баланс.",
      learningObjective: "Выбрать модель данных и выводить из неё итоги, а не хранить их.",
      instructions: `Операция — это { id, type, amount, category, note }. type равен income или expense, а amount — всегда положительное число.
- Напишите totals(transactions). Она возвращает { income, expense, balance }, где balance — это income минус expense. Для пустого списка все три равны 0.
- Summary принимает transactions и показывает три числа в .income, .expense и .balance. Если баланс ниже нуля, у .balance есть и класс negative.
- TransactionList показывает каждую операцию как li.transaction с заметкой в span.note и суммой в span.amount: +500000 для дохода, -75000 для расхода.
- Без операций TransactionList показывает p.empty с текстом No transactions yet.
- App показывает оба компонента с данными.`,
      checks: checkTexts({
        totals: ["totals складывает доходы и расходы", "Отфильтруйте по type и сложите суммы через reduce, начиная с 0."],
        summary: ["Сводка показывает три числа", "const { income, expense, balance } = totals(transactions);"],
        negative: ["Баланс ниже нуля отмечен", 'className={balance < 0 ? "balance negative" : "balance"}'],
        list: ["Список показывает заметки и суммы со знаком", 'Ставьте "+" перед доходом и "-" перед расходом.'],
        empty: ["У пустого списка есть сообщение", "Проверьте transactions.length в TransactionList."],
      }),
    },
    "react-expense-form": {
      title: "Expense tracker: добавление операций",
      description: "Добавляйте доходы и расходы формой, которая не принимает неверные данные.",
      learningObjective: "Безопасно превращать текст формы в числа и проверять его до изменения state.",
      instructions: `Значение поля — всегда текст: "50" + "20" — это "5020". Преобразуйте сумму через Number, прежде чем она попадёт в state.
- В форме есть select name="type" (сначала expense, затем income), input name="amount", input name="note" и кнопка Add. Поля управляемые.
- Новая операция встаёт в начало списка: li.transaction со span.note и span.amount, как раньше (+100 или -100).
- p.balance показывает баланс числом, например Balance: 350. В начале — Balance: 0.
- Сумма должна быть числом больше 0, а заметка — непустой (пробелы не считаются). Иначе ничего не добавляется и для каждого неверного поля появляется p.error: сначала для суммы, затем для заметки.
- Расход больше баланса отклоняется одним p.error: Not enough money.
- После добавления сумма и заметка снова пустые, ошибок нет.`,
      checks: checkTexts({
        add: ["Доходы и расходы меняют баланс как числа", "const value = Number(amount); и добавьте { id, type, amount: value, note: note.trim() } в начало массива."],
        validation: ["Неверная сумма и пустая заметка отклоняются", 'Number.isFinite(value) && value > 0 и note.trim() !== "".'],
        limit: ["Расход больше баланса отклоняется", "Перед добавлением расхода сравните сумму с балансом."],
        clear: ["Поля очищаются после добавления, но сохраняются после ошибки", "Очищайте сумму и заметку, только когда операция добавлена."],
      }),
    },
    "react-expense-manager": {
      title: "Expense tracker: правка, категории, хранение",
      description: "Завершите трекер: одна форма для добавления и правки, статистика по категориям и сохранение данных.",
      learningObjective: "Использовать одну форму для двух задач и согласовать правку, статистику и хранение.",
      instructions: `Эта часть работает только с расходами: { id, amount, category, note }. CATEGORIES дан.
- В форме есть input name="amount", select name="category" и input name="note". На кнопке написано Add, а при правке расхода — Save.
- li.expense показывает заметку, сумму и кнопки Edit и Delete. Edit заполняет форму данными расхода. Сохранение меняет его на том же месте списка: без второй строки и с тем же id.
- Удаление редактируемого расхода завершает правку: форма пуста и снова показывает Add.
- li.category показывает статистику каждой категории, где есть расходы: название, сумму и долю, например food: 75 (75%). Первой идёт самая большая сумма. Долю округляйте.
- select name="filter" предлагает All и категории и фильтрует список, а не статистику.
- Сумма должна быть больше 0, иначе ничего не сохраняется.
- Расходы хранятся в localStorage под ключом expenses.`,
      checks: checkTexts({
        storage: ["Расходы сохраняются и возвращаются после обновления", "Читайте localStorage в начальном значении useState и записывайте в эффекте с [expenses]."],
        edit: ["Edit заполняет форму, а Save меняет тот же расход", "Задайте форму и editingId. При отправке, если editingId не null, пройдите по расходам через map."],
        delete: ["Delete удаляет расход и завершает его правку", "Если удалённый id равен editingId, сбросьте форму и editingId."],
        statistics: ["Категории просуммированы, отсортированы и показаны с долей", "Сгруппируйте через reduce, отсортируйте по сумме и используйте Math.round((sum / total) * 100)."],
        filter: ["Фильтр меняет список, но не статистику", "Фильтруйте только при выводе списка."],
      }),
    },
    "react-catalog-load": {
      title: "Каталог: товары из API",
      description: "Загрузите товары со скелетоном, экраном ошибки и кнопкой повтора.",
      learningObjective: "Показывать каждое состояние запроса так, чтобы пользователь понимал, что происходит.",
      instructions: `/api/products отвечает массивом объектов { id, title, category, price, rating }.
- Во время загрузки покажите три заглушки div.skeleton. Они занимают место карточек, и страница не прыгает.
- ProductCard принимает product и возвращает article.product: название в h3, цену в p.price в виде $120 и категорию в span.badge.
- Ошибка (плохой статус или нет сети) показывает role="alert" с текстом Could not load products и кнопку Try again, которая загружает товары снова.
- Пустой ответ — не ошибка: покажите p.empty с текстом The catalog is empty.
- Одновременно на странице только что-то одно из этого.`,
      checks: checkTexts({
        skeleton: ["Пока товары не пришли, видны три заглушки", '{status === "loading" && [1, 2, 3].map((n) => <div className="skeleton" key={n} />)}'],
        card: ["ProductCard показывает название, цену и категорию", '<p className="price">${product.price}</p>: знак доллара в JSX — обычный текст.'],
        error: ["Ошибки объяснены, а скелетон исчез", "Проверяйте response.ok и ловите сетевые ошибки."],
        retry: ["Try again загружает товары", "Снова установите статус loading и повторите запрос."],
        empty: ["У пустого каталога своё сообщение", "Проверяйте products.length только после успешного ответа."],
      }),
    },
    "react-catalog-filters": {
      title: "Каталог: поиск, категория, сортировка",
      description: "Дайте посетителям сузить и упорядочить список товаров и начать заново одним кликом.",
      learningObjective: "Построить панель фильтров вокруг одного объекта state и чистой функции, которая его применяет.",
      instructions: `Напишите логику как чистую функцию, а страницу — вокруг неё. Товары приходят из /api/products.
- applyFilters(products, { query, category, sort }) возвращает новый массив. query ищет в названии без учёта регистра и крайних пробелов. category — это all или категория. sort — это none (исходный порядок), cheap (сначала дешёвые), expensive (сначала дорогие) или rating (сначала с высоким рейтингом). products никогда не меняется.
- На странице есть input type="search", select name="category" (all и категории загруженных товаров) и select name="sort" с четырьмя значениями.
- Каждый видимый товар — article.product с названием в h3.
- p.count показывает 5 products, а для одного — 1 product.
- Без совпадений покажите p.empty с текстом No products match и кнопку Clear filters, которая сбрасывает все три поля.
- Пока товары не пришли, покажите p.loading и не показывайте количество.`,
      checks: checkTexts({
        function: ["applyFilters ищет, фильтрует и сортирует", "Примените filter для запроса и категории, затем отсортируйте новый массив в выбранном порядке."],
        pure: ["applyFilters не трогает данный массив", "filter уже создаёт новый массив; без него используйте [...products]."],
        page: ["Три элемента управления меняют список и количество", "const visible = applyFilters(products, filters);"],
        categories: ["Категории взяты из данных", '["all", ...new Set(products.map((p) => p.category))]'],
        clear: ["Clear filters возвращает страницу в исходный вид", "setFilters(NO_FILTERS)"],
      }),
    },
    "react-catalog-favorites": {
      title: "Каталог: подробности и избранное",
      description: "Открывайте товар по собственному адресу и храните избранное на всех страницах.",
      learningObjective: "Делить загруженные данные и избранное между маршрутами и сохранять избранное после обновления.",
      instructions: `Загрузите товары один раз в App и передайте страницам. Оберните приложение в BrowserRouter.
- / показывает каждый товар как article.product с Link на /products/{id} и кнопкой избранного.
- /products/:id показывает название в h1, цену в виде $120, рейтинг в p.rating и кнопку избранного. Неизвестный id показывает h1 Product not found.
- /favorites показывает только избранное теми же карточками или p.empty с текстом No favorites yet.
- У кнопки избранного класс favorite, текст ♡ или ♥ и aria-pressed false или true. Одного компонента хватит на все страницы.
- nav есть на каждой странице: ссылки Catalog и Favorites. span.favorites-count в нём показывает число избранных.
- Храните id избранного в localStorage под ключом favorites.
- Пока товары загружаются, показывайте p.loading, чтобы существующий товар не назвали ненайденным.`,
      checks: checkTexts({
        detail: ["Товар открывается и из списка, и по прямому адресу", "products.find((product) => product.id === Number(id))"],
        unknown: ["Неизвестный товар назван ненайденным только после загрузки", "Проверяйте отсутствие товара, только когда товары загружены."],
        favorite: ["Сердечко работает и в списке, и на странице товара", "Храните id в App и передавайте кнопке isFavorite и onToggle."],
        page: ["Страница избранного и счётчик следуют за изменениями", "Для /favorites отфильтруйте товары по id."],
        stored: ["Избранное переживает обновление, а товары загружаются один раз", "Читайте и записывайте id в localStorage, а запрос держите в App."],
      }),
    },
    "react-news-home": {
      title: "Новостная платформа: главная и категории",
      description: "Загрузите новости и покажите главную новость, остальные и страницу для каждой категории.",
      learningObjective: "Объединить маршруты, загрузку и списки на первом шаге итогового проекта.",
      instructions: `Итоговый проект направления. /api/news отвечает массивом объектов { id, title, category, summary }.
- / показывает первую статью как article.lead с h2 и её summary, а все остальные — как article.news-card с h3.
- /category/:name показывает только новости категории как article.news-card, без главной новости, под h1 с названием категории.
- В nav есть NavLink Home (с end) и по одному для каждой категории из данных.
- Категория без новостей показывает p.empty с текстом No news in this category.
- Во время загрузки покажите p.loading, после ошибки — role="alert". Загружайте новости один раз, а не на каждой странице.`,
      checks: checkTexts({
        home: ["На главной одна главная новость, остальные — карточки", "const [lead, ...rest] = news;"],
        menu: ["Меню построено из категорий, активен один пункт", "[...new Set(news.map((item) => item.category))].map((name) => <NavLink to={`/category/${name}`} …>)"],
        category: ["На странице категории только её новости", "Фильтруйте по useParams().name."],
        empty: ["Неизвестная категория сообщает, что новостей нет", "Проверьте длину отфильтрованного списка."],
        request: ["Новости загружаются один раз, а ошибка показана", "Держите запрос в App, выше маршрутов."],
      }),
    },
    "react-news-article": {
      title: "Новостная платформа: страница статьи",
      description: "Загружайте каждую статью по её адресу и никогда не показывайте поздний ответ на старый вопрос.",
      learningObjective: "Связать эффект с параметром маршрута и игнорировать устаревшие ответы.",
      instructions: `У каждой статьи свой адрес в API: /api/news/1 отвечает объектом { id, title, category, summary, text }.
- /article/:id загружает эту статью и показывает заголовок в h1 и текст в p.text.
- Пока статья загружается, покажите p.loading, а не предыдущую статью.
- Ответ 404 показывает h1 Article not found. Любая другая ошибка показывает role="alert".
- Под статьёй ссылки Previous и Next ведут к соседним id. На id 1 нет Previous, на id 4 нет Next.
- Ответы могут прийти не по порядку. Если посетитель быстро перешёл от медленной статьи к быстрой, поздний ответ не должен заменить статью на экране. Используйте AbortController или переменную ignore в очистке эффекта.
- Отменённый запрос — не ошибка.`,
      checks: checkTexts({
        load: ["Статья из адреса загружена и показана", "fetch(`/api/news/${id}`) в эффекте с [id]."],
        links: ["Previous и Next переходят между статьями", "Показывайте ссылки, только когда Number(id) > 1 и Number(id) < LAST_ID."],
        race: ["Поздний ответ никогда не заменяет текущую статью", "let ignore = false; … if (!ignore) setArticle(data); … return () => { ignore = true; };"],
        errors: ["«Не найдено» и другие ошибки — разные экраны", "Проверяйте response.status === 404 раньше, чем response.ok."],
      }),
    },
    "react-news-comments": {
      title: "Новостная платформа: комментарии",
      description: "Читайте комментарии из API и отправляйте новые, не теряя текст читателя.",
      learningObjective: "Отправлять данные через POST, блокировать повторные клики и восстанавливаться после неудачного запроса.",
      instructions: `/api/comments на GET отвечает массивом объектов { id, author, text }, а на POST — сохранённым комментарием.
- Показывайте комментарии как li.comment с автором в strong и текстом в span.text. p.total показывает, например, 2 comments.
- В форме есть input name="author", textarea name="text" и кнопка Send.
- Отправляйте через fetch: метод POST, заголовок Content-Type application/json и тело из JSON.stringify({ author, text }), оба значения без крайних пробелов.
- Во время отправки кнопка отключена и показывает Sending…. Повторная отправка в это время ничего не посылает.
- После успешного ответа добавьте комментарий из ответа (в нём есть id) в конец списка и очистите текст. Автор остаётся.
- После ошибки покажите role="alert" и сохраните всё, что ввёл читатель. Следующая успешная попытка убирает сообщение.
- Пустые поля ничего не отправляют.`,
      checks: checkTexts({
        list: ["Комментарии загружены и посчитаны", "Запросите /api/comments один раз в эффекте."],
        post: ["Новый комментарий отправлен как JSON и добавлен из ответа", 'fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author: author.trim(), text: text.trim() }) })'],
        sending: ["Во время отправки кнопка заблокирована, повторная отправка ничего не делает", "Храните sending в state: if (sending) return; и disabled={sending}."],
        failure: ["Неудачный запрос сохраняет текст, и его можно повторить", "Очищайте поле только после успешного ответа, а sending сбрасывайте в finally."],
        empty: ["Пустые поля ничего не отправляют", "Перед отправкой проверьте оба значения без крайних пробелов."],
      }),
    },
    "react-news-platform": {
      title: "Новостная платформа: готовое приложение",
      description: "Соберите всё вместе: маршруты, живые данные, поиск, закладки и тему.",
      learningObjective: "Организовать целое приложение с помощью контекстов и пользовательских хуков.",
      instructions: `Последнее задание использует всё из этого направления. В /api/news лежит список новостей.
- Напишите useNews() — хук, который загружает список и возвращает { news, status }, где status — loading, error или ready.
- Напишите useLocalStorage(key, initial) один раз и используйте его и для темы (ключ theme, light или dark), и для закладок (ключ bookmarks, id).
- Отдавайте тему и закладки страницам через context: страницы не получают для них props.
- У main класс light или dark. Кнопка Theme переключает его.
- / показывает input type="search" и подходящие новости как article.news-card с Link на /news/{id} и кнопкой Bookmark или, если новость сохранена, Remove bookmark.
- /news/:id показывает заголовок в h1, краткое содержание в p.summary и ту же кнопку. Неизвестный id показывает h1 Not found.
- /bookmarks показывает сохранённые новости теми же карточками или p.empty с текстом No bookmarks.
- В header ссылки Home и Bookmarks (2), в скобках — число закладок.
- Любой другой адрес показывает h1 Not found. Во время загрузки покажите p.loading, после ошибки — role="alert".`,
      checks: checkTexts({
        hooks: ["useNews и useLocalStorage работают сами по себе", "useNews хранит news и status в state и запускает запрос в эффекте."],
        search: ["Главная ищет новости и открывает одну из них", "Фильтруйте по заголовку на странице Home и ссылайтесь на /news/{id}."],
        bookmarks: ["Закладки работают на каждой странице и переживают обновление", "Храните id в BookmarksProvider, который использует useLocalStorage."],
        theme: ["Тема переключается, остаётся между страницами и сохраняется", 'Используйте useLocalStorage("theme", "light") в ThemeProvider.'],
        "not-found": ["Неизвестные новости и адреса показывают Not found", 'Используйте <Route path="*"> и проверяйте результат find после загрузки.'],
        context: ["Приложение использует context и собственные хуки", "createContext для темы и закладок и вызов useLocalStorage для обоих."],
      }),
    },
  },
};
