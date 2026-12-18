import { hidden, run, shown, source, steps, type SeedChallenge } from "./types.js";

const PRODUCTS = '[{ name: "Laptop", price: 8000000 }, { name: "Keyboard", price: 120000 }, { name: "Mouse", price: 80000 }, { name: "Headphones", price: 250000 }]';
const PRODUCTS_STARTER = `const products = [
  { name: "Laptop", price: 8000000 },
  { name: "Keyboard", price: 120000 },
  { name: "Mouse", price: 80000 },
  { name: "Headphones", price: 250000 },
];
`;
const NEWS = `[
  { title: "Rocket launched", category: "Space", author: { name: "Ali", role: "Editor" } },
  { title: "New phone", category: "Technology", author: { name: "Vali", role: "Reporter" } },
  { title: "Moon base", category: "Space", author: { name: "Ali", role: "Editor" } },
]`;
const QUESTIONS = '[{ text: "Q1", options: ["a", "b"], answer: 0 }, { text: "Q2", options: ["a", "b", "c"], answer: 2 }, { text: "Q3", options: ["a", "b"], answer: 1 }, { text: "Q4", options: ["a", "b"], answer: 0 }]';

/** JavaScript lessons 31–33: arrays, objects and ES6+, checked through function results. */
export const JS_DATA_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 31: Modern Array Methods ───
  {
    code: "js-map-filter",
    lesson: 31,
    title: "New prices, cheap products",
    description: "Transform a product list with map and choose from it with filter, leaving the original as it was.",
    difficulty: "EASY",
    learningObjective: "Use map and filter, and understand that both return a new array.",
    instructions:
      "Complete three functions. products is an array of objects with name and price.\n- getNames(products) returns an array of the names.\n- applyDiscount(products, percent) returns new product objects whose price is lower by percent. The original products must not change.\n- cheaperThan(products, limit) returns the products whose price is below limit.",
    starterHtml: "",
    starterCss: "",
    starterJs: `${PRODUCTS_STARTER}
function getNames(products) {
}

function applyDiscount(products, percent) {
}

function cheaperThan(products, limit) {
}

console.log(getNames(products));
`,
    checks: [
      run({ id: "names", label: "getNames returns every name in order", hint: "return products.map((product) => product.name);" }, shown('getNames([{ name: "Pen", price: 5 }, { name: "Book", price: 9 }])', ["Pen", "Book"]), hidden(`getNames(${PRODUCTS})`, ["Laptop", "Keyboard", "Mouse", "Headphones"]), hidden("getNames([])", [])),
      run({ id: "discount", label: "applyDiscount lowers every price by the percent", hint: "Return { ...product, price: product.price * (100 - percent) / 100 } from map." }, shown('applyDiscount([{ name: "Pen", price: 200 }], 10)', [{ name: "Pen", price: 180 }]), hidden('applyDiscount([{ name: "A", price: 100 }, { name: "B", price: 40 }], 50)', [{ name: "A", price: 50 }, { name: "B", price: 20 }])),
      run({ id: "original", label: "The original products keep their prices", hint: "Do not assign to product.price; create a new object instead." }, steps('const list = [{ name: "Pen", price: 200 }]; applyDiscount(list, 10); return list;', [{ name: "Pen", price: 200 }])),
      run({ id: "cheaper", label: "cheaperThan keeps only prices below the limit", hint: "products.filter((product) => product.price < limit)" }, hidden(`cheaperThan(${PRODUCTS}, 250000).map((p) => p.name)`, ["Keyboard", "Mouse"]), hidden(`cheaperThan(${PRODUCTS}, 10)`, [])),
      source({ id: "methods", label: "map and filter are used", hint: "Replace loops and push with map and filter." }, { uses: ["\\.\\s*map\\s*\\(", "\\.\\s*filter\\s*\\("] }),
    ],
    estimatedMinutes: 12,
    prerequisites: ["js-validate-fields"],
  },
  {
    code: "js-find-some-every",
    lesson: 31,
    title: "Ask questions about a list",
    description: "Find one product and answer yes/no questions about the whole list.",
    difficulty: "EASY",
    learningObjective: "Choose between find, some and every, and handle a value that is not found.",
    instructions:
      "Complete three functions.\n- priceOf(products, name) returns the price of the product with that name, or null when there is none.\n- hasCheap(products, limit) returns true when at least one price is below limit.\n- allPriced(products) returns true when every price is greater than 0.",
    starterHtml: "",
    starterCss: "",
    starterJs: `${PRODUCTS_STARTER}
function priceOf(products, name) {
}

function hasCheap(products, limit) {
}

function allPriced(products) {
}

console.log(priceOf(products, "Mouse"));
`,
    checks: [
      run({ id: "found", label: "priceOf finds the product by name", hint: "products.find((product) => product.name === name)" }, shown('priceOf([{ name: "Mouse", price: 80000 }], "Mouse")', 80000), hidden(`priceOf(${PRODUCTS}, "Laptop")`, 8000000)),
      run({ id: "missing", label: "priceOf gives null for an unknown name", hint: "find returns undefined when nothing matches: check it before reading price." }, shown('priceOf([{ name: "Mouse", price: 80000 }], "Phone")', null), hidden('priceOf([], "Mouse")', null)),
      run({ id: "some", label: "hasCheap is true when one price is below the limit", hint: "products.some((product) => product.price < limit)" }, hidden(`[hasCheap(${PRODUCTS}, 100000), hasCheap(${PRODUCTS}, 80000), hasCheap([], 10)]`, [true, false, false])),
      run({ id: "every", label: "allPriced is true only when every price is positive", hint: "products.every((product) => product.price > 0)" }, hidden(`[allPriced(${PRODUCTS}), allPriced([{ name: "A", price: 5 }, { name: "B", price: 0 }])]`, [true, false])),
      source({ id: "methods", label: "find, some and every are used", hint: "Each function needs exactly one of these methods." }, { uses: ["\\.\\s*find\\s*\\(", "\\.\\s*some\\s*\\(", "\\.\\s*every\\s*\\("] }),
    ],
    estimatedMinutes: 10,
    prerequisites: ["js-map-filter"],
  },
  {
    code: "js-sales-report",
    lesson: 31,
    title: "The shop report",
    description: "Sum up, sort and summarise a product list in one report object.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use reduce with a starting value, sort a copy, and chain array methods.",
    instructions:
      "Complete three functions.\n- totalPrice(products) returns the sum of all prices, and 0 for an empty list.\n- sortByPrice(products) returns a new array from the cheapest to the most expensive. sort changes the array it is called on, so sort a copy.\n- report(products) returns an object with count, total, average and cheapest (the name of the cheapest product). For an empty list average is 0 and cheapest is null.",
    starterHtml: "",
    starterCss: "",
    starterJs: `${PRODUCTS_STARTER}
function totalPrice(products) {
}

function sortByPrice(products) {
}

function report(products) {
}

console.log(report(products));
`,
    checks: [
      run({ id: "total", label: "totalPrice sums the prices, and gives 0 for an empty list", hint: "Give reduce a starting value: reduce((sum, product) => sum + product.price, 0)." }, shown('totalPrice([{ name: "A", price: 10 }, { name: "B", price: 32 }])', 42), hidden(`[totalPrice(${PRODUCTS}), totalPrice([])]`, [8450000, 0])),
      run({ id: "sorted", label: "sortByPrice goes from cheap to expensive", hint: "Compare numbers with (a, b) => a.price - b.price." }, hidden(`sortByPrice(${PRODUCTS}).map((p) => p.name)`, ["Mouse", "Keyboard", "Headphones", "Laptop"]), hidden('sortByPrice([{ name: "A", price: 100 }, { name: "B", price: 20 }, { name: "C", price: 3 }]).map((p) => p.price)', [3, 20, 100])),
      run({ id: "copy", label: "Sorting does not change the original list", hint: "Copy first: [...products].sort(...)" }, steps(`const list = ${PRODUCTS}; sortByPrice(list); report(list); return list.map((p) => p.name);`, ["Laptop", "Keyboard", "Mouse", "Headphones"])),
      run({ id: "report", label: "report has count, total, average and cheapest", hint: "Reuse totalPrice and sortByPrice inside report." }, hidden(`report(${PRODUCTS})`, { count: 4, total: 8450000, average: 2112500, cheapest: "Mouse" }), hidden('report([{ name: "Only", price: 7 }])', { count: 1, total: 7, average: 7, cheapest: "Only" })),
      run({ id: "empty", label: "An empty list gives average 0 and cheapest null", hint: "0 / 0 is NaN: check products.length before dividing." }, shown("report([])", { count: 0, total: 0, average: 0, cheapest: null })),
      source({ id: "methods", label: "reduce and sort are used", hint: "Use reduce for the sum and sort for the order." }, { uses: ["\\.\\s*reduce\\s*\\(", "\\.\\s*(sort|toSorted)\\s*\\("] }),
    ],
    estimatedMinutes: 18,
    prerequisites: ["js-map-filter"],
  },

  // ─── Lesson 32: Objects ───
  {
    code: "js-news-object",
    lesson: 32,
    title: "One news item as an object",
    description: "Describe a news article with properties, a nested author and a method.",
    difficulty: "EASY",
    learningObjective: "Create an object, nest another one inside it and read its own data through this.",
    instructions:
      "Create a constant named news, an object with these properties.\n- title: IT news, category: Technology, views: 120.\n- author: another object with name Ali Komilov and role Editor.\n- summary(): a method that returns the title, a space, a dash, a space and the author's name: IT news - Ali Komilov. Read both through this, so the answer follows the data.\n- addView(): a method that raises views by 1.",
    starterHtml: "",
    starterCss: "",
    starterJs: 'const news = {\n  title: "IT news",\n  // Add the other properties and methods\n};\n\nconsole.log(news.title);\n',
    checks: [
      run({ id: "fields", label: "title, category and views have the given values", hint: "Separate properties with commas." }, hidden("[news.title, news.category, news.views]", ["IT news", "Technology", 120])),
      run({ id: "author", label: "author is a nested object with name and role", hint: 'author: { name: "Ali Komilov", role: "Editor" }' }, hidden("[news.author.name, news.author.role]", ["Ali Komilov", "Editor"])),
      run({ id: "summary", label: "summary() returns the title and the author's name", hint: "return `${this.title} - ${this.author.name}`;" }, shown("news.summary()", "IT news - Ali Komilov")),
      run({ id: "this", label: "summary() follows changes of the data", hint: "Use this.title instead of writing the title again." }, steps('news.title = "Sport"; news.author.name = "Vali"; return news.summary();', "Sport - Vali")),
      run({ id: "views", label: "addView() raises views by one", hint: "this.views += 1; - an arrow function has no this of its own, so write addView() { ... }." }, steps("news.addView(); news.addView(); return news.views;", 122)),
    ],
    estimatedMinutes: 10,
    prerequisites: ["js-map-filter"],
  },
  {
    code: "js-dynamic-keys",
    lesson: 32,
    title: "Keys you do not know yet",
    description: "Work with objects whose property names only arrive while the program runs.",
    difficulty: "EASY",
    learningObjective: "Use bracket access, Object.keys, Object.entries and Object.values.",
    instructions:
      "Complete three functions that work for any object.\n- getField(object, key) returns the value stored under key, or the text none when the object has no such key.\n- describe(object) returns an array of texts such as name: Ali, one per property.\n- sumValues(object) returns the sum of all values; every value is a number.",
    starterHtml: "",
    starterCss: "",
    starterJs: 'function getField(object, key) {\n}\n\nfunction describe(object) {\n}\n\nfunction sumValues(object) {\n}\n\nconsole.log(getField({ name: "Ali" }, "name"));\n',
    checks: [
      run({ id: "bracket", label: "getField reads the key it is given", hint: "object[key] uses the variable; object.key looks for a property called key." }, shown('getField({ name: "Ali", age: 14 }, "age")', 14), hidden('getField({ key: "wrong", city: "Tashkent" }, "city")', "Tashkent")),
      run({ id: "missing", label: "A missing key gives none, but 0 and false are real values", hint: "Check key in object instead of whether the value is truthy." }, shown('getField({ name: "Ali" }, "phone")', "none"), hidden('[getField({ views: 0 }, "views"), getField({ active: false }, "active")]', [0, false])),
      run({ id: "entries", label: "describe lists every property", hint: "Object.entries(object).map(([key, value]) => `${key}: ${value}`)" }, shown('describe({ name: "Ali", age: 14 })', ["name: Ali", "age: 14"]), hidden("describe({})", [])),
      run({ id: "sum", label: "sumValues adds every value", hint: "Object.values(object).reduce((sum, value) => sum + value, 0)" }, shown("sumValues({ math: 5, english: 4 })", 9), hidden("[sumValues({ a: 10, b: -3, c: 1 }), sumValues({})]", [8, 0])),
    ],
    estimatedMinutes: 12,
    prerequisites: ["js-news-object"],
  },
  {
    code: "js-news-statistics",
    lesson: 32,
    title: "Statistics of a news list",
    description: "Answer questions about an array of news objects with nested authors.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Combine arrays, nested objects and dynamic keys.",
    instructions:
      "Each news object has title, category and author, and author has name and role.\n- titlesBy(newsList, name) returns the titles written by the author with that name.\n- countByCategory(newsList) returns an object with the number of items per category, for example { Space: 2, Technology: 1 }.\n- authorNames(newsList) returns the authors' names without repeats, in order of first appearance.",
    starterHtml: "",
    starterCss: "",
    starterJs: `const newsList = ${NEWS};

function titlesBy(newsList, name) {
}

function countByCategory(newsList) {
}

function authorNames(newsList) {
}

console.log(titlesBy(newsList, "Ali"));
`,
    checks: [
      run({ id: "titles", label: "titlesBy returns the titles of one author", hint: "filter by news.author.name, then map to title." }, hidden(`titlesBy(${NEWS}, "Ali")`, ["Rocket launched", "Moon base"]), hidden(`[titlesBy(${NEWS}, "Vali"), titlesBy(${NEWS}, "Nobody")]`, [["New phone"], []])),
      run({ id: "count", label: "countByCategory counts every category", hint: "counts[news.category] = (counts[news.category] ?? 0) + 1;" }, hidden(`countByCategory(${NEWS})`, { Space: 2, Technology: 1 }), hidden('countByCategory([{ title: "x", category: "Sport", author: { name: "A" } }])', { Sport: 1 }), hidden("countByCategory([])", {})),
      run({ id: "authors", label: "authorNames has no repeats", hint: "[...new Set(names)] keeps the first of each value." }, hidden(`authorNames(${NEWS})`, ["Ali", "Vali"]), hidden("authorNames([])", [])),
    ],
    estimatedMinutes: 16,
    prerequisites: ["js-news-object"],
  },

  // ─── Lesson 33: ES6+ and Quiz ───
  {
    code: "js-es6-toolkit",
    lesson: 33,
    title: "The ES6+ toolkit",
    description: "Rewrite everyday code with destructuring, spread, rest, optional chaining and nullish coalescing.",
    difficulty: "EASY",
    learningObjective: "Read and write the modern syntax that shortens everyday code.",
    instructions:
      "Complete four functions.\n- questionLine({ text, options }) returns the text and the number of options: What is JS? (4). Take both values from the parameter with destructuring.\n- addQuestion(questions, question) returns a new array with question at the end; the old array stays the same.\n- cityOf(user) returns user.city, or Unknown when user is missing or has no city. Use ?. and ??. An empty text is a real value and must be returned as it is.\n- sumAll(...numbers) adds any number of arguments (rest parameter).",
    starterHtml: "",
    starterCss: "",
    starterJs: "function questionLine(question) {\n}\n\nfunction addQuestion(questions, question) {\n}\n\nfunction cityOf(user) {\n}\n\nfunction sumAll() {\n}\n\nconsole.log(sumAll(1, 2, 3));\n",
    checks: [
      run({ id: "line", label: "questionLine shows the text and the number of options", hint: "`${text} (${options.length})`" }, shown('questionLine({ text: "What is JS?", options: ["a", "b", "c", "d"] })', "What is JS? (4)"), hidden('questionLine({ text: "2+2", options: ["4"] })', "2+2 (1)")),
      run({ id: "spread", label: "addQuestion returns a longer copy", hint: "return [...questions, question];" }, shown('addQuestion(["a"], "b")', ["a", "b"]), steps('const old = [1, 2]; const next = addQuestion(old, 3); return [old.length, next.length, next === old];', [2, 3, false])),
      run({ id: "city", label: "cityOf is safe for a missing user or city", hint: 'return user?.city ?? "Unknown";' }, shown("cityOf(undefined)", "Unknown"), hidden('[cityOf(null), cityOf({}), cityOf({ city: "Samarkand" }), cityOf({ city: "" })]', ["Unknown", "Unknown", "Samarkand", ""])),
      run({ id: "rest", label: "sumAll adds any number of arguments", hint: "function sumAll(...numbers) gives you a real array." }, shown("sumAll(1, 2, 3)", 6), hidden("[sumAll(), sumAll(5), sumAll(1, 1, 1, 1, 1)]", [0, 5, 5])),
      source({ id: "syntax", label: "Destructuring, ...spread, ?. and ?? are used", hint: "The instructions name one feature for each function." }, { uses: ["\\{[^{}]*\\btext\\b[^{}]*\\}", "\\[\\s*\\.\\.\\.", "\\(\\s*\\.\\.\\.\\s*\\w+\\s*\\)", "\\?\\.", "\\?\\?"] }),
    ],
    estimatedMinutes: 14,
    prerequisites: ["js-news-object"],
  },
  {
    code: "js-quiz-engine",
    lesson: 33,
    title: "The engine of a quiz",
    description: "Check answers, count points and name the result level: everything a quiz does behind its screen.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Split a small program into functions that work together.",
    instructions:
      "A question is { text, options, answer }, where answer is the index of the right option.\n- checkAnswer(question, selected) returns true when selected is exactly the right index. The text \"0\" is not the number 0.\n- levelFor(score, total) returns Excellent from 80 percent, Good from 50 percent, and Try again below that.\n- runQuiz(questions, answers) returns { score, total, level }. answers holds the selected index for each question; a missing answer is wrong. Each call starts from 0 points.",
    starterHtml: "",
    starterCss: "",
    starterJs: 'const questions = [\n  { text: "What is JavaScript?", options: ["Language", "Library", "Browser"], answer: 0 },\n  { text: "Which one is strict?", options: ["==", "===", "="], answer: 1 },\n];\n\nfunction checkAnswer(question, selected) {\n}\n\nfunction levelFor(score, total) {\n}\n\nfunction runQuiz(questions, answers) {\n}\n\nconsole.log(runQuiz(questions, [0, 1]));\n',
    checks: [
      run({ id: "answer", label: "checkAnswer compares strictly", hint: "return selected === question.answer;" }, shown('checkAnswer({ text: "Q", options: ["a", "b"], answer: 1 }, 1)', true), hidden('[checkAnswer({ text: "Q", options: ["a"], answer: 0 }, "0"), checkAnswer({ text: "Q", options: ["a"], answer: 0 }, undefined), checkAnswer({ text: "Q", options: ["a", "b"], answer: 1 }, 0)]', [false, false, false])),
      run({ id: "level", label: "levelFor uses 80 and 50 percent", hint: "Calculate score / total * 100 once and compare with >=." }, shown("levelFor(4, 5)", "Excellent"), hidden("[levelFor(5, 5), levelFor(1, 2), levelFor(3, 4), levelFor(0, 3), levelFor(49, 100)]", ["Excellent", "Good", "Good", "Try again", "Try again"])),
      run({ id: "score", label: "runQuiz counts the right answers", hint: "Loop over the questions and use checkAnswer(question, answers[index])." }, hidden(`runQuiz(${QUESTIONS}, [0, 2, 0, 1])`, { score: 2, total: 4, level: "Good" }), hidden(`runQuiz(${QUESTIONS}, [0, 2, 1, 0])`, { score: 4, total: 4, level: "Excellent" })),
      run({ id: "restart", label: "Missing answers are wrong, and a second run starts again from 0", hint: "Declare let score = 0; inside runQuiz, not outside." }, hidden(`runQuiz(${QUESTIONS}, [0])`, { score: 1, total: 4, level: "Try again" }), steps(`const q = ${QUESTIONS}; runQuiz(q, [0, 2, 1, 0]); return runQuiz(q, [0, 0, 1, 1]).score;`, 2)),
    ],
    estimatedMinutes: 20,
    prerequisites: ["js-es6-toolkit"],
  },
];
