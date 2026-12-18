import { alt, anyOf, doctype, el, type SeedChallenge } from "./types.js";

const SKELETON = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Practice</title>
</head>
<body>
  <!-- Your code goes here -->
</body>
</html>
`;

/** Lessons 1–5: HTML. */
export const HTML_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 1: Introduction to Frontend Development ───
  {
    code: "html-first-document",
    lesson: 1,
    title: "Your first HTML document",
    description: "Write a complete, valid HTML document from an empty editor.",
    difficulty: "BEGINNER",
    learningObjective: "Know the parts every HTML document needs: the doctype, html, head and body.",
    instructions: `Write a whole HTML page from scratch in the HTML editor.
- Start with the <!DOCTYPE html> declaration.
- Add an <html> element with a lang attribute, for example lang="en".
- In <head>, add <meta charset="UTF-8"> and a <title> with some text.
- In <body>, add an <h1> heading and a <p> paragraph that introduce you.
Leave the CSS editor empty.`,
    starterHtml: "<!-- Write your first HTML document here -->\n",
    starterCss: "",
    estimatedMinutes: 5,
    prerequisites: [],
    checks: [
      doctype({ id: "doctype", label: "The document starts with <!DOCTYPE html>", hint: "Put <!DOCTYPE html> on the very first line." }),
      el({ id: "html-lang", label: "The <html> element has a lang attribute", hint: 'Write <html lang="en"> (or your language code).' }, "html", { attrs: [{ name: "lang", nonEmpty: true }] }),
      el({ id: "charset", label: "<head> declares the UTF-8 character set", hint: 'Add <meta charset="UTF-8"> inside <head>.' }, "head > meta[charset]", { attrs: [{ name: "charset", matches: "^utf-8$" }] }),
      el({ id: "title", label: "<head> has a <title> with text", hint: "Add <title>My first page</title> inside <head>." }, "head > title", { text: {} }),
      el({ id: "h1", label: "The body has an <h1> heading with text", hint: "Add an <h1> with your name or a page title inside <body>." }, "body h1", { text: {} }),
      el({ id: "paragraph", label: "The body has a <p> paragraph with text", hint: "Add a <p> with a sentence about yourself inside <body>." }, "body p", { text: { minLength: 10 } }),
    ],
  },
  {
    code: "html-headings-hierarchy",
    lesson: 1,
    title: "Headings and paragraphs",
    description: "Structure a short page with one main heading, sub-headings and paragraphs.",
    difficulty: "BEGINNER",
    learningObjective: "Use heading levels in order (h1, then h2) and pair each heading with its content.",
    instructions: `Write a short page called "Why I want to be a developer".
- Use exactly one <h1> for the page title.
- Add at least two <h2> sub-headings.
- Put a <p> paragraph directly after each <h2>.
- Add at least three paragraphs in total.`,
    starterHtml: SKELETON,
    starterCss: "",
    estimatedMinutes: 8,
    prerequisites: ["html-first-document"],
    checks: [
      el({ id: "one-h1", label: "Exactly one <h1> heading", hint: "A page has one main heading: keep a single <h1>." }, "h1", { count: { exact: 1 }, text: {} }),
      el({ id: "two-h2", label: "At least two <h2> sub-headings with text", hint: "Add two or more <h2> elements for the sections." }, "h2", { count: { min: 2 }, text: {} }),
      el({ id: "h2-followed", label: "A paragraph follows each <h2>", hint: "Place a <p> right after every <h2> (h2 + p)." }, "h2 + p", { count: { min: 2 }, text: {} }),
      el({ id: "three-p", label: "At least three paragraphs", hint: "Write at least three <p> elements." }, "p", { count: { min: 3 }, text: { minLength: 10 } }),
    ],
  },
  {
    code: "html-text-formatting",
    lesson: 1,
    title: "Emphasise important words",
    description: "Mark important and stressed words with the right text-level elements.",
    difficulty: "BEGINNER",
    learningObjective: "Tell <strong> (importance) from <em> (stress emphasis) and separate topics with <hr>.",
    instructions: `Write two short paragraphs about learning to code.
