import { HIGHER_SOLUTIONS } from "./work-solutions-higher.js";

/** For each ticket: a right solution (one text per file), and changes that make it pass the review but fail QA. */
interface Answer {
  files: string[];
  /** [file, text of the solution, what stands there instead] */
  careless: [number, string, string][];
}

const FIND = `const plain = (text) => text.toLowerCase().replace(/['’‘ʻʼ\`]/g, "'").trim();
const find = (goods, query) => goods.filter((item) => plain(item.name).includes(plain(query)));
`;
const PRICE = `const price = (amount) => String(amount).replace(/\\B(?=(\\d{3})+$)/g, " ") + " soʻm";
`;

export const WORK_SOLUTIONS: Record<string, Answer> = {
  ...HIGHER_SOLUTIONS,
  "karvonsoy-teapot-price": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const goods = [];
app.get("/goods", (req, res) => res.json(goods));
app.post("/goods", (req, res) => {
  const { name, price } = req.body;
  if (typeof price !== "number" || price <= 0) return res.status(400).json({ field: "price", error: "The price must be above zero" });
  const item = { id: goods.length + 1, name, price };
  goods.push(item);
  res.status(201).json(item);
});
app.listen(3000);
`, `
const form = document.querySelector("#goods");
const error = document.querySelector("#price-error");
const saved = document.querySelector("#saved");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.querySelector("#name").value;
  const price = Number(document.querySelector("#price").value);
  const { status, body } = await send({ name, price });
  error.textContent = status === 400 ? body.error : "";
  saved.textContent = status === 201 ? name + " is saved" : "";
});
`],
    careless: [[0, 'typeof price !== "number" || price <= 0', "!price"], [1, 'error.textContent = status === 400 ? body.error : "";', "if (status === 400) error.textContent = body.error;"]],
  },
  "karvonsoy-empty-basket": {
    files: [`
const goods = window.savedBasket ?? [];
const list = document.querySelector("#basket");
const total = document.querySelector("#total");
const empty = document.querySelector("#empty");
const back = document.createElement("a");
back.href = "/catalogue";
back.textContent = "Back to the catalogue";
empty.append("Your basket is empty. ", back);
function line(item, index) {
  const li = document.createElement("li");
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "remove";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    goods.splice(index, 1);
    show();
  });
  li.append(item.name + ", " + item.price + " ", remove);
  return li;
}
function show() {
  list.replaceChildren(...goods.map(line));
  total.textContent = goods.reduce((sum, item) => sum + item.price, 0);
  empty.hidden = goods.length > 0;
}
show();
`],
    careless: [[0, "  empty.hidden = goods.length > 0;\n}\nshow();", "}\nshow();\nempty.hidden = goods.length > 0;"]],
  },
  "karvonsoy-readable-price": {
    files: [`
function price(amount) {
  let rest = String(amount);
  const parts = [];
  while (rest.length > 3) {
    parts.unshift(rest.slice(-3));
    rest = rest.slice(0, -3);
  }
  return [rest, ...parts].join(" ") + " soʻm";
}
`],
    careless: [[0, 'return [rest, ...parts].join(" ")', 'return (amount < 1000 ? " " : "") + [rest, ...parts].join(" ")']],
  },
  "karvonsoy-apostrophe-search": {
    files: [FIND],
    careless: [[0, ".trim()", ""]],
  },
  "karvonsoy-catalogue-prices": {
    files: [`${PRICE}
function part(tag, name, text) {
  const element = document.createElement(tag);
  element.className = name;
  element.textContent = text;
  return element;
}
function card(item) {
  const li = document.createElement("li");
  li.append(part("strong", "name", item.name), " ", part("span", "price", price(item.price)));
  if (item.oldPrice > item.price) {
    const off = Math.round((1 - item.price / item.oldPrice) * 100);
    li.append(" ", part("s", "old", price(item.oldPrice)), " ", part("span", "off", "−" + off + "%"));
  }
  return li;
}
document.querySelector("#goods").replaceChildren(...window.catalogue.map(card));
`],
    careless: [[0, "item.oldPrice > item.price", "item.oldPrice"], [0, "element.textContent = text;", "element.innerHTML = text;"]],
  },
  "karvonsoy-search-page": {
    files: [`${FIND}
const search = document.querySelector("#search");
const none = document.querySelector("#none");
function show(list) {
  document.querySelector("#goods").replaceChildren(
    ...list.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.name;
      return li;
    }),
  );
}
function update() {
  const found = find(window.catalogue, search.value);
  show(found);
  none.textContent = found.length === 0 ? "Nothing found for “" + search.value + "”" : "";
}
search.addEventListener("input", update);
update();
`],
    careless: [[0, "none.textContent", "none.innerHTML"]],
  },
  "karvonsoy-order-phone": {
    files: [`
