import { REACT_CSS, reactPage, run, source, steps, type SeedChallenge } from "./types.js";

const REDUCER_STATE = '[{ id: 1, title: "A", done: false }, { id: 2, title: "B", done: true }]';

/** React projects: the task manager in two parts, and working with AI prompts (lessons 55–57). */
export const REACT_TASK_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 55: Task Manager, part 1 ───
  {
    code: "react-task-add",
    lesson: 55,
    title: "Task Manager: add tasks",
    description: "Start the task manager: a form that adds tasks with a category to a list.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Connect a controlled form to a list in state and give every task a unique id.",
    instructions: `The first step of CRUD is Create.
- The form has an input name="title", a select name="category" with Study, Home and Sport (Study first) and a button Add task.
- Submitting adds an object { id, title, category, done: false } to the end of the list. Remove spaces around the title.
- An empty title adds nothing and shows p.error. The error disappears after the next successful addition.
- After adding, the title field is empty again and the category stays as chosen.
- Every task is a li.task with the title in span.title and the category in span.badge.
- Without tasks show p.empty with No tasks yet.
- Two tasks may have the same title, so the id must be unique: crypto.randomUUID(), a counter or a time with a counter.`,
    starterHtml: reactPage("Task Manager"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

export default function App() {
  const [tasks, setTasks] = useState([]);

  return (
    <main>
      <h1>Task Manager</h1>
      <form>
        <input name="title" placeholder="What needs to be done?" />
        <button>Add task</button>
      </form>
    </main>
  );
}
`,
    checks: [
      run({ id: "add", label: "The form adds tasks to the end of the list", hint: "In onSubmit: event.preventDefault(); setTasks([...tasks, { id, title: title.trim(), category, done: false }]);" }, steps('await t.type("[name=title]", "  Read a book "); await t.submit("form"); await t.type("[name=title]", "Run"); await t.choose("[name=category]", "Sport"); await t.submit("form"); return [t.texts(".task .title"), t.texts(".task .badge")];', [["Read a book", "Run"], ["Study", "Sport"]])),
      run({ id: "clear", label: "The title is cleared and the category stays", hint: 'Call setTitle("") after adding, and leave the category.' }, steps('await t.choose("[name=category]", "Home"); await t.type("[name=title]", "Clean"); await t.submit("form"); return [t.value("[name=title]"), t.value("[name=category]")];', ["", "Home"])),
      run({ id: "empty-title", label: "An empty title shows an error and adds nothing", hint: "If title.trim() is empty, set the error and return before adding." }, steps('await t.type("[name=title]", "   "); await t.submit("form"); const a = [t.count(".task"), t.count(".error")]; await t.type("[name=title]", "Ok"); await t.submit("form"); return [a, t.count(".task"), t.count(".error")];', [[0, 1], 1, 0])),
      run({ id: "empty-list", label: "Without tasks the page says No tasks yet", hint: "{tasks.length === 0 && <p className=\"empty\">No tasks yet</p>}" }, steps('const a = t.text(".empty"); await t.type("[name=title]", "A"); await t.submit("form"); return [a, t.count(".empty")];', ["No tasks yet", 0])),
      run({ id: "unique", label: "Tasks with the same title live side by side without key warnings", hint: "Use a unique id as the key, not the title." }, steps('for (let i = 0; i < 3; i++) { await t.type("[name=title]", "Same"); await t.submit("form"); } return [t.count(".task"), t.warnings().filter((line) => line.includes("key")).length];', [3, 0])),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-use-local-storage"],
  },
  {
    code: "react-task-toggle-delete",
    lesson: 55,
    title: "Task Manager: complete and delete",
    description: "Mark tasks as done, delete them one by one and clear the finished ones.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Update and delete items by id without changing the old array.",
    instructions: `The list is ready. Add Update (done or not) and Delete. Split the row into a TaskItem component with the props task, onToggle and onDelete.
- Every li.task has a checkbox that shows and changes done. A finished task has the class done on its li.
- The button Delete removes only its own task.
- p.left tells how many tasks are not finished: 2 tasks left, but 1 task left.
- The button Clear completed removes all finished tasks. It is disabled when there are none.
- TaskItem has no state: it calls onToggle(task.id) and onDelete(task.id).`,
    starterHtml: reactPage("Task Manager"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const START = [
  { id: 1, title: "Learn props", done: true },
  { id: 2, title: "Learn state", done: false },
  { id: 3, title: "Build a project", done: false },
];

function TaskItem({ task, onToggle, onDelete }) {
  return <li className="task">{task.title}</li>;
}

export default function App() {
  const [tasks, setTasks] = useState(START);

  return (
    <main>
      <ul>
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} />
        ))}
      </ul>
    </main>
  );
}
`,
    checks: [
      run({ id: "toggle", label: "The checkbox shows and changes done", hint: "<input type=\"checkbox\" checked={task.done} onChange={() => onToggle(task.id)} /> and map with { ...task, done: !task.done }." }, steps('const read = () => t.texts(".task.done").map((x) => x.replace(/ ?Delete.*/, "")); const boxes = () => Array.from(document.querySelectorAll(".task input"), (box) => box.checked); const a = [read(), boxes()]; await t.click(".task:nth-child(2) input"); await t.click(".task:nth-child(1) input"); return [a, read(), boxes()];', [[["Learn props"], [true, false, false]], ["Learn state"], [false, true, false]])),
      run({ id: "delete", label: "Delete removes only its own task", hint: "setTasks(tasks.filter((task) => task.id !== id))" }, steps('const button = t.byText("Delete", ".task:nth-child(2) button"); await t.click(button); return [t.count(".task"), t.text("ul").includes("Learn state"), t.text("ul").includes("Build a project")];', [2, false, true])),
      run({ id: "left", label: "The counter follows, with task for one and tasks otherwise", hint: 'const left = tasks.filter((task) => !task.done).length; then choose the word.' }, steps('const a = t.text(".left"); await t.click(".task:nth-child(2) input"); const b = t.text(".left"); await t.click(".task:nth-child(3) input"); return [a, b, t.text(".left")];', ["2 tasks left", "1 task left", "0 tasks left"])),
      run({ id: "clear", label: "Clear completed removes the finished tasks and is disabled without them", hint: "disabled={!tasks.some((task) => task.done)}" }, steps('await t.click(".task:nth-child(2) input"); await t.press("Clear completed"); return [t.count(".task"), t.disabled(t.byText("Clear completed"))];', [1, true])),
      run({ id: "item", label: "TaskItem reports clicks through its props", hint: "Call onToggle(task.id) and onDelete(task.id) in TaskItem." }, steps('const calls = []; await t.render("TaskItem", { task: { id: 7, title: "X", done: false }, onToggle: (id) => { calls.push("toggle " + id); }, onDelete: (id) => { calls.push("delete " + id); } }); await t.click(".task input"); await t.press("Delete"); return calls;', ["toggle 7", "delete 7"])),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-task-add"],
  },
  {
    code: "react-task-edit",
    lesson: 55,
    title: "Task Manager: edit in place",
    description: "Turn a task into a text field and back, with save and cancel.",
    difficulty: "ADVANCED",
    learningObjective: "Keep temporary editing state apart from the saved data and handle the keyboard.",
    instructions: `Editing is the most delicate part of CRUD: until the user saves, the task itself must not change.
- Every li.task shows the title in span.title and a button Edit.
- After Edit, the li shows an input.edit with the current title and the buttons Save and Cancel instead.
- Save stores the text without outer spaces. Cancel returns to the old title.
- Enter in the field saves, Escape cancels.
- An empty title is not saved: the field stays open.
- Only one task is edited at a time: starting another one closes the first without saving. Keep the id of the edited task in App.
- A cancelled text must not come back: the next Edit starts from the saved title again.`,
    starterHtml: reactPage("Task Manager"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const START = [
  { id: 1, title: "Learn hooks" },
  { id: 2, title: "Read the docs" },
];

export default function App() {
  const [tasks, setTasks] = useState(START);
  const [editingId, setEditingId] = useState(null);

  return (
    <ul>
      {tasks.map((task) => (
        <li className="task" key={task.id}>
          <span className="title">{task.title}</span>
        </li>
      ))}
    </ul>
  );
}
`,
    checks: [
      run({ id: "open", label: "Edit opens a field with the current title", hint: "When editingId === task.id, show the field and the buttons Save and Cancel instead of the title." }, steps('await t.click(".task:nth-child(2) button"); return [t.count(".edit"), t.value(".edit"), t.texts(".title"), t.texts(".task:nth-child(2) button")];', [1, "Read the docs", ["Learn hooks"], ["Save", "Cancel"]])),
      run({ id: "save", label: "Save and Enter store the trimmed title", hint: "map over the tasks and replace the title of the edited one. Listen to onKeyDown for Enter." }, steps('await t.press("Edit"); await t.type(".edit", " Learn all hooks "); await t.press("Save"); const a = t.texts(".title"); await t.press("Edit"); await t.type(".edit", "Done by Enter"); await t.key(".edit", "Enter"); return [a, t.texts(".title"), t.count(".edit")];', [["Learn all hooks", "Read the docs"], ["Done by Enter", "Read the docs"], 0])),
      run({ id: "cancel", label: "Cancel and Escape keep the old title and forget the text", hint: "Set the draft from task.title each time editing starts." }, steps('await t.press("Edit"); await t.type(".edit", "Wrong"); await t.press("Cancel"); const a = t.texts(".title"); await t.press("Edit"); const b = t.value(".edit"); await t.type(".edit", "Wrong again"); await t.key(".edit", "Escape"); return [a, b, t.texts(".title"), t.count(".edit")];', [["Learn hooks", "Read the docs"], "Learn hooks", ["Learn hooks", "Read the docs"], 0])),
      run({ id: "empty", label: "An empty title is not saved", hint: "Return from save when draft.trim() is empty." }, steps('await t.press("Edit"); await t.type(".edit", "  "); await t.press("Save"); const open = t.count(".edit"); await t.press("Cancel"); return [open, t.texts(".title")];', [1, ["Learn hooks", "Read the docs"]])),
      run({ id: "one", label: "Only one task is edited at a time", hint: "One editingId in App is enough: opening another task replaces it." }, steps('await t.click(".task:nth-child(1) button"); await t.type(".edit", "Lost"); await t.click(".task:nth-child(2) button"); return [t.count(".edit"), t.value(".edit"), t.texts(".title")];', [1, "Read the docs", ["Learn hooks"]])),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-task-toggle-delete"],
  },
  // ─── Lesson 56: Task Manager, part 2 ───
  {
    code: "react-task-priority",
    lesson: 56,
    title: "Task Manager: priority and deadline",
    description: "Put the urgent tasks first and mark the overdue ones.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Sort by a custom order, compare dates and show the result with classes.",
    instructions: `TaskBoard takes tasks and today (a text like 2026-05-20). Dates in this format can be compared as text with <.
- Every task is a li.task with its title in span.title, its priority in a span with the classes badge and priority-high, priority-medium or priority-low, and its deadline in a time element.
- Show high priority first, then medium, then low. Inside one priority the earlier deadline comes first.
- A task is overdue when it is not done and its deadline is before today. A deadline of today is not overdue. Overdue tasks have the class overdue on the li and a span.warning Overdue.
- p.overdue-count shows, for example, Overdue: 1.
- Do not change the tasks prop: sort a copy.`,
    starterHtml: reactPage("Task Manager"),
    starterCss: `${REACT_CSS}.priority-high { background: #fecaca; }\n.priority-medium { background: #fde68a; }\n.priority-low { background: #bbf7d0; }\n.overdue { color: #b91c1c; }\n`,
    starterJs: `const TODAY = "2026-05-20";

const tasks = [
  { id: 1, title: "Read a chapter", priority: "low", deadline: "2026-05-25", done: false },
  { id: 2, title: "Fix the login bug", priority: "high", deadline: "2026-05-22", done: false },
  { id: 3, title: "Prepare the demo", priority: "high", deadline: "2026-05-19", done: false },
  { id: 4, title: "Write the README", priority: "medium", deadline: "2026-05-18", done: true },
];

const ORDER = { high: 0, medium: 1, low: 2 };

function TaskBoard({ tasks, today }) {
  return (
    <ul>
      {tasks.map((task) => (
        <li className="task" key={task.id}>
          <span className="title">{task.title}</span>
        </li>
      ))}
    </ul>
  );
}

export default function App() {
  return <TaskBoard tasks={tasks} today={TODAY} />;
}
`,
    checks: [
      run({ id: "order", label: "Tasks are sorted by priority, then by deadline", hint: "[...tasks].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || a.deadline.localeCompare(b.deadline))" }, steps('return t.texts(".title");', ["Prepare the demo", "Fix the login bug", "Write the README", "Read a chapter"])),
      run({ id: "badge", label: "Every task shows its priority and deadline", hint: "className={`badge priority-${task.priority}`} and <time dateTime={task.deadline}>{task.deadline}</time>." }, steps('return [t.texts(".badge"), t.count(".badge.priority-high"), t.count(".badge.priority-medium"), t.count(".badge.priority-low"), t.text("li:nth-child(1) time")];', [["high", "high", "medium", "low"], 2, 1, 1, "2026-05-19"])),
      run(
        { id: "overdue", label: "Only unfinished tasks before today are overdue", hint: "const overdue = !task.done && task.deadline < today;" },
        steps('return [t.texts(".overdue .title"), t.count(".warning"), t.text(".overdue-count")];', [["Prepare the demo"], 1, "Overdue: 1"]),
        steps('const task = (id, deadline, done) => ({ id, title: "T" + id, priority: "low", deadline, done }); await t.render("TaskBoard", { today: "2026-01-10", tasks: [task(1, "2026-01-10", false), task(2, "2026-01-09", false), task(3, "2025-12-31", false), task(4, "2025-01-01", true)] }); return [t.texts(".overdue .title"), t.text(".overdue-count")];', [["T3", "T2"], "Overdue: 2"]),
      ),
      run({ id: "copy", label: "The tasks prop is not changed", hint: "sort changes the array it is called on. Copy it first: [...tasks]." }, steps('const tasks = [{ id: 1, title: "L", priority: "low", deadline: "2026-01-01", done: false }, { id: 2, title: "H", priority: "high", deadline: "2026-01-01", done: false }]; await t.render("TaskBoard", { tasks, today: "2026-01-01" }); return [t.texts(".title"), tasks.map((task) => task.title)];', [["H", "L"], ["L", "H"]])),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-task-edit"],
  },
  {
    code: "react-task-filter-stats",
    lesson: 56,
    title: "Task Manager: search and statistics",
    description: "Find tasks by text and status, and show the progress of all of them.",
    difficulty: "ADVANCED",
    learningObjective: "Derive filtered lists and statistics from one state, without storing copies.",
    instructions: `State holds only tasks, the search text and the status. Lists and numbers are calculated.
- input type="search" filters by title, ignoring case.
- Three buttons: All, Active, Done. The chosen one has aria-pressed="true", the others "false". Active means not done.
- Search and status work together. The result is shown as li.task, each with a checkbox that changes done.
- p.stats shows Total: 4, Done: 1, Active: 3 for all tasks, not only for the visible ones.
- A progress element with max 100 shows the finished share, and p.percent shows it as a whole number: 25%. Without tasks it is 0%, never NaN%.
- When nothing matches, show p.empty with Nothing found.
- Write App so that it takes the first tasks from a prop: function App({ initial = START }).`,
    starterHtml: reactPage("Task Manager"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const START = [
  { id: 1, title: "Learn Context", done: true },
  { id: 2, title: "Learn Router", done: false },
  { id: 3, title: "Build a dashboard", done: false },
  { id: 4, title: "Deploy the project", done: false },
];

export default function App({ initial = START }) {
  const [tasks, setTasks] = useState(initial);

  return (
    <main>
      <ul>
        {tasks.map((task) => (
          <li className="task" key={task.id}>
            {task.title}
          </li>
        ))}
      </ul>
    </main>
  );
}
`,
    checks: [
      run({ id: "status", label: "The status buttons filter and show which one is chosen", hint: 'Keep status in state and set aria-pressed={status === "Active"} on the buttons.' }, steps('const read = () => [t.count(".task"), t.attrs("button[aria-pressed]", "aria-pressed")]; const a = read(); await t.press("Active"); const b = read(); await t.press("Done"); return [a, b, read()];', [[4, ["true", "false", "false"]], [3, ["false", "true", "false"]], [1, ["false", "false", "true"]]])),
      run({ id: "search", label: "Search works together with the status", hint: "Use both conditions in one filter." }, steps('await t.type("input[type=search]", "LEARN"); const a = t.texts(".task"); await t.press("Active"); const b = t.texts(".task"); await t.type("input[type=search]", "xyz"); return [a, b, t.count(".task"), t.text(".empty")];', [["Learn Context", "Learn Router"], ["Learn Router"], 0, "Nothing found"])),
      run({ id: "stats", label: "The statistics cover all tasks and follow the checkboxes", hint: "Calculate from tasks, not from the filtered list." }, steps('const a = [t.text(".stats"), t.text(".percent"), t.$("progress").value]; await t.press("Active"); await t.click(".task:nth-child(1) input"); return [a, t.text(".stats"), t.text(".percent"), t.count(".task")];', [["Total: 4, Done: 1, Active: 3", "25%", 25], "Total: 4, Done: 2, Active: 2", "50%", 2])),
      run({ id: "rounding", label: "The percentage is whole, and 0% without tasks", hint: "total === 0 ? 0 : Math.round((done / total) * 100)" }, steps('await t.render("App", { initial: [{ id: 1, title: "A", done: true }, { id: 2, title: "B", done: true }, { id: 3, title: "C", done: false }] }); const a = t.text(".percent"); await t.unmount(); await t.render("App", { initial: [] }); return [a, t.text(".percent"), t.text(".stats")];', ["67%", "0%", "Total: 0, Done: 0, Active: 0"])),
      source({ id: "derived", label: "The filtered list is not stored in state", hint: "Do not call setTasks with a filtered list: calculate it in a variable during render." }, { avoids: ["setTasks\\(\\s*[\\w.]*\\.?filter", "\\[\\s*(visible|filtered)\\w*\\s*,\\s*set"] }),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-task-priority"],
  },
  {
    code: "react-task-reducer",
    lesson: 56,
    title: "Task Manager: one reducer, saved data",
    description: "Move all changes into a pure reducer and keep the tasks after a refresh.",
    difficulty: "ADVANCED",
    learningObjective: "Use useReducer for related changes and synchronise the state with localStorage.",
    instructions: `When many handlers change the same state, a reducer collects the rules in one place: (state, action) => new state.
- tasksReducer(state, action) knows four actions: { type: "add", id, title }, { type: "toggle", id }, { type: "delete", id } and { type: "clear" } (removes the finished tasks). For any other type it returns the same state.
- It is pure: it never changes state or its objects, and it does not create ids.
- App uses useReducer. The list starts from localStorage, key tasks, or is empty when nothing is saved or the text is broken.
- Every change is saved under the same key.
- The page has a form with one input and the button Add, li.task with a checkbox and a button Delete, and the button Clear done.`,
    starterHtml: reactPage("Task Manager"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useReducer, useState } from "react";

export function tasksReducer(state, action) {
  switch (action.type) {
    default:
      return state;
  }
}

export default function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, []);
  const [title, setTitle] = useState("");

  return (
    <main>
      <form>
        <input value={title} onChange={(event) => setTitle(event.target.value)} />
        <button>Add</button>
      </form>
    </main>
  );
}
`,
    checks: [
      run({ id: "reducer", label: "The reducer handles add, toggle, delete and clear", hint: "Return a new array in every case: [...state, task], state.map(…), state.filter(…)." }, steps(`const r = t.use("tasksReducer"); const s = ${REDUCER_STATE}; return [r(s, { type: "add", id: 3, title: "C" }), r(s, { type: "toggle", id: 1 }), r(s, { type: "delete", id: 1 }), r(s, { type: "clear" })];`, [[{ id: 1, title: "A", done: false }, { id: 2, title: "B", done: true }, { id: 3, title: "C", done: false }], [{ id: 1, title: "A", done: true }, { id: 2, title: "B", done: true }], [{ id: 2, title: "B", done: true }], [{ id: 1, title: "A", done: false }]])),
      run({ id: "pure", label: "The reducer changes nothing in the old state", hint: "Use { ...task, done: !task.done } instead of changing task.done." }, steps(`const r = t.use("tasksReducer"); const s = ${REDUCER_STATE}; const text = JSON.stringify(s); s.forEach(Object.freeze); Object.freeze(s); const next = r(s, { type: "add", id: 3, title: "C" }); for (const type of ["toggle", "delete", "clear"]) r(s, { type, id: 1 }); return [next.length, next !== s, JSON.stringify(s) === text, r(s, { type: "unknown" }) === s];`, [3, true, true, true])),
      run({ id: "page", label: "The page works through the reducer", hint: 'dispatch({ type: "add", id: crypto.randomUUID(), title: title.trim() }) and similar calls for the other buttons.' }, steps('for (const name of ["One", "Two", "Three"]) { await t.type("form input", name); await t.submit("form"); } await t.click(".task:nth-child(1) input"); await t.press("Clear done"); const a = t.count(".task"); await t.press("Delete", ".task:nth-child(1) button"); return [a, t.count(".task"), t.text(".task").includes("Three"), t.value("form input")];', [2, 1, true, ""])),
      run({ id: "saved", label: "Changes are saved in localStorage", hint: 'useEffect(() => { localStorage.setItem("tasks", JSON.stringify(tasks)); }, [tasks]);' }, steps('await t.type("form input", "Keep me"); await t.submit("form"); await t.click(".task input"); return (t.stored("tasks") ?? []).map(({ title, done }) => [title, done]);', [["Keep me", true]])),
      run(
        { id: "restored", label: "The saved tasks come back, and broken data does not crash the app", hint: "Give useReducer a third argument: a function that reads localStorage inside try/catch." },
        steps('return [t.count(".task"), t.checked(".task input")];', [1, true], 'localStorage.setItem("tasks", JSON.stringify([{ id: "x", title: "Old", done: true }]));'),
        steps('await t.type("form input", "New"); await t.submit("form"); return t.count(".task");', 1, 'localStorage.setItem("tasks", "[{oops");'),
      ),
    ],
    estimatedMinutes: 45,
    prerequisites: ["react-task-filter-stats"],
  },
  // ─── Lesson 57: React and AI prompts ───
  {
    code: "react-prompt-builder",
    lesson: 57,
    title: "Prompt builder",
    description: "Build a form that assembles a good AI prompt from five parts.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Know the prompt formula and generate text from form state.",
    instructions: `A good prompt has five parts: Context, Task, Constraints, Format and Criteria. The PARTS array describes them. Build the form from the array, not by hand.
- For each part show a label and a textarea whose name is the key of the part.
- pre.prompt shows the ready prompt: for every filled part one line like Task: Write a Hero component. Separate the lines with a line break (\\n). Skip empty parts, and remove spaces around the text.
- p.progress shows how many parts are filled, for example 2 / 5.
- When Task is empty, the prompt makes no sense: show p.error with Describe the task. Otherwise there is no error.
- The button Clear empties all fields.`,
    starterHtml: reactPage("Prompt builder"),
    starterCss: REACT_CSS,
    starterJs: `import { useState } from "react";

const PARTS = [
  { key: "context", label: "Context" },
  { key: "task", label: "Task" },
  { key: "constraints", label: "Constraints" },
  { key: "format", label: "Format" },
  { key: "criteria", label: "Criteria" },
];

export default function App() {
  const [values, setValues] = useState({});

  return (
    <main>
      <h1>Prompt builder</h1>
      <pre className="prompt"></pre>
    </main>
  );
}
`,
    checks: [
      run({ id: "fields", label: "There is a labelled field for each of the five parts", hint: "PARTS.map((part) => <label key={part.key}>{part.label}<textarea name={part.key} … /></label>)" }, steps('return [t.attrs("textarea", "name"), t.texts("label")];', [["context", "task", "constraints", "format", "criteria"], ["Context", "Task", "Constraints", "Format", "Criteria"]])),
      run({ id: "prompt", label: "The prompt joins the filled parts in order, one per line", hint: 'Filter the filled parts, map them to `${label}: ${value.trim()}` and join("\\n").' }, steps('await t.type("[name=criteria]", "Accessible"); await t.type("[name=task]", "  Write a Hero component "); const a = t.$(".prompt").textContent; await t.type("[name=criteria]", "  "); return [a, t.$(".prompt").textContent];', ["Task: Write a Hero component\nCriteria: Accessible", "Task: Write a Hero component"])),
      run({ id: "progress", label: "The progress counts only filled parts", hint: "Count the parts whose trimmed text is not empty." }, steps('const a = t.text(".progress"); await t.type("[name=context]", "React 19"); await t.type("[name=task]", "Review"); await t.type("[name=format]", "   "); return [a, t.text(".progress")];', ["0 / 5", "2 / 5"])),
      run({ id: "task-needed", label: "Without a task the page asks for it", hint: "Show the error only while the task is empty." }, steps('const a = t.text(".error"); await t.type("[name=task]", "Fix a bug"); return [a, t.count(".error")];', ["Describe the task", 0])),
      run({ id: "clear", label: "Clear empties every field", hint: 'Give each textarea value={values[part.key] ?? ""} and set the state to {}.' }, steps('await t.type("[name=task]", "A"); await t.type("[name=format]", "B"); await t.press("Clear"); return [t.value("[name=task]"), t.value("[name=format]"), t.$(".prompt").textContent, t.text(".progress"), t.warnings().length];', ["", "", "", "0 / 5", 0])),
    ],
    estimatedMinutes: 30,
    prerequisites: ["react-task-reducer"],
  },
  {
    code: "react-ai-landing",
    lesson: 57,
    title: "A landing page from a brief",
    description: "Build the sections of an IT company landing page from one data model.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Turn a brief into a component tree and a data model, and reuse small components.",
    instructions: `You asked an AI assistant for a plan, and this is the agreed brief: a data object and four components. An assistant can write the code too, but you must check every requirement.
- Hero takes title and cta and returns section.hero with an h1 and a link with the class cta that leads to #contact.
- Services takes items and returns section.services: each item is an article with an h3 and a p.
- Stats takes items and returns a dl.stats: for each item a dt with the label and a dd with the value.
- Testimonials takes items: each is a blockquote with the text and a cite with the name; the rating is shown as stars in span.stars, for example ★★★★☆ for 4. Give the stars the aria-label 4 of 5.
- An empty list hides its whole section: the component returns null.
- App composes the page from the data object, and ends with a section whose id is contact.`,
    starterHtml: reactPage("IT services"),
    starterCss: REACT_CSS,
    starterJs: `const data = {
  hero: { title: "IT solutions that scale", cta: "Get started" },
  services: [
    { id: 1, title: "Web development", text: "Fast React applications." },
    { id: 2, title: "Cloud", text: "Servers that grow with you." },
    { id: 3, title: "Security", text: "Audits and protection." },
  ],
  stats: [
    { id: 1, label: "Projects", value: "120+" },
    { id: 2, label: "Happy clients", value: "98%" },
  ],
  testimonials: [
    { id: 1, name: "Malika", text: "Delivered on time.", rating: 5 },
    { id: 2, name: "Timur", text: "Great support.", rating: 4 },
  ],
};

function Hero({ title, cta }) {
  return <section className="hero"></section>;
}

export default function App() {
  return <Hero {...data.hero} />;
}
`,
    checks: [
      run({ id: "hero", label: "Hero shows its title and a link to #contact", hint: '<a className="cta" href="#contact">{cta}</a>' }, steps('await t.render("Hero", { title: "Hello", cta: "Call us" }); return [t.text(".hero h1"), t.text(".hero a.cta"), t.attr(".hero a.cta", "href")];', ["Hello", "Call us", "#contact"])),
      run({ id: "services", label: "Services and Stats are built from their items", hint: "Use map in both. In Stats, wrap each dt and dd pair in a div or a Fragment with a key." }, steps('await t.render("Services", { items: [{ id: 1, title: "A", text: "a" }, { id: 2, title: "B", text: "b" }] }); const a = [t.texts(".services article h3"), t.texts(".services article p")]; await t.render("Stats", { items: [{ id: 1, label: "Years", value: "7" }] }); return [a, t.texts(".stats dt"), t.texts(".stats dd"), t.warnings().length];', [[["A", "B"], ["a", "b"]], ["Years"], ["7"], 0])),
      run({ id: "stars", label: "Testimonials show the quote, the name and the stars", hint: '"★".repeat(rating) + "☆".repeat(5 - rating)' }, steps('await t.render("Testimonials", { items: [{ id: 1, name: "Ali", text: "Good", rating: 3 }] }); return [t.text("blockquote").includes("Good"), t.text("cite"), t.text(".stars"), t.attr(".stars", "aria-label")];', [true, "Ali", "★★★☆☆", "3 of 5"])),
      run({ id: "empty", label: "An empty list hides its section", hint: "if (items.length === 0) return null;" }, steps('const seen = []; for (const name of ["Services", "Stats", "Testimonials"]) { await t.render(name, { items: [] }); seen.push(t.$("#root").innerHTML); } return seen;', ["", "", ""])),
      run({ id: "page", label: "App composes the whole page from the data", hint: "Render Hero, Services, Stats, Testimonials and <section id=\"contact\"> in App." }, steps('return [t.count(".hero"), t.count(".services article"), t.count(".stats dd"), t.texts(".stars"), t.count("section#contact")];', [1, 3, 2, ["★★★★★", "★★★★☆"], 1])),
    ],
    estimatedMinutes: 35,
    prerequisites: ["react-prompt-builder"],
  },
  {
    code: "react-ai-code-review",
    lesson: 57,
    title: "Review code written by AI",
    description: "The code looks right and runs, but it has five mistakes. Find and fix them.",
    difficulty: "ADVANCED",
    learningObjective: "Check generated code for the typical React mistakes instead of trusting it.",
    instructions: `An assistant wrote this notes app. It starts without errors, yet users complain. Repair it without removing features.
- Add sometimes does nothing: the list array is changed in place. Create a new array.
- After deleting the first note, the text typed in the comment field of one note appears at another: the key is the index.
- With no notes the page shows 0 instead of p.empty with No notes.
- The clock in p.clock counts faster and faster: the effect starts a new interval after every render and never stops the old one.
- The number of characters in p.length is one step late: it is copied into its own state from the old text. Calculate it during render.
- Keep the page as it is: the same classes, buttons and fields.`,
    starterHtml: reactPage("Notes"),
    starterCss: REACT_CSS,
    starterJs: `import { useEffect, useState } from "react";

export default function App() {
  const [notes, setNotes] = useState([
    { id: 1, text: "Buy a book" },
    { id: 2, text: "Call Malika" },
  ]);
  const [text, setText] = useState("");
  const [length, setLength] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    setInterval(() => setSeconds(seconds + 1), 1000);
  });

  function changeText(value) {
    setText(value);
    setLength(text.length);
  }

  function add() {
    notes.push({ id: Math.max(0, ...notes.map((note) => note.id)) + 1, text });
    setNotes(notes);
  }

  return (
    <main>
      <p className="clock">{seconds}</p>
      <input className="new" value={text} onChange={(event) => changeText(event.target.value)} />
      <p className="length">{length}</p>
      <button onClick={add}>Add</button>
      {notes.length && (
        <ul>
          {notes.map((note, index) => (
            <li className="note" key={index}>
              <span className="text">{note.text}</span>
              <input className="comment" placeholder="Comment" />
              <button onClick={() => setNotes(notes.filter((other) => other.id !== note.id))}>Delete</button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
`,
    checks: [
      run({ id: "mutation", label: "Add always shows the new note", hint: "setNotes([...notes, newNote]) instead of push." }, steps('await t.type(".new", "Third"); await t.press("Add"); return t.texts(".text");', ["Buy a book", "Call Malika", "Third"]), steps('await t.press("Add"); return t.count(".note");', 3)),
      run({ id: "key", label: "A comment stays with its note after a deletion", hint: "Use key={note.id}." }, steps('await t.type(".note:nth-child(1) .comment", "first"); await t.type(".note:nth-child(2) .comment", "second"); await t.press("Delete"); return [t.texts(".text"), t.value(".comment")];', [["Call Malika"], "second"])),
      run({ id: "zero", label: "Without notes the page says No notes", hint: "Compare the length: notes.length > 0 ? <ul>…</ul> : <p className=\"empty\">No notes</p>" }, steps('await t.press("Delete"); await t.press("Delete"); return [t.text(".empty"), t.count("ul")];', ["No notes", 0])),
      run({ id: "clock", label: "The clock has one interval, which is stopped at the end", hint: "Use an empty dependency array, the functional form setSeconds((s) => s + 1) and clearInterval in the cleanup." }, steps('await t.tick(3000); await t.type(".new", "abc"); await t.tick(2000); const time = t.text(".clock"); await t.unmount(); return [time, window.started - window.stopped];', ["5", 0], "window.started = 0; window.stopped = 0; { const start = setInterval; const stop = clearInterval; window.setInterval = (...args) => { window.started++; return start(...args); }; window.clearInterval = (id) => { window.stopped++; return stop(id); }; }")),
      run({ id: "length", label: "The length is always up to date", hint: "Show {text.length} and delete the length state." }, steps('await t.type(".new", "abc"); const a = t.text(".length"); await t.type(".new", "abcde"); return [a, t.text(".length")];', ["3", "5"])),
    ],
    estimatedMinutes: 40,
    prerequisites: ["react-ai-landing"],
  },
];