- In one paragraph, mark an important phrase with <strong>.
- In a paragraph, stress a word with <em>.
- Separate the two paragraphs with a thematic break: <hr>.`,
    starterHtml: SKELETON,
    starterCss: "",
    estimatedMinutes: 5,
    prerequisites: ["html-first-document"],
    checks: [
      el({ id: "two-p", label: "At least two paragraphs", hint: "Write two <p> elements." }, "p", { count: { min: 2 }, text: { minLength: 10 } }),
      el({ id: "strong", label: "A paragraph contains <strong> text", hint: "Wrap an important phrase inside a <p> with <strong>…</strong>." }, "p strong", { text: {} }),
      el({ id: "em", label: "A paragraph contains <em> text", hint: "Wrap a stressed word inside a <p> with <em>…</em>." }, "p em", { text: {} }),
      el({ id: "hr", label: "An <hr> separates the paragraphs", hint: "Put <hr> between the two paragraphs (p ~ hr ~ p)." }, "p ~ hr ~ p"),
    ],
  },

  // ─── Lesson 2: HTML Structure and Content Pages ───
  {
    code: "html-article-page",
    lesson: 2,
    title: "A content page: blog article",
    description: "Build a readable article with a title, sections, paragraphs and a quote.",
    difficulty: "BEGINNER",
    learningObjective: "Organise long text into headed sections and mark quotations with <blockquote>.",
    instructions: `Write a blog article about your favourite technology.
- One <h1> with the article title.
- At least two <h2> section headings.
- At least three paragraphs of text.
- A quotation in a <blockquote> (with a paragraph inside it or plain text).`,
    starterHtml: SKELETON,
    starterCss: "",
    estimatedMinutes: 10,
    prerequisites: ["html-first-document"],
    checks: [
      el({ id: "one-h1", label: "Exactly one <h1> with the article title", hint: "Keep a single <h1>." }, "h1", { count: { exact: 1 }, text: {} }),
      el({ id: "sections", label: "At least two <h2> section headings", hint: "Add two or more <h2> headings." }, "h2", { count: { min: 2 }, text: {} }),
      el({ id: "paragraphs", label: "At least three paragraphs with real text", hint: "Write three <p> elements of at least 20 characters." }, "p", { count: { min: 3 }, text: { minLength: 20 } }),
      el({ id: "quote", label: "A <blockquote> with a quotation", hint: "Add <blockquote>…</blockquote> with the quoted text." }, "blockquote", { text: { minLength: 10 } }),
    ],
  },
  {
    code: "html-lists",
    lesson: 2,
    title: "Lists: a recipe page",
    description: "Use unordered, ordered and nested lists on a recipe page.",
    difficulty: "BEGINNER",
    learningObjective: "Choose <ul> for unordered items, <ol> for steps, and nest a list inside a list item.",
    instructions: `Write a recipe page.
- An <h2> "Ingredients" followed by a <ul> with at least three <li> items.
- An <h2> "Steps" followed by an <ol> with at least three <li> steps.
- Inside one list item, nest another list (for example the parts of a sauce).`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>Pancakes</h1>\n  <!-- Your lists go here -->"),
    starterCss: "",
    estimatedMinutes: 8,
    prerequisites: ["html-article-page"],
    checks: [
      el({ id: "headings", label: "At least two <h2> headings", hint: 'Add <h2>Ingredients</h2> and <h2>Steps</h2>.' }, "h2", { count: { min: 2 }, text: {} }),
      el({ id: "ul", label: "An unordered list with at least three items", hint: "Write a <ul> with three or more <li> children." }, "ul > li", { count: { min: 3 }, text: {} }),
      el({ id: "ol", label: "An ordered list with at least three steps", hint: "Write an <ol> with three or more <li> children." }, "ol > li", { count: { min: 3 }, text: {} }),
      el({ id: "nested", label: "A list nested inside a list item", hint: "Put a <ul> or <ol> inside an <li>, not directly inside another list." }, "li > ul > li, li > ol > li"),
    ],
  },

  // ─── Lesson 3: Links, Images and Media Elements ───
  {
    code: "html-links",
    lesson: 3,
    title: "Links: in-page, external and email",
    description: "Create working links of every kind a website needs.",
    difficulty: "EASY",
    learningObjective: "Write external links that open safely in a new tab, email links and links to sections of the same page.",
    instructions: `Build a small "Useful links" page.
