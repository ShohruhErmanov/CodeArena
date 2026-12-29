/** Reference solutions and careless variants of the tickets from Junior+ on (see work-solutions.ts). */
export const HIGHER_SOLUTIONS: Record<string, { files: string[]; careless: [number, string, string][] }> = {
  "karvonsoy-coupon": {
    files: [`
function total(items, coupon) {
  const goods = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const worth = !coupon ? 0 : coupon.type === "percent" ? Math.floor((goods * coupon.value) / 100) : coupon.value;
  const off = Math.min(goods, worth);
  const delivery = goods - off >= 300000 ? 0 : 20000;
  return { goods, off, delivery, pay: goods - off + delivery };
}
`],
    careless: [[0, "goods - off >= 300000", "goods >= 300000"], [0, "Math.min(goods, worth)", "worth"], [0, "Math.floor(", "Math.round("]],
  },
  "karvonsoy-sort-goods": {
    files: [`
function sortGoods(goods, by) {
  const order = { cheap: (a, b) => a.price - b.price, dear: (a, b) => b.price - a.price, new: (a, b) => b.added - a.added }[by];
  return [...goods].sort((a, b) => (a.stock === 0) - (b.stock === 0) || order(a, b));
}
`],
    careless: [[0, "[...goods].sort", "goods.sort"], [0, "|| order(a, b)", "|| (a.stock === 0 ? 0 : order(a, b))"]],
  },
  "karvonsoy-reserve": {
    files: [`
const KEEP = 15 * 60 * 1000;
function createStock(count) {
  const kept = new Map();
  const tidy = (now) => {
    for (const [customer, until] of kept) if (until <= now) kept.delete(customer);
  };
  return {
    reserve(customer, now) {
      tidy(now);
      if (!kept.has(customer) && kept.size >= count) return false;
      kept.set(customer, now + KEEP);
      return true;
    },
    available(now) {
      tidy(now);
      return count - kept.size;
    },
    buy(customer, now) {
      tidy(now);
      if (!kept.delete(customer)) return false;
      count--;
      return true;
    },
  };
}
`],
    careless: [[0, "until <= now", "until < now"], [0, "kept.set(customer, now + KEEP);", "if (!kept.has(customer)) kept.set(customer, now + KEEP);"]],
  },
  "karvonsoy-latest-answer": {
    files: [`
function createSearch(load, show, fail) {
  let newest = 0;
  return async function search(query) {
    const mine = ++newest;
    try {
      const result = await load(query);
      if (mine === newest) show(result);
    } catch {
      if (mine === newest) fail();
    }
  };
}
`],
    careless: [[0, "      if (mine === newest) fail();", "      fail();"], [0, "function createSearch(load, show, fail) {\n  let newest = 0;", "let newest = 0;\nfunction createSearch(load, show, fail) {"]],
  },
  "karvonsoy-price-cache": {
    files: [`
function createCache(load, keep, now) {
  const kept = new Map();
  return function get(key) {
    const entry = kept.get(key);
    if (entry && now() - entry.at < keep) return entry.value;
    const fresh = { at: now(), value: load(key) };
    kept.set(key, fresh);
    fresh.value.catch(() => {
      if (kept.get(key) === fresh) kept.delete(key);
    });
    return fresh.value;
  };
}
`],
    careless: [[0, "      if (kept.get(key) === fresh) kept.delete(key);\n", ""], [0, "    kept.set(key, fresh);\n", "    fresh.value.then(() => kept.set(key, fresh), () => {});\n"]],
  },
  "karvonsoy-import": {
    files: [`
function importGoods(text) {
  const goods = [];
  const errors = [];
  text.split("\\n").forEach((raw, index) => {
    if (raw.trim() === "") return;
    const [name = "", price = "", stock = ""] = raw.split(";").map((part) => part.trim());
    const whole = (value) => /^\\d+$/.test(value);
    const field =
      name === "" || goods.some((g) => g.name === name) ? "name"
      : !whole(price) || Number(price) < 1 ? "price"
      : !whole(stock) ? "stock"
      : null;
    if (field) errors.push({ line: index + 1, field });
    else goods.push({ name, price: Number(price), stock: Number(stock) });
  });
  return { goods, errors };
}
`],
    careless: [[0, 'text.split("\\n").forEach', 'text.split("\\n").filter((raw) => raw.trim() !== "").forEach'], [0, "/^\\d+$/.test(value)", "Number(value) >= 0 && Number.isInteger(Number(value))"]],
  },
  "ishnavis-working-days": {
    files: [`
function addWorkingDays(date, days, holidays) {
  const day = new Date(date);
  const text = () => day.toISOString().slice(0, 10);
  let left = days;
  while (left > 0) {
    day.setUTCDate(day.getUTCDate() + 1);
    const free = [0, 6].includes(day.getUTCDay()) || holidays.includes(text());
    if (!free) left--;
  }
  return text();
}
`],
    careless: [
      [0, "  let left = days;", "  let left = days + holidays.filter((h) => h > date && [0, 6].includes(new Date(h).getUTCDay())).length;"],
      [0, "  let left = days;", "  if ([0, 6].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 2);\n  let left = days;"],
    ],
  },
  "ishnavis-monthly": {
    files: [`
function nextDue(first, after) {
  const [year, month, day] = first.split("-").map(Number);
  for (let i = 0; ; i++) {
    const last = new Date(Date.UTC(year, month + i, 0)).getUTCDate();
    const due = new Date(Date.UTC(year, month - 1 + i, Math.min(day, last))).toISOString().slice(0, 10);
    if (due > after) return due;
  }
}
`],
    careless: [
      [0, "Math.min(day, last)", "Math.min(day, last, ...Array.from({ length: i }, (_, k) => new Date(Date.UTC(year, month + k, 0)).getUTCDate()))"],
      [0, "const last = new Date(Date.UTC(year, month + i, 0)).getUTCDate();", "const last = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][(month - 1 + i) % 12];"],
    ],
  },
  "ishnavis-read-table": {
    files: [`
function fromCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const sign = text[i];
    if (quoted) {
      if (sign !== '"') cell += sign;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (sign === '"') quoted = true;
    else if (sign === ",") endCell();
    else if (sign === "\\n") endRow();
    else if (sign !== "\\r") cell += sign;
  }
  if (cell !== "" || row.length > 0) endRow();
  const [head, ...lines] = rows;
  return lines.map((cells) => Object.fromEntries(head.map((name, i) => [name, cells[i] ?? ""])));
}
`],
    careless: [
      [0, "      if (sign !== '\"') cell += sign;", "      if (sign === \"\\n\") endRow();\n      else if (sign !== '\"') cell += sign;"],
      [0, "else if (sign !== \"\\r\") cell += sign;", "else cell += sign;"],
      [0, "[name, cells[i] ?? \"\"]", "[name, cells[i] || null]"],
    ],
  },
  "ishnavis-two-editors": {
    files: [`
function merge(base, mine, theirs) {
  const doc = {};
  const conflicts = [];
  for (const field of new Set([base, mine, theirs].flatMap((o) => Object.keys(o)))) {
    const [was, my, their] = [base[field], mine[field], theirs[field]];
    const value = their === was ? my : their;
    if (my !== was && their !== was && my !== their) conflicts.push(field);
    if (value !== undefined) doc[field] = value;
  }
  return { doc, conflicts: conflicts.sort() };
}
`],
    careless: [
      [0, " && my !== their) conflicts", ") conflicts"],
      [0, "const value = their === was ? my : their;", "const value = (their === was ? my : their) ?? was;"],
      [0, "[base, mine, theirs].flatMap", "[base, theirs].flatMap"],
    ],
  },
  "ishnavis-history": {
    files: [`
const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
function changes(before, after, path = "") {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .flatMap((name) => {
      const field = path + name;
      const [from, to] = [before[name] ?? null, after[name] ?? null];
      if (isObject(from) || isObject(to)) return changes(isObject(from) ? from : {}, isObject(to) ? to : {}, field + ".");
      if (JSON.stringify(from) === JSON.stringify(to)) return [];
      const secret = ["password", "pin"].includes(name);
      return [{ field, from: secret ? "***" : from, to: secret ? "***" : to }];
    })
    .sort((a, b) => (a.field < b.field ? -1 : 1));
}
`],
    careless: [
      [0, "JSON.stringify(from) === JSON.stringify(to)", "from === to"],
      [0, "...Object.keys(before), ...Object.keys(after)", "...Object.keys(after)"],
      [0, "includes(name)", "includes(field)"],
    ],
  },
  "ishnavis-roles": {
    files: [`
function can(rules, role, action) {
  const all = new Set([role]);
  for (const name of all) for (const other of rules[name]?.from ?? []) all.add(other);
  const has = (list) => [...all].some((name) => rules[name]?.[list]?.includes(action));
  return !has("never") && has("may");
}
`],
    careless: [
      [0, "  const all = new Set([role]);\n  for (const name of all) for (const other of rules[name]?.from ?? []) all.add(other);", "  const all = [role];\n  const enter = (name) => (rules[name]?.from ?? []).forEach((other) => { all.push(other); enter(other); });\n  enter(role);"],
      [0, "rules[name]?.[list]", "rules[name][list]"],
      [0, "!has(\"never\")", "!rules[role]?.never?.includes(action)"],
    ],
  },
  "tangachi-split": {
    files: [`
function split(amount, shares) {
  const all = shares.reduce((sum, share) => sum + share, 0);
  const parts = shares.map((share) => Number((BigInt(amount) * BigInt(share)) / BigInt(all)));
  let left = amount - parts.reduce((sum, part) => sum + part, 0);
  return parts.map((part, i) => (shares[i] > 0 && left-- > 0 ? part + 1 : part));
}
`],
    careless: [[0, "shares[i] > 0 && left-- > 0", "left-- > 0"], [0, "Number((BigInt(amount) * BigInt(share)) / BigInt(all))", "Math.floor((amount * share) / all)"]],
  },
  "tangachi-statement": {
    files: [`
function statement(opening, lines) {
  let balance = opening;
  let lowest = opening;
  const sorted = [...lines].sort((a, b) => a.at.localeCompare(b.at) || a.id - b.id);
  const result = sorted.map((line) => {
    balance += line.amount;
    lowest = Math.min(lowest, balance);
    return { ...line, balance };
  });
  return { lines: result, closing: balance, lowest };
}
`],
    careless: [
      [0, "let lowest = opening;", "let lowest = Infinity;"],
      [0, " || a.id - b.id", ""],
      [0, "return { ...line, balance };", "line.balance = balance;\n    return line;"],
    ],
  },
  "tangachi-limits": {
    files: [`
const MINUTE = 60000;
const dayOf = (at) => new Date(Date.parse(at) + 300 * MINUTE).toISOString().slice(0, 10);
function mayPay(history, payment) {
  const done = history.filter((p) => p.ok);
  const now = Date.parse(payment.at);
  const recent = done.filter((p) => Date.parse(p.at) <= now && Date.parse(p.at) > now - 10 * MINUTE);
  if (recent.length >= 5) return { ok: false, reason: "often" };
  const spent = done.filter((p) => dayOf(p.at) === dayOf(payment.at)).reduce((sum, p) => sum + p.amount, 0);
  return spent + payment.amount > 10000000 ? { ok: false, reason: "amount" } : { ok: true };
}
`],
    careless: [[0, "history.filter((p) => p.ok)", "history"], [0, " + 300 * MINUTE", ""], [0, "Date.parse(p.at) <= now && ", ""]],
  },
  "tangachi-retry": {
    files: [`
let count = 0;
async function pay(send, payment, wait) {
  const key = "pay-" + ++count + "-" + Math.random();
  const pauses = [1000, 2000];
  for (let i = 0; ; i++) {
    try {
      return await send(payment, key);
    } catch (error) {
      const refused = error.status >= 400 && error.status < 500;
      if (refused || i === pauses.length) throw error;
      await wait(pauses[i]);
    }
  }
}
`],
    careless: [
      [0, '"pay-" + ++count + "-" + Math.random()', '"pay-" + JSON.stringify(payment)'],
      [0, "      if (refused || i === pauses.length) throw error;\n      await wait(pauses[i]);", "      if (refused) throw error;\n      await wait(pauses[i] ?? 4000);\n      if (i === pauses.length) throw error;"],
    ],
  },
  "tangachi-reconcile": {
    files: [`
function reconcile(ours, bank) {
  const open = new Map(ours.map((p) => [p.number, p.amount]));
  const extra = [];
  const different = [];
  for (const { number, amount } of bank) {
    if (!open.has(number)) extra.push(number);
    else if (open.get(number) !== amount) different.push({ number, ours: open.get(number), bank: amount });
    open.delete(number);
  }
  return { missing: [...open.keys()].sort(), extra: extra.sort(), different: different.sort((a, b) => (a.number < b.number ? -1 : 1)) };
}
`],
    careless: [
      [0, "    if (!open.has(number)) extra.push(number);", "    if (!ours.some((p) => p.number === number)) extra.push(number);\n    else if (!open.has(number)) continue;"],
      [0, "different.sort((a, b) => (a.number < b.number ? -1 : 1))", "different"],
      [0, "for (const { number, amount } of bank) {", "for (const { number, amount } of bank) {\n    if (!amount) continue;"],
    ],
  },
  "tangachi-transfer": {
    files: [`
function transfer(accounts, ledger, { key, from, to, amount }) {
  if (ledger.some((line) => line.key === key)) return { ok: true };
  const no = (reason) => ({ ok: false, reason });
  if (from === to || !Object.hasOwn(accounts, from) || !Object.hasOwn(accounts, to)) return no("account");
  if (!Number.isInteger(amount) || amount <= 0) return no("amount");
  if (accounts[from] < amount) return no("funds");
  accounts[from] -= amount;
  accounts[to] += amount;
  ledger.push({ key, account: from, amount: -amount }, { key, account: to, amount });
  return { ok: true };
}
`],
    careless: [[0, "from === to || ", ""], [0, "!Number.isInteger(amount) || amount <= 0", "!amount"], [0, "!Object.hasOwn(accounts, to)", "!accounts[to]"]],
  },
};
