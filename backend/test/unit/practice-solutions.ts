import { PRACTICE_CHALLENGES } from "../../prisma/seed-data/practice/index.js";

/**
 * One reference solution per practice challenge. Test-only: proves every challenge is
 * solvable and that its checks accept a correct answer. Never shipped to clients.
 */
export interface Solution {
  html: string;
  css: string;
}

function starter(code: string): string {
  const challenge = PRACTICE_CHALLENGES.find((c) => c.code === code);
  if (!challenge) throw new Error(`Unknown challenge ${code}`);
  return challenge.starterHtml;
}

/** The starter HTML with `marker` replaced: for challenges that ask for edits in a given page. */
function edit(code: string, marker: string, replacement: string): string {
  const html = starter(code);
  if (!html.includes(marker)) throw new Error(`${code}: marker not found`);
  return html.replace(marker, replacement);
}

function doc(body: string, head = ""): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Solution</title>
  <link rel="stylesheet" href="style.css">${head}
</head>
<body>
${body}
</body>
</html>`;
}

export const SOLUTIONS: Record<string, Solution> = {
  // Lesson 1
  "html-first-document": {
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>About me</title>
</head>
<body>
  <h1>Hi, I am Aziza</h1>
  <p>I am learning frontend development.</p>
</body>
</html>`,
    css: "",
  },
  "html-headings-hierarchy": {
    html: doc(`<h1>Why I want to be a developer</h1>
<h2>Creativity</h2>
<p>I like building things people can use every day.</p>
<h2>Growth</h2>
<p>There is always something new to learn in this field.</p>
<p>And the community is friendly and helpful.</p>`),
    css: "",
  },
  "html-text-formatting": {
    html: doc(`<p>Learning to code takes <strong>daily practice</strong> and patience.</p>
<hr>
<p>Mistakes are <em>normal</em>: every developer makes them.</p>`),
    css: "",
  },
  // Lesson 2
  "html-article-page": {
    html: doc(`<article>
  <h1>Why I love CSS Grid</h1>
  <h2>Layouts made simple</h2>
  <p>Grid lets me describe a whole layout in a few lines of code.</p>
  <h2>Responsive by design</h2>
  <p>With minmax and auto-fit, layouts adapt to any screen size.</p>
  <p>It works together with Flexbox for the details inside components.</p>
  <blockquote><p>Grid is the first CSS module created specifically for layout.</p></blockquote>
</article>`),
    css: "",
  },
  "html-lists": {
    html: edit(
      "html-lists",
      "<!-- Your lists go here -->",
      `<h2>Ingredients</h2>
  <ul>
    <li>Flour</li>
    <li>Milk</li>
    <li>Eggs
      <ul><li>2 large eggs</li></ul>
    </li>
  </ul>
  <h2>Steps</h2>
  <ol>
    <li>Mix everything</li>
    <li>Heat the pan</li>
    <li>Cook both sides</li>
  </ol>`,
    ),
    css: "",
  },
  // Lesson 3
  "html-links": {
    html: edit(
      "html-links",
      "<!-- Your links go here -->",
      `<p><a href="#contact">Jump to contact</a></p>
  <p><a href="https://developer.mozilla.org" target="_blank" rel="noopener noreferrer">MDN Web Docs</a></p>
  <section id="contact">
    <h2>Contact</h2>
    <a href="mailto:hello@example.com">Email me</a>
  </section>`,
    ),
    css: "",
  },
  "html-images": {
    html: edit(
      "html-images",
      "<!-- Your figures go here -->",
      `<figure><img src="images/lake.jpg" alt="Lake at sunrise" width="300" height="200"><figcaption>Lake Issyk-Kul</figcaption></figure>
  <figure><img src="images/city.jpg" alt="Old city walls" width="300" height="200"><figcaption>Khiva</figcaption></figure>
  <figure><img src="images/mountain.jpg" alt="Snowy mountain peak" width="300" height="200"><figcaption>Chimgan</figcaption></figure>`,
    ),
    css: "",
  },
  "html-media": {
    html: edit(
      "html-media",
      "<!-- Your media goes here -->",
      `<video controls width="640">
    <source src="lesson.mp4" type="video/mp4">
    Your browser cannot play this video.
  </video>
  <audio controls>
    <source src="talk.mp3" type="audio/mpeg">
  </audio>`,
    ),
    css: "",
  },
  // Lesson 4
  "html-semantic-layout": {
    html: doc(`<header>
  <strong>My blog</strong>
  <nav><a href="index.html">Home</a> <a href="posts.html">Posts</a> <a href="about.html">About</a></nav>
</header>
<main>
  <article><h1>My first post</h1><p>Today I learned about semantic HTML elements.</p></article>
</main>
<aside><p>About the author: a frontend student.</p></aside>
<footer><p>© 2026 My blog</p></footer>`),
    css: "",
  },
  "html-multipage-nav": {
    html: edit(
      "html-multipage-nav",
      "<!-- Add the site navigation here -->",
      `<nav>
      <ul>
        <li><a href="index.html">Home</a></li>
        <li><a href="about.html" aria-current="page">About</a></li>
        <li><a href="contact.html">Contact</a></li>
      </ul>
    </nav>`,
    ),
    css: "",
  },
  // Lesson 5
  "html-table-schedule": {
    html: edit(
      "html-table-schedule",
      "<!-- Your table goes here -->",
      `<table>
    <caption>Weekly schedule</caption>
    <thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col">Subject</th></tr></thead>
    <tbody>
      <tr><td>Monday</td><td>10:00</td><td>HTML</td></tr>
      <tr><td>Wednesday</td><td>10:00</td><td>CSS</td></tr>
      <tr><td>Friday</td><td>12:00</td><td>Project</td></tr>
    </tbody>
  </table>`,
    ),
    css: "",
  },
  "html-registration-form": {
    html: edit(
      "html-registration-form",
      "<!-- Your form goes here -->",
      `<form action="/register" method="post">
    <label for="name">Name</label>
    <input id="name" name="name" type="text">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" required>
    <label for="password">Password</label>
    <input id="password" name="password" type="password" minlength="8">
    <label for="track">Track</label>
    <select id="track" name="track"><option>Frontend</option><option>Backend</option></select>
    <button type="submit">Create account</button>
  </form>`,
    ),
    css: "",
  },
  "html-contact-map": {
    html: edit(
      "html-contact-map",
      "<!-- Your contact details and map go here -->",
      `<address>12 Amir Temur Street, Tashkent</address>
    <p><a href="tel:+998901234567">Call us</a> · <a href="mailto:hello@example.com">Email us</a></p>
    <iframe src="https://www.openstreetmap.org/export/embed.html?bbox=69.2,41.2,69.3,41.4" title="Map of our school" width="400" height="300"></iframe>`,
    ),
    css: "",
  },
  // Lesson 6
  "css-first-styles": {
    html: edit("css-first-styles", "<!-- Link style.css here -->", '<link rel="stylesheet" href="style.css">'),
    css: "body { font-family: system-ui, sans-serif; }\nh1 { color: #1d4ed8; }\np { line-height: 1.6; }",
  },
  "css-selectors": {
    html: starter("css-selectors"),
    css: ".highlight { background-color: #fef3c7; }\n#intro { font-weight: 700; }\nnav a { text-decoration: none; }",
  },
  "css-attribute-child-selectors": {
    html: starter("css-attribute-child-selectors"),
    css: 'input[type="email"] { border: 2px solid #2563eb; }\na[href^="https"] { color: green; }\n.menu > li { padding: 4px 0; }',
  },
  // Lesson 7
  "css-colors-units": {
    html: starter("css-colors-units"),
    css: `h1 { font-size: 2.5rem; color: #1e293b; }
.swatch { padding: 1rem; }
.primary { background-color: rgba(37, 99, 235, 0.2); }
.accent { background-color: hsl(160 84% 39%); }`,
  },
  "css-hero-background": {
    html: starter("css-hero-background"),
    css: ".hero {\n  background: linear-gradient(135deg, #1e3a8a, #0f766e);\n  min-height: 60vh;\n  color: white;\n  padding: 4rem 2rem;\n}",
  },
  // Lesson 8
  "css-box-model": {
    html: starter("css-box-model"),
    css: "*, *::before, *::after { box-sizing: border-box; }\n.box { max-width: 320px; padding: 16px; border: 2px solid #334155; margin: 24px auto; }",
  },
  "css-profile-card": {
    html: edit(
      "css-profile-card",
      "<!-- Build your card here -->",
      `<article class="card">
    <img src="me.jpg" alt="Portrait of Aziza" width="96" height="96">
    <h2>Aziza Karimova</h2>
    <p>Frontend developer</p>
    <a href="https://example.com">Portfolio</a>
  </article>`,
    ),
    css: ".card { padding: 1.5rem; border-radius: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); max-width: 320px; }\n.card img { border-radius: 50%; }",
  },
  // Lesson 9
  "css-display-basics": {
    html: starter("css-display-basics"),
    css: "nav a { display: inline-block; padding: 8px 12px; }\n.badge { display: inline-block; }\n.hidden { display: none; }",
  },
  "css-flex-navbar": {
    html: starter("css-flex-navbar"),
    css: ".site-header { display: flex; justify-content: space-between; align-items: center; }\nnav ul { display: flex; list-style: none; gap: 1rem; }",
  },
  "css-flex-cards-row": {
    html: starter("css-flex-cards-row"),
    css: ".cards { display: flex; gap: 1rem; }\n.card { flex: 1; padding: 1rem; }",
  },
  // Lesson 10
  "css-flex-centering": {
    html: starter("css-flex-centering"),
    css: "body { margin: 0; }\n.screen { min-height: 100vh; display: flex; justify-content: center; align-items: center; }",
  },
  "css-flex-wrap-gallery": {
    html: starter("css-flex-wrap-gallery"),
    css: ".photo { background: #cbd5e1; min-height: 120px; flex: 1 1 200px; }\n.gallery { display: flex; flex-wrap: wrap; gap: 12px; }",
  },
  "css-flex-sidebar-layout": {
    html: starter("css-flex-sidebar-layout"),
    css: ".layout { display: flex; gap: 24px; }\n.sidebar { flex: 0 0 240px; order: 2; }\n.content { flex: 1; }",
  },
  // Lesson 11
  "figma-landing-hero": {
    html: doc(`<header>
  <a class="logo" href="#">CodeArena</a>
  <nav><a href="#">Learn</a> <a href="#">Practice</a> <a href="#">Login</a></nav>
</header>
<section class="hero">
  <div class="hero__text">
    <h1>Become a frontend developer</h1>
    <p>Practice HTML and CSS with instant feedback.</p>
    <a class="button" href="#">Start now</a>
    <a class="button" href="#">See courses</a>
  </div>
  <img src="hero.png" alt="Developer at a laptop">
</section>`),
    css: "header { display: flex; justify-content: space-between; }\n.hero { display: flex; align-items: center; gap: 2rem; }",
  },
  "figma-feature-grid": {
    html: doc(`<section class="features">
  <div class="container">
    <h2>Why learn with us?</h2>
    <div class="feature-list">
      <article class="feature"><span class="icon">★</span><h3>Real code</h3><p>Write HTML and CSS, not quizzes.</p></article>
      <article class="feature"><span class="icon">⚡</span><h3>Instant checks</h3><p>See what passed in seconds.</p></article>
      <article class="feature"><span class="icon">🏆</span><h3>Earn XP</h3><p>Grow your developer rank.</p></article>
    </div>
  </div>
</section>`),
    css: ".container { max-width: 1100px; margin: 0 auto; }\n.feature-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2rem; }",
  },
  // Lesson 14
  "css-position-badge": {
    html: starter("css-position-badge"),
    css: ".avatar { position: relative; width: 64px; height: 64px; }\n.badge { position: absolute; top: -6px; right: -6px; border-radius: 999px; }",
  },
  "css-sticky-header": {
    html: starter("css-sticky-header"),
    css: "header { padding: 1rem; position: sticky; top: 0; background: white; z-index: 10; }",
  },
  "css-modal-overlay": {
    html: starter("css-modal-overlay"),
    css: ".overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 100; display: flex; align-items: center; justify-content: center; }",
  },
  // Lesson 15
  "css-link-states": {
    html: starter("css-link-states"),
    css: "a:hover { color: #1e40af; }\n.button:hover { background: #1d4ed8; }\n.button:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }",
  },
  "css-structural-pseudo": {
    html: starter("css-structural-pseudo"),
    css: ".leaderboard li:nth-child(even) { background: #f1f5f9; }\n.leaderboard li:first-child { font-weight: 700; }\n.leaderboard li:last-child { border-bottom: none; }",
  },
  "css-before-after": {
    html: starter("css-before-after"),
    css: '.quote::before { content: "“"; font-size: 2rem; color: #2563eb; }\n.required::after { content: "*"; color: #dc2626; }',
  },
  // Lesson 16
  "css-grid-gallery": {
    html: starter("css-grid-gallery"),
    css: ".grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }",
  },
  "css-grid-areas": {
    html: starter("css-grid-areas"),
    css: `.page {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-areas: "header header" "sidebar main" "footer footer";
}
header { grid-area: header; }
aside { grid-area: sidebar; }
main { grid-area: main; }
footer { grid-area: footer; }`,
  },
  "css-grid-flex-dashboard": {
    html: starter("css-grid-flex-dashboard"),
    css: `.dashboard { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
.card--wide { grid-column: span 2; }
.card { display: flex; flex-direction: column; }
.card__action { margin-top: auto; }`,
  },
  // Lesson 17
  "css-responsive-basics": {
    html: edit("css-responsive-basics", "<!-- Add the viewport meta tag here -->", '<meta name="viewport" content="width=device-width, initial-scale=1">'),
    css: "img { max-width: 100%; height: auto; }\n.container { max-width: 960px; margin: 0 auto; padding: 0 1rem; }\n@media (max-width: 600px) {\n  h1 { font-size: 1.75rem; }\n}",
  },
  "css-responsive-cards": {
    html: starter("css-responsive-cards"),
    css: ".cards { display: grid; gap: 1rem; }\n@media (min-width: 700px) {\n  .cards { grid-template-columns: repeat(3, 1fr); }\n}",
  },
  // Lesson 18
  "css-navbar-stack": {
    html: starter("css-navbar-stack"),
    css: ".site-header { display: flex; justify-content: space-between; }\nnav ul { display: flex; gap: 1rem; }\n@media (max-width: 640px) {\n  nav ul { flex-direction: column; }\n}",
  },
  "css-navbar-toggle": {
    html: starter("css-navbar-toggle"),
    css: `#menu-toggle { position: absolute; opacity: 0; }
.menu { display: none; }
#menu-toggle:checked ~ .menu { display: block; }
@media (min-width: 768px) {
  .menu { display: flex; gap: 1rem; }
  .menu-button { display: none; }
}`,
  },
  // Lesson 19
  "css-form-states": {
    html: starter("css-form-states"),
    css: `.field:focus-within label { color: #2563eb; }
input:invalid { border-color: #dc2626; }
input:valid { border-color: #16a34a; }
input::placeholder { color: #94a3b8; }
button:disabled { opacity: 0.5; cursor: not-allowed; }`,
  },
  "css-counters": {
    html: starter("css-counters"),
    css: '.steps { list-style: none; counter-reset: step; }\n.steps li { counter-increment: step; }\n.steps li::before { content: "Step " counter(step) ": "; font-weight: 700; }',
  },
  "css-tooltip": {
    html: starter("css-tooltip"),
    css: `[data-tooltip] { position: relative; }
[data-tooltip]::after {
  content: attr(data-tooltip);
  position: absolute;
  bottom: 100%;
  left: 0;
  opacity: 0;
  transition: opacity 150ms;
}
[data-tooltip]:hover::after,
[data-tooltip]:focus-visible::after { opacity: 1; }`,
  },
  // Lesson 20
  "css-hover-transition": {
    html: starter("css-hover-transition"),
    css: ".card { transition: transform 200ms ease, box-shadow 200ms ease; }\n.card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2); }",
  },
  "css-keyframes-spinner": {
    html: starter("css-keyframes-spinner"),
    css: `.spinner {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 4px solid #e2e8f0;
  border-top-color: #2563eb;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}`,
  },
  "css-reduced-motion": {
    html: starter("css-reduced-motion"),
    css: `.pulse { animation: pulse 1.2s ease-in-out infinite; }
@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.6); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .pulse { animation: none; }
}`,
  },
  // Lesson 21
  "css-bem-card": {
    html: doc(`<div class="card">
  <img class="card__image" src="html.png" alt="HTML logo">
  <h2 class="card__title">HTML Basics</h2>
  <p class="card__text">Learn the structure of web pages.</p>
  <a class="card__button" href="#">Start</a>
</div>
<div class="card card--featured">
  <img class="card__image" src="css.png" alt="CSS logo">
  <h2 class="card__title">CSS Layout</h2>
  <p class="card__text">Flexbox and Grid in practice.</p>
  <a class="card__button" href="#">Start</a>
</div>`),
    css: `.card { border: 1px solid #cbd5e1; padding: 1rem; border-radius: 8px; }
.card__title { font-size: 1.25rem; }
.card--featured { border-color: #f59e0b; }
.card__button { display: inline-block; padding: 0.5rem 1rem; }`,
  },
  "css-design-tokens": {
    html: edit(
      "css-design-tokens",
      `  <section class="theme">
    <h2>Dark section</h2>`,
      `  <section class="theme theme--dark">
    <h2>Dark section</h2>`,
    ),
    css: `:root { --color-bg: #ffffff; --color-text: #0f172a; --color-accent: #2563eb; --space-md: 16px; }
.theme { background: var(--color-bg); color: var(--color-text); padding: var(--space-md); }
.button { background: var(--color-accent); color: #ffffff; padding: 8px var(--space-md); }
.theme--dark { --color-bg: #0f172a; --color-text: #f8fafc; }`,
  },
  "css-button-component": {
    html: edit(
      "css-button-component",
      "<!-- Add your three buttons here -->",
      `<a class="button button--primary" href="#">Save</a>
  <a class="button button--secondary" href="#">Cancel</a>
  <a class="button button--danger" href="#">Delete</a>`,
    ),
    css: `.button { display: inline-block; padding: 0.5rem 1rem; border-radius: 8px; border: 2px solid transparent; }
.button:hover { filter: brightness(1.1); }
.button--primary { background: #2563eb; color: white; }
.button--secondary { border-color: #64748b; color: #334155; }
.button--danger { background: #dc2626; color: white; }`,
  },
};