- A link to an external website (https://…) that opens in a new tab: target="_blank" with rel="noopener" (or "noopener noreferrer").
- An email link: href="mailto:…".
- A table-of-contents link to a section on the same page: href="#contact" pointing at an element with id="contact".
- Every link has visible text.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>Useful links</h1>\n  <!-- Your links go here -->"),
    starterCss: "",
    estimatedMinutes: 10,
    prerequisites: ["html-article-page"],
    checks: [
      el({ id: "external", label: "An external https:// link opens in a new tab safely", hint: 'Use <a href="https://…" target="_blank" rel="noopener">.' }, 'a[href^="https://"][target="_blank"]', {
        attrs: [{ name: "rel", matches: String.raw`\bnoopener\b|\bnoreferrer\b` }],
        text: {},
      }),
      el({ id: "mailto", label: "An email link with mailto:", hint: 'Add <a href="mailto:you@example.com">Email me</a>.' }, 'a[href^="mailto:"]', { attrs: [{ name: "href", matches: "^mailto:[^@\\s]+@[^@\\s]+$" }], text: {} }),
      { id: "anchors", type: "anchorTargets", label: "An in-page link points at an element with that id", hint: 'Add <a href="#contact"> and an element with id="contact".' },
      el({ id: "link-text", label: "Every link has text", hint: "Put readable text between <a> and </a>." }, "a:empty", { count: { exact: 0 } }),
    ],
  },
  {
    code: "html-images",
    lesson: 3,
    title: "Image gallery with captions",
    description: "Show three images with alternative text and captions.",
    difficulty: "EASY",
    learningObjective: "Use <figure>, <img> with alt text and dimensions, and <figcaption>.",
    instructions: `Create a gallery of three places you would like to visit.
- Each place is a <figure> with an <img> and a <figcaption>.
- Every <img> has a src (any path, e.g. images/lake.jpg) and a meaningful alt text.
- Every <img> has width and height attributes (numbers, e.g. width="300" height="200").
The preview shows the alt text when an image file does not exist: that is expected.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>Places I want to visit</h1>\n  <!-- Your figures go here -->"),
    starterCss: "",
    estimatedMinutes: 10,
    prerequisites: ["html-links"],
    checks: [
      el({ id: "figures", label: "Three <figure> elements, each with an <img>", hint: "Wrap each <img> in a <figure>." }, "figure > img", { count: { min: 3 }, attrs: [{ name: "src", nonEmpty: true }] }),
      el({ id: "alt", label: "Every image has meaningful alt text", hint: 'Describe each image: alt="Lake at sunrise".' }, "img:not([alt]), img[alt='']", { count: { exact: 0 } }),
      el({ id: "captions", label: "Every figure has a <figcaption> with text", hint: "Add <figcaption>…</figcaption> inside each <figure>." }, "figure > figcaption", { count: { min: 3 }, text: {} }),
      el({ id: "dimensions", label: "Every image has numeric width and height attributes", hint: 'Add width="300" height="200" to each <img>.' }, "img", {
        count: { min: 3 },
        attrs: [
          { name: "width", matches: String.raw`^\d+$` },
          { name: "height", matches: String.raw`^\d+$` },
        ],
      }),
    ],
  },
  {
    code: "html-media",
    lesson: 3,
    title: "Video and audio players",
    description: "Embed a video and an audio clip with native controls and fallbacks.",
    difficulty: "EASY",
    learningObjective: "Use <video> and <audio> with controls, <source> elements and fallback text.",
    instructions: `Add media to a "Lesson recordings" page.
- A <video> with the controls attribute and a <source src="…" type="video/mp4">.
- Fallback text inside the <video> for browsers that cannot play it.
- An <audio> with controls and a <source src="…" type="audio/mpeg">.
Any file paths are fine: the files do not need to exist.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>Lesson recordings</h1>\n  <!-- Your media goes here -->"),
    starterCss: "",
    estimatedMinutes: 8,
    prerequisites: ["html-links"],
    checks: [
      el({ id: "video-controls", label: "A <video> with controls", hint: "Add the controls attribute: <video controls>." }, "video[controls]"),
      el({ id: "video-source", label: "The video has a <source> with src and type", hint: 'Inside <video>, add <source src="lesson.mp4" type="video/mp4">.' }, "video > source", {
        attrs: [
          { name: "src", nonEmpty: true },
          { name: "type", matches: "^video/" },
        ],
      }),
      el({ id: "video-fallback", label: "The video contains fallback text", hint: "Write a sentence inside <video>…</video> for browsers that cannot play it." }, "video", { text: { minLength: 10 } }),
      el({ id: "audio", label: "An <audio> with controls and an audio <source>", hint: 'Add <audio controls><source src="talk.mp3" type="audio/mpeg"></audio>.' }, "audio[controls] > source", {
        attrs: [
          { name: "src", nonEmpty: true },
          { name: "type", matches: "^audio/" },
        ],
      }),
    ],
  },

  // ─── Lesson 4: Semantic HTML and Multi-page Websites ───
  {
    code: "html-semantic-layout",
    lesson: 4,
    title: "Semantic page layout",
    description: "Rebuild a page made of anonymous boxes with landmark elements.",
    difficulty: "EASY",
    learningObjective: "Describe a page with header, nav, main, article/section, aside and footer.",
    instructions: `Build a personal blog page with semantic elements instead of plain <div>s.
- A <header> that contains the site name and a <nav> with at least three links.
- Exactly one <main> with at least one <article> or <section> inside it.
- An <aside> with extra information (for example "About the author").
- A <footer> with a copyright line.`,
    starterHtml: SKELETON,
    starterCss: "",
    estimatedMinutes: 12,
    prerequisites: ["html-lists"],
    checks: [
      el({ id: "header-nav", label: "A <header> containing a <nav> with at least three links", hint: "Put <nav> with three <a> links inside <header>." }, "header nav a[href]", { count: { min: 3 }, text: {} }),
      el({ id: "one-main", label: "Exactly one <main>", hint: "A page has one <main> landmark." }, "main", { count: { exact: 1 } }),
      el({ id: "main-content", label: "<main> contains an <article> or <section>", hint: "Wrap your post in <article> (or <section>) inside <main>." }, "main article, main section", { text: { minLength: 20 } }),
      el({ id: "aside", label: "An <aside> with content", hint: "Add <aside> with a short text about the author." }, "aside", { text: { minLength: 10 } }),
      el({ id: "footer", label: "A <footer> with text", hint: "Add <footer><p>© 2026 …</p></footer>." }, "footer", { text: {} }),
    ],
  },
  {
    code: "html-multipage-nav",
    lesson: 4,
    title: "Navigation for a multi-page site",
    description: "Link the pages of a three-page website and mark the current page.",
    difficulty: "EASY",
    learningObjective: "Use relative links between pages and aria-current to mark the active page.",
    instructions: `This is about.html of a site with three pages: index.html, about.html and contact.html.
- Add a <nav> with a list (<ul>) of links to all three pages using relative paths (index.html, about.html, contact.html).
- Mark the link to the current page with aria-current="page" (exactly one link).
- Keep the page's <h1>.`,
    starterHtml: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>About | My Portfolio</title>
</head>
<body>
  <header>
    <!-- Add the site navigation here -->
  </header>
  <main>
    <h1>About me</h1>
    <p>I am learning frontend development with CodeArena.</p>
  </main>
</body>
</html>
`,
    starterCss: "",
    estimatedMinutes: 8,
    prerequisites: ["html-semantic-layout"],
    checks: [
      el({ id: "nav-list", label: "A <nav> with a <ul> list of links", hint: "Structure the menu as <nav><ul><li><a …></a></li>…</ul></nav>." }, "nav ul li a", { count: { min: 3 } }),
      el({ id: "home", label: "A link to index.html", hint: 'Add <a href="index.html">Home</a>.' }, 'nav a[href$="index.html"]', { text: {} }),
      el({ id: "about", label: "A link to about.html", hint: 'Add <a href="about.html">About</a>.' }, 'nav a[href$="about.html"]', { text: {} }),
      el({ id: "contact", label: "A link to contact.html", hint: 'Add <a href="contact.html">Contact</a>.' }, 'nav a[href$="contact.html"]', { text: {} }),
      el({ id: "current", label: 'Exactly one link has aria-current="page", on the About link', hint: 'Add aria-current="page" to the about.html link only.' }, 'nav a[aria-current="page"]', { count: { exact: 1 }, attrs: [{ name: "href", matches: "about\\.html$" }] }),
      el({ id: "h1", label: "The page keeps its <h1>", hint: "Do not remove the <h1>About me</h1>." }, "h1", { count: { exact: 1 }, text: {} }),
    ],
  },

  // ─── Lesson 5: Tables, Forms and Maps ───
  {
    code: "html-table-schedule",
    lesson: 5,
    title: "Class schedule table",
    description: "Present a weekly schedule as an accessible data table.",
    difficulty: "EASY",
    learningObjective: "Build tables with a caption, header cells with scope, and a body of rows.",
    instructions: `Create a weekly class schedule.
- A <table> with a <caption> describing it.
- A <thead> row with at least three <th scope="col"> header cells (e.g. Day, Time, Subject).
- A <tbody> with at least three rows of <td> data cells.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>My schedule</h1>\n  <!-- Your table goes here -->"),
    starterCss: "",
    estimatedMinutes: 10,
    prerequisites: ["html-semantic-layout"],
    checks: [
      el({ id: "caption", label: "The table has a <caption>", hint: "Add <caption>Weekly schedule</caption> as the first child of <table>." }, "table > caption", { text: {} }),
      el({ id: "headers", label: 'At least three <th scope="col"> cells in <thead>', hint: 'Write <thead><tr><th scope="col">Day</th>…</tr></thead>.' }, 'table > thead th[scope="col"]', { count: { min: 3 }, text: {} }),
      el({ id: "rows", label: "At least three rows in <tbody>", hint: "Add three <tr> rows inside <tbody>." }, "table > tbody > tr", { count: { min: 3 } }),
      el({ id: "cells", label: "Rows contain <td> data cells", hint: "Fill each row with <td> cells." }, "table > tbody > tr > td", { count: { min: 6 }, text: {} }),
    ],
  },
  {
    code: "html-registration-form",
    lesson: 5,
    title: "Registration form",
    description: "Build an accessible sign-up form with built-in validation.",
    difficulty: "EASY",
    learningObjective: "Pair every control with a label and use input types and validation attributes.",
    instructions: `Build a registration form.
- A text input for the name, an email input (type="email", required) and a password input (type="password") with a minlength attribute.
- A <select> with at least two <option>s (for example the track: Frontend, Backend).
- Every control has a <label> (label for="…" matching the control's id, or a wrapping label).
- A submit button.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<h1>Create your account</h1>\n  <!-- Your form goes here -->"),
    starterCss: "",
    estimatedMinutes: 15,
    prerequisites: ["html-table-schedule"],
    checks: [
      el({ id: "form", label: "A <form> element", hint: "Wrap the controls in <form>…</form>." }, "form"),
      el({ id: "email", label: "A required email input", hint: 'Add <input type="email" required>.' }, 'form input[type="email"][required]'),
      el({ id: "password", label: "A password input with a minlength", hint: 'Add <input type="password" minlength="8">.' }, 'form input[type="password"][minlength]', { attrs: [{ name: "minlength", matches: String.raw`^\d+$` }] }),
      el({ id: "name", label: "A text input for the name", hint: 'Add <input type="text" name="name">.' }, 'form input[type="text"], form input:not([type])'),
      el({ id: "select", label: "A <select> with at least two options", hint: "Add <select> with two or more <option> elements." }, "form select option", { count: { min: 2 }, text: {} }),
      { id: "labels", type: "labelledControls", selector: 'form input:not([type="submit"]):not([type="hidden"]):not([type="button"]), form select, form textarea', count: { min: 4 }, label: "Every control has a label", hint: 'Give each control an id and add <label for="that-id">.' },
      anyOf(
        { id: "submit", label: "A submit button", hint: 'Add <button type="submit">Create account</button>.' },
        alt.el('form button[type="submit"]'),
        alt.el('form input[type="submit"]'),
        alt.el("form button:not([type])"),
      ),
    ],
  },
  {
    code: "html-contact-map",
    lesson: 5,
    title: "Contact section with a map",
    description: "Add an address, phone and email links and an embedded map.",
    difficulty: "EASY",
    learningObjective: "Embed third-party content with <iframe> and mark contact details with <address>.",
    instructions: `Build a contact section for a coding school.
- An <address> element with the street address.
- A phone link (href="tel:…") and an email link (href="mailto:…").
- An embedded map: an <iframe> whose src is a Google Maps embed (google.com/maps…) or an OpenStreetMap embed (openstreetmap.org/…), with a title attribute describing it.
The preview blocks scripts, so the map itself may stay blank there; the code is what is checked.`,
    starterHtml: SKELETON.replace("<!-- Your code goes here -->", "<section>\n    <h2>Contact us</h2>\n    <!-- Your contact details and map go here -->\n  </section>"),
    starterCss: "",
    estimatedMinutes: 10,
    prerequisites: ["html-table-schedule"],
    checks: [
      el({ id: "address", label: "An <address> with the address", hint: "Wrap the street address in <address>…</address>." }, "address", { text: { minLength: 10 } }),
      el({ id: "tel", label: "A phone link with tel:", hint: 'Add <a href="tel:+998901234567">Call us</a>.' }, 'a[href^="tel:"]', { text: {} }),
      el({ id: "mailto", label: "An email link with mailto:", hint: 'Add <a href="mailto:hello@example.com">Email us</a>.' }, 'a[href^="mailto:"]', { text: {} }),
      el({ id: "map", label: "An <iframe> map from Google Maps or OpenStreetMap", hint: "Paste the embed code from Google Maps (Share → Embed a map) or OpenStreetMap." }, 'iframe[src*="google.com/maps"], iframe[src*="openstreetmap.org"]'),
      el({ id: "map-title", label: "The map <iframe> has a title", hint: 'Add title="Map of our school" to the <iframe>.' }, "iframe", { attrs: [{ name: "title", nonEmpty: true }] }),
    ],
  },
];
