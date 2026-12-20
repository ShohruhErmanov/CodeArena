import { REACT_CSS, reactPage, run, source, steps, type SeedChallenge } from "./types.js";

const PRODUCTS = [
  { id: 1, title: "Wireless headphones", category: "audio", price: 120, rating: 4.6 },
  { id: 2, title: "Smart watch", category: "wearables", price: 240, rating: 4.1 },
  { id: 3, title: "Mini speaker", category: "audio", price: 60, rating: 4.8 },
  { id: 4, title: "Fitness band", category: "wearables", price: 45, rating: 3.9 },
  { id: 5, title: "Action camera", category: "cameras", price: 310, rating: 4.4 },
];

const NEWS = [
  { id: 1, title: "Chess final today", category: "sport", summary: "The final starts at 15:00." },
  { id: 2, title: "React workshop", category: "it", summary: "Bring your laptop." },
  { id: 3, title: "Football cup", category: "sport", summary: "Eight teams take part." },
  { id: 4, title: "New computer room", category: "it", summary: "Thirty new computers." },
];

const article = (id: number, text: string) => ({ ...NEWS[id - 1]!, text });
const ARTICLES = {
  "/api/news/1": article(1, "Sixteen players began the tournament. Two remain."),
  "/api/news/2": article(2, "We will build a small app together."),
  "/api/news/3": article(3, "The first match is on Monday."),
  "/api/news/4": article(4, "The room opens after the holidays."),
};

/** Adds a transaction through the form of the expense tracker. */
const ADD = `const add = async (type, amount, note) => { await t.choose("[name=type]", type); await t.type("[name=amount]", amount); await t.type("[name=note]", note); return t.submit("form"); };`;
const at = (path: string) => `history.replaceState(null, "", "${path}");`;

