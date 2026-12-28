/** Reference solutions of the tasks of a job application, one text per part. A pairing part goes on with the code before it. */
export const RECRUITMENT_SOLUTIONS: Record<string, string[]> = {
  "fe-basket": [`
const basket = document.querySelector("#basket");
const total = document.querySelector("#total");
const quantityOf = (item) => {
  const n = Number(item.querySelector(".quantity").value);
  return Number.isFinite(n) && n >= 1 ? n : 1;
};
function count() {
  const items = [...basket.querySelectorAll("li")];
  total.textContent = items.reduce((sum, item) => sum + Number(item.dataset.price) * quantityOf(item), 0);
  document.querySelector("#empty").hidden = items.length > 0;
}
basket.addEventListener("input", count);
basket.addEventListener("click", (event) => {
  if (!event.target.matches(".remove")) return;
  event.target.closest("li").remove();
  count();
});
count();
`],
  "fe-orders": [`
const orders = JSON.parse(document.querySelector("#data").textContent);
const list = document.querySelector("#orders");
const search = document.querySelector("#search");
const status = document.querySelector("#status");
function line(text, name) {
  const li = document.createElement("li");
  li.textContent = text;
  if (name) li.className = name;
  return li;
}
function show() {
  const text = search.value.toLowerCase();
  const found = orders.filter((o) => o.customer.toLowerCase().includes(text) && (status.value === "all" || o.status === status.value));
  document.querySelector("#count").textContent = found.length;
  list.replaceChildren(...(found.length ? found.map((o) => line(\`#\${o.id} \${o.customer}, \${o.status}\`)) : [line("No orders found", "none")]));
}
search.addEventListener("input", show);
status.addEventListener("change", show);
show();
`],
  "fe-pair-reviews": [
    `function average(stars) {
  if (stars.length === 0) return null;
  return Math.round((stars.reduce((a, b) => a + b, 0) / stars.length) * 10) / 10;
}`,
    `function summary(reviews) {
  const stars = reviews.map((r) => r.stars).filter((s) => Number.isInteger(s) && s >= 1 && s <= 5);
  return { count: stars.length, average: average(stars), five: stars.filter((s) => s === 5).length };
}`,
    `const search = (reviews, query) =>
  reviews.filter((r) => r.text.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => b.stars - a.stars);`,
  ],
  "be-rooms": [`
const express = require("express");
const app = express();
app.use(express.json());
const rooms = [{ id: 1, name: "Registan" }, { id: 2, name: "Chorsu" }];
let bookings = [];
let nextId = 1;
app.get("/rooms", (req, res) => res.json(rooms));
app.get("/bookings", (req, res) => {
  const { roomId } = req.query;
  res.json(roomId === undefined ? bookings : bookings.filter((b) => b.roomId === Number(roomId)));
});
app.post("/bookings", (req, res) => {
  const { roomId, from, to } = req.body;
  const hour = (n) => Number.isInteger(n) && n >= 8 && n <= 20;
  if (!hour(from) || !hour(to) || from >= to) return res.status(400).json({ error: "Wrong hours" });
  if (!rooms.some((r) => r.id === roomId)) return res.status(404).json({ error: "Unknown room" });
  if (bookings.some((b) => b.roomId === roomId && from < b.to && b.from < to)) return res.status(409).json({ error: "Taken" });
  const booking = { id: nextId++, roomId, from, to };
  bookings.push(booking);
  res.status(201).json(booking);
});
app.delete("/bookings/:id", (req, res) => {
  const id = Number(req.params.id);
  if (!bookings.some((b) => b.id === id)) return res.status(404).json({ error: "Unknown booking" });
  bookings = bookings.filter((b) => b.id !== id);
  res.status(204).end();
});
app.listen(3000);
`],
  "be-contracts": [`
const express = require("express");
const app = express();
app.use(express.json());
const contracts = [];
app.post("/contracts", (req, res) => {
  const { client, endsOn } = req.body;
  if (typeof client !== "string" || client.trim() === "") return res.status(400).json({ error: "client is missing" });
  if (typeof endsOn !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(endsOn)) return res.status(400).json({ error: "endsOn must be a date" });
  const contract = { id: contracts.length + 1, client: client.trim(), endsOn, status: "draft" };
  contracts.push(contract);
  res.status(201).json(contract);
});
app.get("/contracts", (req, res) => {
  const { status } = req.query;
  res.json(contracts.filter((c) => !status || c.status === status).sort((a, b) => a.endsOn.localeCompare(b.endsOn)));
});
const find = (req, res, next) => {
  req.contract = contracts.find((c) => c.id === Number(req.params.id));
  if (!req.contract) return res.status(404).json({ error: "Unknown contract" });
  next();
};
app.get("/contracts/:id", find, (req, res) => res.json(req.contract));
app.post("/contracts/:id/sign", find, (req, res) => {
  if (req.contract.status !== "draft") return res.status(409).json({ error: "Already signed" });
  req.contract.status = "signed";
  res.json(req.contract);
});
app.listen(3000);
`],
  "be-pair-payments": [
    `function balance(payments) {
  let total = 0;
  const seen = new Set();
  for (const { id, type, amount } of payments) {
    if (seen.has(id)) continue;
    seen.add(id);
    total += type === "in" ? amount : -amount;
  }
  return total;
}`,
    "",
    `function settle(payments) {
  let balance = 0;
  const refused = [];
  const seen = new Set();
  for (const { id, type, amount } of payments) {
    if (seen.has(id)) continue;
    seen.add(id);
    if (!Number.isInteger(amount) || amount <= 0 || (type === "out" && amount > balance)) refused.push(id);
    else balance += type === "in" ? amount : -amount;
  }
  return { balance, refused };
}`,
  ],
  "fs-stock": [
    `
const express = require("express");
const app = express();
app.use(express.json());
const products = [{ id: 1, name: "Teapot", stock: 4 }, { id: 2, name: "Bowl", stock: 0 }];
app.get("/products", (req, res) => res.json(products));
app.patch("/products/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  if (!product) return res.status(404).json({ error: "Unknown product" });
  const { stock } = req.body;
  if (!Number.isInteger(stock) || stock < 0) return res.status(400).json({ error: "stock must be a whole number" });
  product.stock = stock;
  res.json(product);
});
app.listen(3000);
`,
    `
const form = document.querySelector("#form");
const error = document.querySelector("#error");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#name").value.trim();
  const price = document.querySelector("#price").value.trim();
  if (name === "" || !/^\\d+$/.test(price) || Number(price) === 0) {
    error.textContent = "Write a name and a whole price above 0";
    return;
  }
  const li = document.createElement("li");
  li.textContent = \`\${name}, \${Number(price)}\`;
  document.querySelector("#products").append(li);
  error.textContent = "";
  form.reset();
});
`,
  ],
  "fs-feedback": [
    `
const express = require("express");
const app = express();
app.use(express.json());
const feedback = [];
app.post("/feedback", (req, res) => {
  const { stars, text = "" } = req.body;
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ error: "stars: 1 to 5" });
  if (typeof text !== "string" || text.length > 200) return res.status(400).json({ error: "text is too long" });
  const entry = { id: feedback.length + 1, stars, text };
  feedback.push(entry);
  res.status(201).json(entry);
});
app.get("/feedback/summary", (req, res) => {
  const count = feedback.length;
  const sum = feedback.reduce((a, f) => a + f.stars, 0);
  res.json({ count, average: count === 0 ? null : Math.round((sum / count) * 10) / 10 });
});
app.listen(3000);
`,
    `
const stars = document.querySelectorAll("#stars button");
const text = document.querySelector("#text");
const send = document.querySelector("#send");
let chosen = null;
function show() {
  const left = 200 - text.value.length;
  document.querySelector("#left").textContent = left;
  stars.forEach((b) => b.setAttribute("aria-pressed", String(b === chosen)));
  send.disabled = chosen === null || left < 0;
}
stars.forEach((b) => b.addEventListener("click", () => { chosen = b; show(); }));
text.addEventListener("input", show);
show();
`,
  ],
  "fs-pair-form": [
    `function parsePrice(text) {
  const digits = text.replaceAll(" ", "");
  return /^\\d+$/.test(digits) && Number(digits) > 0 ? Number(digits) : null;
}`,
    `function check(input) {
  const errors = {};
  const name = (input.name ?? "").trim();
  if (name === "" || name.length > 60) errors.name = "Write a name of at most 60 characters";
  if (parsePrice(input.price ?? "") === null) errors.price = "Write a whole price";
  return errors;
}`,
    `const changes = (before, after) => Object.fromEntries(Object.entries(after).filter(([key, value]) => before[key] !== value));`,
  ],
};

/** The code a player would hand in for a part. */
export const solutionOf = (task: string, kind: "ASSESSMENT" | "PAIRING", part: number): string =>
  kind === "PAIRING" ? RECRUITMENT_SOLUTIONS[task]!.slice(0, part + 1).join("\n\n") : RECRUITMENT_SOLUTIONS[task]![part]!;
