import { alt, anyOf, css, cssAny, el, V, type SeedChallenge } from "./types.js";

/** A page that links style.css (the CSS editor plays the role of style.css). */
export function page(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${body}
</body>
</html>
`;
}

const NON_ZERO = { matches: V.nonZeroLength };
const PADDING = ["padding", "padding-top", "padding-right", "padding-bottom", "padding-left", "padding-inline", "padding-block"];
const MARGIN = ["margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "margin-inline", "margin-block"];
const COLOR_PROPS = ["color", "background-color", "background", "border-color", "border", "outline-color"];

/** Lessons 6–11: CSS fundamentals to Flexbox and design-to-code. */
export const CSS_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 6: CSS Fundamentals and Selectors ───
  {
    code: "css-first-styles",
    lesson: 6,
    title: "Style your first page",
    description: "Link a stylesheet and write your first CSS rules.",
    difficulty: "EASY",
    learningObjective: "Connect a stylesheet to a page and write rules with a selector, property and value.",
    instructions: `The CSS editor is the file style.css.
- In the HTML <head>, link it: <link rel="stylesheet" href="style.css">.
- In the CSS: give body a font-family.
- Give the h1 a text color.
- Give paragraphs a line-height or font-size.`,
    starterHtml: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My styled page</title>
  <!-- Link style.css here -->
</head>
<body>
  <h1>Hello, CSS!</h1>
  <p>CSS describes how HTML elements look: colours, fonts, spacing and layout.</p>
  <p>Each rule has a selector and a block of declarations.</p>
</body>
</html>
`,
    starterCss: "/* style.css */\n",
    estimatedMinutes: 8,
    prerequisites: ["html-table-schedule"],
    checks: [
      el({ id: "link", label: "The page links style.css", hint: 'Add <link rel="stylesheet" href="style.css"> inside <head>.' }, 'head > link[rel="stylesheet"]', { attrs: [{ name: "href", matches: String.raw`(^|/)style\.css$` }] }),
      css({ id: "font", label: "body has a font-family", hint: "Write body { font-family: system-ui, sans-serif; }" }, "body", "font-family"),
      css({ id: "h1-color", label: "h1 has a text color", hint: "Write h1 { color: #1d4ed8; }" }, "h1", "color", { value: { matches: V.color } }),
      css({ id: "p-text", label: "Paragraphs have a line-height or font-size", hint: "Write p { line-height: 1.6; }" }, "p", ["line-height", "font-size"]),
    ],
  },
  {
    code: "css-selectors",
    lesson: 6,
    title: "Class, id and descendant selectors",
    description: "Target exactly the right elements with class, id and descendant selectors.",
    difficulty: "EASY",
    learningObjective: "Choose between class, id and descendant selectors.",
    instructions: `Style the given page using the right selector for each task (do not change the HTML).
- Use a class selector to give the .highlight paragraphs a background color.
- Use an id selector to make the #intro paragraph bold (font-weight: bold or 700).
- Use a descendant selector (nav a) to remove the underline from the navigation links.`,
    starterHtml: page(
      "Selectors",
      `  <nav>
    <a href="#">Home</a>
    <a href="#">Lessons</a>
    <a href="#">Profile</a>
  </nav>
  <p id="intro">Selectors decide which elements a rule styles.</p>
  <p class="highlight">A class can be used on many elements.</p>
  <p>An id must be unique on a page.</p>
  <p class="highlight">Descendant selectors find elements inside other elements.</p>
  <a href="#">This link is outside the nav and keeps its underline.</a>`,
    ),
    starterCss: "/* Write your selectors here */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-first-styles"],
    checks: [
      css({ id: "class", label: "A class selector gives .highlight a background color", hint: "Write .highlight { background-color: #fef3c7; }" }, ".highlight", ["background-color", "background"], {
        selector: String.raw`\.highlight`,
      }),
      css({ id: "id", label: "An id selector makes #intro bold", hint: "Write #intro { font-weight: bold; }" }, "#intro", "font-weight", { selector: "#intro", value: { matches: "^(bold|bolder|[6-9]00)$" } }),
      css({ id: "descendant", label: "A descendant selector removes the underline from nav links", hint: "Write nav a { text-decoration: none; }" }, "nav a", ["text-decoration", "text-decoration-line"], {
        selector: String.raw`\bnav\b.*\sa$`,
        value: { matches: "^none" },
      }),
    ],
  },
  {
    code: "css-attribute-child-selectors",
    lesson: 6,
    title: "Attribute and child selectors",
    description: "Style elements by their attributes and by their direct parent.",
    difficulty: "EASY",
    learningObjective: "Use attribute selectors ([type=email], [href^=https]) and the child combinator (>).",
    instructions: `Style the given page without adding classes.
- Use an attribute selector to give the email input (input[type="email"]) a border.
- Use an attribute selector with ^= to give links whose href starts with https a color.
- Use the child combinator (>) to style only the direct <li> children of .menu (for example a list-style or padding).`,
    starterHtml: page(
      "Attribute selectors",
      `  <form>
    <label for="name">Name</label>
    <input id="name" type="text">
    <label for="email">Email</label>
    <input id="email" type="email">
  </form>
  <ul class="menu">
    <li><a href="https://developer.mozilla.org">MDN</a></li>
    <li><a href="/lessons">Lessons</a>
      <ul>
        <li>Nested item (not a direct child of .menu)</li>
      </ul>
    </li>
  </ul>`,
    ),
    starterCss: "/* Write your selectors here */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-first-styles"],
    checks: [
      css({ id: "attr-email", label: 'An attribute selector gives input[type="email"] a border', hint: 'Write input[type="email"] { border: 2px solid #2563eb; }' }, 'input[type="email"]', ["border", "border-color", "border-width", "border-style"], {
        selector: String.raw`\[type=["']?email`,
      }),
      css({ id: "attr-prefix", label: "A ^= attribute selector colors https links", hint: 'Write a[href^="https"] { color: green; }' }, 'a[href^="https"]', "color", { selector: String.raw`\[href\^=`, value: { matches: V.color } }),
      css({ id: "child", label: "A child selector styles the direct <li> children of .menu", hint: "Write .menu > li { padding: 4px 0; }" }, ".menu > li", ["list-style", "list-style-type", ...PADDING, ...MARGIN, "color", "font-weight"], {
        selector: String.raw`\.menu\s*>\s*li`,
      }),
    ],
  },

  // ─── Lesson 7: Colors, Backgrounds and CSS Units ───
  {
    code: "css-colors-units",
    lesson: 7,
    title: "Colours and units",
    description: "Use hex, rgb and hsl colours and choose relative units.",
    difficulty: "EASY",
    learningObjective: "Write colours in several formats and size text and spacing with rem.",
    instructions: `Style the colour palette page.
- Use a hex colour (#…) somewhere.
- Use an rgb() or rgba() colour somewhere (rgba is great for transparent backgrounds).
- Use an hsl() or hsla() colour somewhere.
- Size the h1 with rem (e.g. font-size: 2.5rem).
- Give .swatch some padding in rem or em.`,
    starterHtml: page(
      "Palette",
      `  <h1>My palette</h1>
  <div class="swatch primary">Primary</div>
  <div class="swatch accent">Accent</div>
  <div class="swatch muted">Muted</div>`,
    ),
    starterCss: "/* Colours and units */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-first-styles"],
    checks: [
      cssAny({ id: "hex", label: "A hex colour is used", hint: "Write a colour such as #2563eb." }, COLOR_PROPS, { value: { matches: "#[0-9a-f]{3,8}\\b" } }),
      cssAny({ id: "rgb", label: "An rgb() or rgba() colour is used", hint: "Write a colour such as rgba(37, 99, 235, 0.2)." }, COLOR_PROPS, { value: { matches: String.raw`rgba?\(` } }),
      cssAny({ id: "hsl", label: "An hsl() or hsla() colour is used", hint: "Write a colour such as hsl(160 84% 39%)." }, COLOR_PROPS, { value: { matches: String.raw`hsla?\(` } }),
      css({ id: "h1-rem", label: "The h1 font-size uses rem", hint: "Write h1 { font-size: 2.5rem; }" }, "h1", "font-size", { value: { matches: String.raw`^(\d*\.)?\d+rem$` } }),
      css({ id: "swatch-padding", label: ".swatch has padding in rem or em", hint: "Write .swatch { padding: 1rem; }" }, ".swatch", PADDING, { value: { matches: V.rem } }),
    ],
  },
  {
    code: "css-hero-background",
    lesson: 7,
    title: "Hero section with a gradient",
    description: "Build a full-height hero with a gradient background and readable text.",
    difficulty: "EASY",
    learningObjective: "Use gradient backgrounds and viewport units.",
    instructions: `Style the hero section.
- Give .hero a linear-gradient() background (background or background-image).
- Make it at least 60vh tall with min-height in vh.
- Give the hero text a color that contrasts with the gradient.
- Give .hero some padding.`,
    starterHtml: page(
      "Hero",
      `  <section class="hero">
    <h1>Learn frontend by building</h1>
    <p>Real HTML and CSS challenges, checked instantly.</p>
  </section>`,
    ),
    starterCss: "/* Hero styles */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-colors-units"],
    checks: [
      css({ id: "gradient", label: ".hero has a linear-gradient background", hint: "Write .hero { background: linear-gradient(135deg, #1e3a8a, #0f766e); }" }, ".hero", ["background", "background-image"], {
        value: { matches: "linear-gradient\\(" },
      }),
      css({ id: "height", label: ".hero is at least 60vh tall", hint: "Write .hero { min-height: 60vh; }" }, ".hero", ["min-height", "height"], { value: { matches: String.raw`^([6-9]\d|100)(\.\d+)?(vh|svh|dvh|lvh)$` } }),
      anyOf(
        { id: "text-color", label: "The hero text has a color", hint: "Write .hero { color: white; }" },
        alt.css(".hero", "color", { value: { matches: V.color } }),
        alt.css(".hero h1", "color", { value: { matches: V.color } }),
      ),
      css({ id: "padding", label: ".hero has padding", hint: "Write .hero { padding: 4rem 2rem; }" }, ".hero", PADDING, { value: NON_ZERO }),
    ],
  },

  // ─── Lesson 8: Box Model and Professional Cards ───
  {
    code: "css-box-model",
    lesson: 8,
    title: "The box model",
    description: "Control a box's size with padding, border, margin and box-sizing.",
    difficulty: "EASY",
    learningObjective: "Understand content, padding, border and margin, and why box-sizing: border-box helps.",
    instructions: `Style the .box.
- Make every element use box-sizing: border-box (with the universal selector *).
- Give .box a width (or max-width), padding, a solid (or dashed/dotted) border and a margin.`,
    starterHtml: page("Box model", `  <div class="box">I am a box. Padding is inside my border, margin is outside.</div>`),
    starterCss: "/* Box model */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-colors-units"],
    checks: [
      cssAny({ id: "border-box", label: "Every element uses box-sizing: border-box", hint: "Write *, *::before, *::after { box-sizing: border-box; }" }, "box-sizing", {
        selector: String.raw`^\*`,
        value: { oneOf: ["border-box"] },
      }),
      css({ id: "width", label: ".box has a width or max-width", hint: "Write .box { max-width: 320px; }" }, ".box", ["width", "max-width"], { value: NON_ZERO }),
      css({ id: "padding", label: ".box has padding", hint: "Write .box { padding: 16px; }" }, ".box", PADDING, { value: NON_ZERO }),
      css({ id: "border", label: ".box has a visible border", hint: "Write .box { border: 2px solid #334155; }" }, ".box", ["border", "border-style"], { value: { matches: "solid|dashed|dotted|double" } }),
      css({ id: "margin", label: ".box has a margin", hint: "Write .box { margin: 24px; }" }, ".box", MARGIN, { value: { matches: String.raw`${V.nonZeroLength}|auto` } }),
    ],
  },
  {
    code: "css-profile-card",
    lesson: 8,
    title: "Professional profile card",
    description: "Write the HTML and CSS for a polished developer profile card.",
    difficulty: "EASY",
    learningObjective: "Combine padding, border-radius and box-shadow into a professional card component.",
    instructions: `Build a profile card from scratch.
HTML: an <article class="card"> containing a photo <img> with alt text, an <h2> name, a <p> role and an <a> link (e.g. to a portfolio).
CSS:
- .card: padding, rounded corners (border-radius), a box-shadow and a max-width.
- The card image: round it (border-radius, e.g. 50%).`,
    starterHtml: page("Profile card", "  <!-- Build your card here -->"),
    starterCss: "/* Card styles */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-box-model"],
    checks: [
      el({ id: "img", label: "The card has an image with alt text", hint: 'Add <img src="me.jpg" alt="Portrait of …"> inside .card.' }, "article.card img", { attrs: [{ name: "alt", nonEmpty: true }] }),
      el({ id: "name", label: "The card has an <h2> name", hint: "Add <h2>Your name</h2> inside .card." }, ".card h2", { text: {} }),
      el({ id: "role", label: "The card has a <p> role", hint: "Add <p>Frontend developer</p> inside .card." }, ".card p", { text: {} }),
      el({ id: "link", label: "The card has a link", hint: 'Add <a href="https://…">Portfolio</a> inside .card.' }, ".card a[href]", { attrs: [{ name: "href", nonEmpty: true }], text: {} }),
      css({ id: "padding", label: ".card has padding", hint: "Write .card { padding: 1.5rem; }" }, ".card", PADDING, { value: NON_ZERO }),
      css({ id: "radius", label: ".card has rounded corners", hint: "Write .card { border-radius: 12px; }" }, ".card", "border-radius", { value: NON_ZERO }),
      css({ id: "shadow", label: ".card has a box-shadow", hint: "Write .card { box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); }" }, ".card", "box-shadow", { value: { notOneOf: ["none"] } }),
      css({ id: "max-width", label: ".card has a max-width", hint: "Write .card { max-width: 320px; }" }, ".card", ["max-width", "width"], { value: NON_ZERO }),
      css({ id: "round-img", label: "The card image is rounded", hint: "Write .card img { border-radius: 50%; }" }, ".card img", "border-radius", { value: NON_ZERO }),
    ],
  },

  // ─── Lesson 9: Display and Flexbox ───
  {
    code: "css-display-basics",
    lesson: 9,
    title: "block, inline, inline-block and none",
    description: "Change how elements flow with the display property.",
    difficulty: "EASY",
    learningObjective: "Know how block, inline, inline-block and none behave.",
    instructions: `Style the page with display.
- Make the nav links inline-block and give them padding (inline elements ignore vertical padding in layout).
- Make .badge inline-block (or inline-flex).
- Hide .hidden with display: none.`,
    starterHtml: page(
      "Display",
      `  <nav>
    <a href="#">Home</a>
    <a href="#">Courses</a>
    <a href="#">Contact</a>
  </nav>
  <h2>Messages <span class="badge">3</span></h2>
  <p class="hidden">This text should not be visible.</p>`,
    ),
    starterCss: "/* Display */\n",
    estimatedMinutes: 10,
    prerequisites: ["css-box-model"],
    checks: [
      css({ id: "inline-block", label: "Nav links are inline-block", hint: "Write nav a { display: inline-block; }" }, "nav a", "display", { value: { oneOf: ["inline-block"] } }),
      css({ id: "link-padding", label: "Nav links have padding", hint: "Write nav a { padding: 8px 12px; }" }, "nav a", PADDING, { value: NON_ZERO }),
      css({ id: "badge", label: ".badge is inline-block or inline-flex", hint: "Write .badge { display: inline-block; }" }, ".badge", "display", { value: { oneOf: ["inline-block", "inline-flex"] } }),
      css({ id: "hidden", label: ".hidden is not displayed", hint: "Write .hidden { display: none; }" }, ".hidden", "display", { value: { oneOf: ["none"] } }),
    ],
  },
  {
    code: "css-flex-navbar",
    lesson: 9,
    title: "Flexbox navigation bar",
    description: "Lay out a logo and menu in one row with Flexbox.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use display: flex, justify-content, align-items and gap.",
    instructions: `Turn the header into a navigation bar.
- .site-header: display flex, logo on the left and menu on the right (justify-content: space-between), vertically centered (align-items: center).
- The menu list (nav ul): display flex, no bullets (list-style: none) and space between items (gap, or margin on the items).`,
    starterHtml: page(
      "Navbar",
      `  <header class="site-header">
    <a class="logo" href="#">CodeArena</a>
    <nav>
      <ul>
        <li><a href="#">Learn</a></li>
        <li><a href="#">Practice</a></li>
        <li><a href="#">Profile</a></li>
      </ul>
    </nav>
  </header>`,
    ),
    starterCss: "/* Navbar */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-display-basics"],
    checks: [
      css({ id: "header-flex", label: ".site-header uses display: flex", hint: "Write .site-header { display: flex; }" }, ".site-header", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "space-between", label: "Logo and menu are pushed apart", hint: "Write .site-header { justify-content: space-between; }" }, ".site-header", "justify-content", { value: { oneOf: ["space-between"] } }),
      css({ id: "align", label: "Items are vertically centered", hint: "Write .site-header { align-items: center; }" }, ".site-header", "align-items", { value: { oneOf: ["center"] } }),
      css({ id: "menu-flex", label: "The menu list is a flex row", hint: "Write nav ul { display: flex; }" }, "nav ul", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "no-bullets", label: "The menu has no bullets", hint: "Write nav ul { list-style: none; }" }, "nav ul", ["list-style", "list-style-type"], { value: { matches: "^none" } }),
      anyOf(
        { id: "spacing", label: "Menu items have space between them", hint: "Write nav ul { gap: 1rem; }" },
        alt.css("nav ul", ["gap", "column-gap"], { value: NON_ZERO }),
        alt.css("nav li", MARGIN, { value: NON_ZERO }),
        alt.css("nav a", PADDING, { value: NON_ZERO }),
      ),
    ],
  },
  {
    code: "css-flex-cards-row",
    lesson: 9,
    title: "A row of equal cards",
    description: "Place three cards side by side with equal widths.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Distribute space between flex items with flex-grow or the flex shorthand.",
    instructions: `Lay out the three cards in one row.
- .cards: display flex with a gap.
- Each .card grows to take an equal share of the row (flex: 1, or flex-grow: 1).
- Give each .card some padding.`,
    starterHtml: page(
      "Cards",
      `  <section class="cards">
    <article class="card"><h3>HTML</h3><p>Structure</p></article>
    <article class="card"><h3>CSS</h3><p>Presentation</p></article>
    <article class="card"><h3>JS</h3><p>Behaviour</p></article>
  </section>`,
    ),
    starterCss: "/* Cards row */\n",
    estimatedMinutes: 12,
    prerequisites: ["css-display-basics"],
    checks: [
      css({ id: "flex", label: ".cards uses display: flex", hint: "Write .cards { display: flex; }" }, ".cards", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "gap", label: ".cards has a gap", hint: "Write .cards { gap: 1rem; }" }, ".cards", ["gap", "column-gap"], { value: NON_ZERO }),
      anyOf(
        { id: "grow", label: "Each .card grows equally", hint: "Write .card { flex: 1; }" },
        alt.css(".card", "flex", { value: { matches: "^1( |$)" } }),
        alt.css(".card", "flex-grow", { value: { oneOf: ["1"] } }),
      ),
      css({ id: "padding", label: "Each .card has padding", hint: "Write .card { padding: 1rem; }" }, ".card", PADDING, { value: NON_ZERO }),
    ],
  },

  // ─── Lesson 10: Advanced Flexbox Practice ───
  {
    code: "css-flex-centering",
    lesson: 10,
    title: "Perfect centering",
    description: "Center a dialog box on the screen horizontally and vertically.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Center content on both axes with Flexbox.",
    instructions: `Center the .dialog inside .screen.
- .screen fills the viewport height (min-height in vh, e.g. 100vh).
- .screen is a flex container that centers its child on both axes (justify-content and align-items).`,
    starterHtml: page(
      "Centering",
      `  <div class="screen">
    <div class="dialog">
      <h2>Challenge complete!</h2>
      <p>You earned 35 XP.</p>
    </div>
  </div>`,
    ),
    starterCss: "body { margin: 0; }\n\n/* Centering */\n",
    estimatedMinutes: 8,
    prerequisites: ["css-flex-navbar"],
    checks: [
      css({ id: "height", label: ".screen fills the viewport height", hint: "Write .screen { min-height: 100vh; }" }, ".screen", ["min-height", "height"], { value: { matches: String.raw`^\d+(\.\d+)?(vh|svh|dvh|lvh)$` } }),
      css({ id: "flex", label: ".screen is a flex container", hint: "Write .screen { display: flex; }" }, ".screen", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "justify", label: "The dialog is centered horizontally", hint: "Write .screen { justify-content: center; }" }, ".screen", "justify-content", { value: { oneOf: ["center"] } }),
      css({ id: "align", label: "The dialog is centered vertically", hint: "Write .screen { align-items: center; }" }, ".screen", "align-items", { value: { oneOf: ["center"] } }),
    ],
  },
  {
    code: "css-flex-wrap-gallery",
    lesson: 10,
    title: "Wrapping photo gallery",
    description: "A gallery whose items wrap onto new lines as space runs out.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use flex-wrap with a flex-basis so items wrap instead of shrinking forever.",
    instructions: `Make the gallery wrap.
- .gallery: display flex, flex-wrap: wrap and a gap.
- Each .photo has a base size so it wraps when there is no room: flex: 1 1 200px, flex-basis: 200px, or a width.`,
    starterHtml: page(
      "Gallery",
      `  <div class="gallery">
    <div class="photo">1</div>
    <div class="photo">2</div>
    <div class="photo">3</div>
    <div class="photo">4</div>
    <div class="photo">5</div>
    <div class="photo">6</div>
  </div>`,
    ),
    starterCss: ".photo {\n  background: #cbd5e1;\n  min-height: 120px;\n}\n\n/* Gallery */\n",
    estimatedMinutes: 12,
    prerequisites: ["css-flex-centering"],
    checks: [
      css({ id: "flex", label: ".gallery uses display: flex", hint: "Write .gallery { display: flex; }" }, ".gallery", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "wrap", label: ".gallery wraps its items", hint: "Write .gallery { flex-wrap: wrap; }" }, ".gallery", ["flex-wrap", "flex-flow"], { value: { matches: String.raw`\bwrap\b` } }),
      css({ id: "gap", label: ".gallery has a gap", hint: "Write .gallery { gap: 12px; }" }, ".gallery", ["gap", "row-gap", "column-gap"], { value: NON_ZERO }),
      anyOf(
        { id: "basis", label: "Each .photo has a base size", hint: "Write .photo { flex: 1 1 200px; }" },
        alt.css(".photo", "flex", { value: NON_ZERO }),
        alt.css(".photo", ["flex-basis", "width", "min-width"], { value: NON_ZERO }),
      ),
    ],
  },
  {
    code: "css-flex-sidebar-layout",
    lesson: 10,
    title: "Sidebar and content layout",
    description: "A fixed-width sidebar next to content that takes the remaining space.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Combine fixed and flexible flex items and reorder them with order.",
    instructions: `Build the two-column layout.
- .layout: display flex with a gap.
- .sidebar has a fixed width (width, flex-basis or flex: 0 0 240px).
- .content takes the remaining space (flex: 1 or flex-grow: 1).
- The sidebar comes first in the HTML, but show it on the right using order.`,
    starterHtml: page(
      "Layout",
      `  <div class="layout">
    <aside class="sidebar">
      <h2>Filters</h2>
      <p>Difficulty, topic, status</p>
    </aside>
    <main class="content">
      <h1>Challenges</h1>
      <p>Pick a challenge and start coding.</p>
    </main>
  </div>`,
    ),
    starterCss: "/* Layout */\n",
    estimatedMinutes: 15,
    prerequisites: ["css-flex-centering"],
    checks: [
      css({ id: "flex", label: ".layout uses display: flex", hint: "Write .layout { display: flex; }" }, ".layout", "display", { value: { oneOf: ["flex"] } }),
      css({ id: "gap", label: ".layout has a gap", hint: "Write .layout { gap: 24px; }" }, ".layout", ["gap", "column-gap"], { value: NON_ZERO }),
      css({ id: "sidebar-width", label: ".sidebar has a fixed width", hint: "Write .sidebar { flex: 0 0 240px; }" }, ".sidebar", ["width", "flex-basis", "flex"], { value: NON_ZERO }),
      anyOf(
        { id: "content-grow", label: ".content takes the remaining space", hint: "Write .content { flex: 1; }" },
        alt.css(".content", "flex", { value: { matches: "^1( |$)" } }),
        alt.css(".content", "flex-grow", { value: { matches: "^[1-9]" } }),
      ),
      anyOf(
        { id: "order", label: "The sidebar is shown on the right with order", hint: "Write .sidebar { order: 2; } (or .content { order: -1; })" },
        alt.css(".sidebar", "order", { value: { matches: "^[1-9]" } }),
        alt.css(".content", "order", { value: { matches: "^-[1-9]" } }),
      ),
    ],
  },

  // ─── Lesson 11: Converting Figma Designs into HTML Structures ───
  {
    code: "figma-landing-hero",
    lesson: 11,
    title: "From design to code: landing hero",
    description: "Turn a described design into semantic HTML and a Flexbox layout.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Read a design, split it into boxes and name them before writing CSS.",
    instructions: `Build this design (desktop frame, 1200 px wide):

  ┌──────────────────────────────────────────────────────────┐
  │ [CodeArena]                     Learn   Practice   Login │  ← header
  ├──────────────────────────────────────────────────────────┤
  │  Become a frontend developer        ┌──────────────────┐ │
  │  Short paragraph under the title    │      image       │ │  ← .hero
  │  [ Start now ]  [ See courses ]     └──────────────────┘ │
  └──────────────────────────────────────────────────────────┘

HTML:
- A <header> with a logo link (class="logo") and a <nav> with three links.
- A <section class="hero"> with a text column (h1, p, and two links with class="button") and an <img> with alt text.
CSS:
- The header is a flex row (logo left, nav right).
- .hero places the text and the image side by side (Flexbox or Grid).`,
    starterHtml: page("Landing", "  <!-- Build the header and the hero section here -->"),
    starterCss: "/* Landing page */\n",
    estimatedMinutes: 25,
    prerequisites: ["css-flex-centering"],
    checks: [
      el({ id: "logo", label: "The header has a logo link with class logo", hint: '<header><a class="logo" href="#">CodeArena</a>…</header>' }, "header a.logo", { text: {} }),
      el({ id: "nav", label: "The header has a <nav> with three links", hint: "Add <nav> with three <a> links inside <header>." }, "header nav a", { count: { min: 3 }, text: {} }),
      el({ id: "h1", label: ".hero has an <h1> title", hint: '<section class="hero"><h1>…</h1>' }, "section.hero h1", { text: {} }),
      el({ id: "p", label: ".hero has a paragraph", hint: "Add a <p> under the title." }, ".hero p", { text: { minLength: 10 } }),
      el({ id: "buttons", label: ".hero has two links with class button", hint: 'Add <a class="button" href="#">Start now</a> twice.' }, ".hero a.button", { count: { min: 2 }, text: {} }),
      el({ id: "image", label: ".hero has an image with alt text", hint: 'Add <img src="hero.png" alt="…"> to .hero.' }, ".hero img", { attrs: [{ name: "alt", nonEmpty: true }] }),
      css({ id: "header-flex", label: "The header is a flex row", hint: "Write header { display: flex; justify-content: space-between; }" }, "header", "display", { value: { oneOf: ["flex"] } }),
      anyOf(
        { id: "hero-layout", label: ".hero puts text and image side by side", hint: "Write .hero { display: flex; align-items: center; } (or use grid)" },
        alt.css(".hero", "display", { value: { oneOf: ["flex"] } }),
        alt.css(".hero", "display", { value: { oneOf: ["grid"] } }),
      ),
    ],
  },
  {
    code: "figma-feature-grid",
    lesson: 11,
    title: "From design to code: feature section",
    description: "Rebuild a three-column feature section from a mockup.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Find repeated components in a design and build them once with consistent class names.",
    instructions: `Build this section:

  ┌──────────────── max 1100 px, centered ────────────────┐
  │                 Why learn with us?                    │  ← h2
  │  ┌─────────┐      ┌─────────┐      ┌─────────┐        │
  │  │  icon   │      │  icon   │      │  icon   │        │
  │  │ Title   │      │ Title   │      │ Title   │        │  ← 3 × .feature
  │  │ Text    │      │ Text    │      │ Text    │        │
  │  └─────────┘      └─────────┘      └─────────┘        │
  └───────────────────────────────────────────────────────┘

HTML:
- A <section class="features"> with a <div class="container">, an <h2> and a .feature-list.
- Three .feature items, each with an icon (<img> with alt, an inline <svg> or an element with class icon), an <h3> and a <p>.
CSS:
- .container: a max-width and centered with auto horizontal margins.
- .feature-list: three columns with Flexbox or Grid, and a gap.`,
    starterHtml: page("Features", "  <!-- Build the feature section here -->"),
    starterCss: "/* Feature section */\n",
    estimatedMinutes: 25,
    prerequisites: ["figma-landing-hero"],
    checks: [
      el({ id: "section", label: "A section.features with an <h2>", hint: '<section class="features"><div class="container"><h2>…</h2>' }, "section.features h2", { text: {} }),
      el({ id: "three", label: "Three .feature items in .feature-list", hint: 'Add three <article class="feature"> inside .feature-list.' }, ".feature-list .feature", { count: { min: 3 } }),
      el({ id: "icons", label: "Each feature has an icon", hint: 'Use <img alt="…">, <svg> or <span class="icon">.' }, ".feature img[alt], .feature svg, .feature .icon", { count: { min: 3 } }),
      el({ id: "titles", label: "Each feature has an <h3>", hint: "Add an <h3> title to each feature." }, ".feature h3", { count: { min: 3 }, text: {} }),
      el({ id: "texts", label: "Each feature has a paragraph", hint: "Add a <p> to each feature." }, ".feature p", { count: { min: 3 }, text: {} }),
      css({ id: "max-width", label: ".container has a max-width", hint: "Write .container { max-width: 1100px; }" }, ".container", "max-width", { value: NON_ZERO }),
      css({ id: "centered", label: ".container is centered with auto margins", hint: "Write .container { margin: 0 auto; }" }, ".container", ["margin", "margin-inline", "margin-left", "margin-right"], { value: { matches: String.raw`\bauto\b` } }),
      anyOf(
        { id: "columns", label: ".feature-list lays out the features in columns", hint: "Write .feature-list { display: grid; grid-template-columns: repeat(3, 1fr); } (or flex)" },
        alt.css(".feature-list", "display", { value: { oneOf: ["flex"] } }),
        alt.css(".feature-list", "display", { value: { oneOf: ["grid"] } }),
      ),
      css({ id: "gap", label: ".feature-list has a gap", hint: "Write .feature-list { gap: 2rem; }" }, ".feature-list", ["gap", "column-gap"], { value: NON_ZERO }),
    ],
  },
];