/** React projects: admin dashboard, expense tracker, product catalog and news platform (lessons 58–61). */
export const REACT_DASHBOARD_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 58: Admin Dashboard ───
  {
    code: "react-admin-sidebar",
    lesson: 58,
    title: "Dashboard: sidebar and top bar",
    description: "Build the frame of an admin panel with a menu that also works on a phone.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Share the active page between the sidebar and the content, and open a menu accessibly.",
    instructions: `The frame has three parts: Sidebar, Topbar and the content. The active page lives in their parent.
- Sidebar is a nav with one button for every page in the PAGES array. The active button has aria-current="page"; the others do not have this attribute.
- Clicking a button opens the page: its name is shown in the h1 of the content. Dashboard is open at the start.
- Topbar has a button Menu for phones. It opens and closes the sidebar: the nav gets or loses the class open, and the button has aria-expanded true or false. The sidebar is closed at the start.
- Choosing a page closes the sidebar.
- The key Escape, pressed anywhere on the page, closes the sidebar too. Listen on document in an effect, and remove the listener in its cleanup.`,
    starterHtml: reactPage("Admin"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

const PAGES = ["Dashboard", "Students", "Courses", "Payments"];

function Sidebar() {
  return <nav></nav>;
}

function Topbar() {
  return (
    <header>
      <button>Menu</button>
    </header>
  );
}

export default function App() {
  return (
    <>
      <Topbar />
      <Sidebar />
      <main>
        <h1>Dashboard</h1>
      </main>
    </>
  );
}
`,
    checks: [
      run({ id: "pages", label: "The sidebar lists all pages and opens them", hint: "PAGES.map((page) => <button key={page} onClick={() => onSelect(page)}>{page}</button>)" }, steps('const a = [t.texts("nav button"), t.text("h1")]; await t.press("Courses", "nav button"); return [a, t.text("h1")];', [[["Dashboard", "Students", "Courses", "Payments"], "Dashboard"], "Courses"])),
      run({ id: "current", label: "Only the active page has aria-current", hint: 'aria-current={page === active ? "page" : undefined}' }, steps('const a = t.attrs("nav button", "aria-current"); await t.press("Payments", "nav button"); return [a, t.attrs("nav button", "aria-current")];', [["page", null, null, null], [null, null, null, "page"]])),
      run({ id: "menu", label: "Menu opens and closes the sidebar", hint: 'className={open ? "open" : ""} on the nav and aria-expanded={open} on the button.' }, steps('const read = () => [t.has("nav", "open"), t.attr("header button", "aria-expanded")]; const a = read(); await t.press("Menu"); const b = read(); await t.press("Menu"); return [a, b, read()];', [[false, "false"], [true, "true"], [false, "false"]])),
      run({ id: "closes", label: "Choosing a page and Escape close the sidebar", hint: 'document.addEventListener("keydown", …) in an effect, and setOpen(false) when a page is chosen.' }, steps('await t.press("Menu"); await t.press("Students", "nav button"); const a = t.has("nav", "open"); await t.press("Menu"); const b = t.has("nav", "open"); await t.key(document.body, "a"); const c = t.has("nav", "open"); await t.key(document.body, "Escape"); return [a, b, c, t.has("nav", "open")];', [false, true, true, false])),
      run({ id: "cleanup", label: "The keyboard listener is removed with the app", hint: "return () => document.removeEventListener(\"keydown\", handler);" }, steps('const added = window.listeners; await t.unmount(); return [added > 0, window.listeners];', [true, 0], 'window.listeners = 0; for (const target of [document, window]) { const add = target.addEventListener.bind(target); const remove = target.removeEventListener.bind(target); target.addEventListener = (type, ...rest) => { if (/^key/.test(type) && typeof rest[1] !== "boolean") window.listeners++; return add(type, ...rest); }; target.removeEventListener = (type, ...rest) => { if (/^key/.test(type) && typeof rest[1] !== "boolean") window.listeners--; return remove(type, ...rest); }; }')),
    ],
    estimatedMinutes: 35,
    prerequisites: ["react-ai-code-review"],
  },
  {
    code: "react-data-table",
    lesson: 58,
    title: "Dashboard: one table for everything",
    description: "Write a DataTable that can show students, courses or payments.",
    difficulty: "ADVANCED",
    learningObjective: "Design a component that is configured by data: columns, rows and optional render functions.",
    instructions: `A dashboard has many tables. DataTable takes columns, rows and emptyText.
- A column is { key, label, render }. The header shows the labels in th elements. A cell shows row[key], or the result of render(row) when the column has a render function.
- Every row has an id. Use it as the key.
- Without rows, show p.empty with emptyText instead of the table.
- Every th holds a button with the label. A click sorts the rows by that column from small to large, the next click from large to small. Another column starts from small to large again.
- The sorted th has aria-sort="ascending" or "descending", the others have none.
- Numbers are compared as numbers and texts with localeCompare. Do not change the rows prop.`,
    starterHtml: reactPage("Data table"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const students = [
  { id: 1, name: "Malika", course: "Frontend", score: 92 },
  { id: 2, name: "Ali", course: "Backend", score: 100 },
  { id: 3, name: "Timur", course: "Design", score: 9 },
];

const columns = [
  { key: "name", label: "Name" },
  { key: "course", label: "Course" },
  { key: "score", label: "Score", render: (row) => <strong>{row.score}%</strong> },
];

function DataTable({ columns, rows, emptyText }) {
  return <table></table>;
}

export default function App() {
  return <DataTable columns={columns} rows={students} emptyText="No students" />;
}
`,
    checks: [
      run({ id: "cells", label: "The table shows any columns and rows, with render where it is given", hint: "In each row map over columns: <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>." }, steps('const a = [t.texts("th"), t.texts("tbody tr:nth-child(1) td"), t.count("td strong")]; await t.render("DataTable", { columns: [{ key: "city", label: "City" }], rows: [{ id: 5, city: "Samarkand" }, { id: 6, city: "Bukhara" }], emptyText: "-" }); return [a, t.texts("th"), t.texts("td"), t.warnings().length];', [[["Name", "Course", "Score"], ["Malika", "Frontend", "92%"], 3], ["City"], ["Samarkand", "Bukhara"], 0])),
      run({ id: "empty", label: "Without rows there is a message and no table", hint: "if (rows.length === 0) return <p className=\"empty\">{emptyText}</p>; after the hooks." }, steps('await t.render("DataTable", { columns: [{ key: "a", label: "A" }], rows: [], emptyText: "No payments" }); return [t.text(".empty"), t.count("table")];', ["No payments", 0])),
      run({ id: "sort", label: "A click on a header sorts, and the next click turns the order around", hint: "Keep { key, direction } in state and sort a copy of rows." }, steps('const names = () => t.texts("tbody tr td:nth-child(1)"); const a = names(); await t.press("Name", "th button"); const b = names(); await t.press("Name", "th button"); const c = names(); await t.press("Course", "th button"); return [a, b, c, names()];', [["Malika", "Ali", "Timur"], ["Ali", "Malika", "Timur"], ["Timur", "Malika", "Ali"], ["Ali", "Timur", "Malika"]])),
      run({ id: "numbers", label: "Numbers are sorted as numbers", hint: 'typeof a === "number" ? a - b : String(a).localeCompare(String(b))' }, steps('await t.press("Score", "th button"); return t.texts("tbody tr td:nth-child(3)");', ["9%", "92%", "100%"])),
      run({ id: "aria", label: "aria-sort tells which column is sorted and how", hint: "aria-sort={sort.key === column.key ? sort.direction : undefined}" }, steps('const read = () => t.attrs("th", "aria-sort"); const a = read(); await t.press("Course", "th button"); const b = read(); await t.press("Course", "th button"); return [a, b, read()];', [[null, null, null], [null, "ascending", null], [null, "descending", null]])),
      run({ id: "pure", label: "The rows prop keeps its order", hint: "[...rows].sort(…)" }, steps('const rows = [{ id: 1, n: 3 }, { id: 2, n: 1 }]; await t.render("DataTable", { columns: [{ key: "n", label: "N" }], rows, emptyText: "" }); await t.press("N", "th button"); return [t.texts("td"), rows.map((row) => row.n)];', [["1", "3"], [3, 1]])),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-admin-sidebar"],
  },
  {
    code: "react-admin-students",
    lesson: 58,
    title: "Dashboard: students page",
    description: "Statistics, search, two filters and pages of results on one screen.",
    difficulty: "ADVANCED",
    learningObjective: "Combine several filters with pagination and keep them consistent.",
    instructions: `The page works with the given students. PER_PAGE is 3.
- StatCard takes label and value and returns an article.stat with the label in an h3 and the value in a p. The page shows three of them: Students (all), Active (status active) and Average score (a whole number, over all students).
- input type="search" filters by name, ignoring case. select name="course" offers All and the courses. select name="status" offers All, active and paused. All filters work together.
- The results are tbody rows with the name in the first cell, 3 per page.
- p.page shows, for example, Page 1 of 3. The buttons Previous and Next change the page and are disabled at the ends.
- Changing any filter goes back to page 1. Otherwise a short result could be hidden on a page that does not exist.
- Without results show p.empty with No students and Page 1 of 1.`,
    starterHtml: reactPage("Students"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const PER_PAGE = 3;
const students = [
  { id: 1, name: "Ali", course: "Frontend", status: "active", score: 80 },
  { id: 2, name: "Malika", course: "Backend", status: "active", score: 95 },
  { id: 3, name: "Timur", course: "Frontend", status: "paused", score: 60 },
  { id: 4, name: "Lola", course: "Design", status: "active", score: 88 },
  { id: 5, name: "Bek", course: "Backend", status: "paused", score: 71 },
  { id: 6, name: "Alina", course: "Frontend", status: "active", score: 90 },
  { id: 7, name: "Sardor", course: "Design", status: "active", score: 77 },
];

function StatCard({ label, value }) {
  return <article className="stat"></article>;
}

export default function App() {
  return (
    <main>
      <h1>Students</h1>
      <table>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>{student.name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
`,
    checks: [
      run({ id: "stats", label: "Three cards show the statistics of all students", hint: "Calculate them from students, not from the filtered list: Math.round(sum / students.length)." }, steps('const a = [t.texts(".stat h3"), t.texts(".stat p")]; await t.type("input[type=search]", "Ali"); return [a, t.texts(".stat p")];', [[["Students", "Active", "Average score"], ["7", "5", "80"]], ["7", "5", "80"]])),
      run({ id: "pages", label: "The results are split into pages of three", hint: "filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)" }, steps('const read = () => [t.texts("tbody td:first-child"), t.text(".page"), t.disabled(t.byText("Previous")), t.disabled(t.byText("Next"))]; const a = read(); await t.press("Next"); const b = read(); await t.press("Next"); return [a, b, read()];', [[["Ali", "Malika", "Timur"], "Page 1 of 3", true, false], [["Lola", "Bek", "Alina"], "Page 2 of 3", false, false], [["Sardor"], "Page 3 of 3", false, true]])),
      run({ id: "filters", label: "Search, course and status work together", hint: "Join the three conditions with &&." }, steps('await t.type("input[type=search]", "AL"); const a = t.texts("tbody td:first-child"); await t.choose("[name=course]", "Frontend"); const b = t.texts("tbody td:first-child"); await t.type("input[type=search]", ""); await t.choose("[name=status]", "paused"); return [a, b, t.texts("tbody td:first-child")];', [["Ali", "Malika", "Alina"], ["Ali", "Alina"], ["Timur"]])),
      run({ id: "first-page", label: "A changed filter returns to page 1", hint: "Call setPage(1) in every filter handler." }, steps('await t.press("Next"); await t.press("Next"); await t.choose("[name=course]", "Backend"); const a = [t.texts("tbody td:first-child"), t.text(".page")]; await t.choose("[name=course]", "All"); await t.press("Next"); await t.type("input[type=search]", "a"); return [a, t.text(".page")];', [[["Malika", "Bek"], "Page 1 of 1"], "Page 1 of 2"])),
      run({ id: "empty", label: "Without results the page stays in order", hint: "Math.max(1, Math.ceil(filtered.length / PER_PAGE))" }, steps('await t.type("input[type=search]", "zzz"); return [t.text(".empty"), t.text(".page"), t.disabled(t.byText("Next")), t.count("tbody td")];', ["No students", "Page 1 of 1", true, 0])),
    ],
    estimatedMinutes: 50,
    prerequisites: ["react-data-table"],
  },
  // ─── Lesson 59: Expense Tracker ───
  {
    code: "react-expense-balance",
    lesson: 59,
    title: "Expense tracker: the balance",
    description: "Show transactions and calculate income, expenses and balance from them.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Choose a data model and derive totals from it instead of storing them.",
    instructions: `A transaction is { id, type, amount, category, note }. The type is income or expense, and the amount is always a positive number.
- Write totals(transactions). It returns { income, expense, balance }, where balance is income minus expense. For an empty list all three are 0.
- Summary takes transactions and shows the three numbers in .income, .expense and .balance. When the balance is below zero, .balance has the class negative too.
- TransactionList shows every transaction as li.transaction with the note in span.note and the amount in span.amount: +500000 for income, -75000 for an expense.
- Without transactions TransactionList shows p.empty with No transactions yet.
- App shows both with the given data.`,
    starterHtml: reactPage("Expense tracker"),
    starterCss: `${REACT_CSS}.negative { color: #b91c1c; }\n`,
    starterJs: `const transactions = [
  { id: 1, type: "income", amount: 500000, category: "salary", note: "Scholarship" },
  { id: 2, type: "expense", amount: 75000, category: "food", note: "Lunch" },
  { id: 3, type: "expense", amount: 20000, category: "transport", note: "Metro" },
];

export function totals(transactions) {
  return { income: 0, expense: 0, balance: 0 };
}

function Summary({ transactions }) {
  return <section className="summary"></section>;
}

function TransactionList({ transactions }) {
  return <ul></ul>;
}

export default function App() {
  return (
    <main>
      <Summary transactions={transactions} />
      <TransactionList transactions={transactions} />
    </main>
  );
}
`,
    checks: [
      run({ id: "totals", label: "totals adds up income and expenses", hint: "Filter by type and add the amounts with reduce, starting from 0." }, steps('const totals = t.use("totals"); return [totals([{ id: 1, type: "income", amount: 100 }, { id: 2, type: "expense", amount: 30 }, { id: 3, type: "income", amount: 50 }]), totals([]), totals([{ id: 1, type: "expense", amount: 5 }])];', [{ income: 150, expense: 30, balance: 120 }, { income: 0, expense: 0, balance: 0 }, { income: 0, expense: 5, balance: -5 }])),
      run({ id: "summary", label: "The summary shows the three numbers", hint: "const { income, expense, balance } = totals(transactions);" }, steps('return [".income", ".expense", ".balance"].map((selector) => Number(t.text(selector).replace(/[^\\d-]/g, "")));', [500000, 95000, 405000])),
      run({ id: "negative", label: "A balance below zero is marked", hint: 'className={balance < 0 ? "balance negative" : "balance"}' }, steps('await t.render("Summary", { transactions: [{ id: 1, type: "expense", amount: 10 }] }); const a = t.has(".balance", "negative"); await t.render("Summary", { transactions: [] }); return [a, t.has(".balance", "negative")];', [true, false])),
      run({ id: "list", label: "The list shows notes and signed amounts", hint: 'Put a "+" before income and a "-" before an expense.' }, steps('return [t.texts(".transaction .note"), t.texts(".transaction .amount")];', [["Scholarship", "Lunch", "Metro"], ["+500000", "-75000", "-20000"]])),
      run({ id: "empty", label: "An empty list has a message", hint: "Check transactions.length in TransactionList." }, steps('await t.render("TransactionList", { transactions: [] }); return t.text(".empty");', "No transactions yet")),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-admin-students"],
  },
  {
    code: "react-expense-form",
    lesson: 59,
    title: "Expense tracker: add transactions",
    description: "Add income and expenses with a form that refuses wrong data.",
    difficulty: "ADVANCED",
    learningObjective: "Convert form text to numbers safely and validate before changing state.",
    instructions: `The value of a field is always text: "50" + "20" is "5020". Convert the amount with Number before it enters the state.
- The form has select name="type" (expense first, then income), input name="amount", input name="note" and a button Add. The fields are controlled.
- A new transaction goes to the top of the list: li.transaction with span.note and span.amount as before (+100 or -100).
- p.balance shows the balance as a number, for example Balance: 350. It starts at Balance: 0.
- The amount must be a number above 0, and the note must not be empty (spaces do not count). Otherwise nothing is added, and a p.error appears for each wrong field: first for the amount, then for the note.
- An expense that is bigger than the balance is refused with one p.error: Not enough money.
- After adding, the amount and the note are empty again, and there are no errors.`,
    starterHtml: reactPage("Expense tracker"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

export default function App() {
  const [transactions, setTransactions] = useState([]);

  return (
    <main>
      <p className="balance">Balance: 0</p>
      <form>
        <select name="type">
          <option>expense</option>
          <option>income</option>
        </select>
        <input name="amount" placeholder="Amount" />
        <input name="note" placeholder="Note" />
        <button>Add</button>
      </form>
    </main>
  );
}
`,
    checks: [
      run({ id: "add", label: "Income and expenses change the balance as numbers", hint: "const value = Number(amount); and add { id, type, amount: value, note: note.trim() } at the start of the array." }, steps(`${ADD} await add("income", "500", "Gift"); await add("income", "20", "Prize"); await add("expense", "170", " Book "); return [t.text(".balance"), t.texts(".note"), t.texts(".amount")];`, ["Balance: 350", ["Book", "Prize", "Gift"], ["-170", "+20", "+500"]])),
      run({ id: "validation", label: "A wrong amount and an empty note are refused", hint: "Number.isFinite(value) && value > 0, and note.trim() !== \"\"." }, steps(`${ADD} await add("income", "100", "Start"); const seen = []; for (const [amount, note] of [["0", "x"], ["-5", "x"], ["abc", "x"], ["", "x"], ["10", "  "], ["", ""]]) { await add("income", amount, note); seen.push(t.count(".error")); } return [seen, t.count(".transaction"), t.text(".balance")];`, [[1, 1, 1, 1, 1, 2], 1, "Balance: 100"])),
      run({ id: "limit", label: "An expense bigger than the balance is refused", hint: "Compare the value with the balance before adding an expense." }, steps(`${ADD} await add("income", "100", "Start"); await add("expense", "101", "Phone"); const a = [t.texts(".error"), t.count(".transaction")]; await add("expense", "100", "Phone"); return [a, t.text(".balance"), t.count(".error")];`, [[["Not enough money"], 1], "Balance: 0", 0])),
      run({ id: "clear", label: "The fields are emptied after adding, but kept after a mistake", hint: "Clear the amount and the note only when the transaction is added." }, steps(`${ADD} await add("income", "abc", "Salary"); const a = [t.value("[name=amount]"), t.value("[name=note]")]; await t.type("[name=amount]", "10"); const prevented = await t.submit("form"); return [a, prevented, t.value("[name=amount]"), t.value("[name=note]"), t.value("[name=type]")];`, [["abc", "Salary"], true, "", "", "income"])),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-expense-balance"],
  },
  {
    code: "react-expense-manager",
    lesson: 59,
    title: "Expense tracker: edit, categories, storage",
    description: "Finish the tracker: one form for adding and editing, category statistics and saved data.",
    difficulty: "ADVANCED",
    learningObjective: "Reuse one form for two jobs and keep edits, statistics and storage in agreement.",
    instructions: `This part works with expenses only: { id, amount, category, note }. CATEGORIES is given.
- The form has input name="amount", select name="category" and input name="note". Its button says Add, or Save while an expense is being edited.
- li.expense shows the note, the amount and the buttons Edit and Delete. Edit fills the form with the expense. Saving changes it in its place in the list: no second line and the same id.
- Deleting the expense that is being edited ends the editing: the form is empty and says Add again.
- li.category shows the statistics of every category that has expenses: its name, the sum and its share, for example food: 75 (75%). The biggest sum comes first. Round the share.
- select name="filter" offers All and the categories and filters the list, not the statistics.
- The amount must be above 0, otherwise nothing is saved.
- The expenses are kept in localStorage under the key expenses.`,
    starterHtml: reactPage("Expense tracker"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

const CATEGORIES = ["food", "transport", "study"];
const EMPTY = { amount: "", category: "food", note: "" };

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);

  return (
    <main>
      <form>
        <input name="amount" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
        <button>Add</button>
      </form>
      <ul></ul>
    </main>
  );
}
`,
    checks: ((): SeedChallenge["checks"] => {
      const saved = `localStorage.setItem("expenses", JSON.stringify([{ id: 1, amount: 60, category: "food", note: "Lunch" }, { id: 2, amount: 25, category: "transport", note: "Taxi" }, { id: 3, amount: 15, category: "food", note: "Tea" }]));`;
      const fill = `const fill = async (amount, category, note) => { await t.type("[name=amount]", amount); await t.choose("[name=category]", category); await t.type("[name=note]", note); await t.submit("form"); };`;
      return [
        run({ id: "storage", label: "Expenses are saved and come back after a refresh", hint: "Read localStorage in the first value of useState, and write it in an effect with [expenses]." }, steps(`${fill} await fill("40", "study", "Book"); await fill("0", "study", "Nothing"); return (t.stored("expenses") ?? []).map(({ amount, category, note }) => [amount, category, note]);`, [[40, "study", "Book"]]), steps('return [t.count(".expense"), t.text(".expense").includes("Lunch")];', [3, true], saved)),
        run({ id: "edit", label: "Edit fills the form and Save changes the same expense", hint: "Set the form and editingId. On submit, map over the expenses when editingId is not null." }, steps(`${fill} await t.press("Edit", ".expense:nth-child(2) button"); const form = [t.value("[name=amount]"), t.value("[name=category]"), t.value("[name=note]"), t.text("form button")]; await fill("30", "study", "Bus card"); return [form, t.count(".expense"), t.text(".expense:nth-child(2)").includes("Bus card"), t.text("form button"), t.stored("expenses")[1]];`, [["25", "transport", "Taxi", "Save"], 3, true, "Add", { id: 2, amount: 30, category: "study", note: "Bus card" }], saved)),
        run({ id: "delete", label: "Delete removes the expense and ends its editing", hint: "When the deleted id equals editingId, reset the form and editingId." }, steps('await t.press("Edit"); await t.press("Delete"); return [t.count(".expense"), t.text("form button"), t.value("[name=amount]"), t.value("[name=note]")];', [2, "Add", "", ""], saved)),
        run({ id: "statistics", label: "The categories are summed, sorted and shown with their share", hint: "Group with reduce, sort by the sum, and use Math.round((sum / total) * 100)." }, steps('const a = t.texts(".category"); await t.press("Delete"); return [a, t.texts(".category")];', [["food: 75 (75%)", "transport: 25 (25%)"], ["transport: 25 (63%)", "food: 15 (38%)"]], saved)),
        run({ id: "filter", label: "The filter changes the list but not the statistics", hint: "Filter only when you render the list." }, steps('await t.choose("[name=filter]", "transport"); const a = [t.count(".expense"), t.text(".expense").includes("Taxi"), t.count(".category")]; await t.choose("[name=filter]", "All"); return [a, t.count(".expense")];', [[1, true, 2], 3], saved)),
      ];
    })(),
    estimatedMinutes: 60,
    prerequisites: ["react-expense-form"],
  },
  // ─── Lesson 60: Product Catalog ───
  {
    code: "react-catalog-load",
    lesson: 60,
    title: "Catalog: products from an API",
    description: "Load products with a skeleton, an error screen and a retry button.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Show every state of a request in a way that tells the user what is going on.",
    instructions: `/api/products answers with an array of { id, title, category, price, rating }.
- While loading, show three div.skeleton placeholders. They hold the place of the cards, so the page does not jump.
- ProductCard takes product and returns an article.product: the title in an h3, the price in p.price as $120, and the category in span.badge.
- An error (a bad status or no network) shows role="alert" with Could not load products and a button Try again, which loads the products again.
- An empty answer is not an error: show p.empty with The catalog is empty.
- Only one of these is on the page at a time.`,
    starterHtml: reactPage("Catalog", { "/api/products": PRODUCTS }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

function ProductCard({ product }) {
  return <article className="product"></article>;
}

export default function App() {
  const [products, setProducts] = useState([]);

  return (
    <main>
      <h1>Catalog</h1>
    </main>
  );
}
`,
    checks: [
      run({ id: "skeleton", label: "Three placeholders are shown until the products come", hint: '{status === "loading" && [1, 2, 3].map((n) => <div className="skeleton" key={n} />)}' }, steps('const a = [t.count(".skeleton"), t.count(".product"), t.count("[role=alert]")]; await t.tick(1000); return [a, t.count(".skeleton"), t.count(".product")];', [[3, 0, 0], 0, 5])),
      run({ id: "card", label: "ProductCard shows the title, the price and the category", hint: "<p className=\"price\">${product.price}</p>: the dollar sign is plain text in JSX." }, steps('await t.render("ProductCard", { product: { id: 9, title: "Lamp", category: "home", price: 15, rating: 4 } }); return [t.text(".product h3"), t.text(".product .price"), t.text(".product .badge")];', ["Lamp", "$15", "home"])),
      run(
        { id: "error", label: "Errors are explained, and the skeleton is gone", hint: "Check response.ok and catch network errors." },
        steps('await t.tick(1000); return [t.text("[role=alert]"), t.count(".skeleton"), t.count(".empty"), t.texts("button")];', ["Could not load products", 0, 0, ["Try again"]], 'apiRoutes["/api/products"] = { $status: 404 };'),
        steps('await t.tick(1000); return t.text("[role=alert]");', "Could not load products", 'apiRoutes["/api/products"] = { $offline: true };'),
      ),
      run({ id: "retry", label: "Try again loads the products", hint: "Set the status to loading again and repeat the request." }, steps('await t.tick(1000); apiRoutes["/api/products"] = [{ id: 1, title: "Lamp", category: "home", price: 15, rating: 4 }]; await t.press("Try again"); const a = [t.count(".skeleton"), t.count("[role=alert]")]; await t.tick(1000); return [a, t.texts(".product h3"), t.requests().length];', [[3, 0], ["Lamp"], 2], 'apiRoutes["/api/products"] = { $status: 500 };')),
      run({ id: "empty", label: "An empty catalog has its own message", hint: "Check products.length only after a successful answer." }, steps('const a = t.count(".empty"); await t.tick(1000); return [a, t.text(".empty"), t.count("[role=alert]")];', [0, "The catalog is empty", 0], 'apiRoutes["/api/products"] = [];')),
    ],
    estimatedMinutes: 35,
    prerequisites: ["react-expense-manager"],
  },
  {
    code: "react-catalog-filters",
    lesson: 60,
    title: "Catalog: search, category, sort",
    description: "Let visitors narrow down and order the products, and start over with one click.",
    difficulty: "ADVANCED",
    learningObjective: "Build a filter bar around one state object and a pure function that applies it.",
    instructions: `Write the logic as a pure function and the page around it. The products come from /api/products.
- applyFilters(products, { query, category, sort }) returns a new array. query searches in the title, ignoring case and outer spaces. category is all or a category. sort is none (the original order), cheap (lowest price first), expensive (highest price first) or rating (highest rating first). It never changes products.
- The page has input type="search", select name="category" (all and the categories of the loaded products) and select name="sort" with the four values.
- Every visible product is an article.product with its title in an h3.
- p.count shows 5 products, or 1 product for one.
- Without matches show p.empty with No products match and a button Clear filters, which restores all three fields.
- Before the products come, show p.loading and no count.`,
    starterHtml: reactPage("Catalog", { "/api/products": PRODUCTS }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

const NO_FILTERS = { query: "", category: "all", sort: "none" };

export function applyFilters(products, filters) {
  return products;
}

export default function App() {
  const [products, setProducts] = useState(null); // null = not loaded yet
  const [filters, setFilters] = useState(NO_FILTERS);

  return <p className="loading">Loading…</p>;
}
`,
    checks: [
      run({ id: "function", label: "applyFilters searches, filters and sorts", hint: "Chain filter for the query and the category, then sort the new array by the chosen order." }, steps(`const f = t.use("applyFilters"); const list = ${JSON.stringify(PRODUCTS)}; const ids = (change) => f(list, { query: "", category: "all", sort: "none", ...change }).map((p) => p.id); return [ids({}), ids({ query: " SMART " }), ids({ category: "audio" }), ids({ sort: "cheap" }), ids({ sort: "expensive" }), ids({ sort: "rating" }), ids({ category: "wearables", sort: "cheap", query: "a" })];`, [[1, 2, 3, 4, 5], [2], [1, 3], [4, 3, 1, 2, 5], [5, 2, 1, 3, 4], [3, 1, 5, 2, 4], [4, 2]])),
      run({ id: "pure", label: "applyFilters leaves the given array alone", hint: "filter already makes a new array; without it use [...products]." }, steps(`const f = t.use("applyFilters"); const list = Object.freeze([{ id: 1, title: "B", category: "x", price: 2, rating: 1 }, { id: 2, title: "A", category: "x", price: 1, rating: 2 }]); const result = f(list, { query: "", category: "all", sort: "cheap" }); return [result.map((p) => p.id), list.map((p) => p.id)];`, [[2, 1], [1, 2]])),
      run({ id: "page", label: "The three controls change the list and the count", hint: "const visible = applyFilters(products, filters);" }, steps('const before = [t.count(".loading"), t.count(".count")]; await t.tick(1000); const a = t.text(".count"); await t.choose("[name=category]", "audio"); await t.choose("[name=sort]", "cheap"); const b = [t.texts(".product h3"), t.text(".count")]; await t.type("input[type=search]", "mini"); return [before, a, b, t.text(".count")];', [[1, 0], "5 products", [["Mini speaker", "Wireless headphones"], "2 products"], "1 product"])),
      run({ id: "categories", label: "The categories come from the data", hint: '["all", ...new Set(products.map((p) => p.category))]' }, steps('await t.tick(1000); return t.texts("[name=category] option");', ["all", "garden"], 'apiRoutes["/api/products"] = [{ id: 1, title: "Rake", category: "garden", price: 5, rating: 4 }, { id: 2, title: "Hose", category: "garden", price: 9, rating: 4 }];')),
      run({ id: "clear", label: "Clear filters restores the page", hint: "setFilters(NO_FILTERS)" }, steps('await t.tick(1000); await t.choose("[name=sort]", "rating"); await t.choose("[name=category]", "cameras"); await t.type("input[type=search]", "xyz"); const a = t.text(".empty"); await t.press("Clear filters"); return [a, t.text(".count"), t.value("input[type=search]"), t.value("[name=category]"), t.value("[name=sort]")];', ["No products match", "5 products", "", "all", "none"])),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-catalog-load"],
  },
  {
    code: "react-catalog-favorites",
    lesson: 60,
    title: "Catalog: details and favorites",
    description: "Open a product at its own address and keep favorites on every page.",
    difficulty: "ADVANCED",
    learningObjective: "Share loaded data and favorites between routes and keep favorites after a refresh.",
    instructions: `Load the products once in App and share them with the pages. Wrap the app in BrowserRouter.
- / lists every product as article.product with a Link to /products/{id} and a favorite button.
- /products/:id shows the title in an h1, the price as $120, the rating in p.rating and the favorite button. An unknown id shows an h1 Product not found.
- /favorites lists only the favorites, with the same cards, or p.empty with No favorites yet.
- The favorite button has the class favorite, the text ♡ or ♥, and aria-pressed false or true. One component is enough for all pages.
- nav is on every page: the links Catalog and Favorites. span.favorites-count in it shows the number of favorites.
- Keep the ids of the favorites in localStorage under the key favorites.
- While the products load, show p.loading, so that an existing product is never called not found.`,
    starterHtml: reactPage("Catalog", { "/api/products": PRODUCTS }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router";

export default function App() {
  const [products, setProducts] = useState(null);

  return (
    <BrowserRouter>
      <nav>
        <Link to="/">Catalog</Link>
      </nav>
      <p className="loading">Loading…</p>
    </BrowserRouter>
  );
}
`,
    checks: [
      run({ id: "detail", label: "A product opens from the list and directly by its address", hint: "products.find((product) => product.id === Number(id))" }, steps('const loading = [t.count(".loading"), t.count("h1")]; await t.tick(1000); const a = [t.text("h1"), t.text(".rating").includes("4.1"), t.text("#root").includes("$240")]; await t.press("Catalog", "nav a"); await t.press("Mini speaker", ".product a"); return [loading, a, t.text("h1"), t.path()];', [[1, 0], ["Smart watch", true, true], "Mini speaker", "/products/3"], at("/products/2"))),
      run({ id: "unknown", label: "An unknown product is called not found, after loading", hint: "Check for a missing product only when the products are loaded." }, steps('const a = t.count("h1"); await t.tick(1000); return [a, t.text("h1")];', [0, "Product not found"], at("/products/77"))),
      run({ id: "favorite", label: "The heart works on the list and on the product page", hint: "Keep the ids in App and pass isFavorite and onToggle to the button." }, steps('await t.tick(1000); const button = ".product:nth-of-type(2) .favorite"; const read = (target) => [t.text(target), t.attr(target, "aria-pressed")]; const a = read(button); await t.click(button); const b = read(button); await t.press("Smart watch", ".product a"); const c = read(".favorite"); await t.click(".favorite"); return [a, b, c, read(".favorite")];', [["♡", "false"], ["♥", "true"], ["♥", "true"], ["♡", "false"]])),
      run({ id: "page", label: "The favorites page and the counter follow", hint: "Filter the products by the ids for /favorites." }, steps('await t.tick(1000); const a = [t.text(".favorites-count"), t.text(".empty")]; await t.press("Catalog", "nav a"); await t.click(".product:nth-of-type(1) .favorite"); await t.click(".product:nth-of-type(5) .favorite"); await t.press("Favorites", "nav a"); const b = [t.text(".favorites-count"), t.texts(".product a")]; await t.click(".product .favorite"); return [a, b, t.texts(".product a")];', [["0", "No favorites yet"], ["2", ["Wireless headphones", "Action camera"]], ["Action camera"]], at("/favorites"))),
      run({ id: "stored", label: "Favorites survive a refresh, and the products are loaded once", hint: "Read and write the ids in localStorage, and keep the request in App." }, steps('await t.tick(1000); const a = t.text(".favorites-count"); await t.click(".product:nth-of-type(1) .favorite"); await t.press("Favorites", "nav a"); await t.press("Catalog", "nav a"); await t.tick(1000); return [a, t.stored("favorites").slice().sort(), t.requests().length];', ["1", [1, 3], 1], 'localStorage.setItem("favorites", "[3]");')),
    ],
    estimatedMinutes: 60,
    prerequisites: ["react-catalog-filters"],
  },
  // ─── Lesson 61: News Platform ───
  {
    code: "react-news-home",
    lesson: 61,
    title: "News platform: home and categories",
    description: "Load the news and show a lead story, the rest and one page per category.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Combine routing, loading and lists in the first step of the final project.",
    instructions: `The final project of the track. /api/news answers with an array of { id, title, category, summary }.
- / shows the first article as article.lead with an h2 and its summary, and all the others as article.news-card with an h3.
- /category/:name shows only the news of the category as article.news-card, without a lead story, under an h1 with the name of the category.
- nav has a NavLink Home (with end) and one for every category that exists in the data.
- A category without news shows p.empty with No news in this category.
- While loading show p.loading, after an error role="alert". Load the news once, not on every page.`,
    starterHtml: reactPage("News platform", { "/api/news": NEWS }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useParams } from "react-router";

export default function App() {
  const [news, setNews] = useState(null);

  return (
    <BrowserRouter>
      <nav>
        <NavLink to="/" end>
          Home
        </NavLink>
      </nav>
      <p className="loading">Loading…</p>
    </BrowserRouter>
  );
}
`,
    checks: [
      run({ id: "home", label: "The home page has one lead story and the rest as cards", hint: "const [lead, ...rest] = news;" }, steps('const a = t.count(".loading"); await t.tick(1000); return [a, t.count(".loading"), t.text(".lead h2"), t.text(".lead").includes("The final starts at 15:00."), t.texts(".news-card h3")];', [1, 0, "Chess final today", true, ["React workshop", "Football cup", "New computer room"]])),
      run({ id: "menu", label: "The menu is built from the categories, with one active item", hint: "[...new Set(news.map((item) => item.category))].map((name) => <NavLink to={`/category/${name}`} …>)" }, steps('await t.tick(1000); const a = [t.texts("nav a"), t.texts("nav a.active")]; await t.press("it", "nav a"); return [a, t.texts("nav a.active"), t.path()];', [[["Home", "sport", "it"], ["Home"]], ["it"], "/category/it"])),
      run({ id: "category", label: "A category page lists only its news", hint: "Filter by useParams().name." }, steps('await t.tick(1000); const a = [t.text("h1"), t.texts(".news-card h3"), t.count(".lead")]; await t.press("it", "nav a"); return [a, t.texts(".news-card h3")];', [["sport", ["Chess final today", "Football cup"], 0], ["React workshop", "New computer room"]], at("/category/sport"))),
      run({ id: "empty", label: "An unknown category says that it has no news", hint: "Check the length of the filtered list." }, steps('await t.tick(1000); return [t.text(".empty"), t.count(".news-card")];', ["No news in this category", 0], at("/category/music"))),
      run({ id: "request", label: "The news are loaded once, and an error is shown", hint: "Keep the request in App, above the routes." }, steps('await t.tick(1000); await t.press("sport", "nav a"); await t.press("Home", "nav a"); await t.tick(1000); return [t.requests().length, t.count(".lead")];', [1, 1]), steps('await t.tick(1000); return [t.count("[role=alert]"), t.count(".loading")];', [1, 0], 'apiRoutes["/api/news"] = { $status: 500 };')),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-catalog-favorites"],
  },
  {
    code: "react-news-article",
    lesson: 61,
    title: "News platform: the article page",
    description: "Load each article from its own address, and never show a late answer to an old question.",
    difficulty: "ADVANCED",
    learningObjective: "Depend an effect on a route parameter and ignore outdated responses.",
    instructions: `Each article has its own address in the API: /api/news/1 answers with { id, title, category, summary, text }.
- /article/:id loads that article and shows the title in an h1 and the text in p.text.
- While an article loads, show p.loading and not the previous article.
- A 404 answer shows an h1 Article not found. Any other error shows role="alert".
- Under the article, the links Previous and Next lead to the neighbouring ids. Previous is missing at id 1, Next at id 4.
- Answers can come in the wrong order. When the visitor quickly moves from a slow article to a fast one, the late answer must not replace the article on the screen. Use an AbortController or an ignore variable in the cleanup of the effect.
- A cancelled request is not an error.`,
    starterHtml: reactPage("News platform", ARTICLES),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from "react-router";

const LAST_ID = 4;

function ArticlePage() {
  const { id } = useParams();

  return <h1>Article {id}</h1>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/article/1" replace />} />
        <Route path="/article/:id" element={<ArticlePage />} />
      </Routes>
    </BrowserRouter>
  );
}
`,
    checks: [
      run({ id: "load", label: "The article of the address is loaded and shown", hint: "fetch(`/api/news/${id}`) in an effect with [id]." }, steps('const a = [t.count(".loading"), t.count(".text")]; await t.tick(1000); return [a, t.text("h1"), t.text(".text"), t.requests().map((request) => request.url)];', [[1, 0], "Football cup", "The first match is on Monday.", ["/api/news/3"]], at("/article/3"))),
      run({ id: "links", label: "Previous and Next move between articles", hint: "Show the links only when Number(id) > 1 and Number(id) < LAST_ID." }, steps('const links = () => ["Previous", "Next"].filter((name) => t.texts("a").includes(name)); await t.tick(1000); const a = links(); await t.press("Next"); const during = [t.count(".loading"), t.count(".text")]; await t.tick(1000); const b = [t.text("h1"), links()]; await t.press("Next"); await t.tick(1000); await t.press("Next"); await t.tick(1000); return [a, during, b, links(), t.path()];', [["Next"], [1, 0], ["React workshop", ["Previous", "Next"]], ["Previous"], "/article/4"])),
      run({ id: "race", label: "A late answer never replaces the current article", hint: "let ignore = false; … if (!ignore) setArticle(data); … return () => { ignore = true; };" }, steps('await t.press("Next"); await t.tick(1000); const a = t.text("h1"); await t.tick(5000); return [a, t.text("h1"), t.text(".text"), t.count("[role=alert]")];', ["React workshop", "React workshop", "We will build a small app together.", 0], 'apiRoutes["/api/news/1"] = { $delay: 3000, $body: { id: 1, title: "Slow story", category: "it", summary: "", text: "Late" } };')),
      run({ id: "errors", label: "Not found and other errors are different screens", hint: "Check response.status === 404 before response.ok." }, steps('await t.tick(1000); return [t.text("h1"), t.count("[role=alert]"), t.count(".loading")];', ["Article not found", 0, 0], 'history.replaceState(null, "", "/article/2"); delete apiRoutes["/api/news/2"];'), steps('await t.tick(1000); return [t.count("[role=alert]"), t.count(".loading"), t.count(".text")];', [1, 0, 0], 'apiRoutes["/api/news/1"] = { $status: 500 };')),
    ],
    estimatedMinutes: 50,
    prerequisites: ["react-news-home"],
  },
  {
    code: "react-news-comments",
    lesson: 61,
    title: "News platform: comments",
    description: "Read comments from the API and send new ones, without losing the text of the reader.",
    difficulty: "ADVANCED",
    learningObjective: "Send data with POST, block repeated clicks and recover from a failed request.",
    instructions: `/api/comments answers to GET with an array of { id, author, text }, and to POST with the saved comment.
- Show the comments as li.comment with the author in a strong and the text in span.text. p.total shows, for example, 2 comments.
- The form has input name="author", textarea name="text" and a button Send.
- Send with fetch: method POST, the header Content-Type application/json, and a body made by JSON.stringify({ author, text }), both without outer spaces.
- While sending, the button is disabled and says Sending…. A second submit during this time sends nothing.
- After a successful answer, add the comment from the answer (it has the id) to the end of the list and empty the text. The author stays.
- After an error, show role="alert" and keep everything the reader typed. The next successful attempt removes the alert.
- Empty fields send nothing.`,
    starterHtml: reactPage("News platform", {
      "/api/comments": [
        { id: 1, author: "Malika", text: "Great article!" },
        { id: 2, author: "Timur", text: "Thank you." },
      ],
      "POST /api/comments": { id: 3, author: "Ali", text: "I will come too." },
    }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export default function App() {
  const [comments, setComments] = useState([]);
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");

  return (
    <section>
      <h2>Comments</h2>
      <form>
        <input name="author" value={author} onChange={(event) => setAuthor(event.target.value)} />
        <textarea name="text" value={text} onChange={(event) => setText(event.target.value)} />
        <button>Send</button>
      </form>
    </section>
  );
}
`,
    checks: ((): SeedChallenge["checks"] => {
      const fill = 'await t.tick(1000); await t.type("[name=author]", " Ali "); await t.type("[name=text]", " I will come too. ");';
      return [
        run({ id: "list", label: "The comments are loaded and counted", hint: "Request /api/comments once in an effect." }, steps('await t.tick(1000); return [t.texts(".comment strong"), t.texts(".comment .text"), t.text(".total")];', [["Malika", "Timur"], ["Great article!", "Thank you."], "2 comments"])),
        run({ id: "post", label: "A new comment is sent as JSON and added from the answer", hint: 'fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author: author.trim(), text: text.trim() }) })' }, steps(`${fill} await t.submit("form"); await t.tick(1000); const post = t.requests().find((request) => request.method === "POST"); return [JSON.parse(post.body), t.text(".comment:last-child strong"), t.text(".total"), t.value("[name=text]"), t.value("[name=author]").trim()];`, [{ author: "Ali", text: "I will come too." }, "Ali", "3 comments", "", "Ali"])),
        run({ id: "sending", label: "While sending, the button is blocked and a second submit does nothing", hint: "Keep sending in state: if (sending) return; and disabled={sending}." }, steps(`${fill} await t.submit("form"); const during = [t.text("form button"), t.disabled("form button")]; await t.submit("form"); await t.tick(1000); return [during, t.requests().filter((request) => request.method === "POST").length, t.text("form button"), t.disabled("form button")];`, [["Sending…", true], 1, "Send", false])),
        run({ id: "failure", label: "A failed request keeps the text and can be repeated", hint: "Empty the field only after a successful answer, and set sending to false in finally." }, steps(`${fill} await t.submit("form"); await t.tick(1000); const a = [t.count("[role=alert]"), t.value("[name=text]").trim(), t.count(".comment"), t.disabled("form button")]; apiRoutes["POST /api/comments"] = { id: 9, author: "Ali", text: "I will come too." }; await t.submit("form"); await t.tick(1000); return [a, t.count("[role=alert]"), t.count(".comment")];`, [[1, "I will come too.", 2, false], 0, 3], 'apiRoutes["POST /api/comments"] = { $status: 500 };')),
        run({ id: "empty", label: "Empty fields send nothing", hint: "Check both trimmed values before sending." }, steps('await t.tick(1000); const prevented = await t.submit("form"); await t.type("[name=author]", "Ali"); await t.type("[name=text]", "   "); await t.submit("form"); await t.tick(1000); return [prevented, t.requests().filter((request) => request.method === "POST").length];', [true, 0])),
      ];
    })(),
    estimatedMinutes: 50,
    prerequisites: ["react-news-article"],
  },
  {
    code: "react-news-platform",
    lesson: 61,
    title: "News platform: the final app",
    description: "Put everything together: routes, live data, search, bookmarks and a theme.",
    difficulty: "ADVANCED",
    learningObjective: "Organise a whole application with contexts and custom hooks.",
    instructions: `The last challenge uses everything from the track. /api/news has the list of news.
- Write useNews(), a hook that loads the list and returns { news, status }, where status is loading, error or ready.
- Write useLocalStorage(key, initial) once and use it for both the theme (key theme, light or dark) and the bookmarks (key bookmarks, ids).
- Give the theme and the bookmarks to the pages through context: pages get no props for them.
- main has the class light or dark. The button Theme switches it.
- / shows input type="search" and the matching news as article.news-card with a Link to /news/{id} and a button Bookmark, or Remove bookmark when it is saved.
- /news/:id shows the title in an h1, the summary in p.summary and the same button. An unknown id shows an h1 Not found.
- /bookmarks shows the saved news as the same cards, or p.empty with No bookmarks.
- header has the links Home and Bookmarks (2), with the number of bookmarks.
- Any other address shows an h1 Not found. While loading, show p.loading, after an error role="alert".`,
    starterHtml: reactPage("News platform", { "/api/news": NEWS }),
    starterCss: REACT_CSS,
    starterJs: `import { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router";

export function useNews() {
  return { news: [], status: "loading" };
}

export function useLocalStorage(key, initial) {
  return useState(initial);
}

export default function App() {
  return (
    <BrowserRouter>
      <main className="light">
        <header>
          <Link to="/">Home</Link>
        </header>
      </main>
    </BrowserRouter>
  );
}
`,
    checks: [
      run({ id: "hooks", label: "useNews and useLocalStorage work on their own", hint: "useNews keeps news and status in state and starts the request in an effect." }, steps('const n = await t.hook("useNews"); const a = n.current.status; await t.tick(1000); const b = [n.current.status, n.current.news.length]; const s = await t.hook("useLocalStorage", "k", []); await s.run((v) => v[1]([5])); return [a, b, t.stored("k"), s.current[0]];', ["loading", ["ready", 4], [5], [5]]), steps('const n = await t.hook("useNews"); await t.tick(1000); return n.current.status;', "error", 'apiRoutes["/api/news"] = { $offline: true };')),
      run({ id: "search", label: "The home page searches the news and opens one", hint: "Filter by title in the Home page and link to /news/{id}." }, steps('await t.tick(1000); const a = t.count(".news-card"); await t.type("input[type=search]", "FOOT"); const b = t.texts(".news-card a"); await t.press("Football cup", ".news-card a"); return [a, b, t.text("h1"), t.text(".summary"), t.path()];', [4, ["Football cup"], "Football cup", "Eight teams take part.", "/news/3"])),
      run({ id: "bookmarks", label: "Bookmarks work on every page and survive a refresh", hint: "Keep the ids in a BookmarksProvider that uses useLocalStorage." }, steps('await t.tick(1000); const header = () => t.texts("header a").find((text) => text.startsWith("Bookmarks")); const a = header(); await t.click(".news-card:nth-of-type(2) button"); await t.press("React workshop", ".news-card a"); const b = t.texts("button").includes("Remove bookmark"); await t.press("Bookmarks (2)", "header a"); const c = t.texts(".news-card a"); await t.click(".news-card button"); await t.click(".news-card button"); return [a, b, c, t.text(".empty"), header(), t.stored("bookmarks")];', ["Bookmarks (1)", true, ["React workshop", "New computer room"], "No bookmarks", "Bookmarks (0)", []], 'localStorage.setItem("bookmarks", "[4]");')),
      run({ id: "theme", label: "The theme is switched, kept between pages and saved", hint: "Use useLocalStorage(\"theme\", \"light\") in a ThemeProvider." }, steps('const a = t.attr("main", "class"); await t.press("Theme"); await t.tick(1000); await t.press("Chess final today", ".news-card a"); return [a, t.attr("main", "class"), t.stored("theme")];', ["light", "dark", "dark"]), steps('return t.attr("main", "class");', "dark", 'localStorage.setItem("theme", JSON.stringify("dark"));')),
      run({ id: "not-found", label: "Unknown news and unknown addresses show Not found", hint: 'Use <Route path="*"> and check the result of find after loading.' }, steps('await t.tick(1000); return t.text("h1");', "Not found", at("/news/50")), steps('await t.tick(1000); return t.text("h1");', "Not found", at("/no/page"))),
      source({ id: "context", label: "The app uses context and its own hooks", hint: "createContext for the theme and the bookmarks, and useLocalStorage called for both." }, { uses: ["createContext\\s*\\(", "=\\s*useLocalStorage\\([\\s\\S]*=\\s*useLocalStorage\\(", "\\b(useContext|use)\\s*\\("] }),
    ],
    estimatedMinutes: 90,
    prerequisites: ["react-news-comments"],
  },
];
