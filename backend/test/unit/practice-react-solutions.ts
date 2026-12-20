/** Reference solutions of the React challenges: each must pass every check of its challenge. */
export const REACT_SOLUTIONS: Record<string, string> = {
  "react-first-component": `const tool = "Vite";
export default function App() {
  return (
    <div>
      <h1>Hello, React!</h1>
      <p>Built with {tool}</p>
    </div>
  );
}`,
  "react-root-render": `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
function App() { return <h1>CodeArena is running</h1>; }
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
export default App;`,
  "react-jsx-profile": `const user = { firstName: "Ali", lastName: "Karimov", age: 14, city: "Tashkent" };
export default function App() {
  return (
    <section className="card">
      <h2 className="name">{user.firstName} {user.lastName}</h2>
      <p className="next-year">Next year: {user.age + 1}</p>
      <label htmlFor="city">City</label>
      <input id="city" value={user.city} readOnly />
    </section>
  );
}`,
  "react-portfolio-components": `function Header() { return <header>Ali.dev</header>; }
function Hero() { return <section className="hero"><h1>Frontend developer</h1><button>Contact me</button></section>; }
function Skills() { return <section className="skills"><ul><li>HTML</li><li>CSS</li><li>React</li></ul></section>; }
const Footer = () => <footer>© Ali</footer>;
export default function App() { return <><Header /><Hero /><Skills /><Footer /></>; }`,
  "react-course-card": `function CourseCard({ title, price, duration = "3 months" }) {
  return (
    <article className="course-card">
      <h3>{title}</h3>
      <p className="duration">{duration}</p>
      <p className="price">{price} UZS</p>
    </article>
  );
}
export default function App() {
  return (
    <main>
      <CourseCard title="Frontend" price={450000} duration="6 months" />
      <CourseCard title="Python" price={400000} />
      <CourseCard title="Design" price={350000} duration="4 months" />
    </main>
  );
}`,
  "react-button-variants": `function Button({ children, variant = "primary", disabled, onClick }) {
  return <button className={\`btn btn-\${variant}\`} disabled={disabled} onClick={onClick}>{children}</button>;
}
function Panel({ title, children }) { return <section className="panel"><h2>{title}</h2>{children}</section>; }
export default function App() {
  return <Panel title="Profile"><Button>Save</Button><Button variant="danger">Delete</Button></Panel>;
}`,
  "react-counter": `import { useState } from "react";
export default function App() {
  const [count, setCount] = useState(0);
  return (
    <main>
      <p className="count">{count}</p>
      <button onClick={() => setCount(count + 1)}>+1</button>
      <button disabled={count === 0} onClick={() => setCount(Math.max(0, count - 1))}>-1</button>
      <button disabled={count === 0} onClick={() => setCount(0)}>Reset</button>
    </main>
  );
}`,
  "react-reaction-panel": `import { useState } from "react";
const LIKES = 12;
export default function App() {
  const [points, setPoints] = useState(0);
  const [liked, setLiked] = useState(false);
  const [open, setOpen] = useState(false);
  function addPoint() { setPoints((previous) => previous + 1); }
  function addThree() { addPoint(); addPoint(); addPoint(); }
  return (
    <article>
      <h2>React 19 is here</h2>
      <button className="like" aria-pressed={liked} onClick={() => setLiked(!liked)}>♥ {LIKES + (liked ? 1 : 0)}</button>
      <button onClick={() => setOpen(!open)}>{open ? "Hide details" : "Show details"}</button>
      {open && <p className="details">Actions and more.</p>}
      <p className="points">{points}</p>
      <button onClick={addThree}>+3 points</button>
    </article>
  );
}`,
  "react-welcome-panel": `import { useState } from "react";
function WelcomePanel({ user, unread, onToggle }) {
  return (
    <section className="card">
      <h2>{user ? \`Welcome, \${user.name}!\` : "Please sign in"}</h2>
      {user && unread > 0 && <span className="badge">{unread} new</span>}
      <button onClick={onToggle}>{user ? "Sign out" : "Sign in"}</button>
    </section>
  );
}
export default function App() {
  const [user, setUser] = useState(null);
  return <WelcomePanel user={user} unread={3} onToggle={() => setUser(user ? null : { name: "Ali" })} />;
}`,
  "react-user-cabinet": `const MENUS = { student: ["My courses", "My homework"], admin: ["Users", "Payments", "Settings"] };
function Cabinet({ status, user }) {
  if (status === "loading") return <p className="loading">Loading…</p>;
  if (status === "error") return <p role="alert">Something went wrong</p>;
  if (!user) return <h2>Guest</h2>;
  if (user.blocked) return <h2>Account blocked</h2>;
  return <section><h2>{user.name}</h2><ul>{MENUS[user.role].map((item) => <li key={item}>{item}</li>)}</ul></section>;
}
export default function App() { return <Cabinet status="ready" user={{ name: "Ali", role: "student", blocked: false }} />; }`,
  "react-news-list": `const news = [
  { id: 101, title: "New robotics club", category: "School", views: 120 },
  { id: 102, title: "Chess final today", category: "Sport", views: 340 },
  { id: 103, title: "React workshop", category: "IT", views: 560 },
];
function NewsList({ items }) {
  if (items.length === 0) return <p className="empty">No news yet</p>;
  return <section>{items.map((item) => (
    <article className="news-card" key={item.id}><h3>{item.title}</h3><span className="badge">{item.category}</span><p className="views">{item.views} views</p></article>
  ))}</section>;
}
export default function App() { return <NewsList items={news} />; }`,
  "react-news-filter": `import { useState } from "react";
const news = [
  { id: 1, title: "Robotics club opens", category: "School", views: 120 },
  { id: 2, title: "Chess final today", category: "Sport", views: 340 },
  { id: 3, title: "React workshop", category: "IT", views: 560 },
  { id: 4, title: "School football cup", category: "Sport", views: 410 },
  { id: 5, title: "New computer room", category: "IT", views: 95 },
];
const categories = ["All", ...new Set(news.map((item) => item.category))];
export default function App() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const text = query.trim().toLowerCase();
  const visible = news.filter((item) => item.title.toLowerCase().includes(text) && (category === "All" || item.category === category));
  const popular = [...news].sort((a, b) => b.views - a.views).slice(0, 3);
  return (
    <main>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
      {visible.length === 0 ? <p className="empty">Nothing found</p> : <ul className="results">{visible.map((item) => <li key={item.id}>{item.title}</li>)}</ul>}
      <ol className="popular">{popular.map((item) => <li key={item.id}>{item.title}</li>)}</ol>
    </main>
  );
}`,
  "react-signup-form": `import { useState } from "react";
export default function App() {
  const [form, setForm] = useState({ name: "", course: "Frontend", agree: false });
  const [sent, setSent] = useState(false);
  function handleChange(event) {
    const { name, type, value, checked } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  }
  return (
    <form onSubmit={(event) => { event.preventDefault(); setSent(true); }}>
      <label>Name <input name="name" value={form.name} onChange={handleChange} /></label>
      <select name="course" value={form.course} onChange={handleChange}><option>Frontend</option><option>Backend</option><option>Design</option></select>
      <label><input type="checkbox" name="agree" checked={form.agree} onChange={handleChange} /> I agree</label>
      <p className="preview">{form.name} · {form.course}</p>
      <button disabled={!form.agree}>Sign up</button>
      {sent && <p className="sent">Done</p>}
    </form>
  );
}`,
  "react-form-validation": `import { useState } from "react";
const EMPTY = { name: "", phone: "", age: "", password: "", confirm: "" };
export function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = "At least 2 characters";
  if (!/^\\+998\\d{9}$/.test(form.phone)) errors.phone = "Use +998 and 9 digits";
  const age = Number(form.age);
  if (!Number.isInteger(age) || age < 12 || age > 17) errors.age = "From 12 to 17";
  if (form.password.length < 6) errors.password = "At least 6 characters";
  if (form.confirm !== form.password) errors.confirm = "Passwords differ";
  return errors;
}
export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(false);
  const handleChange = ({ target: { name, value } }) => setForm((previous) => ({ ...previous, [name]: value }));
  function handleSubmit(event) {
    event.preventDefault();
    const found = validate(form);
    const ok = Object.keys(found).length === 0;
    setErrors(found);
    setSuccess(ok);
    if (ok) setForm(EMPTY);
  }
  return (
    <form onSubmit={handleSubmit} noValidate>
      {Object.keys(EMPTY).map((field) => (
        <div key={field}>
          <label>{field}<input name={field} value={form[field]} onChange={handleChange} /></label>
          {errors[field] && <p className="error" id={field + "-error"}>{errors[field]}</p>}
        </div>
      ))}
      <button>Sign up</button>
      {success && <p className="success">Welcome!</p>}
    </form>
  );
}`,
  "react-temperature-sync": `import { useState } from "react";
const round = (x) => String(Math.round(x * 10) / 10);
function TemperatureInput({ id, label, value, onChange }) {
  return <label>{label} <input id={id} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
export default function App() {
  const [{ value, scale }, setTemperature] = useState({ value: "", scale: "c" });
  const empty = value.trim() === "";
  const celsius = scale === "c" ? value : empty ? "" : round(((value - 32) * 5) / 9);
  const fahrenheit = scale === "f" ? value : empty ? "" : round((value * 9) / 5 + 32);
  return (
    <main>
      <TemperatureInput id="celsius" label="Celsius" value={celsius} onChange={(v) => setTemperature({ value: v, scale: "c" })} />
      <TemperatureInput id="fahrenheit" label="Fahrenheit" value={fahrenheit} onChange={(v) => setTemperature({ value: v, scale: "f" })} />
      <p className="state">{!empty && (Number(celsius) >= 100 ? "Water boils" : "Water does not boil")}</p>
    </main>
  );
}`,
  "react-shopping-cart": `import { useState } from "react";
const products = [
  { id: 1, name: "T-shirt", price: 90 },
  { id: 2, name: "Sneakers", price: 250 },
  { id: 3, name: "Backpack", price: 160 },
];
function Products({ items, onAdd }) {
  return <ul>{items.map((p) => <li className="product" key={p.id}>{p.name} {p.price} <button onClick={() => onAdd(p)}>Add</button></li>)}</ul>;
}
function Cart({ items, onChange, onRemove, onClear }) {
  if (items.length === 0) return <p className="empty">Cart is empty</p>;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return (
    <section>
      <ul>{items.map((item) => (
        <li className="cart-item" key={item.id}>{item.name} <button onClick={() => onChange(item.id, -1)}>−</button><span className="qty">{item.quantity}</span><button onClick={() => onChange(item.id, 1)}>+</button><button onClick={() => onRemove(item.id)}>Remove</button></li>
      ))}</ul>
      <p className="total">Total: {total}</p>
      <button onClick={onClear}>Clear</button>
    </section>
  );
}
export default function App() {
  const [cart, setCart] = useState([]);
  const change = (id, by) => setCart((old) => old.map((item) => (item.id === id ? { ...item, quantity: item.quantity + by } : item)).filter((item) => item.quantity > 0));
  const add = (product) => (cart.some((item) => item.id === product.id) ? change(product.id, 1) : setCart([...cart, { ...product, quantity: 1 }]));
  return <main><Products items={products} onAdd={add} /><Cart items={cart} onChange={change} onRemove={(id) => setCart(cart.filter((item) => item.id !== id))} onClear={() => setCart([])} /></main>;
}`,
  "react-title-effect": `import { useEffect, useState } from "react";
export default function App() {
  const [count, setCount] = useState(0);
  const [text, setText] = useState("");
  useEffect(() => {
    document.title = "(" + count + ") Messages";
    console.log("title updated");
  }, [count]);
  useEffect(() => { console.log("ready"); }, []);
  return (
    <main>
      <p className="count">{count}</p>
      <button onClick={() => setCount(count + 1)}>New message</button>
      <input value={text} onChange={(event) => setText(event.target.value)} />
    </main>
  );
}`,
  "react-live-timer": `import { useEffect, useState } from "react";
const two = (n) => String(n).padStart(2, "0");
function Timer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => { console.log("tick"); setSeconds((s) => s + 1); }, 1000);
    return () => clearInterval(id);
  }, []);
  return <p className="time">{two(Math.floor(seconds / 60))}:{two(seconds % 60)}</p>;
}
export default function App() {
  const [visible, setVisible] = useState(true);
  return <main><button onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>{visible && <Timer />}</main>;
}`,
  "react-pomodoro": `import { useEffect, useState } from "react";
const WORK = 25 * 60;
const BREAK = 5 * 60;
const START = { mode: "Work", left: WORK };
const step = ({ mode, left }) => (left > 1 ? { mode, left: left - 1 } : mode === "Work" ? { mode: "Break", left: BREAK } : START);
const two = (n) => String(n).padStart(2, "0");
export default function App() {
  const [timer, setTimer] = useState(START);
  const [running, setRunning] = useState(false);
  const time = two(Math.floor(timer.left / 60)) + ":" + two(timer.left % 60);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTimer(step), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => { document.title = running ? time + " " + timer.mode : "Pomodoro"; }, [running, time, timer.mode]);
  return (
    <main>
      <p className="mode">{timer.mode}</p>
      <p className="time">{time}</p>
      <button onClick={() => setRunning(!running)}>{running ? "Pause" : "Start"}</button>
      <button onClick={() => { setRunning(false); setTimer(START); }}>Reset</button>
    </main>
  );
}`,
  "react-countries-load": `import { useEffect, useState } from "react";
export default function App() {
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/countries");
        if (!response.ok) throw new Error("HTTP " + response.status);
        setCountries(await response.json());
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);
  return (
    <main>
      <h1>Countries</h1>
      {loading && <p className="loading">Loading…</p>}
      {failed && <p role="alert">Could not load countries</p>}
      <ul>{countries.map((c) => <li className="country" key={c.code}><strong>{c.name}</strong> <span className="capital">{c.capital}</span></li>)}</ul>
    </main>
  );
}`,
  "react-countries-explorer": `import { useEffect, useState } from "react";
export default function App() {
  const [countries, setCountries] = useState([]);
  const [status, setStatus] = useState("loading");
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("All");
  const [chosen, setChosen] = useState(null);
  async function load() {
    setStatus("loading");
    try {
      const response = await fetch("/api/countries");
      if (!response.ok) throw new Error("HTTP " + response.status);
      setCountries(await response.json());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }
  useEffect(() => { load(); }, []);
  if (status === "loading") return <p className="loading">Loading…</p>;
  if (status === "error") return <div><p role="alert">Could not load</p><button onClick={load}>Try again</button></div>;
  const visible = countries.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) && (region === "All" || c.region === region));
  const regions = ["All", ...new Set(countries.map((c) => c.region))];
  return (
    <main>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <select value={region} onChange={(e) => setRegion(e.target.value)}>{regions.map((r) => <option key={r}>{r}</option>)}</select>
      {visible.length === 0 && <p className="empty">Nothing found</p>}
      <ul>{visible.map((c) => <li className="country" key={c.code}><button onClick={() => setChosen(c)}>{c.name}</button></li>)}</ul>
      {chosen && <section className="detail"><h2>{chosen.name}</h2><p>{chosen.capital}</p><p>{chosen.population} million</p><button onClick={() => setChosen(null)}>Close</button></section>}
    </main>
  );
}`,
  "react-router-pages": `import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router";
const Home = () => <h1>Home</h1>;
const News = () => <h1>News</h1>;
const About = () => <h1>About</h1>;
const NotFound = () => <><h1>Page not found</h1><Link to="/">Go home</Link></>;
export default function App() {
  return (
    <BrowserRouter>
      <nav><NavLink to="/" end>Home</NavLink><NavLink to="/news">News</NavLink><NavLink to="/about">About</NavLink></nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/news" element={<News />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}`,
  "react-router-news-detail": `import { BrowserRouter, Link, Navigate, Outlet, Route, Routes, useNavigate, useParams } from "react-router";
const news = [
  { id: 1, title: "Chess final today", category: "sport", text: "The final starts at 15:00." },
  { id: 2, title: "React workshop", category: "it", text: "Bring your laptop." },
  { id: 3, title: "Football cup", category: "sport", text: "Eight teams take part." },
];
const Layout = () => <><header><Link to="/news">News</Link></header><Outlet /><footer>© CodeArena</footer></>;
const Titles = ({ items }) => <ul>{items.map((item) => <li key={item.id}><Link to={"/news/" + item.id}>{item.title}</Link></li>)}</ul>;
function Category() {
  const { name } = useParams();
  return <><h1>{name}</h1><Titles items={news.filter((item) => item.category === name)} /></>;
}
function Article() {
  const { id } = useParams();
  const navigate = useNavigate();
  const item = news.find((x) => x.id === Number(id));
  if (!item) return <h1>News not found</h1>;
  return <article><h1>{item.title}</h1><p className="text">{item.text}</p><Link to={"/category/" + item.category}>{item.category}</Link><button onClick={() => navigate(-1)}>Back</button></article>;
}
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/news" replace />} />
          <Route path="/news" element={<><h1>News</h1><Titles items={news} /></>} />
          <Route path="/news/:id" element={<Article />} />
          <Route path="/category/:name" element={<Category />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}`,
  "react-theme-context": `import { createContext, useContext, useEffect, useState } from "react";
const ThemeContext = createContext(null);
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") ?? "light");
  useEffect(() => { localStorage.setItem("theme", theme); }, [theme]);
  const toggleTheme = () => setTheme((old) => (old === "light" ? "dark" : "light"));
  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}
function useTheme() { return useContext(ThemeContext); }
function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>{theme === "light" ? "Dark mode" : "Light mode"}</button>;
}
function Header() { return <header><ThemeButton /></header>; }
function Page() {
  const { theme } = useTheme();
  return <main className={theme}><Header /><p>Choose your theme.</p></main>;
}
export default function App() { return <ThemeProvider><Page /></ThemeProvider>; }`,
  "react-user-context": `import { createContext, useContext, useState } from "react";
const UserContext = createContext(null);
function UserProvider({ children }) {
  const [user, setUser] = useState(null);
  const login = (name) => { if (name.trim()) setUser({ name: name.trim(), role: "student" }); };
  return <UserContext.Provider value={{ user, login, logout: () => setUser(null) }}>{children}</UserContext.Provider>;
}
function useUser() {
  const value = useContext(UserContext);
  if (value === null) throw new Error("useUser must be used inside UserProvider");
  return value;
}
function Navbar() {
  const { user, logout } = useUser();
  return <nav><span className="who">{user ? user.name : "Guest"}</span>{user && <button onClick={logout}>Sign out</button>}</nav>;
}
function LoginForm() {
  const { login } = useUser();
  const [name, setName] = useState("");
  return <form onSubmit={(event) => { event.preventDefault(); login(name); }}><input value={name} onChange={(event) => setName(event.target.value)} /><button>Sign in</button></form>;
}
function Dashboard() {
  const { user } = useUser();
  return user ? <h2>{user.name}'s courses</h2> : <><p className="locked">Sign in to see your courses</p><LoginForm /></>;
}
export default function App() { return <UserProvider><Navbar /><Dashboard /></UserProvider>; }`,
  "react-use-toggle": `import { useEffect, useState } from "react";
export function useToggle(initial = false) {
  const [value, setValue] = useState(initial);
  return [value, () => setValue((v) => !v)];
}
export function useDocumentTitle(title) { useEffect(() => { document.title = title; }, [title]); }
export default function App() {
  const [menuOpen, toggleMenu] = useToggle();
  const [dark, toggleDark] = useToggle();
  useDocumentTitle(menuOpen ? "Menu open" : "CodeArena");
  return <main className={dark ? "dark" : "light"}><button onClick={toggleMenu}>Menu</button><button onClick={toggleDark}>Theme</button>{menuOpen && <nav>Courses</nav>}</main>;
}`,
  "react-use-local-storage": `import { useEffect, useState } from "react";
const news = [
  { id: 1, title: "Chess final today" },
  { id: 2, title: "React workshop" },
  { id: 3, title: "Football cup" },
];
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const text = localStorage.getItem(key);
      return text === null ? initial : JSON.parse(text);
    } catch {
      return initial;
    }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}
export default function App() {
  const [saved, setSaved] = useLocalStorage("saved", []);
  const toggle = (id) => setSaved((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  return (
    <main>
      <p className="count">Saved: {saved.length}</p>
      <ul>{news.map((item) => <li className="news" key={item.id}>{item.title} <button onClick={() => toggle(item.id)}>{saved.includes(item.id) ? "Saved" : "Save"}</button></li>)}</ul>
      {saved.length === 0 ? <p className="empty">Nothing saved yet</p> : <ul className="saved">{news.filter((item) => saved.includes(item.id)).map((item) => <li key={item.id}>{item.title}</li>)}</ul>}
    </main>
  );
}`,
  "react-task-add": `import { useState } from "react";
export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Study");
  const [error, setError] = useState(false);
  const [nextId, setNextId] = useState(1);
  function add(event) {
    event.preventDefault();
    if (!title.trim()) return setError(true);
    setTasks([...tasks, { id: nextId, title: title.trim(), category, done: false }]);
    setNextId(nextId + 1);
    setTitle("");
    setError(false);
  }
  return (
    <main>
      <form onSubmit={add}>
        <input name="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <select name="category" value={category} onChange={(e) => setCategory(e.target.value)}><option>Study</option><option>Home</option><option>Sport</option></select>
        <button>Add task</button>
      </form>
      {error && <p className="error">Write a title</p>}
      {tasks.length === 0 && <p className="empty">No tasks yet</p>}
      <ul>{tasks.map((task) => <li className="task" key={task.id}><span className="title">{task.title}</span> <span className="badge">{task.category}</span></li>)}</ul>
    </main>
  );
}`,
  "react-task-toggle-delete": `import { useState } from "react";
const START = [
  { id: 1, title: "Learn props", done: true },
  { id: 2, title: "Learn state", done: false },
  { id: 3, title: "Build a project", done: false },
];
function TaskItem({ task, onToggle, onDelete }) {
  return <li className={task.done ? "task done" : "task"}><label><input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} />{task.title}</label> <button onClick={() => onDelete(task.id)}>Delete</button></li>;
}
export default function App() {
  const [tasks, setTasks] = useState(START);
  const left = tasks.filter((task) => !task.done).length;
  return (
    <main>
      <ul>{tasks.map((task) => <TaskItem key={task.id} task={task} onToggle={(id) => setTasks(tasks.map((x) => (x.id === id ? { ...x, done: !x.done } : x)))} onDelete={(id) => setTasks(tasks.filter((x) => x.id !== id))} />)}</ul>
      <p className="left">{left} {left === 1 ? "task" : "tasks"} left</p>
      <button disabled={left === tasks.length} onClick={() => setTasks(tasks.filter((x) => !x.done))}>Clear completed</button>
    </main>
  );
}`,
  "react-task-edit": `import { useState } from "react";
const START = [
  { id: 1, title: "Learn hooks" },
  { id: 2, title: "Read the docs" },
];
function Editor({ title, onSave, onCancel }) {
  const [draft, setDraft] = useState(title);
  const save = () => { if (draft.trim()) onSave(draft.trim()); };
  function onKeyDown(event) {
    if (event.key === "Enter") save();
    if (event.key === "Escape") onCancel();
  }
  return <><input className="edit" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={onKeyDown} /><button onClick={save}>Save</button><button onClick={onCancel}>Cancel</button></>;
}
export default function App() {
  const [tasks, setTasks] = useState(START);
  const [editingId, setEditingId] = useState(null);
  function save(id, title) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, title } : task)));
    setEditingId(null);
  }
  return (
    <ul>{tasks.map((task) => (
      <li className="task" key={task.id}>
        {editingId === task.id ? <Editor title={task.title} onSave={(title) => save(task.id, title)} onCancel={() => setEditingId(null)} /> : <><span className="title">{task.title}</span><button onClick={() => setEditingId(task.id)}>Edit</button></>}
      </li>
    ))}</ul>
  );
}`,
  "react-task-priority": `const TODAY = "2026-05-20";
const tasks = [
  { id: 1, title: "Read a chapter", priority: "low", deadline: "2026-05-25", done: false },
  { id: 2, title: "Fix the login bug", priority: "high", deadline: "2026-05-22", done: false },
  { id: 3, title: "Prepare the demo", priority: "high", deadline: "2026-05-19", done: false },
  { id: 4, title: "Write the README", priority: "medium", deadline: "2026-05-18", done: true },
];
const ORDER = { high: 0, medium: 1, low: 2 };
function TaskBoard({ tasks, today }) {
  const isOverdue = (task) => !task.done && task.deadline < today;
  const sorted = [...tasks].sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || a.deadline.localeCompare(b.deadline));
  return (
    <section>
      <p className="overdue-count">Overdue: {tasks.filter(isOverdue).length}</p>
      <ul>{sorted.map((task) => (
        <li className={isOverdue(task) ? "task overdue" : "task"} key={task.id}>
          <span className="title">{task.title}</span> <span className={\`badge priority-\${task.priority}\`}>{task.priority}</span> <time dateTime={task.deadline}>{task.deadline}</time>
          {isOverdue(task) && <span className="warning">Overdue</span>}
        </li>
      ))}</ul>
    </section>
  );
}
export default function App() { return <TaskBoard tasks={tasks} today={TODAY} />; }`,
  "react-task-filter-stats": `import { useState } from "react";
const START = [
  { id: 1, title: "Learn Context", done: true },
  { id: 2, title: "Learn Router", done: false },
  { id: 3, title: "Build a dashboard", done: false },
  { id: 4, title: "Deploy the project", done: false },
];
export default function App({ initial = START }) {
  const [tasks, setTasks] = useState(initial);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const shown = tasks.filter((task) => task.title.toLowerCase().includes(query.toLowerCase()) && (status === "All" || task.done === (status === "Done")));
  const done = tasks.filter((task) => task.done).length;
  const percent = tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100);
  return (
    <main>
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      {["All", "Active", "Done"].map((name) => <button key={name} aria-pressed={status === name} onClick={() => setStatus(name)}>{name}</button>)}
      <p className="stats">Total: {tasks.length}, Done: {done}, Active: {tasks.length - done}</p>
      <progress max={100} value={percent} />
      <p className="percent">{percent}%</p>
      {shown.length === 0 && <p className="empty">Nothing found</p>}
      <ul>{shown.map((task) => <li className="task" key={task.id}><input type="checkbox" checked={task.done} onChange={() => setTasks(tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)))} />{task.title}</li>)}</ul>
    </main>
  );
}`,
  "react-task-reducer": `import { useEffect, useReducer, useState } from "react";
export function tasksReducer(state, action) {
  switch (action.type) {
    case "add": return [...state, { id: action.id, title: action.title, done: false }];
    case "toggle": return state.map((task) => (task.id === action.id ? { ...task, done: !task.done } : task));
    case "delete": return state.filter((task) => task.id !== action.id);
    case "clear": return state.filter((task) => !task.done);
    default: return state;
  }
}
function load() {
  try { return JSON.parse(localStorage.getItem("tasks")) ?? []; } catch { return []; }
}
export default function App() {
  const [tasks, dispatch] = useReducer(tasksReducer, null, load);
  const [title, setTitle] = useState("");
  useEffect(() => { localStorage.setItem("tasks", JSON.stringify(tasks)); }, [tasks]);
  function add(event) {
    event.preventDefault();
    if (!title.trim()) return;
    dispatch({ type: "add", id: crypto.randomUUID(), title: title.trim() });
    setTitle("");
  }
  return (
    <main>
      <form onSubmit={add}><input value={title} onChange={(event) => setTitle(event.target.value)} /><button>Add</button></form>
      <ul>{tasks.map((task) => <li className="task" key={task.id}><input type="checkbox" checked={task.done} onChange={() => dispatch({ type: "toggle", id: task.id })} />{task.title}<button onClick={() => dispatch({ type: "delete", id: task.id })}>Delete</button></li>)}</ul>
      <button onClick={() => dispatch({ type: "clear" })}>Clear done</button>
    </main>
  );
}`,
  "react-prompt-builder": `import { useState } from "react";
const PARTS = [
  { key: "context", label: "Context" },
  { key: "task", label: "Task" },
  { key: "constraints", label: "Constraints" },
  { key: "format", label: "Format" },
  { key: "criteria", label: "Criteria" },
];
export default function App() {
  const [values, setValues] = useState({});
  const textOf = (key) => (values[key] ?? "").trim();
  const filled = PARTS.filter((part) => textOf(part.key));
  return (
    <main>
      {PARTS.map((part) => <label key={part.key}>{part.label}<textarea name={part.key} value={values[part.key] ?? ""} onChange={(e) => setValues({ ...values, [part.key]: e.target.value })} /></label>)}
      <p className="progress">{filled.length} / {PARTS.length}</p>
      {!textOf("task") && <p className="error">Describe the task</p>}
      <pre className="prompt">{filled.map((part) => \`\${part.label}: \${textOf(part.key)}\`).join("\\n")}</pre>
      <button onClick={() => setValues({})}>Clear</button>
    </main>
  );
}`,
  "react-ai-landing": `const data = {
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
function Hero({ title, cta }) { return <section className="hero"><h1>{title}</h1><a className="cta" href="#contact">{cta}</a></section>; }
function Services({ items }) {
  if (items.length === 0) return null;
  return <section className="services">{items.map((item) => <article key={item.id}><h3>{item.title}</h3><p>{item.text}</p></article>)}</section>;
}
function Stats({ items }) {
  if (items.length === 0) return null;
  return <dl className="stats">{items.map((item) => <div key={item.id}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}
function Testimonials({ items }) {
  if (items.length === 0) return null;
  return <section>{items.map((item) => <blockquote key={item.id}><p>{item.text}</p><cite>{item.name}</cite><span className="stars" role="img" aria-label={item.rating + " of 5"}>{"★".repeat(item.rating) + "☆".repeat(5 - item.rating)}</span></blockquote>)}</section>;
}
export default function App() {
  return <><Hero {...data.hero} /><Services items={data.services} /><Stats items={data.stats} /><Testimonials items={data.testimonials} /><section id="contact">Contact us</section></>;
}`,
  "react-ai-code-review": `import { useEffect, useState } from "react";
export default function App() {
  const [notes, setNotes] = useState([
    { id: 1, text: "Buy a book" },
    { id: 2, text: "Call Malika" },
  ]);
  const [text, setText] = useState("");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const add = () => setNotes([...notes, { id: Math.max(0, ...notes.map((note) => note.id)) + 1, text }]);
  return (
    <main>
      <p className="clock">{seconds}</p>
      <input className="new" value={text} onChange={(event) => setText(event.target.value)} />
      <p className="length">{text.length}</p>
      <button onClick={add}>Add</button>
      {notes.length > 0 ? (
        <ul>
          {notes.map((note) => (
            <li className="note" key={note.id}>
              <span className="text">{note.text}</span>
              <input className="comment" placeholder="Comment" />
              <button onClick={() => setNotes(notes.filter((other) => other.id !== note.id))}>Delete</button>
            </li>
          ))}
        </ul>
      ) : <p className="empty">No notes</p>}
    </main>
  );
}`,
  "react-admin-sidebar": `import { useEffect, useState } from "react";
const PAGES = ["Dashboard", "Students", "Courses", "Payments"];
function Sidebar({ active, open, onSelect }) {
  return <nav className={open ? "open" : ""}>{PAGES.map((page) => <button key={page} aria-current={page === active ? "page" : undefined} onClick={() => onSelect(page)}>{page}</button>)}</nav>;
}
function Topbar({ open, onMenu }) { return <header><button aria-expanded={open} onClick={onMenu}>Menu</button></header>; }
export default function App() {
  const [active, setActive] = useState("Dashboard");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return <><Topbar open={open} onMenu={() => setOpen(!open)} /><Sidebar active={active} open={open} onSelect={(page) => { setActive(page); setOpen(false); }} /><main><h1>{active}</h1></main></>;
}`,
  "react-data-table": `import { useState } from "react";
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
const compare = (a, b) => (typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b)));
function DataTable({ columns, rows, emptyText }) {
  const [sort, setSort] = useState({ key: null, direction: "ascending" });
  if (rows.length === 0) return <p className="empty">{emptyText}</p>;
  const sorted = [...rows];
  if (sort.key) sorted.sort((a, b) => compare(a[sort.key], b[sort.key]) * (sort.direction === "ascending" ? 1 : -1));
  const sortBy = (key) => setSort({ key, direction: sort.key === key && sort.direction === "ascending" ? "descending" : "ascending" });
  return (
    <table>
      <thead><tr>{columns.map((column) => <th key={column.key} aria-sort={sort.key === column.key ? sort.direction : undefined}><button onClick={() => sortBy(column.key)}>{column.label}</button></th>)}</tr></thead>
      <tbody>{sorted.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody>
    </table>
  );
}
export default function App() { return <DataTable columns={columns} rows={students} emptyText="No students" />; }`,
  "react-admin-students": `import { useState } from "react";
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
function StatCard({ label, value }) { return <article className="stat"><h3>{label}</h3><p>{value}</p></article>; }
export default function App() {
  const [filters, setFilters] = useState({ query: "", course: "All", status: "All" });
  const [page, setPage] = useState(1);
  const change = (name) => (event) => { setFilters({ ...filters, [name]: event.target.value }); setPage(1); };
  const found = students.filter((s) => s.name.toLowerCase().includes(filters.query.toLowerCase()) && (filters.course === "All" || s.course === filters.course) && (filters.status === "All" || s.status === filters.status));
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  return (
    <main>
      <StatCard label="Students" value={students.length} />
      <StatCard label="Active" value={students.filter((s) => s.status === "active").length} />
      <StatCard label="Average score" value={Math.round(students.reduce((sum, s) => sum + s.score, 0) / students.length)} />
      <input type="search" value={filters.query} onChange={change("query")} />
      <select name="course" value={filters.course} onChange={change("course")}>{["All", ...new Set(students.map((s) => s.course))].map((c) => <option key={c}>{c}</option>)}</select>
      <select name="status" value={filters.status} onChange={change("status")}><option>All</option><option>active</option><option>paused</option></select>
      {found.length === 0 && <p className="empty">No students</p>}
      <table><tbody>{found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((s) => <tr key={s.id}><td>{s.name}</td><td>{s.course}</td></tr>)}</tbody></table>
      <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
      <p className="page">Page {page} of {pages}</p>
      <button disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button>
    </main>
  );
}`,
  "react-expense-balance": `const transactions = [
  { id: 1, type: "income", amount: 500000, category: "salary", note: "Scholarship" },
  { id: 2, type: "expense", amount: 75000, category: "food", note: "Lunch" },
  { id: 3, type: "expense", amount: 20000, category: "transport", note: "Metro" },
];
export function totals(transactions) {
  const sum = (type) => transactions.filter((item) => item.type === type).reduce((total, item) => total + item.amount, 0);
  const income = sum("income");
  const expense = sum("expense");
  return { income, expense, balance: income - expense };
}
function Summary({ transactions }) {
  const { income, expense, balance } = totals(transactions);
  return <section className="summary"><p className="income">{income}</p><p className="expense">{expense}</p><p className={balance < 0 ? "balance negative" : "balance"}>{balance}</p></section>;
}
function TransactionList({ transactions }) {
  if (transactions.length === 0) return <p className="empty">No transactions yet</p>;
  return <ul>{transactions.map((item) => <li className="transaction" key={item.id}><span className="note">{item.note}</span> <span className="amount">{item.type === "income" ? "+" : "-"}{item.amount}</span></li>)}</ul>;
}
export default function App() { return <main><Summary transactions={transactions} /><TransactionList transactions={transactions} /></main>; }`,
  "react-expense-form": `import { useState } from "react";
const EMPTY = { type: "expense", amount: "", note: "" };
export default function App() {
  const [transactions, setTransactions] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const balance = transactions.reduce((sum, item) => sum + (item.type === "income" ? item.amount : -item.amount), 0);
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  function submit(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    const found = [];
    if (!Number.isFinite(amount) || amount <= 0) found.push("The amount must be above 0");
    if (!form.note.trim()) found.push("Write a note");
    if (found.length === 0 && form.type === "expense" && amount > balance) found.push("Not enough money");
    setErrors(found);
    if (found.length > 0) return;
    setTransactions([{ id: transactions.length + 1, type: form.type, amount, note: form.note.trim() }, ...transactions]);
    setForm({ ...form, amount: "", note: "" });
  }
  return (
    <main>
      <p className="balance">Balance: {balance}</p>
      <form onSubmit={submit}>
        <select name="type" value={form.type} onChange={change}><option>expense</option><option>income</option></select>
        <input name="amount" value={form.amount} onChange={change} />
        <input name="note" value={form.note} onChange={change} />
        <button>Add</button>
      </form>
      {errors.map((error) => <p className="error" key={error}>{error}</p>)}
      <ul>{transactions.map((item) => <li className="transaction" key={item.id}><span className="note">{item.note}</span><span className="amount">{item.type === "income" ? "+" : "-"}{item.amount}</span></li>)}</ul>
    </main>
  );
}`,
  "react-expense-manager": `import { useEffect, useState } from "react";
const CATEGORIES = ["food", "transport", "study"];
const EMPTY = { amount: "", category: "food", note: "" };
function load() {
  try { return JSON.parse(localStorage.getItem("expenses")) ?? []; } catch { return []; }
}
export default function App() {
  const [expenses, setExpenses] = useState(load);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("All");
  useEffect(() => { localStorage.setItem("expenses", JSON.stringify(expenses)); }, [expenses]);
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  function finish() { setForm(EMPTY); setEditingId(null); }
  function submit(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) return;
    const data = { amount, category: form.category, note: form.note.trim() };
    if (editingId === null) setExpenses([...expenses, { id: Math.max(0, ...expenses.map((x) => x.id)) + 1, ...data }]);
    else setExpenses(expenses.map((x) => (x.id === editingId ? { ...x, ...data } : x)));
    finish();
  }
  function edit({ id, amount, category, note }) { setEditingId(id); setForm({ amount: String(amount), category, note }); }
  function remove(id) { setExpenses(expenses.filter((x) => x.id !== id)); if (id === editingId) finish(); }
  const total = expenses.reduce((sum, x) => sum + x.amount, 0);
  const stats = CATEGORIES.map((name) => ({ name, sum: expenses.filter((x) => x.category === name).reduce((sum, x) => sum + x.amount, 0) })).filter((x) => x.sum > 0).sort((a, b) => b.sum - a.sum);
  return (
    <main>
      <form onSubmit={submit}>
        <input name="amount" value={form.amount} onChange={change} />
        <select name="category" value={form.category} onChange={change}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input name="note" value={form.note} onChange={change} />
        <button>{editingId === null ? "Add" : "Save"}</button>
      </form>
      <select name="filter" value={filter} onChange={(event) => setFilter(event.target.value)}>{["All", ...CATEGORIES].map((c) => <option key={c}>{c}</option>)}</select>
      <ul>{expenses.filter((x) => filter === "All" || x.category === filter).map((x) => <li className="expense" key={x.id}>{x.note} {x.amount} <button onClick={() => edit(x)}>Edit</button><button onClick={() => remove(x.id)}>Delete</button></li>)}</ul>
      <ul>{stats.map(({ name, sum }) => <li className="category" key={name}>{name}: {sum} ({Math.round((sum / total) * 100)}%)</li>)}</ul>
    </main>
  );
}`,
  "react-catalog-load": `import { useEffect, useState } from "react";
function ProductCard({ product }) { return <article className="product"><h3>{product.title}</h3><p className="price">\${product.price}</p><span className="badge">{product.category}</span></article>; }
export default function App() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState("loading");
  async function load() {
    setStatus("loading");
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error(response.status);
      setProducts(await response.json());
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }
  useEffect(() => { load(); }, []);
  return (
    <main>
      {status === "loading" && [1, 2, 3].map((n) => <div className="skeleton" key={n} />)}
      {status === "error" && <><p role="alert">Could not load products</p><button onClick={load}>Try again</button></>}
      {status === "ready" && products.length === 0 && <p className="empty">The catalog is empty</p>}
      {status === "ready" && products.map((product) => <ProductCard key={product.id} product={product} />)}
    </main>
  );
}`,
  "react-catalog-filters": `import { useEffect, useState } from "react";
const NO_FILTERS = { query: "", category: "all", sort: "none" };
const ORDERS = { cheap: (a, b) => a.price - b.price, expensive: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating };
export function applyFilters(products, { query, category, sort }) {
  const text = query.trim().toLowerCase();
  const found = products.filter((p) => p.title.toLowerCase().includes(text) && (category === "all" || p.category === category));
  return ORDERS[sort] ? found.sort(ORDERS[sort]) : found;
}
export default function App() {
  const [products, setProducts] = useState(null);
  const [filters, setFilters] = useState(NO_FILTERS);
  useEffect(() => { fetch("/api/products").then((r) => r.json()).then(setProducts); }, []);
  if (!products) return <p className="loading">Loading…</p>;
  const visible = applyFilters(products, filters);
  const change = (name) => (event) => setFilters({ ...filters, [name]: event.target.value });
  return (
    <main>
      <input type="search" value={filters.query} onChange={change("query")} />
      <select name="category" value={filters.category} onChange={change("category")}>{["all", ...new Set(products.map((p) => p.category))].map((c) => <option key={c}>{c}</option>)}</select>
      <select name="sort" value={filters.sort} onChange={change("sort")}>{["none", "cheap", "expensive", "rating"].map((c) => <option key={c}>{c}</option>)}</select>
      <p className="count">{visible.length} {visible.length === 1 ? "product" : "products"}</p>
      {visible.length === 0 && <><p className="empty">No products match</p><button onClick={() => setFilters(NO_FILTERS)}>Clear filters</button></>}
      {visible.map((p) => <article className="product" key={p.id}><h3>{p.title}</h3></article>)}
    </main>
  );
}`,
  "react-catalog-favorites": `import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router";
function Heart({ on, onToggle }) { return <button className="favorite" aria-pressed={on} onClick={onToggle}>{on ? "♥" : "♡"}</button>; }
function Cards({ items, favorites, onToggle }) {
  return items.map((p) => <article className="product" key={p.id}><Link to={"/products/" + p.id}>{p.title}</Link><Heart on={favorites.includes(p.id)} onToggle={() => onToggle(p.id)} /></article>);
}
function Detail({ products, favorites, onToggle }) {
  const { id } = useParams();
  const product = products.find((p) => p.id === Number(id));
  if (!product) return <h1>Product not found</h1>;
  return <section><h1>{product.title}</h1><p>\${product.price}</p><p className="rating">{product.rating}</p><Heart on={favorites.includes(product.id)} onToggle={() => onToggle(product.id)} /></section>;
}
function load() { try { return JSON.parse(localStorage.getItem("favorites")) ?? []; } catch { return []; } }
export default function App() {
  const [products, setProducts] = useState(null);
  const [favorites, setFavorites] = useState(load);
  useEffect(() => { fetch("/api/products").then((r) => r.json()).then(setProducts); }, []);
  useEffect(() => { localStorage.setItem("favorites", JSON.stringify(favorites)); }, [favorites]);
  const onToggle = (id) => setFavorites((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  const shared = { favorites, onToggle };
  return (
    <BrowserRouter>
      <nav><Link to="/">Catalog</Link><Link to="/favorites">Favorites</Link><span className="favorites-count">{favorites.length}</span></nav>
      {!products ? <p className="loading">Loading…</p> : (
        <Routes>
          <Route path="/" element={<Cards items={products} {...shared} />} />
          <Route path="/products/:id" element={<Detail products={products} {...shared} />} />
          <Route path="/favorites" element={favorites.length === 0 ? <p className="empty">No favorites yet</p> : <Cards items={products.filter((p) => favorites.includes(p.id))} {...shared} />} />
        </Routes>
      )}
    </BrowserRouter>
  );
}`,
  "react-news-home": `import { useEffect, useState } from "react";
import { BrowserRouter, NavLink, Route, Routes, useParams } from "react-router";
const Card = ({ item }) => <article className="news-card"><h3>{item.title}</h3><p>{item.summary}</p></article>;
function Home({ news }) {
  const [lead, ...rest] = news;
  return <>{lead && <article className="lead"><h2>{lead.title}</h2><p>{lead.summary}</p></article>}{rest.map((item) => <Card key={item.id} item={item} />)}</>;
}
function Category({ news }) {
  const { name } = useParams();
  const items = news.filter((item) => item.category === name);
  return <><h1>{name}</h1>{items.length === 0 && <p className="empty">No news in this category</p>}{items.map((item) => <Card key={item.id} item={item} />)}</>;
}
export default function App() {
  const [news, setNews] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/api/news").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(setNews).catch(() => setFailed(true));
  }, []);
  if (failed) return <p role="alert">Could not load the news</p>;
  return (
    <BrowserRouter>
      <nav><NavLink to="/" end>Home</NavLink>{news && [...new Set(news.map((item) => item.category))].map((name) => <NavLink key={name} to={"/category/" + name}>{name}</NavLink>)}</nav>
      {!news ? <p className="loading">Loading…</p> : <Routes><Route path="/" element={<Home news={news} />} /><Route path="/category/:name" element={<Category news={news} />} /></Routes>}
    </BrowserRouter>
  );
}`,
  "react-news-article": `import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useParams } from "react-router";
const LAST_ID = 4;
function ArticlePage() {
  const { id } = useParams();
  const [state, setState] = useState({ status: "loading" });
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading" });
    (async () => {
      try {
        const response = await fetch(\`/api/news/\${id}\`, { signal: controller.signal });
        if (response.status === 404) return setState({ status: "missing" });
        if (!response.ok) throw new Error(response.status);
        setState({ status: "ready", article: await response.json() });
      } catch (error) {
        if (error.name !== "AbortError") setState({ status: "error" });
      }
    })();
    return () => controller.abort();
  }, [id]);
  const n = Number(id);
  return (
    <>
      {state.status === "loading" && <p className="loading">Loading…</p>}
      {state.status === "missing" && <h1>Article not found</h1>}
      {state.status === "error" && <p role="alert">Could not load the article</p>}
      {state.status === "ready" && <article><h1>{state.article.title}</h1><p className="text">{state.article.text}</p></article>}
      {n > 1 && <Link to={"/article/" + (n - 1)}>Previous</Link>} {n < LAST_ID && <Link to={"/article/" + (n + 1)}>Next</Link>}
    </>
  );
}
export default function App() {
  return <BrowserRouter><Routes><Route path="/" element={<Navigate to="/article/1" replace />} /><Route path="/article/:id" element={<ArticlePage />} /></Routes></BrowserRouter>;
}`,
  "react-news-comments": `import { useEffect, useState } from "react";
export default function App() {
  const [comments, setComments] = useState([]);
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { fetch("/api/comments").then((r) => r.json()).then(setComments); }, []);
  async function send(event) {
    event.preventDefault();
    if (sending || !author.trim() || !text.trim()) return;
    setSending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ author: author.trim(), text: text.trim() }) });
      if (!response.ok) throw new Error(response.status);
      const saved = await response.json();
      setComments((old) => [...old, saved]);
      setText("");
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }
  return (
    <section>
      <p className="total">{comments.length} comments</p>
      <ul>{comments.map((c) => <li className="comment" key={c.id}><strong>{c.author}</strong> <span className="text">{c.text}</span></li>)}</ul>
      <form onSubmit={send}>
        <input name="author" value={author} onChange={(event) => setAuthor(event.target.value)} />
        <textarea name="text" value={text} onChange={(event) => setText(event.target.value)} />
        <button disabled={sending}>{sending ? "Sending…" : "Send"}</button>
      </form>
      {failed && <p role="alert">Could not send the comment</p>}
    </section>
  );
}`,
  "react-news-platform": `import { createContext, useContext, useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes, useParams } from "react-router";
export function useNews() {
  const [state, setState] = useState({ news: [], status: "loading" });
  useEffect(() => {
    fetch("/api/news").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((news) => setState({ news, status: "ready" })).catch(() => setState({ news: [], status: "error" }));
  }, []);
  return state;
}
export function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => { localStorage.setItem(key, JSON.stringify(value)); }, [key, value]);
  return [value, setValue];
}
const ThemeContext = createContext(null);
const BookmarksContext = createContext(null);
function Providers({ children }) {
  const [theme, setTheme] = useLocalStorage("theme", "light");
  const [ids, setIds] = useLocalStorage("bookmarks", []);
  const toggle = (id) => setIds((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  return <ThemeContext.Provider value={{ theme, switchTheme: () => setTheme(theme === "light" ? "dark" : "light") }}><BookmarksContext.Provider value={{ ids, toggle }}>{children}</BookmarksContext.Provider></ThemeContext.Provider>;
}
function BookmarkButton({ id }) {
  const { ids, toggle } = useContext(BookmarksContext);
  return <button onClick={() => toggle(id)}>{ids.includes(id) ? "Remove bookmark" : "Bookmark"}</button>;
}
const Cards = ({ items }) => items.map((item) => <article className="news-card" key={item.id}><Link to={"/news/" + item.id}>{item.title}</Link> <BookmarkButton id={item.id} /></article>);
function Home({ news }) {
  const [query, setQuery] = useState("");
  return <><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /><Cards items={news.filter((item) => item.title.toLowerCase().includes(query.trim().toLowerCase()))} /></>;
}
function Article({ news }) {
  const { id } = useParams();
  const item = news.find((x) => x.id === Number(id));
  if (!item) return <h1>Not found</h1>;
  return <><h1>{item.title}</h1><p className="summary">{item.summary}</p><BookmarkButton id={item.id} /></>;
}
function Bookmarks({ news }) {
  const { ids } = useContext(BookmarksContext);
  return ids.length === 0 ? <p className="empty">No bookmarks</p> : <Cards items={news.filter((item) => ids.includes(item.id))} />;
}
function Layout() {
  const { theme, switchTheme } = useContext(ThemeContext);
  const { ids } = useContext(BookmarksContext);
  const { news, status } = useNews();
  return (
    <main className={theme}>
      <header><Link to="/">Home</Link> <Link to="/bookmarks">Bookmarks ({ids.length})</Link> <button onClick={switchTheme}>Theme</button></header>
      {status === "loading" && <p className="loading">Loading…</p>}
      {status === "error" && <p role="alert">Could not load the news</p>}
      {status === "ready" && (
        <Routes>
          <Route path="/" element={<Home news={news} />} />
          <Route path="/news/:id" element={<Article news={news} />} />
          <Route path="/bookmarks" element={<Bookmarks news={news} />} />
          <Route path="*" element={<h1>Not found</h1>} />
        </Routes>
      )}
    </main>
  );
}
export default function App() { return <BrowserRouter><Providers><Layout /></Providers></BrowserRouter>; }`,
};
