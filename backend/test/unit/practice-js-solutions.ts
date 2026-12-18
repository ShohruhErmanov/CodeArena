import { PRACTICE_CHALLENGES } from "../../prisma/seed-data/practice/index.js";

/** The starter code with `marker` replaced, for challenges that extend given code. */
function edit(code: string, ...changes: Array<[marker: string, replacement: string]>): string {
  let source = PRACTICE_CHALLENGES.find((c) => c.code === code)?.starterJs;
  if (source === undefined) throw new Error(`Unknown challenge ${code}`);
  for (const [marker, replacement] of changes) {
    if (!source.includes(marker)) throw new Error(`${code}: marker not found: ${marker}`);
    source = source.replace(marker, () => replacement);
  }
  return source;
}

/** One reference solution per JavaScript challenge. Test-only, like practice-solutions.ts. */
export const JS_SOLUTIONS: Record<string, string> = {
  "js-first-output": '// Prints a greeting and a year\nconsole.log("Salom!");\nconsole.log(2026);',
  "js-about-me": 'console.log("Ali");\nconsole.log(12);\nconsole.log("Tashkent");\nconsole.log("Football");\nconsole.log("JavaScript");',
  "js-profile-variables": 'let userName = "Ali";\nconst age = 14;\nlet isStudent = true;\nlet phone = "+998901234567";\nlet extraInfo = null;',
  "js-typeof-product":
    'let productName = "Laptop";\nlet price = 8000000;\nlet inStock = true;\nlet oldPrice = null;\nlet discount;\nconsole.log(typeof productName);\nconsole.log(typeof price);\nconsole.log(typeof inStock);\nconsole.log(typeof oldPrice);\nconsole.log(typeof discount);',
  "js-order-total": edit("js-order-total", ["// Calculate", "const total = price * count;\nconst discount = (total * discountPercent) / 100;\nconst finalPrice = total - discount;\nconst boxesLeft = 15 % 4;\n//"]),
  "js-convert-types": edit("js-convert-types", [
    "// Create",
    "const priceNumber = Number(priceText);\nconst width = parseFloat(widthText);\nconst wholeWidth = parseInt(widthText, 10);\nconst isBroken = Number.isNaN(Number(brokenText));\nconst sum = priceNumber + 5;\n//",
  ]),
  "js-course-receipt": edit("js-course-receipt", [
    "// Calculate",
    "const finalPrice = price - discount;\nconst monthly = finalPrice / months;\nconst canStart = hasLaptop && age >= 12;\nconsole.log(`Total: ${finalPrice}`);\nconsole.log(`Monthly: ${monthly}`);\nconsole.log(`Can start: ${canStart}`);\n//",
  ]),
  "js-login-check": `function checkLogin(login, password) {
  if (login === "student") {
    if (password === "1234") return "Welcome";
    return "Wrong password";
  } else {
    return "Unknown login";
  }
}`,
  "js-grade-letter": `function gradeFor(score) {
  if (score < 0 || score > 100) return "Invalid";
  if (score >= 90) return "A";
  else if (score >= 70) return "B";
  else if (score >= 50) return "C";
  return "D";
}`,
  "js-weekday-switch": `function dayName(number) {
  switch (number) {
    case 1: return "Monday";
    case 2: return "Tuesday";
    case 3: return "Wednesday";
    case 4: return "Thursday";
    case 5: return "Friday";
    case 6: return "Saturday";
    case 7: return "Sunday";
    default: return "Unknown day";
  }
}
function dayType(number) {
  return number >= 6 ? "Weekend" : "Workday";
}`,
  "js-sum-range": `function sumTo(n) {
  let sum = 0;
  for (let i = 1; i <= n; i++) sum += i;
  return sum;
}
function sumEven(n) {
  let sum = 0;
  let i = 2;
  while (i <= n) {
    sum += i;
    i += 2;
  }
  return sum;
}`,
  "js-multiplication-table": "function printTable(number) {\n  for (let i = 1; i <= 10; i++) console.log(`${number} x ${i} = ${number * i}`);\n}\nprintTable(5);",
  "js-break-continue": edit("js-break-continue", ["// Add break and continue before this line", "if (i === stop) break;\n    if (i === skip) continue;"]),
  "js-calculator": `function add(a, b) { return a + b; }
function subtract(a, b) { return a - b; }
const multiply = (a, b) => a * b;
function divide(a, b) {
  if (b === 0) return "Cannot divide by zero";
  return a / b;
}
function percent(number, p) { return (number * p) / 100; }`,
  "js-arrow-greeting": 'const greet = (name = "friend") => `Hello, ${name}!`;\nconst square = (n) => n * n;\nconst isAdult = (age) => age >= 18;',
  "js-currency-scope": `const RATE = 12500;
function toSom(dollars, rate = RATE) {
  const result = dollars * rate;
  return result;
}
function toDollars(som) {
  const result = som / RATE;
  return Number(result.toFixed(2));
}`,
  "js-validate-fields": String.raw`function isValidName(name) { return name.trim().length >= 2; }
function isValidPhone(phone) { return /^(\+998)?\d{9}$/.test(phone); }
function isValidEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function isValidAge(age) { return Number.isInteger(age) && age >= 12 && age <= 17; }`,
  "js-validate-form": `function validateForm(data) {
  const errors = {};
  if (data.name.trim().length < 2) errors.name = "Name is too short";
  if (data.password.length < 8) errors.password = "Password is too short";
  if (data.confirm !== data.password) errors.confirm = "Passwords do not match";
  if (data.course === "") errors.course = "Choose a course";
  if (data.consent !== true) errors.consent = "Consent is required";
  return errors;
}
function isFormValid(data) { return Object.keys(validateForm(data)).length === 0; }`,
  "js-map-filter": `const getNames = (products) => products.map((product) => product.name);
const applyDiscount = (products, percent) => products.map((product) => ({ ...product, price: (product.price * (100 - percent)) / 100 }));
const cheaperThan = (products, limit) => products.filter((product) => product.price < limit);`,
  "js-find-some-every": `function priceOf(products, name) {
  const product = products.find((item) => item.name === name);
  return product ? product.price : null;
}
const hasCheap = (products, limit) => products.some((product) => product.price < limit);
const allPriced = (products) => products.every((product) => product.price > 0);`,
  "js-sales-report": `function totalPrice(products) { return products.reduce((sum, product) => sum + product.price, 0); }
function sortByPrice(products) { return [...products].sort((a, b) => a.price - b.price); }
function report(products) {
  const total = totalPrice(products);
  const count = products.length;
  return { count, total, average: count === 0 ? 0 : total / count, cheapest: sortByPrice(products)[0]?.name ?? null };
}`,
  "js-news-object": `const news = {
  title: "IT news",
  category: "Technology",
  views: 120,
  author: { name: "Ali Komilov", role: "Editor" },
  summary() { return \`\${this.title} - \${this.author.name}\`; },
  addView() { this.views += 1; },
};`,
  "js-dynamic-keys": `function getField(object, key) { return key in object ? object[key] : "none"; }
function describe(object) { return Object.entries(object).map(([key, value]) => \`\${key}: \${value}\`); }
function sumValues(object) { return Object.values(object).reduce((sum, value) => sum + value, 0); }`,
  "js-news-statistics": `function titlesBy(newsList, name) { return newsList.filter((news) => news.author.name === name).map((news) => news.title); }
function countByCategory(newsList) {
  const counts = {};
  for (const news of newsList) counts[news.category] = (counts[news.category] ?? 0) + 1;
  return counts;
}
function authorNames(newsList) { return [...new Set(newsList.map((news) => news.author.name))]; }`,
  "js-es6-toolkit": `function questionLine({ text, options }) { return \`\${text} (\${options.length})\`; }
function addQuestion(questions, question) { return [...questions, question]; }
function cityOf(user) { return user?.city ?? "Unknown"; }
function sumAll(...numbers) { return numbers.reduce((sum, n) => sum + n, 0); }`,
  "js-quiz-engine": `function checkAnswer(question, selected) { return selected === question.answer; }
function levelFor(score, total) {
  const percent = (score / total) * 100;
  if (percent >= 80) return "Excellent";
  return percent >= 50 ? "Good" : "Try again";
}
function runQuiz(questions, answers) {
  let score = 0;
  questions.forEach((question, index) => { if (checkAnswer(question, answers[index])) score++; });
  return { score, total: questions.length, level: levelFor(score, questions.length) };
}`,
  "js-dom-edit-card": `const title = document.getElementById("title");
title.textContent = "Hello DOM";
title.style.color = "blue";
const avatar = document.querySelector(".avatar");
avatar.src = "new.png";
avatar.alt = "New photo";
document.querySelector(".card").classList.add("active");
document.querySelector("#secret").style.display = "none";`,
  "js-dom-query-all": `const items = document.querySelectorAll("#products li[data-discount]");
items.forEach((item) => {
  item.classList.add("sale");
  item.textContent += \` -\${item.dataset.discount}%\`;
});
document.querySelector("#sale-count").textContent = items.length;`,
  "js-theme-toggle": `const button = document.querySelector("#theme");
button.addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark");
  button.textContent = dark ? "Light mode" : "Dark mode";
  button.setAttribute("aria-pressed", String(dark));
});`,
  "js-render-news": edit("js-render-news", [
    "function renderNews(items) {\n}",
    `function renderNews(items) {
  const container = document.querySelector("#news");
  container.innerHTML = "";
  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card";
    const img = document.createElement("img");
    img.setAttribute("src", item.image);
    img.setAttribute("alt", item.title);
    const h3 = document.createElement("h3");
    h3.textContent = item.title;
    const p = document.createElement("p");
    p.textContent = item.text;
    card.append(img, h3, p);
    container.append(card);
  });
}`,
  ]),
  "js-news-prepend-remove": edit("js-news-prepend-remove", [
    "function addMessage(text) {\n}",
    `function updateCount() { document.querySelector("#count").textContent = list.children.length; }
function addMessage(text) {
  const item = document.createElement("li");
  const span = document.createElement("span");
  span.textContent = text;
  const button = document.createElement("button");
  button.textContent = "Delete";
  button.addEventListener("click", () => { item.remove(); updateCount(); });
  item.append(span, button);
  list.prepend(item);
  updateCount();
}`,
  ]),
  "js-modal-window": `const overlay = document.querySelector("#overlay");
const close = () => overlay.classList.remove("show");
document.querySelector("#open").addEventListener("click", () => overlay.classList.add("show"));
document.querySelector("#close").addEventListener("click", close);
overlay.addEventListener("click", (event) => { if (event.target === overlay) close(); });`,
  "js-live-form": `const message = document.querySelector("#message");
const preview = document.querySelector("#preview");
const password = document.querySelector("#password");
const toggle = document.querySelector("#toggle");
message.addEventListener("input", () => { preview.textContent = message.value; });
toggle.addEventListener("click", () => {
  const hidden = password.type === "password";
  password.type = hidden ? "text" : "password";
  toggle.textContent = hidden ? "Hide" : "Show";
});
message.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || message.value.trim() === "") return;
  const item = document.createElement("li");
  item.textContent = message.value;
  document.querySelector("#sent").append(item);
  message.value = "";
  preview.textContent = "";
});`,
  "js-like-delegation": `const list = document.querySelector("#list");
list.addEventListener("click", (event) => {
  const button = event.target.closest(".like");
  if (!button) return;
  const likes = button.closest("li").querySelector(".likes");
  likes.textContent = Number(likes.textContent) + 1;
  const numbers = [...list.querySelectorAll(".likes")].map((span) => Number(span.textContent));
  document.querySelector("#total").textContent = numbers.reduce((sum, n) => sum + n, 0);
});`,
  "js-carousel-next-prev": `const slides = ["Mountains", "Lake", "Forest"];
let currentIndex = 0;
function render() { document.querySelector("#slide").textContent = slides[currentIndex]; }
document.querySelector("#next").addEventListener("click", () => { currentIndex = (currentIndex + 1) % slides.length; render(); });
document.querySelector("#prev").addEventListener("click", () => { currentIndex = (currentIndex - 1 + slides.length) % slides.length; render(); });
render();`,
  "js-carousel-dots": edit(
    "js-carousel-dots",
    ["// Create the dots here", 'slides.forEach((text, index) => {\n  const dot = document.createElement("button");\n  dot.addEventListener("click", () => show(index));\n  dots.append(dot);\n});'],
    ["  slide.textContent = slides[currentIndex];", '  slide.textContent = slides[currentIndex];\n  [...dots.children].forEach((dot, index) => dot.classList.toggle("active", index === currentIndex));'],
  ),
  "js-carousel-autoplay": edit("js-carousel-autoplay", [
    "// Write start() and stop() here",
    `const carousel = document.querySelector("#carousel");
let timer;
function stop() { clearInterval(timer); }
function start() { stop(); timer = setInterval(() => show(currentIndex + 1), 3000); }
carousel.addEventListener("mouseenter", stop);
carousel.addEventListener("mouseleave", start);
start();`,
  ]),
  "js-json-storage": `function saveTodos(todos) { localStorage.setItem("todos", JSON.stringify(todos)); }
function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem("todos")) ?? [];
  } catch {
    return [];
  }
}
function clearTodos() { localStorage.removeItem("todos"); }`,
  "js-todo-filter": `function filterTodos(todos, status, search) {
  const wanted = search.trim().toLowerCase();
  return todos.filter((todo) => (status === "all" || todo.done === (status === "done")) && todo.text.toLowerCase().includes(wanted));
}
const toggleTodo = (todos, id) => todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo));
const remaining = (todos) => todos.filter((todo) => !todo.done).length;`,
  "js-todo-app": `const input = document.querySelector("#todo-input");
const list = document.querySelector("#todo-list");
let todos = JSON.parse(localStorage.getItem("todos")) ?? [];
function save() { localStorage.setItem("todos", JSON.stringify(todos)); }
function update() { save(); render(); }
function render() {
  list.innerHTML = "";
  todos.forEach((todo, index) => {
    const item = document.createElement("li");
    item.classList.toggle("completed", todo.done);
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = todo.done;
    box.addEventListener("click", () => { todo.done = !todo.done; update(); });
    const text = document.createElement("span");
    text.textContent = todo.text;
    const remove = document.createElement("button");
    remove.className = "delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => { todos.splice(index, 1); update(); });
    item.append(box, text, remove);
    list.append(item);
  });
}
document.querySelector("#add").addEventListener("click", () => {
  if (input.value.trim() === "") return;
  todos.push({ text: input.value.trim(), done: false });
  input.value = "";
  update();
});
render();`,
  "js-callback-render": `const renderList = (items, toText) => items.map(toText).join(", ");
function repeat(times, action) { for (let i = 0; i < times; i++) action(i); }
function myFilter(items, test) {
  const kept = [];
  for (const item of items) if (test(item)) kept.push(item);
  return kept;
}`,
  "js-closure-counter": `function createCounter(start = 0) {
  let count = start;
  return { increment: () => ++count, decrement: () => --count, value: () => count };
}
function createId(prefix) {
  let number = 0;
  return () => \`\${prefix}-\${++number}\`;
}`,
  "js-pure-helpers": `const addItem = (cart, item) => ({ items: [...cart.items, item], total: cart.total + item.price });
const pipe = (...fns) => (value) => fns.reduce((result, fn) => fn(result), value);
function memoize(fn) {
  const cache = new Map();
  return (argument) => {
    if (!cache.has(argument)) cache.set(argument, fn(argument));
    return cache.get(argument);
  };
}`,
  "js-student-class": `class Course {
  constructor(title, duration) { this.title = title; this.duration = duration; }
}
class Student {
  constructor(name, age) { this.name = name; this.age = age; this.course = null; }
  enroll(course) { this.course = course; }
  getInfo() {
    const course = this.course ? \`\${this.course.title}, \${this.course.duration} days\` : "no course";
    return \`\${this.name} (\${this.age}) - \${course}\`;
  }
}`,
  "js-class-inheritance": edit("js-class-inheritance", [
    "// class Student extends Person { ... }",
    `class Student extends Person {
  constructor(name, age, course) { super(name, age); this.course = course; }
  introduce() { return \`\${super.introduce()}, I study \${this.course}\`; }
}
class PremiumStudent extends Student {
  premium = true;
  introduce() { return \`\${super.introduce()} *\`; }
}`,
  ]),
  "js-shopping-cart": `class Product {
  constructor(name, price) {
    if (typeof price !== "number" || !(price > 0)) throw new Error("Wrong price");
    this.name = name;
    this.price = price;
  }
}
class Cart {
  #items = [];
  addItem(product, quantity = 1) {
    const found = this.#items.find((item) => item.product.name === product.name);
    if (found) found.quantity += quantity;
    else this.#items.push({ product, quantity });
  }
  removeItem(name) {
    const index = this.#items.findIndex((item) => item.product.name === name);
    if (index === -1) return false;
    this.#items.splice(index, 1);
    return true;
  }
  getCount() { return this.#items.length; }
  getTotal() { return this.#items.reduce((sum, item) => sum + item.product.price * item.quantity, 0); }
}`,
  "js-promise-server": `const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function fetchData(shouldFail = false) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (shouldFail) reject(new Error("Server error"));
      else resolve({ status: "ok", title: "Data" });
    }, 1500);
  });
}`,
  "js-async-await": `async function loadData(request, setStatus) {
  setStatus("Loading...");
  try {
    const data = await request();
    setStatus("Success!");
    return data;
  } catch (error) {
    setStatus(\`Error: \${error.message}\`);
    return null;
  } finally {
    setStatus("Done");
  }
}
async function loadAll(requests) { return Promise.all(requests.map((request) => request())); }`,
  "js-retry-interface": edit("js-retry-interface", [
    "async function showData(request) {\n}",
    `let lastRequest;
async function showData(request) {
  lastRequest = request;
  status_.textContent = "Loading...";
  loader.hidden = false;
  retry.hidden = true;
  try {
    const data = await request();
    status_.textContent = data.title;
  } catch (error) {
    status_.textContent = \`Error: \${error.message}\`;
    retry.hidden = false;
  } finally {
    loader.hidden = true;
  }
}
retry.addEventListener("click", () => showData(lastRequest));`,
  ]),
};
