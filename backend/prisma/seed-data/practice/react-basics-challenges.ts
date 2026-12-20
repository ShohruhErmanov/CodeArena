import { REACT_CSS, reactPage, run, source, steps, type SeedChallenge } from "./types.js";

/** React: components, JSX, props, state, conditions and lists (lessons 42–47). */
export const REACT_BASICS_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 42: React and Vite ───
  {
    code: "react-first-component",
    lesson: 42,
    title: "Your first component",
    description: "Write the component every Vite project starts with: App.",
    difficulty: "BEGINNER",
    learningObjective: "Know that a component is a function that returns JSX, and that React shows what it returns.",
    instructions: `React builds a page from components: functions that return JSX. Vite is the tool that starts the project and shows your changes at once. Here the editor plays the role of src/App.jsx.
- Inside the div, add an h1 with the text Hello, React!
- Below it, add a p that shows Built with Vite. Take the word Vite from the tool variable with curly braces: {tool}.
- Keep "export default": the page shows the component you export.`,
    starterHtml: reactPage("My first React app"),
    starterCss: REACT_CSS,
    starterJs: `// src/App.jsx
const tool = "Vite";

export default function App() {
  return (
    <div>
      {/* Write the h1 and the p here */}
    </div>
  );
}
`,
    checks: [
      run({ id: "heading", label: "The h1 says Hello, React!", hint: "Write <h1>Hello, React!</h1> inside the div." }, { run: 'return t.text("h1");', expect: "Hello, React!", show: "h1" }),
      run({ id: "paragraph", label: "The paragraph says Built with Vite", hint: "Write <p>Built with {tool}</p> below the h1." }, { run: 'return t.text("p");', expect: "Built with Vite", show: "p" }),
      source({ id: "expression", label: "The word Vite comes from the tool variable", hint: "Use curly braces in JSX to show a variable: {tool}." }, { uses: ["\\{\\s*tool\\s*\\}"] }),
    ],
    estimatedMinutes: 10,
    prerequisites: [],
  },
  {
    code: "react-root-render",
    lesson: 42,
    title: "Start the app yourself",
    description: "Connect React to the page the way main.jsx does in a Vite project.",
    difficulty: "BEGINNER",
    learningObjective: "Use createRoot and render to show a component inside the #root element.",
    instructions: `In a Vite project src/main.jsx finds the empty <div id="root"> of index.html and tells React to draw the app there. In this practice CodeArena normally does it for you. This time, do it yourself.
- Import createRoot from "react-dom/client" and StrictMode from "react".
- Create a root for document.getElementById("root").
- Render <App /> inside <StrictMode>.`,
    starterHtml: reactPage("Start the app"),
    starterCss: REACT_CSS,
    starterJs: `// src/main.jsx

function App() {
  return <h1>CodeArena is running</h1>;
}

// 1. create the root  2. render <App /> inside <StrictMode>

export default App;
`,
    checks: [
      run({ id: "create-root", label: "Your code creates the root and renders into it", hint: 'Call createRoot(document.getElementById("root")).render(…) at the end of the file.' }, steps("return t.selfMounted();", true)),
      run({ id: "app-shown", label: "The page shows the App component", hint: "Pass <App /> to render, inside <StrictMode>." }, steps('return t.selfMounted() && t.text("#root h1") === "CodeArena is running";', true)),
      source({ id: "strict-mode", label: "App is wrapped in StrictMode", hint: "Import { StrictMode } from \"react\" and write <StrictMode><App /></StrictMode>." }, { uses: ["<\\s*StrictMode"] }),
    ],
    estimatedMinutes: 10,
    prerequisites: ["react-first-component"],
  },
  // ─── Lesson 43: JSX and components ───
  {
    code: "react-jsx-profile",
    lesson: 43,
    title: "From HTML to JSX",
    description: "Turn a piece of HTML into correct JSX and fill it with data.",
    difficulty: "BEGINNER",
    learningObjective: "Know the differences between HTML and JSX: className, htmlFor, closed tags, one parent and {expressions}.",
    instructions: `The comment in the editor holds plain HTML. Write it as JSX inside the section.
- class becomes className, for becomes htmlFor, readonly becomes readOnly, and every tag is closed (<input />).
- In the h2, show the full name from the user object: Ali Karimov.
- In p.next-year, calculate the age from the object: Next year: 15.
- Leave no warnings in the console.`,
    starterHtml: reactPage("Profile"),
    starterCss: REACT_CSS,
    starterJs: `const user = { firstName: "Ali", lastName: "Karimov", age: 14, city: "Tashkent" };

/*
  <h2 class="name">Ali Karimov</h2>
  <p class="next-year">Next year: 15</p>
  <label for="city">City</label>
  <input id="city" value="Tashkent" readonly>
*/

export default function App() {
  return (
    <section className="card">
    </section>
  );
}
`,
    checks: [
      run({ id: "name", label: "h2.name shows the full name", hint: "Write <h2 className=\"name\">{user.firstName} {user.lastName}</h2>." }, { run: 'return t.text("h2.name");', expect: "Ali Karimov", show: "h2.name" }),
      run({ id: "next-year", label: "p.next-year shows Next year: 15", hint: "Calculate inside the braces: {user.age + 1}." }, { run: 'return t.text("p.next-year");', expect: "Next year: 15", show: "p.next-year" }),
      run({ id: "label", label: "The label belongs to the city field, which shows Tashkent", hint: 'Use htmlFor="city" on the label and id="city" value={user.city} on the input.' }, steps('return [t.attr("label", "for"), t.value("input#city")];', ["city", "Tashkent"])),
      source({ id: "from-object", label: "The name and the age come from the user object", hint: "Use user.firstName, user.lastName and user.age in curly braces." }, { uses: ["user\\.firstName|\\{[^}]*firstName[^}]*\\}\\s*=\\s*user", "\\bage\\s*\\+\\s*1|1\\s*\\+\\s*(user\\.)?age"] }),
      run({ id: "no-warnings", label: "React prints no warnings", hint: "Read the console: it names the attribute that React does not know, or the missing readOnly." }, steps('return t.count("input") > 0 && t.warnings().length === 0;', true)),
    ],
    estimatedMinutes: 15,
    prerequisites: ["react-root-render"],
  },
  {
    code: "react-portfolio-components",
    lesson: 43,
    title: "A portfolio from parts",
    description: "Split one page into Header, Hero, Skills and Footer, and compose them in App.",
    difficulty: "EASY",
    learningObjective: "Write several function components and compose them inside a Fragment.",
    instructions: `A real page is a tree of small components. Build a portfolio from four of them. Component names start with a capital letter.
- Header returns a header element with the text Ali.dev.
- Hero returns a section with the class hero: an h1 Frontend developer and a button Contact me.
- Skills returns a section with the class skills: a ul with exactly three li: HTML, CSS, React.
- Footer returns a footer with any text.
- App shows the four components in this order inside a Fragment (<>…</>), without an extra div.`,
    starterHtml: reactPage("Portfolio"),
    starterCss: REACT_CSS,
    starterJs: `function Header() {
  return <header>Ali.dev</header>;
}

// Write Hero, Skills and Footer here

export default function App() {
  return (
    <div>
      <Header />
    </div>
  );
}
`,
    checks: [
      run({ id: "hero", label: "Hero has the h1 and the button", hint: 'Return <section className="hero"> with an h1 and a button inside.' }, steps('await t.render("Hero"); return [t.text("section.hero h1"), t.text("section.hero button")];', ["Frontend developer", "Contact me"])),
      run({ id: "skills", label: "Skills lists HTML, CSS and React", hint: "Put three li elements in the ul of section.skills." }, steps('await t.render("Skills"); return t.texts("section.skills ul li");', ["HTML", "CSS", "React"])),
      run({ id: "footer", label: "Footer has some text", hint: "Return <footer> with a short text." }, steps('await t.render("Footer"); return t.text("footer").length > 0;', true)),
      run({ id: "composition", label: "App shows the four parts in order, without a wrapper", hint: "Replace the div with a Fragment: <> <Header /> <Hero /> <Skills /> <Footer /> </>." }, steps('return Array.from(t.$("#root").children, (e) => e.tagName.toLowerCase());', ["header", "section", "section", "footer"])),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-jsx-profile"],
  },
  // ─── Lesson 44: Props ───
  {
    code: "react-course-card",
    lesson: 44,
    title: "One card, many courses",
    description: "Write a CourseCard that gets everything it shows through props.",
    difficulty: "EASY",
    learningObjective: "Pass data from parent to child with props, destructure them and give one a default value.",
    instructions: `Props are the data a parent gives to a child. The child only reads them.
- CourseCard takes title, price and duration. Destructure them in the parameter list.
- It returns an article with the class course-card: the title in an h3, the duration in p.duration and the price in p.price, for example 450000 UZS.
- When duration is not given, show 3 months: use a default value.
- App shows three cards with different titles and prices. At least one of them gives no duration.`,
    starterHtml: reactPage("Courses"),
    starterCss: REACT_CSS,
    starterJs: `function CourseCard() {
  return (
    <article className="course-card">
      <h3>Course</h3>
    </article>
  );
}

export default function App() {
  return (
    <main>
      <CourseCard title="Frontend" price={450000} duration="6 months" />
    </main>
  );
}
`,
    checks: [
      run(
        { id: "props", label: "The card shows the title, duration and price it receives", hint: "Use the props: <h3>{title}</h3>, <p className=\"duration\">{duration}</p>, <p className=\"price\">{price} UZS</p>." },
        steps('await t.render("CourseCard", { title: "Python", price: 380000, duration: "5 months" }); return [t.text(".course-card h3"), t.text(".course-card .duration"), t.text(".course-card .price")];', ["Python", "5 months", "380000 UZS"]),
        steps('await t.render("CourseCard", { title: "Design", price: 0, duration: "1 month" }); return [t.text(".course-card h3"), t.text(".course-card .duration"), t.text(".course-card .price")];', ["Design", "1 month", "0 UZS"]),
      ),
      run({ id: "default", label: "Without a duration the card shows 3 months", hint: "Give the prop a default value: { title, price, duration = \"3 months\" }." }, steps('await t.render("CourseCard", { title: "Kids", price: 1 }); return t.text(".course-card .duration");', "3 months")),
      run({ id: "three", label: "App shows three different courses", hint: "Use <CourseCard … /> three times with different props." }, steps('const titles = t.texts(".course-card h3"); return [titles.length >= 3, new Set(titles).size === titles.length, new Set(t.texts(".course-card .price")).size > 1];', [true, true, true])),
      run({ id: "uses-default", label: "One of the cards in App relies on the default duration", hint: "Leave out duration in one of the three cards." }, steps('return t.count(".course-card") >= 3 && t.texts(".duration").includes("3 months");', true)),
    ],
    estimatedMinutes: 15,
    prerequisites: ["react-portfolio-components"],
  },
  {
    code: "react-button-variants",
    lesson: 44,
    title: "A button for every place",
    description: "Build a reusable Button and a Panel that wrap any content through children.",
    difficulty: "EASY",
    learningObjective: "Use children, a variant prop and a function prop to make components reusable.",
    instructions: `Good components are used again and again with different props.
- Button takes children, variant, disabled and onClick. The default variant is primary.
- It returns a button whose class is btn and btn-{variant}, for example btn btn-danger, passes disabled and onClick on, and shows its children.
- Panel takes title and children and returns a section with the class panel: the title in an h2, then the children.
- App shows a Panel that holds a primary Button Save and a danger Button Delete.`,
    starterHtml: reactPage("Buttons"),
    starterCss: `${REACT_CSS}.btn-danger { background: #dc2626; border-color: #dc2626; }\n.btn-ghost { background: transparent; color: #2563eb; }\n`,
    starterJs: `function Button() {
  return <button className="btn">Button</button>;
}

function Panel() {
  return <section className="panel"></section>;
}

export default function App() {
  return (
    <Panel title="Profile">
      <Button>Save</Button>
    </Panel>
  );
}
`,
    checks: [
      run(
        { id: "variant", label: "The class follows the variant, and primary is the default", hint: "Build the class from the prop: className={`btn btn-${variant}`} with variant = \"primary\"." },
        steps('await t.render("Button", { children: "A", variant: "danger" }); return [t.has("button", "btn"), t.has("button", "btn-danger"), t.has("button", "btn-primary")];', [true, true, false]),
        steps('await t.render("Button", { children: "A" }); return [t.has("button", "btn"), t.has("button", "btn-primary")];', [true, true]),
      ),
      run({ id: "children", label: "Button shows its children", hint: "Put {children} between <button> and </button>." }, steps('await t.render("Button", { children: "Send now" }); return t.text("button");', "Send now")),
      run({ id: "click", label: "A click calls the onClick prop, unless the button is disabled", hint: "Pass the props on: <button onClick={onClick} disabled={disabled}>." }, steps('let clicks = 0; const onClick = () => { clicks++; }; await t.render("Button", { children: "A", onClick }); await t.click("button"); await t.render("Button", { children: "A", onClick, disabled: true }); await t.click("button"); return [clicks, t.disabled("button")];', [1, true])),
      run({ id: "panel", label: "Panel shows its title and whatever is inside it", hint: "Return <section className=\"panel\"><h2>{title}</h2>{children}</section>." }, steps('await t.render("Panel", { title: "News", children: "Any content" }); return [t.text(".panel h2"), t.text(".panel")];', ["News", "NewsAny content"])),
      run({ id: "app", label: "App shows Save and a danger Delete inside the panel", hint: "Put both buttons between <Panel title=…> and </Panel>." }, steps('return [t.texts(".panel button"), t.texts(".panel .btn-danger")];', [["Save", "Delete"], ["Delete"]])),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-course-card"],
  },
  // ─── Lesson 45: State and useState ───
  {
    code: "react-counter",
    lesson: 45,
    title: "A counter with a limit",
    description: "Remember a number between renders and change it with buttons.",
    difficulty: "EASY",
    learningObjective: "Use useState, handle clicks and see why changing state renders the component again.",
    instructions: `A normal variable is forgotten at the next render. State is remembered, and changing it shows the new page.
- Keep the number in state. It starts at 0.
- Show it in p.count.
- Three buttons: +1, -1 and Reset.
- The number never goes below 0.
- When the number is 0, the buttons -1 and Reset are disabled.`,
    starterHtml: reactPage("Counter"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

export default function App() {
  return (
    <main>
      <p className="count">0</p>
      <button>+1</button>
    </main>
  );
}
`,
    checks: [
      run({ id: "plus", label: "+1 adds one each time", hint: "const [count, setCount] = useState(0); and onClick={() => setCount(count + 1)}." }, steps('const start = t.text(".count"); await t.press("+1"); await t.press("+1"); await t.press("+1"); return [start, t.text(".count")];', ["0", "3"])),
      run({ id: "minus", label: "-1 subtracts one", hint: "Add a button -1 that sets count - 1." }, steps('await t.press("+1"); await t.press("+1"); await t.press("-1"); return t.text(".count");', "1")),
      run({ id: "limit", label: "At 0 the buttons -1 and Reset are disabled", hint: "Use the disabled attribute: disabled={count === 0}." }, steps('const at = () => ["-1", "Reset"].map((name) => t.disabled(t.byText(name))); const zero = at(); await t.press("+1"); return [zero, at()];', [[true, true], [false, false]])),
      run({ id: "reset", label: "Reset goes back to 0", hint: "onClick={() => setCount(0)}." }, steps('await t.press("+1"); await t.press("+1"); await t.press("Reset"); return t.text(".count");', "0")),
      source({ id: "use-state", label: "The number is kept with useState", hint: 'Import useState from "react" and call it inside App.' }, { uses: ["useState\\s*\\("] }),
    ],
    estimatedMinutes: 15,
    prerequisites: ["react-button-variants"],
  },
  {
    code: "react-reaction-panel",
    lesson: 45,
    title: "Likes, details and +3",
    description: "Work with several pieces of state, and update one several times in a row.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Toggle booleans, calculate values from state and use the functional form setX(previous => …).",
    instructions: `An article needs three reactions.
- A button with the class like shows the number of likes. It starts at 12; the first click makes it 13, the next one 12 again. Its aria-pressed is true while the article is liked. Calculate the number from the liked state: no second state for it.
- The button Show details opens p.details with any text and is then called Hide details. Closed means that p.details is not on the page.
- The button +3 points calls the ready function addPoint three times. p.points must then grow by exactly 3. Repair addPoint: setPoints(points + 1) sees the old value every time.`,
    starterHtml: reactPage("Reactions"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const LIKES = 12;

export default function App() {
  const [points, setPoints] = useState(0);

  function addPoint() {
    setPoints(points + 1);
  }

  function addThree() {
    addPoint();
    addPoint();
    addPoint();
  }

  return (
    <article>
      <h2>React 19 is here</h2>
      <button className="like">♥ {LIKES}</button>
      <p className="points">{points}</p>
      <button onClick={addThree}>+3 points</button>
    </article>
  );
}
`,
    checks: [
      run({ id: "like", label: "The like button switches between 12 and 13", hint: "Keep liked in state and show LIKES + (liked ? 1 : 0)." }, steps('const read = () => [Number(t.text(".like").replace(/\\D/g, "")), t.attr(".like", "aria-pressed")]; const a = read(); await t.click(".like"); const b = read(); await t.click(".like"); return [a, b, read()];', [[12, "false"], [13, "true"], [12, "false"]])),
      run({ id: "details", label: "The details open and close", hint: "Keep open in state: {open && <p className=\"details\">…</p>}, and choose the button text with open too." }, steps('const before = t.count(".details"); await t.press("Show details"); const open = t.count(".details"); await t.press("Hide details"); return [before, open, t.count(".details"), t.count("button")];', [0, 1, 0, 3])),
      run({ id: "three", label: "+3 points adds exactly 3", hint: "Use the functional form: setPoints((previous) => previous + 1)." }, steps('await t.press("+3 points"); const once = t.text(".points"); await t.press("+3 points"); return [once, t.text(".points")];', ["3", "6"])),
      source({ id: "functional", label: "addPoint uses the previous value", hint: "Give setPoints a function instead of a number." }, { uses: ["setPoints\\(\\s*(\\(\\s*\\w+\\s*\\)|\\w+)\\s*=>"] }),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-counter"],
  },
  // ─── Lesson 46: Conditional rendering ───
  {
    code: "react-welcome-panel",
    lesson: 46,
    title: "Guest or student?",
    description: "Show a different panel for a guest and for a signed-in student.",
    difficulty: "EASY",
    learningObjective: "Choose what to render with the ternary operator and &&, and avoid showing a stray 0.",
    instructions: `WelcomePanel takes user (an object or null) and unread (a number).
- Without a user: the text Please sign in in an h2 and a button Sign in.
- With a user: the h2 says Welcome, Ali! (the name of the user) and the button says Sign out.
- With a user and at least one unread message: span.badge shows, for example, 3 new.
- With 0 unread messages nothing is shown for them: no badge, and no 0 on the page either.
- In App, the button switches between the guest and the student Ali with 3 unread messages. Pass the click through a prop named onToggle.`,
    starterHtml: reactPage("Welcome"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

function WelcomePanel({ user, unread, onToggle }) {
  return (
    <section className="card">
      <h2>Please sign in</h2>
    </section>
  );
}

export default function App() {
  const [user, setUser] = useState(null);

  return <WelcomePanel user={user} unread={3} onToggle={() => setUser(user ? null : { name: "Ali" })} />;
}
`,
    checks: [
      run({ id: "guest", label: "A guest sees Please sign in and a Sign in button", hint: "Check the user: user ? … : …" }, steps('await t.render("WelcomePanel", { user: null, unread: 5 }); return [t.text("h2"), t.texts("button"), t.count(".badge")];', ["Please sign in", ["Sign in"], 0])),
      run({ id: "student", label: "A student is greeted by name and can sign out", hint: "With a user show <h2>Welcome, {user.name}!</h2> and the button Sign out." }, steps('await t.render("WelcomePanel", { user: { name: "Malika" }, unread: 1 }); return [t.text("h2"), t.texts("button")];', ["Welcome, Malika!", ["Sign out"]])),
      run({ id: "badge", label: "Unread messages show a badge", hint: "Inside the student's panel: {unread > 0 && <span className=\"badge\">{unread} new</span>}." }, steps('await t.render("WelcomePanel", { user: { name: "Ali" }, unread: 7 }); return t.text(".badge");', "7 new")),
      run({ id: "no-zero", label: "0 unread messages show nothing at all", hint: "unread && … prints 0. Compare instead: unread > 0 && …" }, steps('await t.render("WelcomePanel", { user: { name: "Ali" }, unread: 0 }); return [t.text("h2"), t.count(".badge"), /\\d/.test(t.text("#root"))];', ["Welcome, Ali!", 0, false])),
      run({ id: "toggle", label: "In App the button signs in and out", hint: "Give the button onClick={onToggle}." }, steps('await t.press("Sign in"); const inside = t.text("h2"); await t.press("Sign out"); return [inside, t.text("h2")];', ["Welcome, Ali!", "Please sign in"])),
    ],
    estimatedMinutes: 15,
    prerequisites: ["react-reaction-panel"],
  },
  {
    code: "react-user-cabinet",
    lesson: 46,
    title: "The user cabinet",
    description: "One component, six situations: loading, error, guest, blocked, and two roles.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use early returns for special situations and an object or switch for roles.",
    instructions: `Cabinet takes status ("loading", "error" or "ready") and user (null or { name, role, blocked }). Handle the special situations first, each with an early return.
- loading: p.loading with Loading…
- error: an element with role="alert" and the text Something went wrong.
- ready without a user: an h2 Guest.
- a blocked user: an h2 Account blocked, whatever the role is.
- student: the name in an h2 and a list (ul) with My courses and My homework.
- admin: the name in an h2 and a list with Users, Payments and Settings.
- App shows <Cabinet> for a ready student.`,
    starterHtml: reactPage("Cabinet"),
    starterCss: REACT_CSS,
    starterJs: `function Cabinet({ status, user }) {
  // Special situations first, then the roles
  return <h2>Cabinet</h2>;
}

export default function App() {
  const user = { name: "Ali", role: "student", blocked: false };

  return <Cabinet status="ready" user={user} />;
}
`,
    checks: [
      run(
        { id: "states", label: "Loading and error have their own screens", hint: 'Start with if (status === "loading") return …; and the same for "error".' },
        steps('await t.render("Cabinet", { status: "loading", user: null }); return [t.text(".loading"), t.count("h2")];', ["Loading…", 0]),
        steps('await t.render("Cabinet", { status: "error", user: null }); return [t.text("[role=alert]"), t.count("h2")];', ["Something went wrong", 0]),
      ),
      run({ id: "guest", label: "Without a user the cabinet says Guest", hint: "After the status checks: if (!user) return <h2>Guest</h2>;" }, steps('await t.render("Cabinet", { status: "ready", user: null }); return [t.text("h2"), t.count("li")];', ["Guest", 0])),
      run({ id: "blocked", label: "A blocked user sees only Account blocked", hint: "Check user.blocked before the roles." }, steps('await t.render("Cabinet", { status: "ready", user: { name: "Bek", role: "admin", blocked: true } }); return [t.text("h2"), t.count("li")];', ["Account blocked", 0])),
      run(
        { id: "roles", label: "Students and admins see their own menus", hint: "Choose the list by user.role and show user.name in the h2." },
        steps('await t.render("Cabinet", { status: "ready", user: { name: "Lola", role: "student", blocked: false } }); return [t.text("h2"), t.texts("ul li")];', ["Lola", ["My courses", "My homework"]]),
        steps('await t.render("Cabinet", { status: "ready", user: { name: "Sardor", role: "admin", blocked: false } }); return [t.text("h2"), t.texts("ul li")];', ["Sardor", ["Users", "Payments", "Settings"]]),
      ),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-welcome-panel"],
  },
  // ─── Lesson 47: Lists, map and keys ───
  {
    code: "react-news-list",
    lesson: 47,
    title: "A news list from data",
    description: "Turn an array into cards with map and give every card a stable key.",
    difficulty: "EASY",
    learningObjective: "Render an array with map, choose a correct key and handle an empty list.",
    instructions: `NewsList takes items: an array of { id, title, category, views }.
- For every item show an article with the class news-card: the title in an h3, the category in span.badge and the views in p.views, for example 120 views.
- Give each article a key: the id of the item, not its index.
- When the array is empty, show only p.empty with the text No news yet.
- App passes the given news array to NewsList.`,
    starterHtml: reactPage("News"),
    starterCss: REACT_CSS,
    starterJs: `const news = [
  { id: 101, title: "New robotics club", category: "School", views: 120 },
  { id: 102, title: "Chess final today", category: "Sport", views: 340 },
  { id: 103, title: "React workshop", category: "IT", views: 560 },
];

function NewsList({ items }) {
  return (
    <section>
      <article className="news-card">
        <h3>{items[0]?.title}</h3>
      </article>
    </section>
  );
}

export default function App() {
  return <NewsList items={news} />;
}
`,
    checks: [
      run(
        { id: "cards", label: "Every item becomes a card with its title, category and views", hint: "Use items.map((item) => <article className=\"news-card\" key={item.id}>…</article>)." },
        steps('return [t.texts(".news-card h3"), t.texts(".news-card .badge"), t.texts(".news-card .views")];', [["New robotics club", "Chess final today", "React workshop"], ["School", "Sport", "IT"], ["120 views", "340 views", "560 views"]]),
        steps('await t.render("NewsList", { items: [{ id: 1, title: "A", category: "X", views: 0 }] }); return [t.texts(".news-card h3"), t.texts(".news-card .views")];', [["A"], ["0 views"]]),
      ),
      run({ id: "key", label: "Every card has a key", hint: "Put key={item.id} on the outermost element inside map." }, steps('return t.count(".news-card") > 1 && !t.warnings().some((line) => line.includes("key"));', true)),
      run(
        { id: "stable-key", label: "The key is the id: cards keep their place when the order changes", hint: "An index changes when the list is reordered. Use item.id." },
        steps('const items = [{ id: 1, title: "A", category: "X", views: 1 }, { id: 2, title: "B", category: "X", views: 2 }]; await t.render("NewsList", { items }); const second = t.around("B", ".news-card"); await t.render("NewsList", { items: [items[1], items[0]] }); return t.count(".news-card") === 2 && t.around("B", ".news-card") === second;', true),
      ),
      run({ id: "empty", label: "An empty list says No news yet", hint: "if (items.length === 0) return <p className=\"empty\">No news yet</p>;" }, steps('await t.render("NewsList", { items: [] }); return [t.text(".empty"), t.count(".news-card")];', ["No news yet", 0])),
    ],
    estimatedMinutes: 20,
    prerequisites: ["react-user-cabinet"],
  },
  {
    code: "react-news-filter",
    lesson: 47,
    title: "Search, filter and top 3",
    description: "Add a search field, a category filter and a list of the most read news.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Calculate the visible list from state with filter and sort, without changing the original array.",
    instructions: `Keep only the search text and the category in state. Everything else is calculated during render.
- An input with type="search" filters by title. Capital letters and spaces around the text do not matter.
- A select offers All and every category. Both filters work together.
- The visible news are li elements of ul.results, in the original order.
- When nothing matches, show p.empty with Nothing found instead of the list.
- ol.popular always shows the titles of the 3 most viewed news, most viewed first. sort changes an array, so sort a copy.`,
    starterHtml: reactPage("News search"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const news = [
  { id: 1, title: "Robotics club opens", category: "School", views: 120 },
  { id: 2, title: "Chess final today", category: "Sport", views: 340 },
  { id: 3, title: "React workshop", category: "IT", views: 560 },
  { id: 4, title: "School football cup", category: "Sport", views: 410 },
  { id: 5, title: "New computer room", category: "IT", views: 95 },
];

export default function App() {
  return (
    <main>
      <input type="search" placeholder="Search" />
      <ul className="results">
        {news.map((item) => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </main>
  );
}
`,
    checks: [
      run(
        { id: "search", label: "The search finds titles, ignoring case and outer spaces", hint: "Compare item.title.toLowerCase().includes(query.trim().toLowerCase())." },
        steps('await t.type("input[type=search]", "  SCHOOL "); return t.texts(".results li");', ["School football cup"]),
        steps('await t.type("input[type=search]", "o"); await t.type("input[type=search]", ""); return t.count(".results li");', 5),
      ),
      run({ id: "category", label: "The select filters by category, and All shows everything", hint: "The select is controlled: value={category} and onChange. Keep an item when category is All or equal." }, steps('await t.choose("select", "Sport"); const sport = t.texts(".results li"); await t.choose("select", "All"); return [sport, t.count(".results li")];', [["Chess final today", "School football cup"], 5])),
      run({ id: "together", label: "Both filters work together", hint: "Join the two conditions with && inside one filter." }, steps('await t.choose("select", "IT"); await t.type("input[type=search]", "re"); return t.texts(".results li");', ["React workshop"])),
      run({ id: "empty", label: "Without matches the page says Nothing found", hint: "Check the length of the filtered list." }, steps('await t.type("input[type=search]", "zzz"); return [t.text(".empty"), t.count(".results li")];', ["Nothing found", 0])),
      run({ id: "popular", label: "The top 3 is sorted by views and does not disturb the list", hint: "[...news].sort((a, b) => b.views - a.views).slice(0, 3)" }, steps('return [t.texts(".popular li"), t.texts(".results li")[0]];', [["React workshop", "School football cup", "Chess final today"], "Robotics club opens"])),
    ],
    estimatedMinutes: 25,
    prerequisites: ["react-news-list"],
  },
];