const form = document.querySelector("#order");
const phone = document.querySelector("#phone");
const error = document.querySelector("#phone-error");
function clean(text) {
  const digits = text.replace(/[\\s()-]/g, "").replace(/^\\+/, "");
  return /^998\\d{9}$/.test(digits) ? "+" + digits : null;
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const number = clean(phone.value);
  error.hidden = number !== null;
  error.textContent = number === null ? "Type +998 and nine more digits" : "";
  phone.setAttribute("aria-invalid", String(number === null));
  if (number !== null) placeOrder({ name: document.querySelector("#name").value, phone: number });
});
`],
    careless: [[0, 'phone.setAttribute("aria-invalid", String(number === null));', 'if (number === null) phone.setAttribute("aria-invalid", "true");'], [0, "/^998\\d{9}$/", "/^\\d{12}$/"]],
  },
  "karvonsoy-order-server": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const goods = [
  { id: 1, name: "Choynak", price: 85000, stock: 1 },
  { id: 2, name: "Vaza", price: 240000, stock: 5 },
];
const orders = [];
app.get("/goods/:id", (req, res) => {
  const item = goods.find((g) => g.id === Number(req.params.id));
  if (!item) return res.status(404).json({ error: "There are no such goods" });
  res.json(item);
});
app.post("/orders", (req, res) => {
  const { goodsId, quantity } = req.body;
  const item = goods.find((g) => g.id === goodsId);
  if (!item) return res.status(404).json({ error: "There are no such goods" });
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ error: "The quantity is a whole number from 1" });
  if (quantity > item.stock) return res.status(409).json({ error: "Only " + item.stock + " left" });
  item.stock -= quantity;
  const order = { id: orders.length + 1, goodsId, quantity, total: item.price * quantity };
  orders.push(order);
  res.status(201).json(order);
});
app.listen(3000);
`],
    careless: [[0, "!Number.isInteger(quantity) || quantity < 1", "quantity === 0"], [0, '  if (!item) return res.status(404).json({ error: "There are no such goods" });\n  if (!Number', "  if (!Number"]],
  },
  "ishnavis-reminder-form": {
    files: [`
const form = document.querySelector("#reminder");
const field = (id) => document.querySelector(id);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const reminder = { title: field("#title").value, date: field("#date").value, note: field("#note").value };
  if (reminder.date < today) {
    field("#date-error").textContent = "Choose today or a later day";
    field("#date").focus();
    return;
  }
  field("#date-error").textContent = "";
  save(reminder);
  form.reset();
});
`],
    careless: [[0, '  field("#date-error").textContent = "";\n', ""], [0, "reminder.date < today", 'reminder.date !== "" && reminder.date < today'], [0, "reminder.date < today", "reminder.date <= today"]],
  },
  "ishnavis-error-500": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const invoices = [];
const isText = (value) => typeof value === "string" && value.trim() !== "";
app.post("/invoices", (req, res) => {
  const { number, customer, total } = req.body ?? {};
  const refuse = (field, error) => res.status(400).json({ field, error });
  if (!isText(number)) return refuse("number", "Send the number of the invoice as text");
  if (!isText(customer)) return refuse("customer", "Send the name of the customer as text");
  if (!Number.isInteger(total) || total <= 0) return refuse("total", "Send the total as a whole number above zero");
  const invoice = { id: invoices.length + 1, number: number.trim(), customer: customer.trim(), total };
  invoices.push(invoice);
  res.status(201).json(invoice);
});
app.listen(3000);
`],
    careless: [[0, "req.body ?? {}", "req.body"], [0, ' && value.trim() !== ""', ""]],
  },
  "ishnavis-days-left": {
    files: ["const daysLeft = (today, due) => Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000);"],
    careless: [[0, "Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000)", "(due.slice(5, 7) - today.slice(5, 7)) * (today.slice(5, 7) === '04' ? 30 : 31) + (due.slice(8) - today.slice(8))"]],
  },
  "ishnavis-may-open": {
    files: [`
function mayOpen(user, doc) {
  if (!user.active || user.firm !== doc.firm) return false;
  if (user.role === "owner") return true;
  if (user.role === "accountant") return doc.type !== "contract";
  return user.role === "trainee" && doc.sharedWith.includes(user.id);
}
`],
    careless: [[0, "!user.active || ", ""], [0, 'return user.role === "trainee" && doc.sharedWith.includes(user.id);', 'if (user.role === "trainee") return doc.sharedWith.includes(user.id);\n  return true;']],
  },
  "ishnavis-agenda": {
    files: [`
