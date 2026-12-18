import { checkTexts, type PracticeTranslation } from "./types.js";

/** Russian text of the JavaScript lessons (24–41). Code, names and expected outputs stay as in the English original. */
export const PRACTICE_JS_RU: PracticeTranslation = {
  lessons: {
    24: { title: "Знакомство с JavaScript", summary: "Что делает JavaScript на странице, файл app.js, консоль и первые команды." },
    25: { title: "Переменные и типы данных", summary: "let и const, имена, примитивные типы и typeof." },
    26: { title: "Операторы", summary: "Арифметика, сравнение и логика, преобразование типов и шаблонные строки." },
    27: { title: "Условные операторы", summary: "if, else if, else, switch, тернарный оператор и составные условия." },
    28: { title: "Циклы", summary: "for, while и do…while, а также break и continue." },
    29: { title: "Функции и область видимости", summary: "Параметры, возвращаемое значение, стрелочные функции, значения по умолчанию, глобальная, локальная и блочная область." },
    30: { title: "Практика: проверка формы", summary: "Проверяем данные формы изученными средствами: обязательные поля, телефон, email, возраст и сообщения об ошибках." },
    31: { title: "Современные методы массивов", summary: "map, filter, find, some, every, reduce и sort на списках товаров." },
    32: { title: "Объекты", summary: "Свойства, методы и this, динамические ключи, вложенные объекты и списки объектов." },
    33: { title: "Современный JavaScript: ES6+ и викторина", summary: "Шаблонные строки, деструктуризация, spread, ?. и ?? — всё вместе в викторине." },
    34: { title: "DOM: выбор элементов страницы", summary: "Находим элементы и меняем их текст, атрибуты, стиль и классы." },
    35: { title: "Создание элементов", summary: "createElement, атрибуты, append, prepend и remove: страницы, построенные из данных." },
    36: { title: "Реакция на действия пользователя", summary: "События click, input, change и keydown, объект события и делегирование." },
    37: { title: "Создание карусели", summary: "Активный индекс, следующий и предыдущий слайд, индикаторы и автопрокрутка." },
    38: { title: "JSON и LocalStorage", summary: "JSON.stringify и JSON.parse, хранение данных в браузере и CRUD-список задач." },
    39: { title: "Продвинутые функции", summary: "Колбэки, функции высшего порядка, замыкания и чистые функции." },
    40: { title: "Классы и основы ООП", summary: "Классы, конструктор, this, методы, наследование через extends и super." },
    41: { title: "Асинхронный JavaScript", summary: "Таймеры, промисы, async/await, состояния загрузки, ошибки и повтора." },
  },
  challenges: {
    "js-first-output": {
      title: "Поздоровайтесь с консолью",
      description: "Напишите первые две команды JavaScript: одна выводит текст, другая — число.",
      learningObjective: "Использовать console.log с текстом и числом и знать, что команды выполняются сверху вниз.",
      instructions:
        "Консоль — место, где разработчик видит, что делает программа. console.log(значение) выводит одну строку.\n- В первой строке выведите текст Salom! (текст пишется в кавычках).\n- Во второй строке выведите число 2026 (числа пишутся без кавычек).\n- Добавьте комментарий, который начинается с // и говорит, что делает код.\nОжидаемый вывод: Salom!, затем 2026, каждое на своей строке.",
      checks: checkTexts({
        hello: ["Первая строка вывода — Salom!", 'Начните с console.log("Salom!"); сохраните заглавную S и восклицательный знак.'],
        year: ["Вторая строка вывода — 2026", "Добавьте под первой командой вторую: console.log(2026);"],
        number: ["2026 выводится как число, а не как текст", "Напишите 2026 внутри console.log( ) без кавычек."],
      }),
    },
    "js-about-me": {
      title: "Пять фактов обо мне",
      description: "Выведите в консоль короткий профиль: пять разных фактов, каждый на своей строке.",
      learningObjective: "Сочетать несколько команд и выводить текст и числа в заданном порядке.",
      instructions:
        "Представьтесь консоли.\n- Выведите пять строк пятью отдельными командами console.log.\n- Все строки должны быть разными и непустыми.\n- Хотя бы одна строка должна быть просто числом, например ваш возраст.\nПример: Ali, затем 12, затем Tashkent и так далее.",
      checks: checkTexts({
        "five-lines": ["Выведено не меньше пяти строк", "Пишите по одному console.log на факт, пока в консоли не появится пять строк."],
        different: ["Все пять фактов разные", "Замените повторяющуюся строку новым фактом."],
        number: ["Один из фактов — число", "Выведите число без кавычек, например console.log(12);"],
      }),
    },
    "js-profile-variables": {
      title: "Профиль ученика в переменных",
      description: "Сохраните данные ученика в понятно названных переменных подходящих типов.",
      learningObjective: "Выбирать между let и const, называть переменные в camelCase и подбирать тип данных.",
      instructions:
        "Создайте переменные для ученика.\n- userName — текст Ali.\n- age — число 14. В этой программе оно не меняется, поэтому используйте const.\n- isStudent — логическое значение true.\n- phone — текст +998901234567. Номер телефона — это текст: с ним не считают.\n- extraInfo — null, то есть намеренно пусто.",
      checks: checkTexts({
        name: ["userName — текст Ali", 'Напишите let userName = "Ali"; с заглавной N в середине.'],
        age: ["age — число 14", "Напишите 14 без кавычек."],
        "age-const": ["age объявлена через const", "Используйте const age = 14;, потому что значение здесь не меняется."],
        student: ["isStudent — логическое true", 'Логические значения пишутся без кавычек: true, а не "true".'],
        phone: ["phone хранится как текст", 'Возьмите номер в кавычки: "+998901234567".'],
        extra: ["extraInfo равна null", "Напишите let extraInfo = null;"],
      }),
    },
    "js-typeof-product": {
      title: "Какой это тип?",
      description: "Опишите товар переменными и узнайте тип каждой с помощью typeof.",
      learningObjective: "Узнавать string, number, boolean, undefined и неожиданный typeof null.",
      instructions:
        "Создайте товар и выведите типы.\n- productName — текст, price — число, inStock — логическое значение.\n- oldPrice равна null, а discount объявлена без значения.\n- Затем выведите typeof для productName, price, inStock, oldPrice и discount именно в этом порядке, по одному на строку.\nОжидаемый вывод: string, number, boolean, object, undefined. typeof null даёт object: это известная старая ошибка языка.",
      checks: checkTexts({
        values: ["productName, price и inStock хранят текст, число и логическое значение", 'Например let productName = "Laptop"; let price = 8000000; let inStock = true;'],
        empty: ["oldPrice равна null, а у discount нет значения", "Напишите let oldPrice = null; и let discount; — без ничего после имени."],
        report: ["В выводе пять типов по порядку", "Выведите typeof для productName, price, inStock, oldPrice и discount отдельными console.log."],
        typeof: ["Типы получены через typeof", "Не пишите слово сами: используйте console.log(typeof price);"],
      }),
    },
    "js-order-total": {
      title: "Стоимость заказа",
      description: "Посчитайте сумму заказа, скидку и сумму к оплате по заданным переменным.",
      learningObjective: "Применять арифметические операторы к переменным, включая % для остатка.",
      instructions:
        "В стартовом коде есть price, count и discountPercent. Считайте с переменными, а не пишите готовые ответы.\n- total — price, умноженная на count.\n- discount — discountPercent процентов от total.\n- finalPrice — total минус discount.\n- boxesLeft — остаток, если 15 коробок раскладывать по 4 (используйте %).\nДля этих значений total равна 240000, discount 24000, finalPrice 216000.",
      checks: checkTexts({
        total: ["total равна price × count", "const total = price * count;"],
        discount: ["discount — заданный процент от total", "Умножьте total на discountPercent и разделите на 100."],
        final: ["finalPrice — сколько осталось заплатить", "Вычтите discount из total."],
        remainder: ["boxesLeft — остаток от 15 и 4", "const boxesLeft = 15 % 4;"],
        calculated: ["Результаты вычислены из переменных", "Не вписывайте ответы: используйте в выражениях price, count, discountPercent и total."],
      }),
    },
    "js-convert-types": {
      title: "Текст из формы, числа для расчётов",
      description: "Значения, введённые пользователем, приходят как текст. Преобразуйте их до вычислений.",
      learningObjective: "Преобразовывать через Number, parseInt, parseFloat и Boolean и распознавать NaN.",
      instructions:
        "В стартовом коде три текста. Преобразуйте их.\n- priceNumber: priceText как число.\n- width: дробное число в начале widthText (12.5).\n- wholeWidth: только целая часть widthText (12).\n- isBroken: true, если brokenText не число; используйте Number и Number.isNaN (или isNaN).\n- sum: priceNumber плюс 5. С текстом вышло бы 150005, с числами — 15005.",
      checks: checkTexts({
        number: ["priceNumber — число 15000", "const priceNumber = Number(priceText);"],
        float: ["width равна 12.5", 'Number("12.5px") даёт NaN; parseFloat читает число в начале.'],
        int: ["wholeWidth равна 12", "parseInt(widthText, 10) оставляет только целую часть."],
        nan: ["isBroken равна true", "const isBroken = Number.isNaN(Number(brokenText));"],
        sum: ["sum складывает числа, а не текст", "В сложении используйте priceNumber, а не priceText."],
        converted: ["Значения получены из заданных текстов", "Примените Number, parseFloat, parseInt и isNaN к priceText, widthText и brokenText."],
      }),
    },
    "js-course-receipt": {
      title: "Чек за курс",
      description: "Допишите небольшую программу оплаты, которая печатает чек шаблонными строками.",
      learningObjective: "Соединить вычисления, логические операторы и шаблонные строки в одной программе.",
      instructions:
        "Курс стоит 120000, скидка 12000, оплата за 12 месяцев.\n- finalPrice — price минус discount.\n- monthly — finalPrice, делённая на months.\n- canStart равна true, если hasLaptop равна true и age не меньше 12 (используйте &&).\n- Выведите три строки шаблонными строками (обратные кавычки и ${ }): Total: 108000, затем Monthly: 9000, затем Can start: true.",
      checks: checkTexts({
        final: ["finalPrice равна price минус discount", "const finalPrice = price - discount;"],
        monthly: ["monthly — платёж за один месяц", "Разделите finalPrice на months."],
        start: ["canStart объединяет оба условия", "const canStart = hasLaptop && age >= 12;"],
        receipt: ["В чеке три ожидаемые строки", "Выведите `Total: ${finalPrice}` и ещё две строки, с одним пробелом после каждого двоеточия."],
        template: ["Строки — это шаблонные строки с переменными", "Используйте обратные кавычки: `Monthly: ${monthly}`."],
      }),
    },
    "js-login-check": {
      title: "Проверка входа",
      description: "Решите, что страница входа ответит на логин и пароль.",
      learningObjective: "Использовать if, else if и else, строгое сравнение и вложенные условия.",
      instructions:
        "С этого урока код пишется внутри готовой функции: значения приходят в скобках, а return возвращает ответ.\nЕдинственная учётная запись — логин student с паролем 1234.\n- Если верно и то и другое, верните Welcome.\n- Если логин верный, а пароль нет, верните Wrong password.\n- Если логин не student, верните Unknown login при любом пароле.\nДля сравнения используйте ===.",
      checks: checkTexts({
        welcome: ["Верные логин и пароль дают Welcome", "Сравните оба значения через === и соедините их &&."],
        password: ["Неверный пароль даёт Wrong password", "После успешного случая проверьте, верен ли только логин."],
        login: ["Другой логин даёт Unknown login", "Для любого логина, кроме student, используйте последний else."],
        strict: ["Сравнение строгое (=== или !==)", "Замените == на ===, чтобы не путать текст и числа."],
      }),
    },
    "js-grade-letter": {
      title: "От баллов к оценке",
      description: "Превратите балл экзамена в букву и отклоните невозможные баллы.",
      learningObjective: "Расположить ветви if / else if так, чтобы каждый диапазон работал верно.",
      instructions:
        "Допишите gradeFor(score).\n- 90 и больше — A.\n- От 70 до 89 — B.\n- От 50 до 69 — C.\n- Меньше 50 — D.\n- Балл меньше 0 или больше 100 — Invalid.\nПодумайте о границах: 90, 70 и 50 относятся к более высокой оценке.",
      checks: checkTexts({
        grades: ["Обычные баллы получают верную букву", "Сначала проверьте самый высокий диапазон, затем следующий через else if."],
        edges: ["90, 70 и 50 дают более высокую оценку", "В каждом условии используйте >=, а не >."],
        invalid: ["Баллы вне 0–100 дают Invalid", "Проверьте score < 0 || score > 100 раньше остальных условий."],
      }),
    },
    "js-weekday-switch": {
      title: "Назовите день",
      description: "Используйте switch для дней недели и тернарный оператор для ответа из двух вариантов.",
      learningObjective: "Понимать, когда switch и ? : читаются лучше длинной цепочки if.",
      instructions:
        "Допишите две функции.\n- dayName(number) возвращает Monday для 1, Tuesday для 2 и так далее до Sunday для 7. Для любого другого числа — Unknown day. Используйте switch с веткой default.\n- dayType(number) возвращает Weekend для 6 и 7 и Workday для 1–5. Используйте тернарный оператор.\nНе забудьте break или return в каждом case.",
      checks: checkTexts({
        names: ["dayName даёт верное имя для 1–7", 'Напишите case 1: return "Monday"; и по одному case на каждый день.'],
        default: ["Другие числа дают Unknown day", "Добавьте в конце switch ветку default:."],
        type: ["dayType отличает рабочие дни от выходных", 'return number >= 6 ? "Weekend" : "Workday";'],
        syntax: ["Использованы switch и тернарный оператор", "dayName нужен switch (number), а dayType — условие ? a : b."],
      }),
    },
    "js-sum-range": {
      title: "Сложите числа",
      description: "Пусть цикл сложит за вас сотни чисел.",
      learningObjective: "Написать цикл со счётчиком и накопить результат в переменной.",
      instructions:
        "Допишите две функции с циклами.\n- sumTo(n) складывает все целые числа от 1 до n. sumTo(100) равно 5050.\n- sumEven(n) складывает только чётные числа от 1 до n. sumEven(10) равно 30.\nНачните результат с 0 и прибавляйте к нему на каждом шаге.",
      checks: checkTexts({
        sum: ["sumTo складывает все числа до n", "for (let i = 1; i <= n; i++) { sum += i; }"],
        even: ["sumEven складывает только чётные числа", "Проверяйте в цикле i % 2 === 0 или идите с шагом 2."],
        zero: ["При n, равном 0, обе дают 0", "Для 0 цикл не должен выполниться ни разу: проверьте условие i <= n."],
        loop: ["Работу делает цикл", "Используйте for или while."],
      }),
    },
    "js-multiplication-table": {
      title: "Напечатайте таблицу умножения",
      description: "Выведите десять строк таблицы умножения для любого числа.",
      learningObjective: "Использовать счётчик цикла внутри шаблонной строки.",
      instructions:
        "Допишите printTable(number).\n- Выведите десять строк, от number × 1 до number × 10.\n- Каждая строка выглядит так: 5 x 1 = 5 (маленькая буква x с одним пробелом с каждой стороны).\n- Используйте один цикл, а не десять команд console.log.",
      checks: checkTexts({
        format: ["Первая строка printTable(5) — 5 x 1 = 5", "Выведите `${number} x ${i} = ${number * i}`."],
        ten: ["Выведено ровно десять строк", "Считайте от 1 и остановитесь после 10: i <= 10."],
        any: ["Работает для любого числа", "Используйте в расчёте параметр number, а не 5."],
        loop: ["Строки выводит цикл", "Используйте for или while и один console.log внутри."],
      }),
    },
    "js-break-continue": {
      title: "Пропустить одно, остановиться раньше",
      description: "Управляйте циклом изнутри с помощью continue и break.",
      learningObjective: "Различать continue (пропустить шаг) и break (выйти из цикла).",
      instructions:
        "Допишите printNumbers(limit, skip, stop).\n- Выведите числа от 1 до limit, каждое на своей строке.\n- Пропустите число skip и продолжайте (continue).\n- Когда цикл дойдёт до stop, завершите его, не выводя stop (break).\nПример: printNumbers(10, 5, 8) выводит 1, 2, 3, 4, 6, 7.",
      checks: checkTexts({
        example: ["printNumbers(10, 5, 8) выводит 1, 2, 3, 4, 6, 7", "Проверьте stop и skip до console.log(i)."],
        skip: ["Пропущено только число skip", "if (i === skip) continue;"],
        stop: ["Начиная со stop ничего не выводится", "if (i === stop) break;"],
        keywords: ["Использованы break и continue", "Каждое — одно слово и точка с запятой."],
      }),
    },
    "js-calculator": {
      title: "Калькулятор из функций",
      description: "Напишите пять функций калькулятора, включая случай, который нельзя вычислить.",
      learningObjective: "Писать функции с параметрами, которые возвращают результат, а не печатают его.",
      instructions:
        "Напишите функции. Каждая возвращает результат.\n- add(a, b), subtract(a, b) и multiply(a, b).\n- divide(a, b) возвращает a, делённое на b. Если b равно 0, возвращает текст Cannot divide by zero.\n- percent(number, p) возвращает p процентов от number: percent(200, 10) равно 20.",
      checks: checkTexts({
        add: ["add возвращает сумму", "return a + b; — вывести и вернуть не одно и то же."],
        "subtract-multiply": ["subtract и multiply работают", "Сохраняйте порядок a и b: subtract(10, 4) равно 6."],
        divide: ["divide возвращает частное", "return a / b;"],
        zero: ["Деление на ноль возвращает сообщение", "Сначала проверьте b === 0 и верните текст."],
        percent: ["percent возвращает долю числа", "number * p / 100"],
      }),
    },
    "js-arrow-greeting": {
      title: "Стрелки и значения по умолчанию",
      description: "Напишите короткие стрелочные функции; одна из них должна работать и без аргумента.",
      learningObjective: "Писать стрелочные функции с неявным return и параметром по умолчанию.",
      instructions:
        "Напишите три стрелочные функции через const.\n- greet(name) возвращает Hello, Ali! для Ali. Без аргумента — Hello, friend! (параметр по умолчанию).\n- square(n) возвращает n, умноженное на n.\n- isAdult(age) возвращает true с 18 лет, иначе false.",
      checks: checkTexts({
        greet: ["greet использует переданное имя", "`Hello, ${name}!` — следите за запятой и восклицательным знаком."],
        default: ["greet() подставляет friend", 'Задайте значение по умолчанию: (name = "friend") =>'],
        square: ["square умножает число само на себя", "const square = (n) => n * n;"],
        adult: ["isAdult возвращает логическое значение", "age >= 18 уже true или false: верните его сразу."],
        arrows: ["Все три — стрелочные функции", "Вместо слова function пишите const имя = (параметры) => результат;"],
      }),
    },
    "js-currency-scope": {
      title: "Конвертер валют с чистой областью видимости",
      description: "Используйте один курс в нескольких функциях, не выпуская наружу их внутренние переменные.",
      learningObjective: "Различать глобальную, локальную и блочную область и не плодить глобальные переменные.",
      instructions:
        "Один доллар США стоит 12500 сумов.\n- Создайте глобальную константу RATE со значением 12500.\n- toSom(dollars, rate) возвращает dollars × rate. Если rate не передан, используется RATE.\n- toDollars(som) возвращает som, делённое на RATE, округлённое до 2 знаков после точки, числом.\n- Храните промежуточное значение в локальной переменной result внутри функции. Снаружи её быть не должно.",
      checks: checkTexts({
        rate: ["RATE — глобальная константа, равная 12500", "Напишите const RATE = 12500; над функциями."],
        "to-som": ["toSom по умолчанию берёт RATE, а иначе переданный курс", "function toSom(dollars, rate = RATE) { ... }"],
        "to-dollars": ["toDollars возвращает число, округлённое до 2 знаков", "toFixed(2) даёт текст; оберните его в Number( )."],
        local: ["result не существует вне функций", "Объявите её через let или const внутри функции."],
        declared: ["Использована локальная переменная result", "Например const result = dollars * rate;, затем return result;"],
      }),
    },
    "js-validate-fields": {
      title: "Верно ли заполнено поле?",
      description: "Напишите четыре небольшие проверки, нужные форме регистрации до приёма данных.",
      learningObjective: "Превращать словесные правила в функции, возвращающие true или false.",
      instructions:
        "Каждая функция возвращает true для верных данных и false для остальных.\n- isValidName(name): не меньше 2 символов после trim().\n- isValidPhone(phone): девять цифр, с +998 в начале или без него.\n- isValidEmail(email): текст, затем @, текст, точка и текст, без пробелов.\n- isValidAge(age): целое число от 12 до 17.\nДля телефона и email удобно регулярное выражение с test().",
      checks: checkTexts({
        name: ["В имени нужно 2 символа, не считая пробелов по краям", "name.trim().length >= 2"],
        phone: ["В телефоне девять цифр, возможно после +998", "Попробуйте /^(\\+998)?\\d{9}$/.test(phone)."],
        email: ["В email есть текст, @, текст, точка и текст", "Попробуйте /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)."],
        age: ["Возраст — целое число от 12 до 17", "Соедините Number.isInteger(age) с обеими границами."],
      }),
    },
    "js-validate-form": {
      title: "Ошибки всей формы",
      description: "Проверьте всю форму регистрации и скажите, какие именно поля исправить.",
      learningObjective: "Собирать небольшие проверки в один объект результата, который сможет показать интерфейс.",
      instructions:
        "validateForm(data) получает объект с name, password, confirm, course и consent. Она возвращает объект с одним сообщением на каждое неверное поле и пустой объект, если всё верно.\n- name короче 2 символов после trim(): name: Name is too short\n- password короче 8 символов: password: Password is too short\n- confirm отличается от password: confirm: Passwords do not match\n- course — пустой текст: course: Choose a course\n- consent не равно true: consent: Consent is required\nisFormValid(data) возвращает true, только если ошибок нет. Добавляйте свойство через errors.name = \"...\";, а число свойств узнавайте через Object.keys(errors).length.",
      checks: checkTexts({
        all: ["Каждое неверное поле получает своё сообщение", "Используйте пять отдельных if, а не else if: неверных полей может быть несколько."],
        clean: ["Верные данные дают пустой объект", "Начните с const errors = {}; и добавляйте свойство, только когда правило нарушено."],
        "only-wrong": ["Верные поля не получают сообщений", "Проверяйте каждое правило только на своём поле."],
        valid: ["isFormValid отвечает true или false", "return Object.keys(validateForm(data)).length === 0;"],
      }),
    },
    "js-map-filter": {
      title: "Новые цены, дешёвые товары",
      description: "Преобразуйте список товаров через map и выберите нужные через filter, не меняя исходный список.",
      learningObjective: "Использовать map и filter и понимать, что оба возвращают новый массив.",
      instructions:
        "Допишите три функции. products — массив объектов с name и price.\n- getNames(products) возвращает массив названий.\n- applyDiscount(products, percent) возвращает новые объекты, цена которых ниже на percent процентов. Исходные товары не должны измениться.\n- cheaperThan(products, limit) возвращает товары с ценой ниже limit.",
      checks: checkTexts({
        names: ["getNames возвращает все названия по порядку", "return products.map((product) => product.name);"],
        discount: ["applyDiscount снижает каждую цену на процент", "Верните из map { ...product, price: product.price * (100 - percent) / 100 }."],
        original: ["Исходные товары сохраняют цены", "Не присваивайте product.price; создайте новый объект."],
        cheaper: ["cheaperThan оставляет только цены ниже границы", "products.filter((product) => product.price < limit)"],
        methods: ["Использованы map и filter", "Замените циклы и push на map и filter."],
      }),
    },
    "js-find-some-every": {
      title: "Задайте вопросы списку",
      description: "Найдите один товар и ответьте на вопросы «да или нет» обо всём списке.",
      learningObjective: "Выбирать между find, some и every и учитывать, что значение может не найтись.",
      instructions:
        "Допишите три функции.\n- priceOf(products, name) возвращает цену товара с этим названием или null, если его нет.\n- hasCheap(products, limit) возвращает true, если хотя бы одна цена ниже limit.\n- allPriced(products) возвращает true, если все цены больше 0.",
      checks: checkTexts({
        found: ["priceOf находит товар по названию", "products.find((product) => product.name === name)"],
        missing: ["priceOf даёт null для неизвестного названия", "Если ничего не подошло, find возвращает undefined: проверьте это до чтения price."],
        some: ["hasCheap равно true, если одна цена ниже границы", "products.some((product) => product.price < limit)"],
        every: ["allPriced равно true, только если все цены положительные", "products.every((product) => product.price > 0)"],
        methods: ["Использованы find, some и every", "Каждой функции нужен ровно один из этих методов."],
      }),
    },
    "js-sales-report": {
      title: "Отчёт магазина",
      description: "Просуммируйте, отсортируйте и сведите список товаров в один объект-отчёт.",
      learningObjective: "Использовать reduce с начальным значением, сортировать копию и соединять методы массивов.",
      instructions:
        "Допишите три функции.\n- totalPrice(products) возвращает сумму всех цен и 0 для пустого списка.\n- sortByPrice(products) возвращает новый массив от самого дешёвого к самому дорогому. sort меняет тот массив, у которого вызван, поэтому сортируйте копию.\n- report(products) возвращает объект с count, total, average и cheapest (название самого дешёвого товара). Для пустого списка average равно 0, а cheapest — null.",
      checks: checkTexts({
        total: ["totalPrice складывает цены и даёт 0 для пустого списка", "Задайте reduce начальное значение: reduce((sum, product) => sum + product.price, 0)."],
        sorted: ["sortByPrice идёт от дешёвых к дорогим", "Сравнивайте числа так: (a, b) => a.price - b.price."],
        copy: ["Сортировка не меняет исходный список", "Сначала скопируйте: [...products].sort(...)"],
        report: ["В report есть count, total, average и cheapest", "Используйте внутри report функции totalPrice и sortByPrice."],
        empty: ["Пустой список даёт average 0 и cheapest null", "0 / 0 — это NaN: проверьте products.length до деления."],
        methods: ["Использованы reduce и sort", "reduce — для суммы, sort — для порядка."],
      }),
    },
    "js-news-object": {
      title: "Новость как объект",
      description: "Опишите новость свойствами, вложенным автором и методом.",
      learningObjective: "Создать объект, вложить в него другой и читать свои данные через this.",
      instructions:
        "Создайте константу news — объект с такими свойствами.\n- title: IT news, category: Technology, views: 120.\n- author: другой объект с name Ali Komilov и role Editor.\n- summary(): метод, который возвращает заголовок, пробел, дефис, пробел и имя автора: IT news - Ali Komilov. Читайте оба через this, чтобы ответ следовал за данными.\n- addView(): метод, увеличивающий views на 1.",
      checks: checkTexts({
        fields: ["title, category и views имеют заданные значения", "Разделяйте свойства запятыми."],
        author: ["author — вложенный объект с name и role", 'author: { name: "Ali Komilov", role: "Editor" }'],
        summary: ["summary() возвращает заголовок и имя автора", "return `${this.title} - ${this.author.name}`;"],
        this: ["summary() следует за изменением данных", "Используйте this.title, а не пишите заголовок ещё раз."],
        views: ["addView() увеличивает views на один", "this.views += 1; — у стрелочной функции нет своего this, поэтому пишите addView() { ... }."],
      }),
    },
    "js-dynamic-keys": {
      title: "Ключи, которые ещё неизвестны",
      description: "Работайте с объектами, имена свойств которых становятся известны только во время работы программы.",
      learningObjective: "Использовать доступ через скобки, Object.keys, Object.entries и Object.values.",
      instructions:
        "Допишите три функции, работающие с любым объектом.\n- getField(object, key) возвращает значение по ключу key или текст none, если такого ключа нет.\n- describe(object) возвращает массив текстов вида name: Ali, по одному на свойство.\n- sumValues(object) возвращает сумму всех значений; каждое значение — число.",
      checks: checkTexts({
        bracket: ["getField читает переданный ключ", "object[key] берёт переменную; object.key ищет свойство с именем key."],
        missing: ["Отсутствующий ключ даёт none, но 0 и false — настоящие значения", "Проверяйте key in object, а не истинность значения."],
        entries: ["describe перечисляет каждое свойство", "Object.entries(object).map(([key, value]) => `${key}: ${value}`)"],
        sum: ["sumValues складывает все значения", "Object.values(object).reduce((sum, value) => sum + value, 0)"],
      }),
    },
    "js-news-statistics": {
      title: "Статистика списка новостей",
      description: "Ответьте на вопросы о массиве новостей с вложенными авторами.",
      learningObjective: "Сочетать массивы, вложенные объекты и динамические ключи.",
      instructions:
        "У каждой новости есть title, category и author, а у author — name и role.\n- titlesBy(newsList, name) возвращает заголовки, написанные автором с этим именем.\n- countByCategory(newsList) возвращает объект с числом новостей в каждой категории, например { Space: 2, Technology: 1 }.\n- authorNames(newsList) возвращает имена авторов без повторов, в порядке первого появления.",
      checks: checkTexts({
        titles: ["titlesBy возвращает заголовки одного автора", "filter по news.author.name, затем map к title."],
        count: ["countByCategory считает каждую категорию", "counts[news.category] = (counts[news.category] ?? 0) + 1;"],
        authors: ["В authorNames нет повторов", "[...new Set(names)] оставляет первое из одинаковых значений."],
      }),
    },
    "js-es6-toolkit": {
      title: "Набор инструментов ES6+",
      description: "Пишите повседневный код с деструктуризацией, spread, rest, опциональной цепочкой и ??.",
      learningObjective: "Читать и писать современный синтаксис, который сокращает повседневный код.",
      instructions:
        "Допишите четыре функции.\n- questionLine({ text, options }) возвращает текст и число вариантов: What is JS? (4). Возьмите оба значения из параметра деструктуризацией.\n- addQuestion(questions, question) возвращает новый массив с question в конце; старый массив не меняется.\n- cityOf(user) возвращает user.city или Unknown, если нет user или city. Используйте ?. и ??. Пустой текст — настоящее значение, его нужно вернуть как есть.\n- sumAll(...numbers) складывает любое число аргументов (rest-параметр).",
      checks: checkTexts({
        line: ["questionLine показывает текст и число вариантов", "`${text} (${options.length})`"],
        spread: ["addQuestion возвращает более длинную копию", "return [...questions, question];"],
        city: ["cityOf безопасна без user или city", 'return user?.city ?? "Unknown";'],
        rest: ["sumAll складывает любое число аргументов", "function sumAll(...numbers) даёт настоящий массив."],
        syntax: ["Использованы деструктуризация, ...spread, ?. и ??", "В условии для каждой функции названа одна возможность."],
      }),
    },
    "js-quiz-engine": {
      title: "Движок викторины",
      description: "Проверяйте ответы, считайте баллы и называйте уровень: всё, что викторина делает за экраном.",
      learningObjective: "Разделить небольшую программу на функции, работающие вместе.",
      instructions:
        "Вопрос — это { text, options, answer }, где answer — индекс верного варианта.\n- checkAnswer(question, selected) возвращает true, если selected — в точности верный индекс. Текст \"0\" — это не число 0.\n- levelFor(score, total) возвращает Excellent от 80 процентов, Good от 50 процентов и Try again ниже.\n- runQuiz(questions, answers) возвращает { score, total, level }. answers хранит выбранный индекс для каждого вопроса; отсутствующий ответ неверен. Каждый вызов начинается с 0 баллов.",
      checks: checkTexts({
        answer: ["checkAnswer сравнивает строго", "return selected === question.answer;"],
        level: ["levelFor использует 80 и 50 процентов", "Один раз посчитайте score / total * 100 и сравнивайте через >=."],
        score: ["runQuiz считает верные ответы", "Пройдите по вопросам и используйте checkAnswer(question, answers[index])."],
        restart: ["Отсутствующие ответы неверны, а второй запуск снова начинается с 0", "Объявите let score = 0; внутри runQuiz, а не снаружи."],
      }),
    },
    "js-dom-edit-card": {
      title: "Измените карточку профиля",
      description: "Найдите элементы карточки и измените их текст, картинку, стиль и класс из JavaScript.",
      learningObjective: "Выбирать элементы через getElementById и querySelector и безопасно менять содержимое.",
      instructions:
        "На вкладке HTML показана страница; пишите код в app.js.\n- Замените текст заголовка с id title на Hello DOM. Используйте textContent.\n- Дайте картинке с классом avatar источник new.png и альтернативный текст New photo.\n- Сделайте цвет заголовка blue через style.\n- Добавьте класс active элементу с классом card. Класс card должен остаться.\n- Скройте абзац с id secret: задайте display значение none.",
      checks: checkTexts({
        text: ["В заголовке написано Hello DOM", 'title.textContent = "Hello DOM";'],
        image: ["У картинки новый источник и альтернативный текст", 'Выберите её через document.querySelector(".avatar"), затем задайте src и alt.'],
        color: ["Заголовок синий", 'title.style.color = "blue";'],
        class: ["У карточки есть классы card и active", 'Используйте classList.add("active"); className = "active" удалит card.'],
        hidden: ["Секретный абзац скрыт, но остался на странице", 'secret.style.display = "none";'],
      }),
    },
    "js-dom-query-all": {
      title: "Отметьте все товары со скидкой",
      description: "Выберите целую группу элементов и измените каждый.",
      learningObjective: "Использовать querySelectorAll с forEach, data-атрибуты и classList.",
      instructions:
        "В списке товары; у некоторых есть атрибут data-discount.\n- Добавьте класс sale каждому li с data-discount.\n- Допишите скидку в конец текста, например: Mouse -10%.\n- Запишите число товаров со скидкой в элемент с id sale-count.\nПроверка использует и страницы с другими товарами, поэтому не считайте вручную.",
      checks: checkTexts({
        class: ["Класс sale получают только товары со скидкой", 'Селектор li[data-discount] находит именно их; затем item.classList.add("sale").'],
        text: ["Скидка добавлена в текст", "item.textContent += ` -${item.dataset.discount}%`;"],
        count: ["sale-count показывает число товаров со скидкой", "У NodeList есть length."],
        "any-page": ["Код работает и с другими товарами", "Читайте скидку из каждого элемента, а не пишите 10 и 25 сами."],
      }),
    },
    "js-theme-toggle": {
      title: "Кнопка тёмной темы",
      description: "Переключайте всю страницу между светлой и тёмной темой одной кнопкой.",
      learningObjective: "Запускать код по клику и управлять видом через класс на body.",
      instructions:
        "В стилях уже есть правило body.dark.\n- По клику на кнопку с id theme включайте или выключайте класс dark у body.\n- Пока тёмная тема включена, на кнопке написано Light mode, иначе Dark mode.\n- Атрибут aria-pressed кнопки равен true при тёмной теме и false в остальных случаях.",
      checks: checkTexts({
        on: ["Клик включает тёмную тему", 'document.body.classList.toggle("dark");'],
        off: ["Второй клик выключает её", "toggle удаляет класс, если он уже есть."],
        label: ["Кнопка называет другой режим", 'После переключения задайте button.textContent "Light mode" или "Dark mode".'],
        aria: ["aria-pressed следует за состоянием", 'toggle возвращает true или false: button.setAttribute("aria-pressed", String(isDark));'],
      }),
    },
    "js-render-news": {
      title: "Карточки из массива",
      description: "Превратите массив новостей в карточки на странице.",
      learningObjective: "Строить элементы через createElement, задавать атрибуты и добавлять на страницу.",
      instructions:
        "Напишите renderNews(items) и вызовите её с массивом news.\n- Для каждой новости создайте div с классом card внутри элемента с id news.\n- В каждой карточке по порядку: img, h3 и p.\n- img берёт src из item.image, а alt из item.title; h3 показывает item.title, p — item.text.\n- Используйте textContent, чтобы заголовок вида <b>Hi</b> отобразился обычным текстом.\n- Повторный вызов renderNews заменяет старые карточки.",
      checks: checkTexts({
        cards: ["На странице по одной карточке на новость", 'createElement("div"), className = "card", затем container.append(card).'],
        structure: ["В каждой карточке img, h3 и p в этом порядке", "card.append(img, h3, p);"],
        content: ["Заголовки и тексты взяты из массива", "h3.textContent = item.title; p.textContent = item.text;"],
        image: ["У картинок есть src и alt", "Используйте img.src и img.alt или setAttribute."],
        safe: ["HTML в заголовке показан как текст", "innerHTML выполнит теги: используйте textContent."],
      }),
    },
    "js-news-prepend-remove": {
      title: "Добавить сверху, удалить кнопкой",
      description: "Ставьте новые сообщения в начало списка и дайте удалять каждое из них.",
      learningObjective: "Использовать prepend и remove и держать счётчик в согласии со страницей.",
      instructions:
        "Напишите addMessage(text).\n- Она создаёт li с текстом в span и кнопкой Delete и ставит li в начало списка с id messages.\n- Клик по Delete удаляет только этот li.\n- Элемент с id count всегда показывает, сколько сообщений в списке, после добавления и после удаления.\n- В начале добавьте два сообщения: First, затем Second.",
      checks: checkTexts({
        order: ["Новые сообщения появляются сверху", "list.prepend(item);"],
        button: ["У каждого сообщения есть кнопка Delete", 'Создайте button, задайте textContent "Delete" и добавьте его в li.'],
        remove: ["Delete удаляет только своё сообщение", 'button.addEventListener("click", () => item.remove());'],
        count: ["Счётчик верен после добавления и удаления", "Напишите одну функцию updateCount() и вызывайте её в обоих местах: list.children.length."],
      }),
    },
    "js-modal-window": {
      title: "Модальное окно",
      description: "Откройте окно кнопкой и закройте его двумя привычными для пользователя способами.",
      learningObjective: "Обрабатывать клики и отличать event.target от элемента, который слушает.",
      instructions:
        "Класс show делает overlay видимым.\n- Клик по кнопке с id open добавляет класс show элементу с id overlay.\n- Клик по кнопке с id close убирает его.\n- Клик по самому тёмному overlay тоже закрывает окно.\n- Клик внутри белого блока с id box не должен его закрывать. Сравните event.target с overlay.",
      checks: checkTexts({
        open: ["Кнопка открытия показывает окно", 'overlay.classList.add("show");'],
        close: ["Кнопка закрытия прячет окно, и его можно открыть снова", 'overlay.classList.remove("show");'],
        overlay: ["Клик по overlay закрывает окно", "Добавьте обработчик click самому overlay."],
        inside: ["Клик внутри блока не закрывает окно", "Клики всплывают до overlay. Закрывайте только при if (event.target === overlay)."],
      }),
    },
    "js-live-form": {
      title: "Форма, которая реагирует сразу",
      description: "Покажите живой предпросмотр, откройте пароль и отправьте сообщение клавишей Enter.",
      learningObjective: "Использовать события input и keydown и объект события.",
      instructions:
        "Оживите страницу.\n- Пока пользователь печатает в поле с id message, элемент с id preview показывает тот же текст.\n- Кнопка с id toggle переключает поле с id password между типами password и text. Пока пароль скрыт, на ней написано Show, пока виден — Hide.\n- Enter в поле сообщения добавляет li с текстом в список с id sent, затем очищает поле и предпросмотр. Другие клавиши ничего не отправляют, как и Enter при пустом сообщении (используйте trim).",
      checks: checkTexts({
        preview: ["Предпросмотр следует за вводом", 'Слушайте "input" и копируйте message.value в preview.textContent.'],
        password: ["Кнопка показывает и скрывает пароль", 'password.type = password.type === "password" ? "text" : "password";'],
        enter: ["Enter отправляет сообщение и очищает поле", 'В обработчике keydown проверьте event.key === "Enter".'],
        ignore: ["Другие клавиши и пустые сообщения ничего не отправляют", "Выходите сразу, если клавиша не Enter или message.value.trim() пуст."],
      }),
    },
    "js-like-delegation": {
      title: "Один обработчик на все лайки",
      description: "Считайте лайки в списке, куда элементы могут добавиться позже, одним обработчиком.",
      learningObjective: "Использовать всплытие и делегирование вместо обработчика на каждой кнопке.",
      instructions:
        "У каждого li в списке с id list есть кнопка с классом like и span с классом likes.\n- Клик по кнопке лайка увеличивает число в span того же li на 1.\n- Клик в любом другом месте li ничего не меняет.\n- Элементы, добавленные позже, тоже должны работать, поэтому повесьте один обработчик на список и находите кнопку через event.target.\n- Элемент с id total показывает сумму всех лайков.",
      checks: checkTexts({
        like: ["Лайк увеличивает число своего элемента", 'const item = event.target.closest("li"); затем измените item.querySelector(".likes").'],
        nested: ["Клик по тексту внутри кнопки тоже считается", 'event.target может быть <b> внутри кнопки: используйте event.target.closest(".like").'],
        elsewhere: ["Клики мимо кнопки лайка ничего не меняют", "Выходите сразу, если closest не нашёл кнопку."],
        later: ["Добавленные позже элементы работают", "Слушайте список, а не каждую кнопку."],
        total: ["Итог — сумма всех лайков", "После каждого лайка складывайте числа всех элементов .likes."],
      }),
    },
    "js-carousel-next-prev": {
      title: "Следующий и предыдущий слайд",
      description: "Постройте основу карусели: один индекс, одну функцию render и две кнопки.",
      learningObjective: "Хранить состояние в одной переменной и зацикливать его с обеих сторон.",
      instructions:
        "В массиве slides лежат тексты слайдов.\n- Начните с currentIndex 0 и покажите первый слайд в элементе с id slide.\n- Кнопка next показывает следующий слайд; после последнего идёт первый.\n- Кнопка prev показывает предыдущий; перед первым идёт последний.\n- Напишите одну функцию render(), которая выводит slides[currentIndex], и вызывайте её после каждого изменения.",
      checks: checkTexts({
        first: ["В начале показан первый слайд", 'document.querySelector("#slide").textContent = slides[currentIndex];'],
        next: ["Next переходит на один слайд вперёд", "Измените currentIndex, затем вызовите render()."],
        "wrap-next": ["После последнего слайда идёт первый", "currentIndex = (currentIndex + 1) % slides.length;"],
        prev: ["Previous идёт назад, а с первого — на последний слайд", "currentIndex = (currentIndex - 1 + slides.length) % slides.length;"],
      }),
    },
    "js-carousel-dots": {
      title: "Индикаторы карусели",
      description: "Создайте точку для каждого слайда, выделите текущую и сделайте точки кликабельными.",
      learningObjective: "Создавать элементы управления из данных и держать один активный элемент.",
      instructions:
        "Next и previous уже работают. Добавьте точки.\n- Создайте по одной button на слайд внутри элемента с id dots. Создавайте их из массива slides.\n- У точки текущего слайда есть класс active, у остальных его нет.\n- Клик по точке показывает её слайд.\n- Активная точка следует и за кнопками next и prev.",
      checks: checkTexts({
        count: ["На каждый слайд есть одна точка", 'slides.forEach((text, index) => { const dot = document.createElement("button"); ... dots.append(dot); });'],
        active: ["В начале активна только первая точка", 'В render() пройдите по всем точкам: classList.toggle("active", index === currentIndex).'],
        click: ["Клик по точке показывает её слайд", 'dot.addEventListener("click", () => show(index));'],
        follow: ["Активная точка следует за next и prev", "Обновляйте точки в render(): её уже вызывает каждое изменение."],
      }),
    },
    "js-carousel-autoplay": {
      title: "Автопрокрутка с паузой",
      description: "Пусть карусель движется сама, но замирает, пока на неё смотрят.",
      learningObjective: "Запускать и останавливать setInterval так, чтобы никогда не работало два таймера сразу.",
      instructions:
        "show(index) уже работает. Добавьте автопрокрутку.\n- Каждые 3000 миллисекунд показывайте следующий слайд, снова и снова.\n- Когда указатель входит в элемент с id carousel (mouseenter), остановитесь.\n- Когда уходит (mouseleave), продолжайте: следующий слайд появится через 3000 миллисекунд.\n- Многократный вход и выход не должен ускорять карусель: вызывайте clearInterval перед новым интервалом.",
      checks: checkTexts({
        autoplay: ["Слайд меняется каждые 3 секунды", "setInterval(() => show(currentIndex + 1), 3000);"],
        pause: ["Останавливается, пока указатель над каруселью", 'carousel.addEventListener("mouseenter", stop); а внутри stop — clearInterval(timer).'],
        resume: ["Продолжает, когда указатель уходит", 'carousel.addEventListener("mouseleave", start);'],
        single: ["Многократный вход и выход не меняет скорость", "Вызывайте stop() в начале start(), тогда второго интервала не будет."],
      }),
    },
    "js-json-storage": {
      title: "Сохраняйте и загружайте через JSON",
      description: "Храните список задач в браузере и безопасно читайте его обратно.",
      learningObjective: "Преобразовывать данные через JSON.stringify и JSON.parse и использовать localStorage с запасным значением.",
      instructions:
        "localStorage хранит только текст, поэтому данные нужно преобразовать.\n- saveTodos(todos) сохраняет массив как JSON под ключом todos.\n- loadTodos() возвращает сохранённый массив. Если ничего не сохранено, возвращает пустой массив.\n- Если сохранённый текст — испорченный JSON, loadTodos() тоже возвращает пустой массив, а не падает с ошибкой (try и catch).\n- clearTodos() удаляет ключ todos.",
      checks: checkTexts({
        save: ["saveTodos сохраняет JSON под ключом todos", 'localStorage.setItem("todos", JSON.stringify(todos));'],
        load: ["loadTodos возвращает сохранённый массив", "JSON.parse превращает текст обратно в массив."],
        empty: ["Без сохранённых данных результат — пустой массив", "getItem даёт null для неизвестного ключа: проверьте это до или после разбора."],
        broken: ["Испорченный JSON даёт пустой массив, а не ошибку", "Поместите JSON.parse в try { } и верните [] из catch."],
        clear: ["clearTodos удаляет ключ", 'localStorage.removeItem("todos");'],
      }),
    },
    "js-todo-filter": {
      title: "Фильтр и поиск задач",
      description: "Напишите функции, которые решают, какие задачи показать в приложении.",
      learningObjective: "Сочетать фильтр по статусу с поиском по тексту и считать оставшееся.",
      instructions:
        "Задача — это { id, text, done }.\n- filterTodos(todos, status, search) возвращает задачи, подходящие под оба условия. status — all, active (не выполнена) или done. search находит текст в любом месте задачи без учёта регистра и пробелов по краям; пустой поиск подходит ко всему.\n- toggleTodo(todos, id) возвращает новый массив, где у задачи с этим id значение done противоположное. Переданный массив и его объекты не меняются.\n- remaining(todos) возвращает число невыполненных задач.",
      checks: checkTexts({
        status: ["all, active и done выбирают верные задачи", 'Возвращайте true из filter, если status === "all"; иначе сравнивайте todo.done.'],
        search: ["Поиск не учитывает регистр и пробелы по краям", "Сравнивайте todo.text.toLowerCase() с search.trim().toLowerCase() через includes."],
        both: ["Статус и поиск работают вместе", "Соедините оба условия через &&."],
        toggle: ["toggleTodo меняет одну задачу в новом массиве", "todos.map((todo) => todo.id === id ? { ...todo, done: !todo.done } : todo)"],
        remaining: ["remaining считает невыполненные задачи", "Длина отфильтрованного массива — это и есть количество."],
      }),
    },
    "js-todo-app": {
      title: "Список задач, который всё помнит",
      description: "Постройте полный цикл: создание, чтение, изменение и удаление задач, которые переживают обновление страницы.",
      learningObjective: "Держать один массив источником истины, отрисовывать и сохранять после каждого изменения.",
      instructions:
        "Постройте приложение на готовой странице.\n- Клик по кнопке add добавляет задачу из поля todo-input в список todo-list и очищает поле. Пустой текст ничего не добавляет.\n- Каждая задача — li с чекбоксом, span с текстом и кнопкой с классом delete.\n- Клик по чекбоксу переключает задачу между выполненной и нет; у выполненного li есть класс completed.\n- Кнопка удаления убирает свою задачу.\n- После каждого изменения сохраняйте массив объектов { text, done } в localStorage под ключом todos.\n- При открытии страницы показывайте уже сохранённые задачи.",
      checks: checkTexts({
        create: ["Новая задача появляется, а поле очищается", "Добавьте { text, done: false } в todos, затем save() и render()."],
        blank: ["Пустой текст ничего не добавляет", 'if (input.value.trim() === "") return;'],
        update: ["Чекбокс включает и выключает класс completed", "todo.done = !todo.done; а в render() добавляйте класс, если todo.done равно true."],
        delete: ["Delete удаляет нужную задачу", "Уберите её из массива (splice или filter) и отрисуйте заново."],
        save: ["Каждое изменение сохраняется в localStorage", "Вызывайте save() после добавления, переключения и удаления."],
        restore: ["После обновления сохранённые задачи на месте", 'Начните с JSON.parse(localStorage.getItem("todos")) ?? [].'],
      }),
    },
    "js-callback-render": {
      title: "Функции, принимающие функции",
      description: "Напишите свои функции высшего порядка, а детали пусть решают колбэки.",
      learningObjective: "Передавать функции аргументами и вызывать их в нужный момент.",
      instructions:
        "Допишите три функции.\n- renderList(items, toText) возвращает один текст: результаты toText для каждого элемента, соединённые запятой с пробелом. toText получает элемент и его индекс.\n- repeat(times, action) вызывает action times раз с 0, 1, 2 и так далее.\n- myFilter(items, test) работает как filter, но напишите её сами циклом, не вызывая filter. Она возвращает новый массив и не меняет items.",
      checks: checkTexts({
        render: ["renderList применяет колбэк к каждому элементу", 'items.map(toText).join(", ")'],
        repeat: ["repeat вызывает действие с 0, 1, 2…", "for (let i = 0; i < times; i++) action(i);"],
        filter: ["myFilter оставляет элементы, прошедшие проверку", "Добавляйте элемент в новый массив, когда test(item) истинно."],
        own: ["myFilter — ваш собственный цикл", "Нигде в этом задании не вызывайте .filter( )."],
      }),
    },
    "js-closure-counter": {
      title: "Счётчики с памятью",
      description: "Дайте каждому счётчику собственное скрытое число с помощью замыканий.",
      learningObjective: "Объяснять и использовать то, что внутренняя функция помнит область, где создана.",
      instructions:
        "Допишите две функции.\n- createCounter(start) возвращает объект с increment(), decrement() и value(). increment и decrement меняют число на 1 и возвращают новое; value возвращает текущее. Без аргумента счётчик начинается с 0.\n- У каждого счётчика своё число, и его нельзя прочитать как свойство объекта.\n- createId(prefix) возвращает функцию. Каждый её вызов возвращает следующий id: user-1, user-2 и так далее для префикса user.",
      checks: checkTexts({
        count: ["Счётчик растёт и уменьшается", "return { increment() { count += 1; return count; }, ... }"],
        own: ["Два счётчика не мешают друг другу", "Объявите let count внутри createCounter, а не в начале файла."],
        private: ["Число скрыто", "Храните его в локальной переменной; в возвращаемом объекте только три функции."],
        ids: ["createId даёт независимые последовательные id", "Верните стрелочную функцию, которая увеличивает локальное число и возвращает `${prefix}-${number}`."],
      }),
    },
    "js-pure-helpers": {
      title: "Библиотека чистых функций",
      description: "Напишите помощников, которые проект хранит в helper.js; один из них запоминает результаты.",
      learningObjective: "Писать функции без побочных эффектов и возвращать функции из функций.",
      instructions:
        "Допишите трёх помощников.\n- addItem(cart, item) возвращает новую корзину { items, total } с добавленным товаром и его ценой в total. Переданная корзина и её items не должны измениться.\n- pipe(...fns) возвращает функцию, которая пропускает аргумент через все функции слева направо. Без функций она возвращает сам аргумент.\n- memoize(fn) возвращает функцию одного аргумента, которая вызывает fn только один раз для каждого разного аргумента, а затем возвращает запомненный результат, даже если это undefined или 0.",
      checks: checkTexts({
        add: ["addItem возвращает новую корзину с верной суммой", "return { items: [...cart.items, item], total: cart.total + item.price };"],
        pure: ["Старая корзина не меняется", "push меняет старый массив: используйте spread."],
        pipe: ["pipe выполняет функции слева направо", "return (value) => fns.reduce((result, fn) => fn(result), value);"],
        memo: ["memoize вызывает fn один раз для каждого аргумента", "Храните Map в замыкании и проверяйте cache.has(argument)."],
        "memo-edge": ['undefined и 0 тоже запоминаются, а 1 и "1" различаются', "Map сохраняет тип ключей, а has() работает для любого сохранённого значения."],
      }),
    },
    "js-student-class": {
      title: "Классы Student и Course",
      description: "Опишите школу двумя классами, которые работают вместе.",
      learningObjective: "Написать класс с конструктором и методами и связать объекты между собой.",
      instructions:
        "Напишите два класса.\n- У Course есть constructor (title, duration), сохраняющий оба значения; duration — число дней.\n- У Student есть constructor (name, age), сохраняющий оба значения, а course сначала равен null.\n- enroll(course) сохраняет курс у ученика.\n- getInfo() возвращает Ali (14) - JavaScript, 90 days для записанного ученика и Ali (14) - no course до записи.",
      checks: checkTexts({
        course: ["Course хранит title и duration", "constructor(title, duration) { this.title = title; this.duration = duration; }"],
        student: ["Student хранит name и age и начинает без курса", "Задайте в конструкторе this.course = null;"],
        info: ["getInfo описывает ученика до и после записи", "Сначала проверьте this.course, затем соберите текст шаблонной строкой."],
        separate: ["У каждого ученика свои данные", "Храните значения в this, а не в переменных вне класса."],
        class: ["Оба написаны через class", "Используйте class Course { } и class Student { }."],
      }),
    },
    "js-class-inheritance": {
      title: "Наследуйте и расширяйте",
      description: "Постройте семейство классов, где каждый добавляет что-то к родителю.",
      learningObjective: "Использовать extends, вызывать super в конструкторе и в методе.",
      instructions:
        "Напишите три класса.\n- У Person есть name и age, а introduce() возвращает I am Ali.\n- Student наследует Person и добавляет course. Его introduce() возвращает текст родителя, запятую и курс: I am Ali, I study JavaScript.\n- PremiumStudent наследует Student, и premium у него равно true. Его introduce() добавляет в конце пробел и звёздочку: I am Ali, I study JavaScript *.\nИспользуйте super, чтобы изменение текста Person дошло до всех.",
      checks: checkTexts({
        student: ["Student добавляет человеку курс", "Вызовите super(name, age); до обращения к this в конструкторе."],
        premium: ["PremiumStudent добавляет premium и звёздочку", "Полю premium = true; свой конструктор не нужен."],
        chain: ["Классы действительно наследуют друг друга", "class PremiumStudent extends Student"],
        super: ["introduce() переиспользует текст родителя", "return `${super.introduce()}, I study ${this.course}`;"],
      }),
    },
    "js-shopping-cart": {
      title: "Корзина покупок",
      description: "Спроектируйте Product и Cart, итогу которой всегда можно верить.",
      learningObjective: "Держать данные и правила о них в одном месте (инкапсуляция).",
      instructions:
        "Напишите два класса.\n- У Product есть constructor (name, price). Если цена не число больше 0, выбрасывается Error.\n- У Cart есть addItem(product, quantity): без значения quantity равно 1. Повторное добавление товара с тем же названием увеличивает количество, а не добавляет вторую строку.\n- getCount() возвращает число разных товаров, а getTotal() — сумму price × quantity.\n- removeItem(name) удаляет товар и возвращает true или возвращает false, если его нет в корзине.\n- Список должен быть приватным (поле с #): никто не может изменить его снаружи.",
      checks: checkTexts({
        product: ["Product отклоняет неверную цену", 'if (typeof price !== "number" || !(price > 0)) throw new Error("Wrong price");'],
        total: ["getTotal умножает цену на количество", "Примените к товарам reduce, начиная с 0."],
        merge: ["Тот же товар увеличивает количество", "Перед push поищите товар с таким же названием."],
        remove: ["removeItem сообщает, удалено ли что-нибудь", "Сравните число товаров до и после или используйте findIndex."],
        private: ["До списка нельзя добраться снаружи", "Назовите поле #items и не возвращайте сам массив."],
        hash: ["Использовано приватное поле с #", "Объявите #items = []; в начале класса и используйте this.#items."],
      }),
    },
    "js-promise-server": {
      title: "Понарошечный сервер",
      description: "Создайте промисы, которые отвечают через некоторое время, иногда с ошибкой.",
      learningObjective: "Создать промис вокруг setTimeout и завершить его через resolve или reject.",
      instructions:
        "Допишите две функции.\n- wait(ms) возвращает промис, который выполняется через ms миллисекунд.\n- fetchData(shouldFail) возвращает промис, который длится 1500 миллисекунд. Обычно он выполняется с объектом { status: \"ok\", title: \"Data\" }. Если shouldFail равно true, он отклоняется с new Error(\"Server error\").\nФункции должны возвращаться сразу; позже приходит только результат. Проверка использует имитацию часов, поэтому ждать не придётся.",
      checks: checkTexts({
        wait: ["wait выполняется после заданного времени, а не раньше", "return new Promise((resolve) => setTimeout(resolve, ms));"],
        success: ["fetchData даёт данные через 1500 мс", 'setTimeout(() => resolve({ status: "ok", title: "Data" }), 1500);'],
        failure: ["fetchData(true) отклоняется с Server error", 'reject(new Error("Server error")); вместо resolve.'],
      }),
    },
    "js-async-await": {
      title: "await, catch, finally",
      description: "Загрузите данные через async/await и сообщайте о каждом шаге при успехе и при ошибке.",
      learningObjective: "Использовать async, await и try / catch / finally вместо цепочки промисов.",
      instructions:
        "request — функция, возвращающая промис; setStatus — функция, показывающая текст.\n- loadData(request, setStatus) сначала вызывает setStatus(\"Loading...\").\n- Если request() успешен, вызывает setStatus(\"Success!\") и возвращает данные.\n- Если нет, вызывает setStatus(\"Error: \" + error.message) и возвращает null. Ошибка не должна выйти из функции.\n- В обоих случаях в конце вызывает setStatus(\"Done\").\n- loadAll(requests) запускает все запросы одновременно и возвращает их результаты по порядку (Promise.all).",
      checks: checkTexts({
        success: ["Успешный запрос возвращает свои данные", "const data = await request(); затем return data;"],
        order: ["Статусы идут так: Loading..., Success!, Done", 'Поместите setStatus("Done") в finally.'],
        loading: ["Loading... показано до прихода ответа", "Вызовите setStatus до await request()."],
        error: ["Неудачный запрос даёт статус ошибки и null", "Перехватите ошибку: catch (error) { setStatus(`Error: ${error.message}`); return null; }"],
        all: ["loadAll выполняет запросы параллельно", "return Promise.all(requests.map((request) => request()));"],
        syntax: ["Использованы await, try, catch и finally", "Замените цепочки .then( ) на await внутри try."],
      }),
    },
    "js-retry-interface": {
      title: "Загрузка, успех, ошибка, повтор",
      description: "Подключите ненадёжный сервер к странице, которая всегда говорит пользователю, что происходит.",
      learningObjective: "Показать каждое состояние асинхронного процесса и дать пользователю попробовать снова.",
      instructions:
        "Напишите showData(request), где request — функция, возвращающая промис с объектом { title }.\n- В начале в элементе с id status написано Loading..., элемент с id loader виден (уберите его атрибут hidden), а кнопка с id retry скрыта.\n- При успехе status показывает title данных.\n- При ошибке status показывает Error: и сообщение, а кнопка retry становится видимой.\n- После успеха и после ошибки loader снова скрыт.\n- Клик по retry повторяет последний запрос. Один клик запускает ровно один запрос, даже после нескольких ошибок.\nИспользуйте свойство hidden: element.hidden = true.",
      checks: checkTexts({
        loading: ["Во время ожидания видны Loading... и loader", "Настройте все три элемента до await request()."],
        success: ["Успех показывает заголовок и прячет loader", "Прячьте loader в finally, чтобы не забыть ни в одном случае."],
        error: ["Ошибка показывает сообщение и кнопку повтора", "В catch задайте текст и retry.hidden = false."],
        retry: ["Retry выполняет запрос ещё раз", "Запомните последний запрос в переменной и по клику вызывайте showData(lastRequest)."],
        once: ["Один клик запускает один запрос, даже после нескольких ошибок", "Добавьте обработчик клика один раз, вне showData."],
      }),
    },
  },
};
