import { page } from "./css-challenges.js";
import { alt, anyOf, css, cssAny, el, V, type SeedChallenge } from "./types.js";

const NON_ZERO = { matches: V.nonZeroLength };
const PADDING = ["padding", "padding-top", "padding-right", "padding-bottom", "padding-left", "padding-inline", "padding-block"];
const BACKGROUND = ["background", "background-color"];
/** Lower-case block, optional __element and --modifier, words joined by single hyphens. */
const BEM = String.raw`^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$`;
const WIDTH_QUERY = { feature: "width" } as const;

/** Lessons 14–21: positioning to CSS architecture. */
export const CSS_ADVANCED_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 14: CSS Position and Layers ───
  {
    code: "css-position-badge",
    lesson: 14,
    title: "Notification badge",
    description: "Pin a badge to the corner of an avatar with absolute positioning.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Position an element relative to its nearest positioned ancestor.",
    instructions: `Put the .badge on the top-right corner of the .avatar.
- .avatar becomes the positioning context: position: relative.
- .badge is taken out of the flow: position: absolute.
- Move it to the corner with top/right (or inset) offsets.
- Make the badge round (border-radius).`,
    starterHtml: page(
      "Badge",
      `  <div class="avatar">
    <img src="avatar.png" alt="Your avatar" width="64" height="64">
    <span class="badge">5</span>
  </div>`,
    ),
    starterCss: ".avatar {\n  width: 64px;\n  height: 64px;\n  background: #94a3b8;\n  border-radius: 12px;\n}\n.badge {\n  background: #dc2626;\n  color: white;\n  font-size: 12px;\n  padding: 2px 6px;\n}\n\n/* Positioning */\n",
    estimatedMinutes: 10,
    prerequisites: ["figma-landing-hero"],
    checks: [
      css({ id: "relative", label: ".avatar is position: relative", hint: "Write .avatar { position: relative; }" }, ".avatar", "position", { value: { oneOf: ["relative"] } }),
      css({ id: "absolute", label: ".badge is position: absolute", hint: "Write .badge { position: absolute; }" }, ".badge", "position", { value: { oneOf: ["absolute"] } }),
      css({ id: "offsets", label: ".badge is moved with top/right (or inset)", hint: "Write .badge { top: -6px; right: -6px; }" }, ".badge", ["top", "right", "inset", "inset-block-start", "inset-inline-end"]),
      css({ id: "round", label: ".badge is round", hint: "Write .badge { border-radius: 999px; }" }, ".badge", "border-radius", { value: NON_ZERO }),
    ],
  },
  {
    code: "css-sticky-header",
    lesson: 14,
    title: "Sticky header",
    description: "Keep the header visible while the page scrolls.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use position: sticky with an offset, a background and z-index.",
    instructions: `Make the header stick to the top when you scroll the preview.
- header: position: sticky with top: 0.
- Give it a background color so the content does not show through.
- Give it a z-index so it stays above the content.`,
    starterHtml: page(
      "Sticky",
      `  <header><strong>CodeArena</strong> · Lessons</header>
  <main>
    <p>Scroll down…</p>
    <p style="height: 1200px">Long content</p>
  </main>`,
    ),
    starterCss: "header {\n  padding: 1rem;\n}\n\n/* Sticky header */\n",
    estimatedMinutes: 8,
    prerequisites: ["css-position-badge"],
    checks: [
      css({ id: "sticky", label: "header is position: sticky", hint: "Write header { position: sticky; }" }, "header", "position", { value: { oneOf: ["sticky", "-webkit-sticky"] } }),
      css({ id: "top", label: "header sticks at top: 0", hint: "Write header { top: 0; }" }, "header", ["top", "inset-block-start"], { value: { matches: String.raw`^0(px|rem)?$` } }),
      css({ id: "background", label: "header has a background color", hint: "Write header { background: white; }" }, "header", BACKGROUND, { value: { notOneOf: ["none", "transparent"] } }),
      css({ id: "z-index", label: "header has a positive z-index", hint: "Write header { z-index: 10; }" }, "header", "z-index", { value: { matches: "^[1-9]\\d*$" } }),
    ],
  },
  {
    code: "css-modal-overlay",
    lesson: 14,
    title: "Modal overlay and layers",
    description: "Cover the page with a translucent overlay and center a modal on top.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Combine position: fixed, inset and z-index to build layers.",
    instructions: `Style the modal.
- .overlay covers the whole viewport: position: fixed and inset: 0 (or top/right/bottom/left: 0).
- .overlay has a translucent background (rgba(), hsla() or an 8-digit hex colour).
- .overlay sits above the page: z-index.
- .overlay centers the .modal with Flexbox (display: flex, justify-content and align-items: center).`,
    starterHtml: page(
      "Modal",
      `  <main><h1>Lesson 14</h1><p>Page content under the overlay.</p></main>
  <div class="overlay">
    <div class="modal" role="dialog" aria-labelledby="modal-title">
      <h2 id="modal-title">Save your progress?</h2>
      <button>Save</button>
    </div>
  </div>`,
    ),
    starterCss: ".modal {\n  background: white;\n  padding: 2rem;\n  border-radius: 12px;\n}\n\n/* Overlay */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-position-badge"],
    checks: [
      css({ id: "fixed", label: ".overlay is position: fixed", hint: "Write .overlay { position: fixed; }" }, ".overlay", "position", { value: { oneOf: ["fixed"] } }),
      anyOf(
        { id: "cover", label: ".overlay covers the viewport", hint: "Write .overlay { inset: 0; }" },
        alt.css(".overlay", "inset", { value: { matches: "^0" } }),
        alt.css(".overlay", "top", { value: { matches: "^0" } }),
      ),
      css({ id: "translucent", label: ".overlay has a translucent background", hint: "Write .overlay { background: rgba(15, 23, 42, 0.6); }" }, ".overlay", BACKGROUND, {
        value: { matches: String.raw`rgba\(|hsla\(|/\s*(0?\.\d+|\d+%)|#[0-9a-f]{8}\b|transparent` },
      }),
      css({ id: "z-index", label: ".overlay has a positive z-index", hint: "Write .overlay { z-index: 100; }" }, ".overlay", "z-index", { value: { matches: "^[1-9]\\d*$" } }),
      css({ id: "center", label: ".overlay centers the modal with Flexbox", hint: "Write .overlay { display: flex; align-items: center; justify-content: center; }" }, ".overlay", "display", { value: { oneOf: ["flex", "grid"] } }),
    ],
  },

  // ─── Lesson 15: Pseudo-classes and Pseudo-elements ───
  {
    code: "css-link-states",
    lesson: 15,
    title: "Link and button states",
    description: "Give interactive elements clear hover and keyboard-focus styles.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Style :hover and :focus-visible states, keeping keyboard focus visible.",
    instructions: `Style the interaction states.
- Links change color on :hover.
- .button changes its background on :hover.
- .button shows a clear outline when focused with the keyboard (:focus-visible, or :focus).`,
    starterHtml: page(
      "States",
      `  <p>Read the <a href="#">HTML guide</a> or the <a href="#">CSS guide</a>.</p>
  <button class="button">Start challenge</button>`,
    ),
    starterCss: ".button {\n  background: #2563eb;\n  color: white;\n  border: 0;\n  padding: 0.75rem 1.25rem;\n  border-radius: 8px;\n}\n\n/* States */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-position-badge"],
    checks: [
      css({ id: "link-hover", label: "Links change color on :hover", hint: "Write a:hover { color: #1e40af; }" }, "a", "color", { pseudo: ["hover"], value: { matches: V.color } }),
      css({ id: "button-hover", label: ".button changes background on :hover", hint: "Write .button:hover { background: #1d4ed8; }" }, ".button", BACKGROUND, { pseudo: ["hover"] }),
      css({ id: "button-focus", label: ".button has a visible keyboard focus outline", hint: "Write .button:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }" }, ".button", ["outline", "outline-style", "outline-color", "box-shadow"], {
        pseudo: ["focus-visible", "focus"],
        value: { notOneOf: ["none", "0"] },
      }),
    ],
  },
  {
    code: "css-structural-pseudo",
    lesson: 15,
    title: "Zebra list with structural pseudo-classes",
    description: "Style list items by their position, without extra classes.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use :nth-child, :first-child and :last-child.",
    instructions: `Style the leaderboard without adding classes to the HTML.
- Every other row gets a background: li:nth-child(odd) or li:nth-child(even) (2n / 2n+1 also work).
- The first row is bold: li:first-child.
- The last row has no bottom border: li:last-child.`,
    starterHtml: page(
      "Leaderboard",
      `  <ol class="leaderboard">
    <li>Aziza — 1 240 XP</li>
    <li>Bekzod — 1 180 XP</li>
    <li>Dilnoza — 990 XP</li>
    <li>Jasur — 870 XP</li>
    <li>Malika — 640 XP</li>
  </ol>`,
    ),
    starterCss: ".leaderboard li {\n  padding: 0.5rem;\n  border-bottom: 1px solid #cbd5e1;\n}\n\n/* Structural pseudo-classes */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-link-states"],
    checks: [
      css({ id: "zebra", label: "Alternate rows get a background with :nth-child", hint: "Write .leaderboard li:nth-child(even) { background: #f1f5f9; }" }, "li", BACKGROUND, {
        selector: String.raw`:nth-child\(\s*(odd|even|2n(\s*\+\s*[01])?)\s*\)`,
      }),
      css({ id: "first", label: "The first row is bold with :first-child", hint: "Write .leaderboard li:first-child { font-weight: 700; }" }, "li", "font-weight", { selector: ":first-child", value: { matches: "^(bold|bolder|[6-9]00)$" } }),
      css({ id: "last", label: "The last row has no bottom border with :last-child", hint: "Write .leaderboard li:last-child { border-bottom: none; }" }, "li", ["border-bottom", "border-bottom-style", "border-bottom-width", "border"], {
        selector: ":last-child",
        value: { matches: "^(none|0)" },
      }),
    ],
  },
  {
    code: "css-before-after",
    lesson: 15,
    title: "Decorations with ::before and ::after",
    description: "Add generated content without changing the HTML.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Generate decorative content with ::before and ::after and the content property.",
    instructions: `Add decorations with CSS only.
- Put a big opening quotation mark before every .quote with ::before (content: "“").
- Style that ::before (a color or a font-size).
- Add a red asterisk after every .required label with ::after (content: "*").`,
    starterHtml: page(
      "Generated content",
      `  <p class="quote">Programs must be written for people to read.</p>
  <form>
    <label class="required" for="name">Name</label>
    <input id="name" type="text" required>
  </form>`,
    ),
    starterCss: "/* Generated content */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-link-states"],
    checks: [
      css({ id: "quote-before", label: ".quote has ::before content", hint: 'Write .quote::before { content: "“"; }' }, ".quote", "content", { pseudo: ["before"], value: { notOneOf: ["none", "normal", '""', "''"] } }),
      css({ id: "quote-style", label: "The ::before is styled (color or font-size)", hint: "Write .quote::before { font-size: 2rem; color: #2563eb; }" }, ".quote", ["color", "font-size"], { pseudo: ["before"] }),
      css({ id: "required-after", label: ".required has ::after content", hint: 'Write .required::after { content: "*"; color: #dc2626; }' }, ".required", "content", { pseudo: ["after"], value: { notOneOf: ["none", "normal", '""', "''"] } }),
    ],
  },

  // ─── Lesson 16: Flexbox and Grid Combination ───
  {
    code: "css-grid-gallery",
    lesson: 16,
    title: "Grid gallery",
    description: "Lay out tiles in rows and columns with CSS Grid.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Define columns with grid-template-columns, fr units and repeat().",
    instructions: `Turn .grid into a three-column grid.
- .grid: display: grid.
- Define the columns with grid-template-columns using fr units or repeat() (e.g. repeat(3, 1fr)).
- Add a gap between the tiles.`,
    starterHtml: page(
      "Grid",
      `  <div class="grid">
    <div class="tile">1</div><div class="tile">2</div><div class="tile">3</div>
    <div class="tile">4</div><div class="tile">5</div><div class="tile">6</div>
  </div>`,
    ),
    starterCss: ".tile {\n  background: #a7f3d0;\n  padding: 2rem;\n  text-align: center;\n}\n\n/* Grid */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-link-states"],
    checks: [
      css({ id: "grid", label: ".grid uses display: grid", hint: "Write .grid { display: grid; }" }, ".grid", "display", { value: { oneOf: ["grid"] } }),
      css({ id: "columns", label: "Columns use fr units or repeat()", hint: "Write .grid { grid-template-columns: repeat(3, 1fr); }" }, ".grid", ["grid-template-columns", "grid-template", "grid"], { value: { matches: String.raw`\bfr\b|\dfr|repeat\(` } }),
      css({ id: "gap", label: ".grid has a gap", hint: "Write .grid { gap: 1rem; }" }, ".grid", ["gap", "grid-gap", "row-gap", "column-gap"], { value: NON_ZERO }),
    ],
  },
  {
    code: "css-grid-areas",
    lesson: 16,
    title: "Page layout with grid areas",
    description: "Name the regions of a page and place them with grid-template-areas.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Describe a whole page layout with grid-template-areas and grid-area.",
    instructions: `Lay out the page with named areas.
- .page: display: grid and a grid-template-areas with header, sidebar, main and footer areas.
- Give header, aside, main and footer a grid-area each.
- Set the column sizes (grid-template-columns), e.g. 220px 1fr.`,
    starterHtml: page(
      "Areas",
      `  <div class="page">
    <header>Header</header>
    <aside>Sidebar</aside>
    <main>Main content</main>
    <footer>Footer</footer>
  </div>`,
    ),
    starterCss: ".page > * {\n  padding: 1rem;\n  background: #e2e8f0;\n}\n\n/* Grid areas */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-grid-gallery"],
    checks: [
      css({ id: "grid", label: ".page uses display: grid", hint: "Write .page { display: grid; }" }, ".page", "display", { value: { oneOf: ["grid"] } }),
      css({ id: "areas", label: ".page defines grid-template-areas", hint: 'Write .page { grid-template-areas: "header header" "sidebar main" "footer footer"; }' }, ".page", ["grid-template-areas", "grid-template"], { value: { matches: '"' } }),
      css({ id: "columns", label: ".page sets its column sizes", hint: "Write .page { grid-template-columns: 220px 1fr; }" }, ".page", ["grid-template-columns", "grid-template"], { value: NON_ZERO }),
      css({ id: "header-area", label: "header has a grid-area", hint: "Write header { grid-area: header; }" }, "header", "grid-area"),
      css({ id: "aside-area", label: "aside has a grid-area", hint: "Write aside { grid-area: sidebar; }" }, "aside", "grid-area"),
      css({ id: "main-area", label: "main has a grid-area", hint: "Write main { grid-area: main; }" }, "main", "grid-area"),
      css({ id: "footer-area", label: "footer has a grid-area", hint: "Write footer { grid-area: footer; }" }, "footer", "grid-area"),
    ],
  },
  {
    code: "css-grid-flex-dashboard",
    lesson: 16,
    title: "Dashboard: Grid outside, Flexbox inside",
    description: "A responsive card grid whose cards align their content with Flexbox.",
    difficulty: "ADVANCED",
    learningObjective: "Choose Grid for the page structure and Flexbox for the inside of components.",
    instructions: `Build the dashboard layout.
- .dashboard: display: grid with responsive columns: repeat(auto-fit, minmax(220px, 1fr)) (auto-fill also works) and a gap.
- .card--wide spans two columns (grid-column: span 2).
- Each .card is a flex column (display: flex; flex-direction: column).
- .card__action is pushed to the bottom of its card (margin-top: auto).`,
    starterHtml: page(
      "Dashboard",
      `  <div class="dashboard">
    <article class="card card--wide">
      <h2>Weekly XP</h2><p>420 XP this week</p>
      <a class="card__action" href="#">Details</a>
    </article>
    <article class="card">
      <h2>Streak</h2><p>6 days</p>
      <a class="card__action" href="#">Keep going</a>
    </article>
    <article class="card">
      <h2>Next challenge</h2><p>Grid areas</p>
      <a class="card__action" href="#">Open</a>
    </article>
  </div>`,
    ),
    starterCss: ".card {\n  background: #f8fafc;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  padding: 1rem;\n  min-height: 160px;\n}\n\n/* Dashboard */\n",
    estimatedMinutes: 25,
    prerequisites: ["css-grid-gallery", "css-flex-cards-row"],
    checks: [
      css({ id: "grid", label: ".dashboard uses display: grid", hint: "Write .dashboard { display: grid; }" }, ".dashboard", "display", { value: { oneOf: ["grid"] } }),
      css({ id: "auto-fit", label: "Columns adapt with repeat(auto-fit|auto-fill, minmax(…))", hint: "Write grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));" }, ".dashboard", "grid-template-columns", {
        value: { matches: String.raw`repeat\(\s*auto-(fit|fill)\s*,\s*minmax\(` },
      }),
      css({ id: "gap", label: ".dashboard has a gap", hint: "Write .dashboard { gap: 1rem; }" }, ".dashboard", ["gap", "grid-gap"], { value: NON_ZERO }),
      css({ id: "span", label: ".card--wide spans two columns", hint: "Write .card--wide { grid-column: span 2; }" }, ".card--wide", ["grid-column", "grid-column-end"], { value: { matches: String.raw`span\s+2` } }),
      css({ id: "card-flex", label: "Cards are flex columns", hint: "Write .card { display: flex; flex-direction: column; }" }, ".card", ["flex-direction", "flex-flow"], { value: { matches: "^column" } }),
      css({ id: "card-display", label: "Cards use display: flex", hint: "Write .card { display: flex; }" }, ".card", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "push", label: ".card__action is pushed to the bottom", hint: "Write .card__action { margin-top: auto; }" }, ".card__action", ["margin-top", "margin-block-start", "margin"], { value: { matches: String.raw`^auto\b` } }),
    ],
  },

  // ─── Lesson 17: Responsive Design ───
  {
    code: "css-responsive-basics",
    lesson: 17,
    title: "Responsive basics",
    description: "Prepare a page for every screen size.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use the viewport meta tag, fluid images, a fluid container and a first media query.",
    instructions: `Make the article page responsive.
- Add the viewport meta tag: <meta name="viewport" content="width=device-width, initial-scale=1">.
- Images never overflow: img { max-width: 100%; } (height: auto keeps proportions).
- .container has a max-width and fluid width.
- Add a media query on the viewport width (max-width or min-width) that changes something, e.g. the h1 font-size or the container padding.
Resize the preview with the width buttons to test it.`,
    starterHtml: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Responsive article</title>
  <!-- Add the viewport meta tag here -->
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>Mobile-first thinking</h1>
    <img src="wide-photo.jpg" alt="A wide landscape photo" width="1600" height="600">
    <p>Most people browse on phones. A page that works there first works everywhere.</p>
  </div>
</body>
</html>
`,
    starterCss: "/* Responsive styles */\n",
    estimatedMinutes: 12,
    prerequisites: ["css-grid-gallery"],
    checks: [
      el({ id: "viewport", label: "The page has the viewport meta tag", hint: 'Add <meta name="viewport" content="width=device-width, initial-scale=1"> in <head>.' }, 'head > meta[name="viewport"]', {
        attrs: [{ name: "content", matches: String.raw`width\s*=\s*device-width` }],
      }),
      css({ id: "fluid-img", label: "Images have max-width: 100%", hint: "Write img { max-width: 100%; height: auto; }" }, "img", "max-width", { value: { oneOf: ["100%"] } }),
      css({ id: "container", label: ".container has a max-width", hint: "Write .container { max-width: 960px; margin: 0 auto; }" }, ".container", "max-width", { value: NON_ZERO }),
      { id: "media", type: "media", feature: "width", label: "A media query on the viewport width changes the layout or text", hint: "Write @media (max-width: 600px) { h1 { font-size: 1.75rem; } }" },
    ],
  },
  {
    code: "css-responsive-cards",
    lesson: 17,
    title: "Cards that adapt to the screen",
    description: "Stack cards on phones and show them side by side on wide screens.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Change a layout at a breakpoint with a media query (mobile-first or desktop-first).",
    instructions: `Make the cards responsive. Either approach is fine:
- Mobile-first: one column by default, then more columns inside @media (min-width: …).
- Desktop-first: several columns by default, then one column inside @media (max-width: …).
Use Grid (grid-template-columns) or Flexbox (flex-direction / flex-basis). The .cards layout must change inside a width media query.`,
    starterHtml: page(
      "Responsive cards",
      `  <section class="cards">
    <article class="card"><h2>HTML</h2><p>Structure</p></article>
    <article class="card"><h2>CSS</h2><p>Style</p></article>
    <article class="card"><h2>Responsive</h2><p>Every screen</p></article>
  </section>`,
    ),
    starterCss: ".card {\n  background: #f1f5f9;\n  padding: 1rem;\n  border-radius: 8px;\n}\n\n/* Responsive layout */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-responsive-basics"],
    checks: [
      anyOf(
        { id: "layout", label: ".cards is a grid or flex container", hint: "Write .cards { display: grid; gap: 1rem; }" },
        alt.css(".cards", "display", { value: { oneOf: ["grid"] } }),
        alt.css(".cards", "display", { value: { oneOf: ["flex"] } }),
      ),
      css({ id: "gap", label: ".cards has a gap", hint: "Write .cards { gap: 1rem; }" }, ".cards", ["gap", "grid-gap", "row-gap", "column-gap"], { value: NON_ZERO }),
      anyOf(
        { id: "breakpoint", label: "The card layout changes inside a width media query", hint: "Write @media (min-width: 700px) { .cards { grid-template-columns: repeat(3, 1fr); } }" },
        alt.css(".cards", ["grid-template-columns", "grid-template"], { media: WIDTH_QUERY }),
        alt.css(".cards", ["flex-direction", "flex-flow", "flex-wrap"], { media: WIDTH_QUERY }),
        alt.css(".card", ["flex", "flex-basis", "width"], { media: WIDTH_QUERY }),
      ),
    ],
  },

  // ─── Lesson 18: Responsive Navbar and Components ───
  {
    code: "css-navbar-stack",
    lesson: 18,
    title: "Navbar that stacks on phones",
    description: "A horizontal navbar that becomes a vertical menu on small screens.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Change the direction of a flex layout at a breakpoint.",
    instructions: `Style the navbar:
- .site-header and the menu (nav ul) are flex rows on wide screens.
- On narrow screens the menu items stack vertically: inside @media (max-width: …) set flex-direction: column on nav ul (or on .site-header).
(Mobile-first also works: column by default, row inside @media (min-width: …).)`,
    starterHtml: page(
      "Stacking navbar",
      `  <header class="site-header">
    <a class="logo" href="#">CodeArena</a>
    <nav>
      <ul>
        <li><a href="#">Learn</a></li>
        <li><a href="#">Practice</a></li>
        <li><a href="#">Compete</a></li>
        <li><a href="#">Profile</a></li>
      </ul>
    </nav>
  </header>`,
    ),
    starterCss: "nav ul {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n}\n\n/* Responsive navbar */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-responsive-basics", "css-flex-navbar"],
    checks: [
      css({ id: "header-flex", label: ".site-header is a flex container", hint: "Write .site-header { display: flex; }" }, ".site-header", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "menu-flex", label: "The menu (nav ul) is a flex container", hint: "Write nav ul { display: flex; gap: 1rem; }" }, "nav ul", "display", { value: { oneOf: ["flex"] } }),
      anyOf(
        { id: "stack", label: "The menu stacks vertically on narrow screens", hint: "Write @media (max-width: 640px) { nav ul { flex-direction: column; } }" },
        alt.css("nav ul", ["flex-direction", "flex-flow"], { media: { feature: "max-width" }, value: { matches: "^column" } }),
        alt.css(".site-header", ["flex-direction", "flex-flow"], { media: { feature: "max-width" }, value: { matches: "^column" } }),
        alt.css("nav ul", ["flex-direction", "flex-flow"], { media: { feature: "min-width" }, value: { matches: "^row" } }),
        alt.css(".site-header", ["flex-direction", "flex-flow"], { media: { feature: "min-width" }, value: { matches: "^row" } }),
      ),
    ],
  },
  {
    code: "css-navbar-toggle",
    lesson: 18,
    title: "CSS-only mobile menu toggle",
    description: "A hamburger menu that opens and closes without JavaScript.",
    difficulty: "ADVANCED",
    learningObjective: "Combine a checkbox, its label, :checked and the sibling combinator to toggle a component.",
    instructions: `Build a menu that opens with a button on phones.
HTML (already started): a checkbox <input type="checkbox" id="menu-toggle">, a <label for="menu-toggle"> button, and <nav class="menu">.
CSS:
- Hide the checkbox visually (opacity: 0 with position: absolute, or similar), keeping the label as the button.
- .menu is hidden by default (display: none).
- When the checkbox is checked, show the menu: #menu-toggle:checked ~ .menu { display: block; } (or flex).
- On wide screens (@media (min-width: …)) always show .menu and hide the label.`,
    starterHtml: page(
      "Menu toggle",
      `  <header class="site-header">
    <a class="logo" href="#">CodeArena</a>
    <input type="checkbox" id="menu-toggle" class="menu-toggle">
    <label for="menu-toggle" class="menu-button">Menu</label>
    <nav class="menu">
      <a href="#">Learn</a>
      <a href="#">Practice</a>
      <a href="#">Profile</a>
    </nav>
  </header>`,
    ),
    starterCss: "/* Menu toggle */\n",
    estimatedMinutes: 30,
    prerequisites: ["css-navbar-stack"],
    checks: [
      el({ id: "checkbox", label: "The checkbox with id menu-toggle is kept", hint: 'Keep <input type="checkbox" id="menu-toggle">.' }, 'input[type="checkbox"]#menu-toggle'),
      el({ id: "label", label: "A label for menu-toggle acts as the button", hint: 'Keep <label for="menu-toggle">Menu</label>.' }, 'label[for="menu-toggle"]', { text: {} }),
      css({ id: "hide-checkbox", label: "The checkbox is visually hidden", hint: "Write #menu-toggle { position: absolute; opacity: 0; }" }, "#menu-toggle", ["opacity", "clip", "clip-path", "display", "appearance"], {
        value: { matches: "^(0|none|rect\\(0|inset\\(50%)" },
      }),
      css({ id: "menu-hidden", label: ".menu is hidden by default", hint: "Write .menu { display: none; }" }, ".menu", "display", { value: { oneOf: ["none"] } }),
      css({ id: "menu-open", label: "#menu-toggle:checked ~ .menu shows the menu", hint: "Write #menu-toggle:checked ~ .menu { display: block; }" }, ".menu", "display", {
        pseudo: ["checked"],
        selector: String.raw`:checked\s*[~+]`,
        value: { oneOf: ["block", "flex", "grid"] },
      }),
      css({ id: "desktop-menu", label: "On wide screens .menu is always shown", hint: "Write @media (min-width: 768px) { .menu { display: flex; } }" }, ".menu", "display", { media: { feature: "min-width" }, value: { oneOf: ["block", "flex", "grid"] } }),
      css({ id: "desktop-label", label: "On wide screens the menu button is hidden", hint: "Write @media (min-width: 768px) { .menu-button { display: none; } }" }, 'label[for="menu-toggle"]', "display", {
        media: { feature: "min-width" },
        value: { oneOf: ["none"] },
      }),
    ],
  },

  // ─── Lesson 19: Pseudo-classes and Pseudo-elements, advanced practice ───
  {
    code: "css-form-states",
    lesson: 19,
    title: "Form states with pseudo-classes",
    description: "Give form fields feedback for focus, validity, placeholders and disabled buttons.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use :focus-within, :invalid/:valid, ::placeholder and :disabled.",
    instructions: `Style the sign-up form (do not change the HTML).
- .field:focus-within highlights the label of the field being edited (color).
- input:invalid (or :user-invalid) gets a red border color; input:valid a green one.
- Placeholders are a muted color: input::placeholder.
- A disabled button looks unavailable: button:disabled with opacity or cursor: not-allowed.`,
    starterHtml: page(
      "Form states",
      `  <form class="signup">
    <div class="field">
      <label for="email">Email</label>
      <input id="email" type="email" placeholder="you@example.com" required>
    </div>
    <div class="field">
      <label for="nick">Nickname</label>
      <input id="nick" type="text" placeholder="3–16 letters" minlength="3" required>
    </div>
    <button type="submit" disabled>Create account</button>
  </form>`,
    ),
    starterCss: "input {\n  border: 2px solid #94a3b8;\n  padding: 0.5rem;\n}\n\n/* Form states */\n",
    estimatedMinutes: 20,
    prerequisites: ["css-navbar-stack"],
    checks: [
      css({ id: "focus-within", label: ".field:focus-within changes the label color", hint: "Write .field:focus-within label { color: #2563eb; }" }, ".field label", "color", { pseudo: ["focus-within"] }),
      css({ id: "invalid", label: "Invalid inputs get a border color", hint: "Write input:invalid { border-color: #dc2626; }" }, "input", ["border-color", "border", "outline-color"], { pseudo: ["invalid", "user-invalid"] }),
      css({ id: "valid", label: "Valid inputs get a border color", hint: "Write input:valid { border-color: #16a34a; }" }, "input", ["border-color", "border", "outline-color"], { pseudo: ["valid", "user-valid"] }),
      css({ id: "placeholder", label: "Placeholders are styled with ::placeholder", hint: "Write input::placeholder { color: #94a3b8; }" }, "input", ["color", "opacity", "font-style"], { pseudo: ["placeholder"] }),
      css({ id: "disabled", label: "Disabled buttons look unavailable", hint: "Write button:disabled { opacity: 0.5; cursor: not-allowed; }" }, "button", ["opacity", "cursor", "background", "background-color"], { pseudo: ["disabled"] }),
    ],
  },
  {
    code: "css-counters",
    lesson: 19,
    title: "Numbered steps with CSS counters",
    description: "Number a list of steps with your own styled counters.",
    difficulty: "ADVANCED",
    learningObjective: "Use counter-reset, counter-increment and counter() in ::before.",
    instructions: `Replace the default list numbers with styled "Step 1", "Step 2"…
- Remove the default markers of .steps (list-style: none).
- Reset a counter on .steps (counter-reset: step).
- Increment it on every .steps li (counter-increment: step).
- Show it with .steps li::before { content: "Step " counter(step); }.`,
    starterHtml: page(
      "Counters",
      `  <ol class="steps">
    <li>Read the instructions</li>
    <li>Write HTML and CSS</li>
    <li>Preview the result</li>
    <li>Submit your solution</li>
  </ol>`,
    ),
    starterCss: "/* Counters */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-form-states"],
    checks: [
      css({ id: "no-markers", label: ".steps has no default markers", hint: "Write .steps { list-style: none; }" }, ".steps", ["list-style", "list-style-type"], { value: { matches: "^none" } }),
      css({ id: "reset", label: ".steps resets a counter", hint: "Write .steps { counter-reset: step; }" }, ".steps", "counter-reset", { value: { notOneOf: ["none"] } }),
      css({ id: "increment", label: "Each item increments the counter", hint: "Write .steps li { counter-increment: step; }" }, ".steps li", "counter-increment", { value: { notOneOf: ["none"] } }),
      css({ id: "content", label: "li::before shows the counter with counter()", hint: 'Write .steps li::before { content: "Step " counter(step) ": "; }' }, ".steps li", "content", { pseudo: ["before"], value: { matches: String.raw`counter\(` } }),
    ],
  },
  {
    code: "css-tooltip",
    lesson: 19,
    title: "Pure CSS tooltip",
    description: "Show a tooltip from a data attribute on hover and focus.",
    difficulty: "ADVANCED",
    learningObjective: "Use attr() in generated content and show it on :hover/:focus-visible.",
    instructions: `Build tooltips for elements with a data-tooltip attribute.
- [data-tooltip] is the positioning context (position: relative).
- [data-tooltip]::after shows the text: content: attr(data-tooltip); and is absolutely positioned.
- The tooltip is hidden by default (opacity: 0 or visibility: hidden) …
- … and visible on hover: [data-tooltip]:hover::after (add :focus-visible too for keyboard users).`,
    starterHtml: page(
      "Tooltip",
      `  <p>
    <button data-tooltip="Earn XP by completing challenges">What is XP?</button>
    <button data-tooltip="Challenges unlock in order">Why is it locked?</button>
  </p>`,
    ),
    starterCss: "body {\n  padding: 4rem;\n}\n\n/* Tooltip */\n",
    estimatedMinutes: 20,
    prerequisites: ["css-form-states"],
    checks: [
      css({ id: "relative", label: "[data-tooltip] is position: relative", hint: "Write [data-tooltip] { position: relative; }" }, "[data-tooltip]", "position", { value: { oneOf: ["relative"] } }),
      css({ id: "attr", label: "::after shows attr(data-tooltip)", hint: "Write [data-tooltip]::after { content: attr(data-tooltip); }" }, "[data-tooltip]", "content", { pseudo: ["after"], value: { matches: String.raw`attr\(\s*data-tooltip\s*\)` } }),
      css({ id: "absolute", label: "The tooltip is absolutely positioned", hint: "Write [data-tooltip]::after { position: absolute; bottom: 100%; }" }, "[data-tooltip]", "position", { pseudo: ["after"], value: { oneOf: ["absolute"] } }),
      css({ id: "hidden", label: "The tooltip is hidden by default", hint: "Write [data-tooltip]::after { opacity: 0; }" }, "[data-tooltip]", ["opacity", "visibility"], { pseudo: ["after"], value: { oneOf: ["0", "hidden"] } }),
      css({ id: "shown", label: "The tooltip appears on :hover", hint: "Write [data-tooltip]:hover::after { opacity: 1; }" }, "[data-tooltip]", ["opacity", "visibility"], {
        pseudo: ["hover"],
        selector: String.raw`:hover::?after`,
        value: { oneOf: ["1", "visible"] },
      }),
    ],
  },

  // ─── Lesson 20: Transform, Transition and Animation ───
  {
    code: "css-hover-transition",
    lesson: 20,
    title: "Hover lift card",
    description: "Make a card lift smoothly when hovered.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Animate state changes with transition and transform.",
    instructions: `Make the .card react to the mouse.
- .card has a transition (e.g. transition: transform 200ms ease, box-shadow 200ms ease).
- On .card:hover, move or scale it with transform (translateY(-4px) or scale(1.03)).
- On .card:hover, give it a stronger box-shadow.`,
    starterHtml: page(
      "Hover card",
      `  <article class="card">
    <h2>Flexbox Basics</h2>
    <p>Intermediate · 35 XP</p>
  </article>`,
    ),
    starterCss: ".card {\n  max-width: 280px;\n  padding: 1.5rem;\n  border-radius: 12px;\n  background: white;\n  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);\n}\n\n/* Transition */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-form-states"],
    checks: [
      css({ id: "transition", label: ".card has a transition", hint: "Write .card { transition: transform 200ms ease, box-shadow 200ms ease; }" }, ".card", ["transition", "transition-property", "transition-duration"], { value: { notOneOf: ["none", "0s", "0"] } }),
      css({ id: "transform", label: ".card:hover moves or scales the card", hint: "Write .card:hover { transform: translateY(-4px); }" }, ".card", ["transform", "translate", "scale"], { pseudo: ["hover"], value: { notOneOf: ["none"] } }),
      css({ id: "shadow", label: ".card:hover has a stronger box-shadow", hint: "Write .card:hover { box-shadow: 0 12px 24px rgba(0, 0, 0, 0.2); }" }, ".card", "box-shadow", { pseudo: ["hover"], value: { notOneOf: ["none"] } }),
    ],
  },
  {
    code: "css-keyframes-spinner",
    lesson: 20,
    title: "Loading spinner",
    description: "Build an endless loading spinner with @keyframes.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Define @keyframes and run them with the animation property.",
    instructions: `Turn .spinner into a rotating loader.
- Make it a circle: equal width and height, border-radius: 50%, and a border with one coloured side (e.g. border-top-color).
- Define @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } (any name works).
- Run it forever: animation: spin 1s linear infinite.`,
    starterHtml: page("Spinner", `  <div class="spinner" role="status" aria-label="Loading"></div>`),
    starterCss: "/* Spinner */\n",
    estimatedMinutes: 12,
    prerequisites: ["css-hover-transition"],
    checks: [
      css({ id: "circle", label: ".spinner is a circle", hint: "Write .spinner { border-radius: 50%; }" }, ".spinner", "border-radius", { value: { matches: String.raw`^(50%|9{3,}px|\d+rem)$` } }),
      css({ id: "border", label: ".spinner has a border", hint: "Write .spinner { border: 4px solid #e2e8f0; border-top-color: #2563eb; }" }, ".spinner", ["border", "border-width", "border-top", "border-top-color"]),
      { id: "keyframes", type: "keyframes", minSteps: 2, label: "An @keyframes animation is defined and used", hint: "Define @keyframes spin { … } and use it with animation: spin 1s linear infinite;" },
      css({ id: "infinite", label: "The animation repeats forever", hint: "Write .spinner { animation: spin 1s linear infinite; }" }, ".spinner", ["animation", "animation-iteration-count"], { value: { matches: String.raw`\binfinite\b` } }),
    ],
  },
  {
    code: "css-reduced-motion",
    lesson: 20,
    title: "Animation that respects reduced motion",
    description: "Animate a notification dot, and turn the animation off for people who ask for less motion.",
    difficulty: "ADVANCED",
    learningObjective: "Use prefers-reduced-motion to make animations accessible.",
    instructions: `Animate the .pulse dot and make it accessible.
- Define a @keyframes animation (e.g. scale and fade) with at least two steps and run it on .pulse with animation.
- Inside @media (prefers-reduced-motion: reduce), turn it off for .pulse (animation: none).`,
    starterHtml: page("Pulse", `  <p>New messages <span class="pulse" aria-hidden="true"></span></p>`),
    starterCss: ".pulse {\n  display: inline-block;\n  width: 12px;\n  height: 12px;\n  border-radius: 50%;\n  background: #dc2626;\n}\n\n/* Animation */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-hover-transition"],
    checks: [
      { id: "keyframes", type: "keyframes", minSteps: 2, label: "An @keyframes animation is defined and used", hint: "Define @keyframes pulse { from { … } to { … } } and run it on .pulse." },
      css({ id: "animated", label: ".pulse runs an animation", hint: "Write .pulse { animation: pulse 1.2s ease-in-out infinite; }" }, ".pulse", ["animation", "animation-name"], { media: "none", value: { notOneOf: ["none"] } }),
      css({ id: "reduced", label: "prefers-reduced-motion: reduce turns the animation off", hint: "Write @media (prefers-reduced-motion: reduce) { .pulse { animation: none; } }" }, ".pulse", ["animation", "animation-name"], {
        media: { feature: "prefers-reduced-motion" },
        value: { oneOf: ["none"] },
      }),
    ],
  },

  // ─── Lesson 21: CSS Architecture and BEM ───
  {
    code: "css-bem-card",
    lesson: 21,
    title: "Refactor a card to BEM",
    description: "Rename a messy component with Block__Element--Modifier classes and flat selectors.",
    difficulty: "ADVANCED",
    learningObjective: "Name components with BEM and style them with single-class selectors instead of ids and deep nesting.",
    instructions: `The card works but its naming is messy (camelCase, an id, deep selectors). Refactor HTML and CSS:
- Every class uses BEM: block (card), elements (card__image, card__title, card__text, card__button) and a modifier (card--featured). Lower-case words joined with single hyphens.
- The featured card gets the modifier class card--featured instead of id="featured".
- No id selectors in the CSS.
- Style .card--featured differently (e.g. a border-color or background).`,
    starterHtml: page(
      "BEM card",
      `  <div class="cardBox">
    <img class="cardImg" src="html.png" alt="HTML logo">
    <h2 class="cardTitle">HTML Basics</h2>
    <p class="cardText">Learn the structure of web pages.</p>
    <a class="cardBtn" href="#">Start</a>
  </div>
  <div class="cardBox" id="featured">
    <img class="cardImg" src="css.png" alt="CSS logo">
    <h2 class="cardTitle">CSS Layout</h2>
    <p class="cardText">Flexbox and Grid in practice.</p>
    <a class="cardBtn" href="#">Start</a>
  </div>`,
    ),
    starterCss: `.cardBox { border: 1px solid #cbd5e1; padding: 1rem; border-radius: 8px; }
div.cardBox h2.cardTitle { font-size: 1.25rem; }
#featured { border-color: #f59e0b; }
.cardBox .cardBtn { display: inline-block; padding: 0.5rem 1rem; }
`,
    estimatedMinutes: 25,
    prerequisites: ["css-hover-transition"],
    checks: [
      { id: "bem-names", type: "classNames", pattern: BEM, min: 5, label: "Every class name follows BEM (block__element--modifier, lower-case)", hint: "Rename classes like cardTitle to card__title." },
      el({ id: "elements", label: "The cards use card__image, card__title, card__text and card__button", hint: 'Use class="card__title" and the other element classes inside each .card.' }, ".card > .card__image + .card__title + .card__text + .card__button", { count: { min: 2 } }),
      el({ id: "modifier", label: "The featured card uses the card--featured modifier", hint: 'Write class="card card--featured" on the featured card.' }, ".card.card--featured", { count: { exact: 1 } }),
      el({ id: "no-id", label: 'The featured card no longer uses id="featured"', hint: 'Remove id="featured" from the HTML.' }, "#featured", { count: { exact: 0 } }),
      { id: "no-id-selectors", type: "cssAvoid", selector: "#", label: "The CSS uses no id selectors", hint: "Replace #featured with .card--featured." },
      css({ id: "featured-style", label: ".card--featured is styled", hint: "Write .card--featured { border-color: #f59e0b; }" }, ".card--featured", ["border-color", "border", "background", "background-color", "box-shadow"], { selector: String.raw`^\.card--featured$` }),
    ],
  },
  {
    code: "css-design-tokens",
    lesson: 21,
    title: "Design tokens with custom properties",
    description: "Theme a page with CSS custom properties and a dark modifier.",
    difficulty: "ADVANCED",
    learningObjective: "Keep colours and spacing in one place with custom properties and switch themes by redefining them.",
    instructions: `Turn hard-coded values into design tokens.
- On :root, define at least four custom properties (e.g. --color-bg, --color-text, --color-accent, --space-md).
- Use them with var() in at least four declarations (body, .button…).
- Add a .theme--dark modifier class that redefines some of the colour tokens, and put it on the second <section> in the HTML.`,
    starterHtml: page(
      "Tokens",
      `  <section class="theme">
    <h2>Light section</h2>
    <a class="button" href="#">Continue</a>
  </section>
  <section class="theme">
    <h2>Dark section</h2>
    <a class="button" href="#">Continue</a>
  </section>`,
    ),
    starterCss: `.theme { background: #ffffff; color: #0f172a; padding: 24px; }
.button { background: #2563eb; color: #ffffff; padding: 8px 16px; }
`,
    estimatedMinutes: 20,
    prerequisites: ["css-bem-card"],
    checks: [
      cssAny({ id: "root-tokens", label: "Custom properties are defined on :root", hint: "Write :root { --color-bg: #ffffff; … }" }, "--*", { selector: String.raw`^(:root|html)$` }),
      { id: "tokens-used", type: "customProperties", minDefined: 4, minUsed: 4, label: "At least four tokens, used with var() in at least four declarations", hint: "Write .theme { background: var(--color-bg); color: var(--color-text); } and so on." },
      cssAny({ id: "dark-modifier", label: ".theme--dark redefines tokens", hint: "Write .theme--dark { --color-bg: #0f172a; --color-text: #f8fafc; }" }, "--*", { selector: String.raw`\.theme--dark` }),
      el({ id: "dark-used", label: "The second section uses theme--dark", hint: 'Write <section class="theme theme--dark">.' }, "section.theme.theme--dark", { count: { exact: 1 } }),
    ],
  },
  {
    code: "css-button-component",
    lesson: 21,
    title: "Reusable button component",
    description: "Build one button block with variants instead of one-off styles.",
    difficulty: "ADVANCED",
    learningObjective: "Design a reusable component with a base class, modifiers and states.",
    instructions: `Create a button component used three times.
- HTML: three links or buttons, each with class="button" plus a modifier: button--primary, button--secondary and button--danger (one of each).
- CSS: .button holds the shared styles (padding and border-radius).
- Each modifier changes only what differs (e.g. background or border color).
- .button has a :hover state.
- Keep selectors flat: no element-qualified selectors like a.button.
- All class names follow BEM.`,
    starterHtml: page("Buttons", "  <!-- Add your three buttons here -->"),
    starterCss: "/* Button component */\n",
    estimatedMinutes: 20,
    prerequisites: ["css-bem-card"],
    checks: [
      el({ id: "three", label: "Three elements use the .button class", hint: 'Write class="button button--primary" and so on.' }, ".button", { count: { min: 3 }, text: {} }),
      el({ id: "primary", label: "A button uses button--primary", hint: 'Add class="button button--primary".' }, ".button.button--primary"),
      el({ id: "secondary", label: "A button uses button--secondary", hint: 'Add class="button button--secondary".' }, ".button.button--secondary"),
      el({ id: "danger", label: "A button uses button--danger", hint: 'Add class="button button--danger".' }, ".button.button--danger"),
      css({ id: "base", label: ".button has shared padding", hint: "Write .button { padding: 0.5rem 1rem; }" }, ".button", PADDING, { selector: String.raw`^\.button$`, value: NON_ZERO }),
      css({ id: "radius", label: ".button has a border-radius", hint: "Write .button { border-radius: 8px; }" }, ".button", "border-radius", { selector: String.raw`^\.button$`, value: NON_ZERO }),
      css({ id: "variants", label: "Modifiers change the background or border color", hint: "Write .button--primary { background: #2563eb; }" }, ".button--primary", ["background", "background-color", "border-color", "border", "color"], { selector: String.raw`^\.button--primary` }),
      css({ id: "hover", label: ".button has a :hover state", hint: "Write .button:hover { filter: brightness(1.1); }" }, ".button", ["background", "background-color", "filter", "opacity", "transform", "box-shadow", "color", "border-color"], { pseudo: ["hover"] }),
      { id: "flat", type: "cssAvoid", selector: String.raw`(^|[\s>+~])[a-z][a-z0-9]*\.button`, label: "No element-qualified selectors like a.button", hint: "Write .button, not a.button or button.button." },
      { id: "bem", type: "classNames", pattern: BEM, min: 4, label: "All class names follow BEM", hint: "Use lower-case block__element--modifier names." },
    ],
  },
];