const daysLeft = (today, due) => Math.round((Date.parse(due) - Date.parse(today)) / 86_400_000);
function agenda(today, reminders) {
  const open = reminders.filter((r) => !r.done).sort((a, b) => a.due.localeCompare(b.due));
  const within = (from, to) => open.filter((r) => daysLeft(today, r.due) >= from && daysLeft(today, r.due) <= to);
  return { late: within(-Infinity, -1), today: within(0, 0), soon: within(1, 7) };
}
`],
    careless: [[0, "reminders.filter((r) => !r.done).sort((a, b) => a.due.localeCompare(b.due))", "reminders.sort((a, b) => a.due.localeCompare(b.due)).filter((r) => !r.done)"]],
  },
  "ishnavis-csv": {
    files: [`
function cell(value) {
  const text = String(value ?? "");
  return /[",\\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}
function toCsv(rows) {
  if (rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  return [keys, ...rows.map((row) => keys.map((key) => row[key]))].map((line) => line.map(cell).join(",")).join("\\n");
}
`],
    careless: [[0, '[",\\n]', '[",]'], [0, 'value ?? ""', "value"], [0, '  if (rows.length === 0) return "";\n', ""]],
  },
  "ishnavis-document-list": {
    files: [`
function mayOpen(user, doc) {
  if (!user.active || user.firm !== doc.firm) return false;
  if (user.role === "owner") return true;
  if (user.role === "accountant") return doc.type !== "contract";
  return user.role === "trainee" && doc.sharedWith.includes(user.id);
}
const list = document.querySelector("#documents");
const status = document.querySelector("#status");
const retry = document.querySelector("#retry");
function line(doc) {
  const li = document.createElement("li");
  li.append(doc.name + " ");
  if (mayOpen(user, doc)) {
    const open = document.createElement("button");
    open.type = "button";
    open.className = "open";
    open.textContent = "Open";
    li.append(open);
  }
  return li;
}
async function load() {
  status.textContent = "Loading…";
  retry.hidden = true;
  try {
    const docs = await loadDocuments();
    list.replaceChildren(...docs.map(line));
    status.textContent = docs.length === 0 ? "There are no documents yet" : "";
  } catch {
    status.textContent = "The documents did not arrive. Check your connection.";
    retry.hidden = false;
  }
}
retry.addEventListener("click", load);
load();
`],
    careless: [[0, 'docs.length === 0 ? "There are no documents yet" : ""', '""'], [0, "  retry.hidden = true;\n", ""]],
  },
  "ishnavis-rename-total": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const invoices = [{ id: 1, number: "A-16", sum: 120000 }];
const isAmount = (value) => Number.isInteger(value) && value > 0;
const view = (invoice) => ({ ...invoice, total: invoice.sum });
app.get("/invoices/:id", (req, res) => {
  const invoice = invoices.find((i) => i.id === Number(req.params.id));
  if (!invoice) return res.status(404).json({ error: "There is no such invoice" });
  res.json(view(invoice));
});
app.post("/invoices", (req, res) => {
  const { number, sum, total } = req.body ?? {};
  if (typeof number !== "string") return res.status(400).json({ field: "number", error: "Send the number of the invoice as text" });
  const amount = total ?? sum;
  if (!isAmount(amount) || (sum !== undefined && sum !== amount)) return res.status(400).json({ field: "total", error: "Send one whole number above zero" });
  const invoice = { id: invoices.length + 1, number, sum: amount };
  invoices.push(invoice);
  res.status(201).json(view(invoice));
});
app.listen(3000);
`],
    careless: [[0, " || (sum !== undefined && sum !== amount)", ""], [0, "total ?? sum", "total || sum"]],
  },
  "tangachi-receipt-date": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const payments = [{ id: 1, shop: "Non", amount: 500000, paidAt: null }];
app.post("/payments", (req, res) => {
  const { shop, amount } = req.body;
  const payment = { id: payments.length + 1, shop, amount, paidAt: new Date().toISOString() };
  payments.push(payment);
  res.status(201).json(payment);
});
app.get("/receipts/:id", (req, res) => {
  const payment = payments.find((p) => p.id === Number(req.params.id));
  if (!payment) return res.status(404).json({ error: "There is no such receipt" });
  res.json(payment);
});
app.listen(3000);
`, `
const put = (id, text) => {
  document.querySelector(id).textContent = text;
};
function inTashkent(time) {
  const iso = new Date(Date.parse(time) + 5 * 3600000).toISOString();
  return iso.slice(8, 10) + "." + iso.slice(5, 7) + "." + iso.slice(0, 4) + " " + iso.slice(11, 16);
}
put("#number", receipt.id);
put("#shop", receipt.shop);
put("#when", receipt.paidAt ? inTashkent(receipt.paidAt) : "the date is not known");
`],
    careless: [
      [0, "paidAt: new Date().toISOString() };", "paidAt: req.body.paidAt ?? new Date().toISOString() };"],
      [1, 'iso.slice(11, 16);', "iso.slice(11, 16);\n}\nfunction careless(time) {\n  return time.slice(8, 10) + \".\" + time.slice(5, 7) + \".\" + time.slice(0, 4) + \" \" + String(Number(time.slice(11, 13)) + 5).padStart(2, \"0\") + time.slice(13, 16);"],
    ],
  },
  "tangachi-minus-five": {
    files: [`
const express = require("express");
const app = express();
app.use(express.json());
const ledger = [];
app.get("/ledger", (req, res) => res.json(ledger));
app.post("/payments", (req, res) => {
  const { shop, amount } = req.body;
  if (!Number.isSafeInteger(amount) || amount <= 0) return res.status(400).json({ error: "The amount is a whole number above zero" });
  const line = { id: ledger.length + 1, shop, amount };
  ledger.push(line);
  res.status(201).json(line);
});
app.listen(3000);
`],
    careless: [[0, "isSafeInteger", "isInteger"], [0, "!Number.isSafeInteger(amount) || amount <= 0", "!(amount > 0) || amount % 1 !== 0"]],
  },
  "tangachi-pay-twice": {
    files: [`
const button = document.querySelector("#pay");
const status = document.querySelector("#status");
button.addEventListener("click", async () => {
  button.disabled = true;
  status.textContent = "Your payment is on its way…";
  try {
    await sendPayment(5000000);
    status.textContent = "Paid. Thank you!";
  } catch {
    status.textContent = "It did not work. No money was taken, try again.";
    button.disabled = false;
  }
});
`],
    careless: [[0, 'status.textContent = "Paid. Thank you!";', 'status.textContent = "Paid. Thank you!";\n    button.disabled = false;'], [0, 'status.textContent = "Your payment is on its way…";', 'if (status.textContent === "") status.textContent = "Your payment is on its way…";']],
  },
  "tangachi-hidden-card": {
    files: ['const safeText = (text) => text.replace(/\\b(?:\\d{4} ?){3}(\\d{4})\\b/g, "**** $1");'],
    careless: [[0, "/g", "/"], [0, "(\\d{4})\\b/g", "(\\d{4})/g"]],
  },
  "tangachi-fee": {
    files: ["const fee = (amount) => Math.max(100, Math.floor((amount * 18) / 1000));"],
    careless: [[0, "(amount * 18) / 1000", "amount * 0.018"]],
  },
  "tangachi-same-number": {
    files: [`
function accept(ledger, { number, shop, amount }) {
  const at = ledger.findIndex((line) => line.number === number);
  if (at === -1) return { ok: true, line: ledger.push({ number, shop, amount }) };
  const line = ledger[at];
  return line.shop === shop && line.amount === amount ? { ok: true, line: at + 1 } : { ok: false };
}
`],
    careless: [[0, "line: at + 1", "line: ledger.length"]],
  },
  "tangachi-correction": {
    files: [`
function correct(ledger, id, amount) {
  const wrong = ledger.find((line) => line.id === id);
  if (!wrong || ledger.some((line) => line.takesBack === id)) return false;
  const last = ledger.at(-1).id;
  ledger.push({ id: last + 1, shop: wrong.shop, amount: -wrong.amount, takesBack: id }, { id: last + 2, shop: wrong.shop, amount });
  return true;
}
`],
    careless: [[0, " || ledger.some((line) => line.takesBack === id)", ""]],
  },
  "tangachi-evening-report": {
    files: [`
const dayOf = (at) => new Date(Date.parse(at) + 5 * 3600000).toISOString().slice(0, 10);
function report(lines, day) {
  const shops = new Map();
  for (const { shop, amount, at } of lines) {
    if (dayOf(at) !== day) continue;
    const entry = shops.get(shop) ?? { shop, count: 0, total: 0 };
    entry.total += amount;
    if (amount > 0) entry.count++;
    shops.set(shop, entry);
  }
  return [...shops.values()].sort((a, b) => b.total - a.total);
}
`],
    careless: [
      [0, "new Date(Date.parse(at) + 5 * 3600000).toISOString().slice(0, 10)", "at.slice(0, 10)"],
      [0, "    if (dayOf(at) !== day) continue;\n    const entry = shops.get(shop) ?? { shop, count: 0, total: 0 };", "    const entry = shops.get(shop) ?? { shop, count: 0, total: 0 };\n    shops.set(shop, entry);\n    if (dayOf(at) !== day) continue;"],
    ],
  },
};
