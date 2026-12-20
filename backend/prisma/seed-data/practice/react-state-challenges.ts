import { REACT_CSS, reactPage, run, source, steps, type SeedChallenge } from "./types.js";

const COUNTRIES = [
  { code: "UZ", name: "Uzbekistan", capital: "Tashkent", region: "Asia", population: 36 },
  { code: "JP", name: "Japan", capital: "Tokyo", region: "Asia", population: 124 },
  { code: "NO", name: "Norway", capital: "Oslo", region: "Europe", population: 5 },
  { code: "BR", name: "Brazil", capital: "Brasilia", region: "Americas", population: 212 },
  { code: "PL", name: "Poland", capital: "Warsaw", region: "Europe", population: 37 },
];

const FILL_SIGNUP = `await t.type("[name=name]", "Ali"); await t.type("[name=phone]", "+998901234567"); await t.type("[name=age]", "14"); await t.type("[name=password]", "secret1"); await t.type("[name=confirm]", "secret1");`;

/** React: forms, shared state, effects, APIs, routing, context and custom hooks (lessons 48–54). */
export const REACT_STATE_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 48: Controlled forms ───
  {
    code: "react-signup-form",
    lesson: 48,
    title: "One object, one handler",
    description: "Build a controlled course sign-up form with a live preview.",
    difficulty: "EASY",
    learningObjective: "Keep a whole form in one state object and update it with a single handleChange.",
    instructions: `In a controlled form React state is the only source of the field values: value comes from state, and onChange changes it.
- Keep all fields in one object in state: name, course and agree.
- The fields are an input name="name", a select name="course" with Frontend, Backend and Design (Frontend first), and a checkbox name="agree".
- Use one handleChange for all three. Read name, type, value and checked from event.target.
- p.preview shows the name and course while typing, for example Ali · Design.
- The button Sign up is disabled until the checkbox is ticked.
- Submitting the form does not reload the page (preventDefault) and shows p.sent with any text.`,
    starterHtml: reactPage("Sign up"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", course: "Frontend", agree: false });

  return (
    <form>
      <label>
        Name <input name="name" />
      </label>
      <button>Sign up</button>
    </form>
  );
}
`,
    checks: [
      run({ id: "preview", label: "The preview follows the name and the course", hint: "Show {form.name} · {form.course} in p.preview and give every field value and onChange." }, steps('await t.type("[name=name]", "Ali"); const a = t.text(".preview"); await t.choose("[name=course]", "Design"); return [a, t.text(".preview")];', ["Ali · Frontend", "Ali · Design"])),
      run({ id: "controlled", label: "All three fields are controlled by state", hint: "Use value={form.name}, value={form.course} and checked={form.agree}, each with onChange={handleChange}." }, steps('await t.type("[name=name]", "Lola"); await t.choose("[name=course]", "Backend"); await t.click("[name=agree]"); return [t.value("[name=name]"), t.value("[name=course]"), t.checked("[name=agree]"), t.text(".preview"), t.warnings().length];', ["Lola", "Backend", true, "Lola · Backend", 0])),
      source({ id: "one-handler", label: "One handler updates the field by its name", hint: "setForm((previous) => ({ ...previous, [name]: type === \"checkbox\" ? checked : value }));" }, { uses: ["\\[\\s*([\\w.]+\\.)?name\\s*\\]\\s*:", "\\.\\.\\.\\s*\\w+"] }),
      run({ id: "consent", label: "Sign up is enabled only with the checkbox ticked", hint: "disabled={!form.agree}" }, steps('const a = t.disabled(t.byText("Sign up")); await t.click("[name=agree]"); return [a, t.disabled(t.byText("Sign up"))];', [true, false])),
      run({ id: "submit", label: "Submitting keeps the page and shows the confirmation", hint: "In onSubmit call event.preventDefault() and set a sent state." }, steps('await t.click("[name=agree]"); const before = t.count(".sent"); const prevented = await t.submit("form"); return [before, prevented, t.count(".sent")];', [0, true, 1])),
    ],
    estimatedMinutes: 25,
    prerequisites: ["react-news-filter"],
  },
  {
    code: "react-form-validation",
    lesson: 48,
    title: "Academy sign-up with validation",
    description: "Check five fields, show a message under each wrong one, and reset after success.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Validate on submit with a pure function that returns an object of errors.",
    instructions: `The given form has five controlled fields: name, phone, age, password and confirm. Add the validation.
- Write validate(form). It returns an object with one message for every wrong field, and an empty object when all is well.
- name: at least 2 characters, not counting spaces around it.
- phone: +998 and then exactly 9 digits.
- age: a whole number from 12 to 17.
- password: at least 6 characters. confirm: the same as password.
- On submit, show every message in p.error with the id {field}-error, for example name-error, directly after its label.
- Without errors, show p.success and empty all fields. A new attempt with errors hides p.success again.`,
    starterHtml: reactPage("Academy sign-up"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const EMPTY = { name: "", phone: "", age: "", password: "", confirm: "" };

export function validate(form) {
  const errors = {};
  // if (…) errors.name = "…";
  return errors;
}

export default function App() {
  const [form, setForm] = useState(EMPTY);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {Object.keys(EMPTY).map((field) => (
        <div key={field}>
          <label>
            {field}
            <input name={field} type={["password", "confirm"].includes(field) ? "password" : "text"} value={form[field]} onChange={handleChange} />
          </label>
        </div>
      ))}
      <button>Sign up</button>
    </form>
  );
}
`,
    checks: [
      run(
        { id: "rules", label: "validate finds exactly the wrong fields", hint: "Check one rule per field. For the phone use /^\\+998\\d{9}$/." },
        steps('const ok = { name: "Al", phone: "+998901234567", age: "12", password: "123456", confirm: "123456" }; const wrong = (change) => Object.keys(t.use("validate")({ ...ok, ...change })).sort(); return [wrong({}), wrong({ age: "17" }), wrong({ name: " A " }), wrong({ phone: "901234567" }), wrong({ phone: "+9989012345678" }), wrong({ age: "11" }), wrong({ age: "18" }), wrong({ age: "" }), wrong({ age: "12.5" }), wrong({ password: "12345", confirm: "12345" }), wrong({ confirm: "654321" })];', [[], [], ["name"], ["phone"], ["phone"], ["age"], ["age"], ["age"], ["age"], ["password"], ["confirm"]]),
      ),
      run({ id: "messages", label: "Submitting an empty form shows a message for the wrong fields", hint: "Keep errors in state, set it in handleSubmit and show {errors[field] && <p className=\"error\" id={`${field}-error`}>…}." }, steps('await t.submit("form"); const ids = t.attrs(".error", "id"); return [ids, t.texts(".error").every((text) => text.length > 3), t.count(".success")];', [["name-error", "phone-error", "age-error", "password-error"], true, 0])),
      run({ id: "fixed", label: "A corrected field loses its message at the next attempt", hint: "Replace the whole errors object with the new result of validate(form)." }, steps('await t.submit("form"); await t.type("[name=name]", "Ali"); await t.submit("form"); return [t.count("#name-error"), t.count("#phone-error")];', [0, 1])),
      run({ id: "success", label: "A correct form shows success and is emptied", hint: "When Object.keys(errors).length === 0, set the success state and setForm(EMPTY)." }, steps(`${FILL_SIGNUP} await t.submit("form"); return [t.count(".success"), t.count(".error"), t.value("[name=name]"), t.value("[name=confirm]")];`, [1, 0, "", ""])),
      run({ id: "success-hides", label: "The success message disappears after a wrong attempt", hint: "Set the success state to false when there are errors." }, steps(`${FILL_SIGNUP} await t.submit("form"); const shown = t.count(".success"); await t.submit("form"); return [shown, t.count(".success"), t.count(".error") > 0];`, [1, 0, true])),
    ],
    estimatedMinutes: 35,
    prerequisites: ["react-signup-form"],
  },
  // ─── Lesson 49: Component architecture and lifting state up ───
  {
    code: "react-temperature-sync",
    lesson: 49,
    title: "Two fields, one truth",
    description: "Keep a Celsius and a Fahrenheit field in step by moving the state to their parent.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Lift state up: the parent owns the value, the children get it and a callback through props.",
    instructions: `Now each field has its own state, so they know nothing about each other. Two components that need the same data should get it from their nearest common parent.
- Remove the state from TemperatureInput. It takes id, label, value and onChange, and calls onChange with the new text.
- App keeps one source of truth, for example { value, scale }, and calculates the other temperature from it.
- Formulas: F = C × 9 / 5 + 32 and C = (F − 32) × 5 / 9. Round to one decimal: Math.round(x * 10) / 10.
- When one field is empty, the other is empty too.
- p.state says Water boils from 100 °C, and Water does not boil below it. It shows nothing while the fields are empty.`,
    starterHtml: reactPage("Temperature"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

function TemperatureInput({ id, label }) {
  const [value, setValue] = useState("");

  return (
    <label>
      {label} <input id={id} value={value} onChange={(event) => setValue(event.target.value)} />
    </label>
  );
}

export default function App() {
  return (
    <main>
      <TemperatureInput id="celsius" label="Celsius" />
      <TemperatureInput id="fahrenheit" label="Fahrenheit" />
      <p className="state"></p>
    </main>
  );
}
`,
    checks: [
      run({ id: "to-fahrenheit", label: "Typing Celsius fills Fahrenheit", hint: "When the scale is c, the Fahrenheit field gets the calculated value." }, steps('await t.type("#celsius", "100"); const a = t.value("#fahrenheit"); await t.type("#celsius", "-40"); return [a, t.value("#fahrenheit"), t.value("#celsius")];', ["212", "-40", "-40"])),
      run({ id: "to-celsius", label: "Typing Fahrenheit fills Celsius, rounded to one decimal", hint: "Math.round(((f - 32) * 5 / 9) * 10) / 10" }, steps('await t.type("#fahrenheit", "32"); const a = t.value("#celsius"); await t.type("#fahrenheit", "100"); return [a, t.value("#celsius"), t.value("#fahrenheit")];', ["0", "37.8", "100"])),
      run({ id: "empty", label: "Clearing one field clears the other", hint: "Return an empty string when the text is empty, before calculating." }, steps('await t.type("#celsius", "20"); await t.type("#celsius", ""); return [t.value("#fahrenheit"), t.text(".state")];', ["", ""])),
      run({ id: "boiling", label: "The sentence follows the temperature from either field", hint: "Calculate the Celsius value once and compare it with 100." }, steps('await t.type("#celsius", "99"); const a = t.text(".state"); await t.type("#fahrenheit", "212"); return [a, t.text(".state")];', ["Water does not boil", "Water boils"])),
      run({ id: "lifted", label: "TemperatureInput shows only what its parent gives it", hint: "Delete useState from TemperatureInput: use the value and onChange props." }, steps('const seen = []; await t.render("TemperatureInput", { id: "x", label: "X", value: "5", onChange: (value) => { seen.push(value); } }); await t.type("#x", "7"); return [seen, t.value("#x")];', [["7"], "5"])),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-form-validation"],
  },
  {
    code: "react-shopping-cart",
    lesson: 49,
    title: "A shopping cart",
    description: "Products and Cart share one state in App: add, change quantity, remove, clear.",
    difficulty: "ADVANCED",
    learningObjective: "Design a component tree where data flows down through props and changes flow up through callbacks.",
    instructions: `Products and Cart are neighbours, so the cart lives in App. Write both components and pass them data and callbacks.
- Products shows every product as li.product with its name, price and a button Add.
- Cart shows every chosen product as li.cart-item with the name, the quantity in span.qty and the buttons −, + and Remove.
- Adding a product that is already in the cart raises its quantity instead of adding a second line.
- − at quantity 1 removes the product.
- p.total shows the sum as Total: 250. The button Clear empties the cart.
- For an empty cart show only p.empty with Cart is empty: no total and no Clear.
- Never change the old array or its objects: create new ones with map, filter and {...item}.`,
    starterHtml: reactPage("Shop"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const products = [
  { id: 1, name: "T-shirt", price: 90 },
  { id: 2, name: "Sneakers", price: 250 },
  { id: 3, name: "Backpack", price: 160 },
];

function Products({ items, onAdd }) {
  return <ul></ul>;
}

function Cart({ items }) {
  return <p className="empty">Cart is empty</p>;
}

export default function App() {
  const [cart, setCart] = useState([]);

  return (
    <main>
      <Products items={products} />
      <Cart items={cart} />
    </main>
  );
}
`,
    checks: [
      run({ id: "add", label: "Add puts products in the cart and raises the quantity of a repeated one", hint: "If the id is already in the cart, map and raise quantity; otherwise [...cart, { ...product, quantity: 1 }]." }, steps('const add = (name) => t.click(t.inside(t.around(name, ".product"), "button")); const lines = () => [t.count(".cart-item"), t.texts(".qty")]; await t.click(t.$(".product:nth-child(2) button")); const first = lines(); await t.click(t.$(".product:nth-child(2) button")); await t.click(t.$(".product:nth-child(1) button")); return [t.count(".product"), first, lines(), t.text(".cart-item:nth-child(1)").includes("Sneakers")];', [3, [1, ["1"]], [2, ["2", "1"]], true])),
      run({ id: "quantity", label: "+ and − change the quantity, and − at 1 removes the line", hint: "After lowering, filter out the items with quantity 0." }, steps('await t.click(".product:nth-child(1) button"); await t.press("+"); await t.press("+"); await t.press("−"); const two = t.text(".qty"); await t.press("−"); await t.press("−"); return [two, t.count(".cart-item"), t.text(".empty")];', ["2", 0, "Cart is empty"])),
      run({ id: "remove", label: "Remove deletes only its own product", hint: "cart.filter((item) => item.id !== id)" }, steps('await t.click(".product:nth-child(1) button"); await t.click(".product:nth-child(3) button"); await t.press("Remove"); return [t.count(".cart-item"), t.text(".cart-item").includes("Backpack")];', [1, true])),
      run({ id: "total", label: "The total follows every change", hint: "Calculate it during render: cart.reduce((sum, item) => sum + item.price * item.quantity, 0)." }, steps('await t.click(".product:nth-child(1) button"); await t.click(".product:nth-child(1) button"); await t.click(".product:nth-child(3) button"); const a = t.text(".total"); await t.press("−"); return [a, t.text(".total")];', ["Total: 340", "Total: 250"])),
      run({ id: "clear", label: "Clear empties the cart, and an empty cart has no total", hint: "setCart([]), and return the empty message early when there are no items." }, steps('const none = [t.count(".total"), t.texts("button").includes("Clear")]; await t.click(".product:nth-child(1) button"); await t.press("Clear"); return [none, t.text(".empty"), t.count(".cart-item"), t.count(".total")];', [[0, false], "Cart is empty", 0, 0])),
      source({ id: "immutable", label: "The cart array is never changed in place", hint: "Do not use push, splice or quantity++ on the cart. Build a new array." }, { avoids: ["\\.(push|splice|pop|shift|unshift)\\s*\\(", "\\.quantity\\s*(\\+\\+|--|[+-]=)"] }),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-temperature-sync"],
  },
  // ─── Lesson 50: useEffect ───
  {
    code: "react-title-effect",
    lesson: 50,
    title: "An effect with the right dependencies",
    description: "Change the title of the browser tab only when the number of messages changes.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Know when an effect runs and how the dependency array controls it.",
    instructions: `An effect is for work outside rendering: the tab title, timers, requests. The array after it says which values start it again.
- Write an effect that sets document.title to (2) Messages, with the current count, and prints title updated with console.log.
- It runs on the first render and whenever count changes. Typing in the text field must not start it.
- Write a second effect that runs once, when the component appears: it prints ready.
- Do not set the title outside the effect.`,
    starterHtml: reactPage("Messages"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");

  return (
    <main>
      <p className="count">{count}</p>
      <button onClick={() => setCount(count + 1)}>New message</button>
      <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Reply" />
    </main>
  );
}
`,
    checks: [
      run({ id: "title", label: "The tab title shows the current count", hint: "useEffect(() => { document.title = `(${count}) Messages`; }, [count]);" }, steps('const a = t.title(); await t.press("New message"); await t.press("New message"); return [a, t.title()];', ["(0) Messages", "(2) Messages"])),
      run({ id: "dependencies", label: "Typing does not start the title effect", hint: "List only count in the dependency array." }, steps('await t.press("New message"); t.clear(); await t.type("input", "a"); await t.type("input", "ab"); const typing = t.output().length; await t.press("New message"); return [typing, t.output()];', [0, ["title updated"]])),
      run({ id: "once", label: "ready is printed once, at the start", hint: "Give the second effect an empty array: useEffect(() => { … }, []);" }, steps('await t.press("New message"); await t.type("input", "a"); return t.output().filter((line) => line === "ready").length;', 1)),
      source({ id: "effects", label: "There are two separate effects", hint: "Use two useEffect calls, each with its own dependency array." }, { uses: ["useEffect\\([\\s\\S]*useEffect\\("] }),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-shopping-cart"],
  },
  {
    code: "react-live-timer",
    lesson: 50,
    title: "A timer that cleans up",
    description: "Count seconds with setInterval, and stop the interval when the timer disappears.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Start something in an effect and undo it in the cleanup function.",
    instructions: `An interval goes on even after its component has left the page. That is a memory leak. The function an effect returns is its cleanup.
- Timer starts at 0 and adds one every second. p.time shows the time as 00:07 (minutes:seconds, two digits each).
- Start the interval in an effect and stop it with clearInterval in the cleanup.
- In the interval use the functional form setSeconds((s) => s + 1), so one interval is enough for the whole life of the timer.
- On every tick print tick with console.log.
- The App button shows and hides the timer. After hiding, nothing ticks any more, and a shown timer starts from 00:00.`,
    starterHtml: reactPage("Timer"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

function Timer() {
  const [seconds, setSeconds] = useState(0);

  return <p className="time">00:00</p>;
}

export default function App() {
  const [visible, setVisible] = useState(true);

  return (
    <main>
      <button onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
      {visible && <Timer />}
    </main>
  );
}
`,
    checks: [
      run({ id: "counts", label: "The time grows every second", hint: "useEffect(() => { const id = setInterval(…, 1000); return () => clearInterval(id); }, []);" }, steps('const a = t.text(".time"); await t.tick(7000); return [a, t.text(".time")];', ["00:00", "00:07"])),
      run({ id: "format", label: "After 75 seconds it shows 01:15", hint: 'Math.floor(seconds / 60) and seconds % 60, each with String(x).padStart(2, "0").' }, steps('await t.tick(75000); return t.text(".time");', "01:15")),
      run({ id: "cleanup", label: "A hidden timer stops ticking", hint: "Return a function from the effect that calls clearInterval." }, steps('await t.tick(2000); const ticks = t.output().length; await t.press("Hide"); t.clear(); await t.tick(5000); return [ticks, t.output().length];', [2, 0])),
      run({ id: "one-interval", label: "Only one interval is created", hint: "Use an empty dependency array and the functional form of setSeconds." }, steps('await t.tick(5000); return [window.intervals, t.text(".time")];', [1, "00:05"], "window.intervals = 0; { const original = setInterval; window.setInterval = (...args) => { window.intervals++; return original(...args); }; }")),
      run({ id: "restart", label: "A timer shown again starts from 00:00", hint: "Keep the seconds in the state of Timer, not of App." }, steps('await t.tick(3000); await t.press("Hide"); await t.press("Show"); const a = t.text(".time"); await t.tick(1000); return [a, t.text(".time")];', ["00:00", "00:01"])),
    ],
    estimatedMinutes: 25,
    prerequisites: ["react-title-effect"],
  },
  {
    code: "react-pomodoro",
    lesson: 50,
    title: "Pomodoro timer",
    description: "A work and break timer with start, pause and reset.",
    difficulty: "ADVANCED",
    learningObjective: "Control an effect with state and change several values at the right moment.",
    instructions: `Work for 25 minutes, rest for 5. Use the constants WORK and BREAK (in seconds).
- p.mode shows Work or Break, p.time shows the time left: 25:00 at the start.
- Start begins the countdown, one step per second, and the button then says Pause. Pause keeps the time. Start continues from it.
- Reset stops the timer and goes back to Work and 25:00.
- When the time runs out, the timer goes on at once with the other mode: after 25 minutes of Work it shows Break 05:00, after 5 more minutes Work 25:00.
- While the timer runs, the tab title is the time and the mode, for example 24:59 Work. When it does not run, the title is Pomodoro.`,
    starterHtml: reactPage("Pomodoro"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

const WORK = 25 * 60;
const BREAK = 5 * 60;

export default function App() {
  const [left, setLeft] = useState(WORK);

  return (
    <main>
      <p className="mode">Work</p>
      <p className="time">25:00</p>
      <button>Start</button>
      <button>Reset</button>
    </main>
  );
}
`,
    checks: [
      run({ id: "start", label: "Nothing moves before Start, then it counts down", hint: "Keep running in state and start the interval in an effect only when running is true." }, steps('await t.tick(3000); const a = t.text(".time"); await t.press("Start"); await t.tick(3000); return [a, t.text(".time"), t.text(".mode")];', ["25:00", "24:57", "Work"])),
      run({ id: "pause", label: "Pause keeps the time and Start continues", hint: "Put running in the dependency array: the cleanup stops the interval." }, steps('await t.press("Start"); await t.tick(5000); await t.press("Pause"); await t.tick(9000); const a = t.text(".time"); await t.press("Start"); await t.tick(1000); return [a, t.text(".time")];', ["24:55", "24:54"])),
      run({ id: "switch", label: "Work changes to Break and back", hint: "When the time left reaches 0, change the mode and set the time of the new mode." }, steps('await t.press("Start"); await t.tick(1500000); const a = [t.text(".mode"), t.text(".time")]; await t.tick(300000); return [a, [t.text(".mode"), t.text(".time")]];', [["Break", "05:00"], ["Work", "25:00"]])),
      run({ id: "reset", label: "Reset stops and returns to Work 25:00", hint: "Set running to false, the mode to Work and the time to WORK." }, steps('await t.press("Start"); await t.tick(1501000); const during = t.text(".mode"); await t.press("Reset"); await t.tick(4000); return [during, t.text(".mode"), t.text(".time"), t.texts("button")];', ["Break", "Work", "25:00", ["Start", "Reset"]])),
      run({ id: "title", label: "The tab title follows the running timer", hint: "Write a separate effect that sets document.title from running, the time and the mode." }, steps('const a = t.title(); await t.press("Start"); await t.tick(1000); const b = t.title(); await t.press("Pause"); return [a, b, t.title()];', ["Pomodoro", "24:59 Work", "Pomodoro"])),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-live-timer"],
  },
  // ─── Lesson 51: React and APIs ───
  {
    code: "react-countries-load",
    lesson: 51,
    title: "Load countries from an API",
    description: "Request data when the page opens, and show loading, error and result.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use fetch with async/await inside an effect and describe the request with state.",
    instructions: `The address /api/countries answers with an array of { code, name, capital, population }. The data is at the bottom of index.html. The answer takes a moment, as on a real network.
- Request the data once, when the component appears.
- While waiting, show p.loading with Loading…
- Then show every country as li.country: the name in a strong and the capital in span.capital.
- fetch does not fail by itself when the server answers with an error: check response.ok.
- When the server answers with an error or the network is down, show role="alert" with Could not load countries. Loading must disappear too.`,
    starterHtml: reactPage("Countries", { "/api/countries": COUNTRIES }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export default function App() {
  const [countries, setCountries] = useState([]);

  return (
    <main>
      <h1>Countries</h1>
    </main>
  );
}
`,
    checks: [
      run({ id: "loading", label: "Loading… is shown until the answer comes", hint: "Start with loading = true and set it to false in finally." }, steps('const a = [t.text(".loading"), t.count(".country")]; await t.tick(1000); return [a, t.count(".loading"), t.count(".country") > 0];', [["Loading…", 0], 0, true])),
      run(
        { id: "data", label: "Every country is shown with its name and capital", hint: "const data = await response.json(); setCountries(data); then map." },
        steps('await t.tick(1000); return [t.texts(".country strong"), t.texts(".country .capital")];', [COUNTRIES.map((c) => c.name), COUNTRIES.map((c) => c.capital)]),
        steps('await t.tick(1000); return t.texts(".country strong");', ["Chile"], 'apiRoutes["/api/countries"] = [{ code: "CL", name: "Chile", capital: "Santiago", population: 19 }];'),
      ),
      run({ id: "once", label: "The request is sent once", hint: "Give the effect an empty dependency array." }, steps("await t.tick(3000); return t.requests().map((request) => request.url);", ["/api/countries"])),
      run(
        { id: "errors", label: "A server error and a lost network both show the message", hint: "if (!response.ok) throw new Error(…); and catch both cases with try/catch." },
        steps('await t.tick(1000); return [t.text("[role=alert]"), t.count(".loading"), t.count(".country")];', ["Could not load countries", 0, 0], 'apiRoutes["/api/countries"] = { $status: 500 };'),
        steps('await t.tick(1000); return [t.text("[role=alert]"), t.count(".loading")];', ["Could not load countries", 0], 'apiRoutes["/api/countries"] = { $offline: true };'),
      ),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-pomodoro"],
  },
  {
    code: "react-countries-explorer",
    lesson: 51,
    title: "Countries Explorer",
    description: "Search, filter by region, retry after an error and open a country.",
    difficulty: "ADVANCED",
    learningObjective: "Combine request state with interface state in one working page.",
    instructions: `Continue from the loading page. Each country has a region too.
- input type="search" filters by name, ignoring case. A select offers All and the regions that exist in the data, without repeats.
- li.country shows the name in a button. Clicking it opens section.detail with the name in an h2, the capital and the population, for example 36 million. Close hides it.
- Nothing matches: p.empty with Nothing found.
- After an error, show role="alert" and a button Try again. It sends the request again: the alert disappears and Loading… is shown.
- Searching and filtering send no new requests.`,
    starterHtml: reactPage("Countries Explorer", { "/api/countries": COUNTRIES }),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export default function App() {
  const [countries, setCountries] = useState([]);
  const [status, setStatus] = useState("loading"); // "loading" | "error" | "ready"

  useEffect(() => {
    // load() here
  }, []);

  return <p className="loading">Loading…</p>;
}
`,
    checks: [
      run({ id: "filters", label: "Search and region work together, without new requests", hint: "Filter the loaded array during render." }, steps('await t.tick(1000); await t.type("input[type=search]", "PO"); const a = t.texts(".country button"); await t.type("input[type=search]", "a"); await t.choose("select", "Asia"); return [a, t.texts(".country button"), t.requests().length];', [["Poland"], ["Uzbekistan", "Japan"], 1])),
      run({ id: "regions", label: "The select lists All and each region once", hint: '["All", ...new Set(countries.map((c) => c.region))]' }, steps('await t.tick(1000); return t.texts("select option");', ["All", "Asia", "Europe", "Americas"])),
      run({ id: "detail", label: "A country opens with its capital and population, and closes", hint: "Keep the chosen country (or its code) in state, null when nothing is open." }, steps('await t.tick(1000); const before = t.count(".detail"); await t.press("Japan"); const text = t.text(".detail"); const name = t.text(".detail h2"); await t.press("Close"); return [before, name, text.includes("Tokyo"), text.includes("124 million"), t.count(".detail")];', [0, "Japan", true, true, 0])),
      run({ id: "empty", label: "No match shows Nothing found, but not while loading", hint: "Show the message only when status is ready and the filtered list is empty." }, steps('const during = t.count(".empty"); await t.tick(1000); await t.type("input[type=search]", "xyz"); return [during, t.text(".empty")];', [0, "Nothing found"])),
      run({ id: "retry", label: "Try again repeats the request and can succeed", hint: "Move the request to a load function and call it from the effect and from the button." }, steps('await t.tick(1000); const failed = t.count("[role=alert]"); apiRoutes["/api/countries"] = window.good; await t.press("Try again"); const during = [t.count("[role=alert]"), t.text(".loading")]; await t.tick(1000); return [failed, during, t.count(".country"), t.requests().length];', [1, [0, "Loading…"], 5, 2], 'window.good = apiRoutes["/api/countries"]; apiRoutes["/api/countries"] = { $status: 503 };')),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-countries-load"],
  },
  // ─── Lesson 52: React Router ───
  {
    code: "react-router-pages",
    lesson: 52,
    title: "Pages without reloading",
    description: "Give a small site three pages, a menu that shows where you are, and a 404 page.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Set up BrowserRouter, Routes, Route and NavLink, and catch unknown addresses.",
    instructions: `React Router shows a different component for each address, without loading a new page. Import from "react-router" (older projects use "react-router-dom"; both names work here). The preview shows the pages but not the address bar.
- Wrap the app in BrowserRouter.
- Routes: / shows Home, /news shows News, /about shows About. Each page has its name in an h1.
- nav holds three NavLink elements with the same names. NavLink adds the class active by itself. Give Home the prop end, or it would be active everywhere.
- Any other address shows an h1 Page not found and a Link Go home.
- Do not use <a href>: it reloads the page.`,
    starterHtml: reactPage("News portal"),
    starterCss: REACT_CSS,
    starterJs: `import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router";

function Home() {
  return <h1>Home</h1>;
}

export default function App() {
  return <Home />;
}
`,
    checks: [
      run({ id: "navigate", label: "The menu opens the three pages and changes the address", hint: "Put <Route path=\"/news\" element={<News />} /> and its neighbours inside <Routes>." }, steps('const a = [t.text("h1"), t.path()]; await t.press("News", "nav a"); const b = [t.text("h1"), t.path()]; await t.press("About", "nav a"); const c = [t.text("h1"), t.path()]; await t.press("Home", "nav a"); return [a, b, c, t.text("h1")];', [["Home", "/"], ["News", "/news"], ["About", "/about"], "Home"])),
      run({ id: "direct", label: "Opening an address directly shows its page", hint: "Check the paths of the routes." }, steps('return t.text("h1");', "About", 'history.replaceState(null, "", "/about");')),
      run({ id: "active", label: "Exactly one menu item is active", hint: 'Use NavLink, and <NavLink to="/" end> for Home.' }, steps('const read = () => t.texts("nav a.active"); const a = read(); await t.press("News", "nav a"); return [a, read()];', [["Home"], ["News"]])),
      run({ id: "not-found", label: "An unknown address shows Page not found and a way home", hint: '<Route path="*" element={<NotFound />} />' }, steps('const a = t.text("h1"); await t.press("Go home"); return [a, t.text("h1"), t.path()];', ["Page not found", "Home", "/"], 'history.replaceState(null, "", "/no/such/page");')),
      source({ id: "no-anchor", label: "Links are made with Link and NavLink", hint: "Replace <a href> with <Link to>." }, { uses: ["<\\s*NavLink"], avoids: ["<\\s*a\\s"] }),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-countries-explorer"],
  },
  {
    code: "react-router-news-detail",
    lesson: 52,
    title: "One route, every article",
    description: "Add a shared layout, a page per article and a category page.",
    difficulty: "ADVANCED",
    learningObjective: "Use nested routes with Outlet, useParams and useNavigate.",
    instructions: `One dynamic route is enough for any number of articles: /news/:id.
- Layout shows header, then the current page through <Outlet />, then footer. All pages use it. The header holds a Link News.
- /news lists all titles as links to /news/{id}.
- /news/:id shows the title in an h1, the text in p.text, and a button Back that returns to the previous page: navigate(-1). Remember that a parameter is a string, but the id in the data is a number.
- /category/:name has the name of the category in an h1 and lists only its news. On the article page the category is a link to it.
- An unknown id shows an h1 News not found.
- / sends the visitor to /news: <Navigate to="/news" replace />.`,
    starterHtml: reactPage("News portal"),
    starterCss: REACT_CSS,
    starterJs: `import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate, useParams } from "react-router";

const news = [
  { id: 1, title: "Chess final today", category: "sport", text: "The final starts at 15:00." },
  { id: 2, title: "React workshop", category: "it", text: "Bring your laptop." },
  { id: 3, title: "Football cup", category: "sport", text: "Eight teams take part." },
];

function Layout() {
  return (
    <>
      <header>News portal</header>
      <footer>© CodeArena</footer>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="*" element={<h1>News</h1>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
`,
    checks: [
      run({ id: "layout", label: "Every page is shown between the header and the footer", hint: "Put <Outlet /> between header and footer in Layout." }, steps('const a = [t.count("header"), t.count("footer"), t.path()]; await t.press("React workshop"); const order = t.$("header").compareDocumentPosition(t.$("h1")) === 4 && t.$("h1").compareDocumentPosition(t.$("footer")) === 4; return [a, t.count("header"), order];', [[1, 1, "/news"], 1, true])),
      run({ id: "detail", label: "An article opens from the list and directly by its address", hint: "const { id } = useParams(); news.find((item) => item.id === Number(id))" }, steps('const a = [t.text("h1"), t.text(".text")]; await t.press("News", "header a"); await t.press("Chess final today"); return [a, t.text("h1"), t.path()];', [["Football cup", "Eight teams take part."], "Chess final today", "/news/1"], 'history.replaceState(null, "", "/news/3");')),
      run({ id: "back", label: "Back returns to the previous page", hint: "const navigate = useNavigate(); <button onClick={() => navigate(-1)}>Back</button>" }, steps('await t.press("React workshop"); const a = t.path(); await t.press("Back"); await t.tick(50); await new Promise((resolve) => setTimeout(resolve, 50)); await t.tick(50); return [a, t.path()];', ["/news/2", "/news"])),
      run({ id: "category", label: "The category page lists only its news", hint: "Filter by the name parameter on the route /category/:name." }, steps('await t.press("sport"); return [t.text("h1"), t.path(), ["Chess final today", "Football cup", "React workshop"].map((title) => t.texts("a").includes(title))];', ["sport", "/category/sport", [true, true, false]], 'history.replaceState(null, "", "/news/1");')),
      run({ id: "unknown", label: "An unknown id shows News not found", hint: "When find returns undefined, return <h1>News not found</h1> before using the article." }, steps('return t.text("h1");', "News not found", 'history.replaceState(null, "", "/news/99");')),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-router-pages"],
  },
  // ─── Lesson 53: Context API ───
  {
    code: "react-theme-context",
    lesson: 53,
    title: "A theme for the whole app",
    description: "Share the theme through context instead of passing it through every component.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Create a context and a provider, read it with a hook and keep the choice in localStorage.",
    instructions: `Passing a prop through components that do not need it is called prop drilling. Context gives the value directly to whoever asks for it.
- Create ThemeContext and a ThemeProvider that keeps theme ("light" or "dark") in state and gives theme and toggleTheme to its children.
- Write useTheme, which returns the context value.
- Page gets its class from the theme: <main className={theme}>.
- ThemeButton shows Dark mode in the light theme and Light mode in the dark one, and switches the theme.
- Header stays without props: it knows nothing about the theme.
- Save the theme in localStorage under the key theme as plain text, and start with the saved one. Without a saved theme start with light.`,
    starterHtml: reactPage("Theme"),
    starterCss: REACT_CSS,
    starterJs: `import { createContext, useContext, useEffect, useState } from "react";

function ThemeProvider({ children }) {
  return children;
}

function ThemeButton() {
  return <button>Dark mode</button>;
}

function Header() {
  return (
    <header>
      <ThemeButton />
    </header>
  );
}

function Page() {
  return (
    <main className="light">
      <Header />
      <p>Choose your theme.</p>
    </main>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Page />
    </ThemeProvider>
  );
}
`,
    checks: [
      run({ id: "toggle", label: "The button switches the theme of the page and its own text", hint: "Read { theme, toggleTheme } from useTheme() in both Page and ThemeButton." }, steps('const read = () => [t.attr("main", "class"), t.text("button")]; const a = read(); await t.click("button"); const b = read(); await t.click("button"); return [a, b, read()];', [["light", "Dark mode"], ["dark", "Light mode"], ["light", "Dark mode"]])),
      run({ id: "save", label: "The choice is saved in localStorage", hint: 'In an effect with [theme]: localStorage.setItem("theme", theme);' }, steps('await t.click("button"); return localStorage.getItem("theme");', "dark")),
      run({ id: "restore", label: "The app starts with the saved theme", hint: 'useState(() => localStorage.getItem("theme") ?? "light")' }, steps('return [t.attr("main", "class"), t.text("button")];', ["dark", "Light mode"], 'localStorage.setItem("theme", "dark");')),
      run({ id: "hook", label: "useTheme gives the theme and the function that changes it", hint: "function useTheme() { return useContext(ThemeContext); }" }, steps('return typeof t.use("useTheme");', "function")),
      source({ id: "context", label: "The theme travels through context, and Header takes no props", hint: "Use createContext and useContext, and leave function Header() without parameters." }, { uses: ["createContext\\s*\\(", "\\b(useContext|use)\\s*\\(\\s*ThemeContext", "Header(\\s*=\\s*)?\\s*\\(\\s*\\)"] }),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-router-news-detail"],
  },
  {
    code: "react-user-context",
    lesson: 53,
    title: "Who is signed in?",
    description: "Add a user context with sign-in and sign-out that several parts of the page use.",
    difficulty: "ADVANCED",
    learningObjective: "Design a context with actions, separate it from others and protect it from wrong use.",
    instructions: `The navbar, the profile and the dashboard all need the user. Put the user in its own context.
- UserProvider keeps user (null at the start) and gives user, login(name) and logout to its children.
- login ignores an empty name and removes spaces around it. The user is { name, role: "student" }.
- useUser returns the context value. Used outside UserProvider, it throws an Error whose message mentions UserProvider. This finds the mistake at once.
- Navbar shows Guest in span.who, or the name of the user with a button Sign out.
- LoginForm has an input and a button Sign in. It is shown only to guests.
- Dashboard shows p.locked Sign in to see your courses to guests, and an h2 {name}'s courses to a signed-in user, for example Ali's courses.`,
    starterHtml: reactPage("User"),
    starterCss: REACT_CSS,
    starterJs: `import { createContext, useContext, useState } from "react";

const UserContext = createContext(null);

function UserProvider({ children }) {
  return <UserContext.Provider value={null}>{children}</UserContext.Provider>;
}

function useUser() {
  return useContext(UserContext);
}

function Navbar() {
  return (
    <nav>
      <span className="who">Guest</span>
    </nav>
  );
}

export default function App() {
  return (
    <UserProvider>
      <Navbar />
    </UserProvider>
  );
}
`,
    checks: [
      run({ id: "guest", label: "A guest sees the form and the locked dashboard", hint: "Show LoginForm and p.locked when user is null." }, steps('return [t.text(".who"), t.count("form input"), t.text(".locked"), t.texts("button")];', ["Guest", 1, "Sign in to see your courses", ["Sign in"]])),
      run({ id: "login", label: "After signing in, every part knows the user", hint: "Call login(name) on submit and read user with useUser() in Navbar and Dashboard." }, steps('await t.type("form input", "  Ali "); await t.submit("form"); return [t.text(".who"), t.text("h2"), t.count("form"), t.count(".locked"), t.texts("button")];', ["Ali", "Ali's courses", 0, 0, ["Sign out"]])),
      run({ id: "empty-name", label: "An empty name does not sign in", hint: "Check name.trim() in login before setting the user." }, steps('const prevented = await t.submit("form"); await t.type("form input", "   "); await t.submit("form"); return [prevented, t.text(".who")];', [true, "Guest"])),
      run({ id: "logout", label: "Signing out returns to the guest page", hint: "logout sets the user to null." }, steps('await t.type("form input", "Ali"); await t.submit("form"); await t.press("Sign out"); return [t.text(".who"), t.count("form input"), t.count("h2")];', ["Guest", 1, 0])),
      run({ id: "guarded", label: "useUser outside the provider explains the mistake", hint: 'const value = useContext(UserContext); if (value === null) throw new Error("useUser must be used inside UserProvider");' }, steps('let message = ""; addEventListener("error", (event) => { message = event.error.message; }); await t.hook("useUser"); return message.includes("UserProvider");', true)),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-theme-context"],
  },
  // ─── Lesson 54: Custom hooks ───
  {
    code: "react-use-toggle",
    lesson: 54,
    title: "Your first own hooks",
    description: "Move repeated logic into useToggle and useDocumentTitle.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Write custom hooks: functions whose name starts with use and that call other hooks.",
    instructions: `The menu and the dark mode in App use the same true/false logic. Write it once as a hook.
- useToggle(initial = false) returns an array: the value and a toggle function that turns it around.
- useDocumentTitle(title) sets document.title whenever the title changes.
- Use useToggle twice in App. The button Menu opens and closes a nav with at least one link or text; the button Theme switches the class of main between light and dark. The two must not disturb each other.
- With useDocumentTitle, the tab title is Menu open while the menu is open and CodeArena while it is closed.`,
    starterHtml: reactPage("Hooks"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export function useToggle(initial = false) {
  return [initial, () => {}];
}

export function useDocumentTitle(title) {
}

export default function App() {
  return (
    <main className="light">
      <button>Menu</button>
      <button>Theme</button>
    </main>
  );
}
`,
    checks: [
      run({ id: "toggle-hook", label: "useToggle starts with the given value and turns it around", hint: "const [value, setValue] = useState(initial); const toggle = () => setValue((v) => !v); return [value, toggle];" }, steps('const a = await t.hook("useToggle", true); const first = a.current[0]; await a.run((v) => v[1]()); const second = a.current[0]; await a.run((v) => { v[1](); v[1](); }); const third = a.current[0]; const b = await t.hook("useToggle"); return [first, second, third, b.current[0]];', [true, false, false, false])),
      run({ id: "title-hook", label: "useDocumentTitle follows its argument", hint: "useEffect(() => { document.title = title; }, [title]);" }, steps('const h = await t.hook("useDocumentTitle", "One"); const a = t.title(); await h.rerender("Two"); return [a, t.title()];', ["One", "Two"])),
      run({ id: "independent", label: "Menu and theme change separately", hint: "Call useToggle twice: each call has its own state." }, steps('const read = () => [t.count("nav"), t.has("main", "dark")]; const a = read(); await t.press("Menu"); const b = read(); await t.press("Theme"); const c = read(); await t.press("Menu"); return [a, b, c, read()];', [[0, false], [1, false], [1, true], [0, true]])),
      run({ id: "app-title", label: "The tab title tells whether the menu is open", hint: 'useDocumentTitle(menuOpen ? "Menu open" : "CodeArena");' }, steps('const a = t.title(); await t.press("Menu"); const b = t.title(); await t.press("Menu"); return [a, b, t.title()];', ["CodeArena", "Menu open", "CodeArena"])),
      source({ id: "reused", label: "useToggle is called twice in App", hint: "const [menuOpen, toggleMenu] = useToggle(); const [dark, toggleDark] = useToggle();" }, { uses: ["=\\s*useToggle\\([\\s\\S]*=\\s*useToggle\\("] }),
    ],
    estimatedMinutes: 25,
    prerequisites: ["react-user-context"],
  },
  {
    code: "react-use-local-storage",
    lesson: 54,
    title: "Saved news that survive a refresh",
    description: "Write useLocalStorage and build a list of saved news on it.",
    difficulty: "ADVANCED",
    learningObjective: "Combine state, an effect and JSON in a hook that is safe against broken data.",
    instructions: `useLocalStorage(key, initial) works like useState, but the value is still there after a refresh.
- It returns [value, setValue]. setValue accepts a value or a function, like the normal one.
- At the start it reads the key with JSON.parse. Without a saved value, or when the saved text is broken, it uses initial: wrap the reading in try/catch.
- Every change is saved with JSON.stringify.
- In App keep the ids of saved news under the key saved. Each li.news has a button Save, which turns into Saved; pressing it again removes the id.
- p.count shows Saved: 2. ul.saved lists the titles of saved news. When nothing is saved, show p.empty with Nothing saved yet instead.`,
    starterHtml: reactPage("Saved news"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

const news = [
  { id: 1, title: "Chess final today" },
  { id: 2, title: "React workshop" },
  { id: 3, title: "Football cup" },
];

export function useLocalStorage(key, initial) {
  return useState(initial);
}

export default function App() {
  return (
    <main>
      <ul>
        {news.map((item) => (
          <li className="news" key={item.id}>
            {item.title} <button>Save</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    checks: [
      run({ id: "hook", label: "The hook saves every change as JSON and accepts a function", hint: "useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);" }, steps('const h = await t.hook("useLocalStorage", "test", { a: 1 }); const first = h.current[0]; await h.run((v) => v[1]({ a: 2 })); const second = t.stored("test"); await h.run((v) => v[1]((old) => ({ a: old.a + 5 }))); return [first, second, t.stored("test"), h.current[0]];', [{ a: 1 }, { a: 2 }, { a: 7 }, { a: 7 }])),
      run(
        { id: "reads", label: "It starts with the saved value, and with initial when the text is broken", hint: "Read inside useState(() => { try { … JSON.parse … } catch { return initial; } })." },
        steps('localStorage.setItem("x", "[1,2]"); localStorage.setItem("y", "{broken"); const x = await t.hook("useLocalStorage", "x", []); const a = x.current[0]; const y = await t.hook("useLocalStorage", "y", "safe"); return [a, y.current[0]];', [[1, 2], "safe"]),
      ),
      run({ id: "save", label: "Save and Saved switch, and the list and the count follow", hint: "saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id]" }, steps('const button = (n) => ".news:nth-child(" + n + ") button"; const start = [t.text(".count"), t.text(".empty")]; await t.click(button(3)); await t.click(button(1)); const two = [t.text(".count"), t.texts(".saved li").map((x) => x.replace(/ ?Saved?$/, "")).sort(), t.text(button(1)), t.text(button(2))]; await t.click(button(3)); return [start, two, t.text(".count"), t.text(button(3))];', [["Saved: 0", "Nothing saved yet"], ["Saved: 2", ["Chess final today", "Football cup"], "Saved", "Save"], "Saved: 1", "Save"])),
      run({ id: "refresh", label: "After a refresh the saved news are still there", hint: 'Use useLocalStorage("saved", []) in App.' }, steps('return [t.text(".count"), t.text(".news:nth-child(2) button"), t.count(".empty")];', ["Saved: 1", "Saved", 0], 'localStorage.setItem("saved", "[2]");')),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-use-toggle"],
  },
];
