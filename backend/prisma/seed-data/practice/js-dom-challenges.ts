import { page, run, steps, type SeedChallenge } from "./types.js";

const NEWS_ITEMS = '[{ title: "Space", text: "A new mission", image: "1.jpg" }, { title: "AI <b>today</b>", text: "Models", image: "2.jpg" }]';
const CAROUSEL_CSS = `.carousel { max-width: 420px; margin: 2rem auto; text-align: center; font-family: system-ui, sans-serif; }
.slide { padding: 4rem 1rem; border-radius: 12px; background: #dbeafe; font-size: 1.5rem; }
.dots { display: flex; gap: 0.5rem; justify-content: center; margin-top: 1rem; }
.dots button { width: 14px; height: 14px; padding: 0; border: 0; border-radius: 50%; background: #94a3b8; }
.dots button.active { background: #2563eb; }
`;
const CAROUSEL_PAGE = page(
  "Carousel",
  `  <section class="carousel" id="carousel">
    <p class="slide" id="slide"></p>
    <button id="prev" type="button">Previous</button>
    <button id="next" type="button">Next</button>
    <div class="dots" id="dots"></div>
  </section>`,
);
const SLIDES = 'const slides = ["Mountains", "Lake", "Forest"];\n';
const CARD_CSS = `body { font-family: system-ui, sans-serif; margin: 2rem; }
.card { max-width: 320px; padding: 1rem; margin-bottom: 1rem; border: 1px solid #cbd5e1; border-radius: 12px; }
.card.active { border-color: #2563eb; box-shadow: 0 0 0 3px #bfdbfe; }
.card img { max-width: 100%; }
`;

/** JavaScript lessons 34–37: the DOM. The page is given; the solution is app.js. */
export const JS_DOM_CHALLENGES: SeedChallenge[] = [
  // ─── Lesson 34: Selecting Page Elements ───
  {
    code: "js-dom-edit-card",
    lesson: 34,
    title: "Change a profile card",
    description: "Find the elements of a card and change their text, image, style and class from JavaScript.",
    difficulty: "EASY",
    learningObjective: "Select elements with getElementById and querySelector and change their content safely.",
    instructions:
      "The HTML tab shows the page; write your code in app.js.\n- Change the text of the heading with id title to Hello DOM. Use textContent.\n- Give the image with class avatar the source new.png and the alternative text New photo.\n- Make the colour of the heading blue through its style.\n- Add the class active to the element with class card. Keep its class card.\n- Hide the paragraph with id secret: set its display style to none.",
    starterHtml: page("Profile", '  <article class="card">\n    <h1 id="title">Old title</h1>\n    <img class="avatar" src="old.png" alt="Old photo">\n    <p id="secret">This text should disappear.</p>\n  </article>'),
    starterCss: CARD_CSS,
    starterJs: 'const title = document.getElementById("title");\n\n// Change the page below\n',
    checks: [
      run({ id: "text", label: "The heading says Hello DOM", hint: 'title.textContent = "Hello DOM";' }, { ...steps('return t.text("#title");', "Hello DOM"), show: "The heading" }),
      run({ id: "image", label: "The image has the new source and alternative text", hint: 'Select it with document.querySelector(".avatar"), then set src and alt.' }, steps('return [t.attr(".avatar", "src"), t.attr(".avatar", "alt")];', ["new.png", "New photo"])),
      run({ id: "color", label: "The heading is blue", hint: 'title.style.color = "blue";' }, steps('return t.$("#title").style.color;', "blue")),
      run({ id: "class", label: "The card has the classes card and active", hint: 'Use classList.add("active"); className = "active" would remove card.' }, steps('return [t.count(".card.active"), t.count(".active")];', [1, 1])),
      run({ id: "hidden", label: "The secret paragraph is hidden but still in the page", hint: 'secret.style.display = "none";' }, steps('return t.$("#secret").style.display;', "none")),
    ],
    estimatedMinutes: 12,
    prerequisites: ["js-es6-toolkit"],
  },
  {
    code: "js-dom-query-all",
    lesson: 34,
    title: "Mark every product on sale",
    description: "Select a whole group of elements and change each one.",
    difficulty: "EASY",
    learningObjective: "Use querySelectorAll with forEach, data attributes and classList.",
    instructions:
      "The list holds products; some have a data-discount attribute.\n- Add the class sale to every li that has data-discount.\n- Add the discount to the end of its text, for example: Mouse -10%.\n- Write the number of products on sale into the element with id sale-count.\nThe check also uses pages with other products, so do not count by hand.",
    starterHtml: page("Shop", '  <h1>Products</h1>\n  <ul id="products">\n    <li data-discount="10">Mouse</li>\n    <li>Keyboard</li>\n    <li data-discount="25">Headphones</li>\n  </ul>\n  <p>On sale: <strong id="sale-count">0</strong></p>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; }\n.sale { color: #dc2626; font-weight: 700; }\n",
    starterJs: 'const items = document.querySelectorAll("#products li");\n\n// Go through the items with forEach\n',
    checks: [
      run({ id: "class", label: "Only discounted products get the class sale", hint: 'The selector li[data-discount] finds exactly those items; then item.classList.add("sale").' }, steps('return t.texts("#products .sale").map((s) => s.split(" ")[0]);', ["Mouse", "Headphones"])),
      run({ id: "text", label: "The discount is added to the text", hint: "item.textContent += ` -${item.dataset.discount}%`;" }, { ...steps('return t.texts("#products li");', ["Mouse -10%", "Keyboard", "Headphones -25%"]), show: "The list" }),
      run({ id: "count", label: "sale-count shows how many are on sale", hint: "A NodeList has a length." }, { ...steps('return t.text("#sale-count");', "2"), show: "sale-count" }),
      run(
        { id: "any-page", label: "The code works for other products too", hint: "Read the discount from each element instead of writing 10 and 25 yourself." },
        steps('return [t.texts("#products li"), t.count(".sale"), t.text("#sale-count")];', [["Pen -5%", "Book -50%", "Bag -1%"], 3, "3"], 'document.querySelector("#products").innerHTML = \'<li data-discount="5">Pen</li><li data-discount="50">Book</li><li data-discount="1">Bag</li>\';'),
      ),
    ],
    estimatedMinutes: 12,
    prerequisites: ["js-dom-edit-card"],
  },
  {
    code: "js-theme-toggle",
    lesson: 34,
    title: "A dark mode button",
    description: "Switch the whole page between light and dark with one button.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Run code on a click and let a class on body control the look.",
    instructions:
      "The stylesheet already has a body.dark rule.\n- When the button with id theme is clicked, switch the class dark on body on or off.\n- While dark mode is on, the button says Light mode; otherwise it says Dark mode.\n- Keep the button's aria-pressed attribute at true while dark mode is on and false otherwise.",
    starterHtml: page("Theme", '  <h1>Reading page</h1>\n  <p>Dark mode is easier on the eyes at night.</p>\n  <button id="theme" type="button" aria-pressed="false">Dark mode</button>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; background: #ffffff; color: #0f172a; }\nbody.dark { background: #0f172a; color: #f8fafc; }\n",
    starterJs: 'const button = document.querySelector("#theme");\n\n// button.addEventListener("click", ...)\n',
    checks: [
      run({ id: "on", label: "A click turns dark mode on", hint: 'document.body.classList.toggle("dark");' }, steps('const before = document.body.classList.contains("dark"); t.click("#theme"); return [before, document.body.classList.contains("dark")];', [false, true])),
      run({ id: "off", label: "A second click turns it off", hint: "toggle removes the class when it is already there." }, steps('t.click("#theme"); t.click("#theme"); const two = document.body.classList.contains("dark"); t.click("#theme"); return [two, document.body.classList.contains("dark")];', [false, true])),
      run({ id: "label", label: "The button names the other mode", hint: 'Set button.textContent to "Light mode" or "Dark mode" after the switch.' }, steps('t.click("#theme"); const on = t.text("#theme"); t.click("#theme"); return [on, t.text("#theme")];', ["Light mode", "Dark mode"])),
      run({ id: "aria", label: "aria-pressed follows the state", hint: "toggle returns true or false: button.setAttribute(\"aria-pressed\", String(isDark));" }, steps('t.click("#theme"); const on = t.attr("#theme", "aria-pressed"); t.click("#theme"); return [on, t.attr("#theme", "aria-pressed")];', ["true", "false"])),
    ],
    estimatedMinutes: 12,
    prerequisites: ["js-dom-edit-card"],
  },

  // ─── Lesson 35: Creating Elements ───
  {
    code: "js-render-news",
    lesson: 35,
    title: "Cards from an array",
    description: "Turn an array of news objects into cards on the page.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Build elements with createElement, set attributes and append them.",
    instructions:
      "Write renderNews(items) and call it with the news array.\n- For each item create a div with class card inside the element with id news.\n- Each card contains, in this order, an img, an h3 and a p.\n- img gets src from item.image and alt from item.title; h3 shows item.title and p shows item.text.\n- Use textContent, so that a title such as <b>Hi</b> appears as plain text.\n- Calling renderNews again replaces the old cards.",
    starterHtml: page("News", '  <h1>News</h1>\n  <div id="news"></div>'),
    starterCss: CARD_CSS,
    starterJs: 'const news = [\n  { title: "Space", text: "A new mission has started.", image: "1.jpg" },\n  { title: "Technology", text: "AI is developing fast.", image: "2.jpg" },\n  { title: "World", text: "The climate is changing.", image: "3.jpg" },\n];\n\nfunction renderNews(items) {\n}\n\nrenderNews(news);\n',
    checks: [
      run({ id: "cards", label: "One card per news item is on the page", hint: 'createElement("div"), className = "card", then container.append(card).' }, { ...steps('return t.count("#news > .card");', 3), show: "The number of cards" }, steps(`renderNews(${NEWS_ITEMS}); return t.count("#news > .card");`, 2)),
      run({ id: "structure", label: "Each card holds img, h3 and p in that order", hint: "card.append(img, h3, p);" }, steps('return Array.from(t.$("#news .card").children, (child) => child.tagName.toLowerCase());', ["img", "h3", "p"])),
      run({ id: "content", label: "Titles and texts come from the array", hint: "h3.textContent = item.title; p.textContent = item.text;" }, steps('renderNews([{ title: "One", text: "First", image: "a.png" }, { title: "Two", text: "Second", image: "b.png" }]); return [t.texts("#news h3"), t.texts("#news p")];', [["One", "Two"], ["First", "Second"]])),
      run({ id: "image", label: "Images have src and alt", hint: "Use img.src and img.alt, or setAttribute." }, steps('renderNews([{ title: "One", text: "First", image: "a.png" }]); return [t.attr("#news img", "src"), t.attr("#news img", "alt")];', ["a.png", "One"])),
      run({ id: "safe", label: "HTML in a title is shown as text", hint: "innerHTML would run the tags: use textContent." }, steps(`renderNews(${NEWS_ITEMS}); return [t.texts("#news h3")[1], t.count("#news b")];`, ["AI <b>today</b>", 0])),
    ],
    estimatedMinutes: 18,
    prerequisites: ["js-dom-edit-card"],
  },
  {
    code: "js-news-prepend-remove",
    lesson: 35,
    title: "Add on top, remove with a button",
    description: "Put new messages at the top of a list and let every message be deleted.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use prepend and remove and keep a counter in step with the page.",
    instructions:
      "Write addMessage(text).\n- It creates an li with the text in a span and a button that says Delete, and puts the li at the top of the list with id messages.\n- Clicking Delete removes that li only.\n- The element with id count always shows how many messages the list has, after adding and after deleting.\n- At the start add two messages: First and then Second.",
    starterHtml: page("Messages", '  <h1>Messages (<span id="count">0</span>)</h1>\n  <ul id="messages"></ul>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; }\nli { display: flex; gap: 1rem; margin-bottom: 0.5rem; }\n",
    starterJs: 'const list = document.querySelector("#messages");\n\nfunction addMessage(text) {\n}\n\naddMessage("First");\naddMessage("Second");\n',
    checks: [
      run({ id: "order", label: "New messages appear at the top", hint: "list.prepend(item);" }, { ...steps('return t.texts("#messages li span");', ["Second", "First"]), show: "The messages" }, steps('addMessage("Third"); return t.texts("#messages li span");', ["Third", "Second", "First"])),
      run({ id: "button", label: "Every message has a Delete button", hint: 'Create a button, set its textContent to "Delete" and append it to the li.' }, steps('return t.texts("#messages li button");', ["Delete", "Delete"])),
      run({ id: "remove", label: "Delete removes only its own message", hint: 'button.addEventListener("click", () => item.remove());' }, steps('addMessage("Third"); t.click("#messages li:nth-child(2) button"); return t.texts("#messages li span");', ["Third", "First"])),
      run({ id: "count", label: "The counter is right after adding and deleting", hint: "Write one updateCount() function and call it in both places: list.children.length." }, steps('const start = t.text("#count"); addMessage("Third"); const added = t.text("#count"); t.click("#messages button"); t.click("#messages button"); return [start, added, t.text("#count")];', ["2", "3", "1"])),
    ],
    estimatedMinutes: 18,
    prerequisites: ["js-render-news"],
  },

  // ─── Lesson 36: Responding to User Actions ───
  {
    code: "js-modal-window",
    lesson: 36,
    title: "A modal window",
    description: "Open a dialog with a button and close it in the two ways users expect.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Handle clicks and tell event.target apart from the element that listens.",
    instructions:
      "The class show makes the overlay visible.\n- Clicking the button with id open adds the class show to the element with id overlay.\n- Clicking the button with id close removes it.\n- Clicking the dark overlay itself also closes the window.\n- Clicking inside the white box with id box must not close it. Compare event.target with the overlay.",
    starterHtml: page("Modal", '  <button id="open" type="button">Open window</button>\n  <div id="overlay">\n    <div id="box">\n      <h2>Title</h2>\n      <p id="content">Window content</p>\n      <button id="close" type="button">Close</button>\n    </div>\n  </div>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; }\n#overlay { display: none; position: fixed; inset: 0; background: rgb(15 23 42 / 0.6); place-items: center; }\n#overlay.show { display: grid; }\n#box { background: #ffffff; padding: 2rem; border-radius: 12px; }\n",
    starterJs: 'const overlay = document.querySelector("#overlay");\n\n// Listen for clicks on #open, #close and the overlay\n',
    checks: [
      run({ id: "open", label: "The open button shows the window", hint: 'overlay.classList.add("show");' }, steps('const before = t.has("#overlay", "show"); t.click("#open"); return [before, t.has("#overlay", "show")];', [false, true])),
      run({ id: "close", label: "The close button hides it, and it can be opened again", hint: 'overlay.classList.remove("show");' }, steps('t.click("#open"); t.click("#close"); const closed = t.has("#overlay", "show"); t.click("#open"); return [closed, t.has("#overlay", "show")];', [false, true])),
      run({ id: "overlay", label: "A click on the overlay closes the window", hint: "Add a click listener to the overlay itself." }, steps('t.click("#open"); t.click("#overlay"); return t.has("#overlay", "show");', false)),
      run({ id: "inside", label: "A click inside the box keeps it open", hint: "Clicks bubble up to the overlay. Close only if (event.target === overlay)." }, steps('t.click("#open"); t.click("#content"); t.click("#box"); return t.has("#overlay", "show");', true)),
    ],
    estimatedMinutes: 14,
    prerequisites: ["js-render-news"],
  },
  {
    code: "js-live-form",
    lesson: 36,
    title: "A form that reacts at once",
    description: "Show a live preview, reveal a password and send a message with the Enter key.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Use the input and keydown events and the event object.",
    instructions:
      "Make the page react.\n- While the user types in the field with id message, the element with id preview shows the same text.\n- The button with id toggle switches the field with id password between type password and type text. It says Show while the password is hidden and Hide while it is visible.\n- Pressing Enter in the message field appends an li with the text to the list with id sent, then clears the field and the preview. Other keys send nothing, and neither does Enter on an empty message (use trim).",
    starterHtml: page("Live form", '  <label>Message <input id="message" type="text"></label>\n  <p>Preview: <output id="preview"></output></p>\n  <ul id="sent"></ul>\n  <label>Password <input id="password" type="password" value="Secret123"></label>\n  <button id="toggle" type="button">Show</button>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; }\n",
    starterJs: 'const message = document.querySelector("#message");\n\n// input, click and keydown listeners\n',
    checks: [
      run({ id: "preview", label: "The preview follows the typing", hint: 'Listen for "input" and copy message.value into preview.textContent.' }, steps('t.type("#message", "Hel"); const first = t.text("#preview"); t.type("#message", "Hello"); return [first, t.text("#preview")];', ["Hel", "Hello"])),
      run({ id: "password", label: "The button shows and hides the password", hint: 'password.type = password.type === "password" ? "text" : "password";' }, steps('t.click("#toggle"); const on = [t.$("#password").type, t.text("#toggle")]; t.click("#toggle"); return [on, [t.$("#password").type, t.text("#toggle")]];', [["text", "Hide"], ["password", "Show"]])),
      run({ id: "enter", label: "Enter sends the message and clears the field", hint: 'Inside a keydown listener check event.key === "Enter".' }, steps('t.type("#message", "Hi"); t.key("#message", "Enter"); t.type("#message", "Bye"); t.key("#message", "Enter"); return [t.texts("#sent li"), t.$("#message").value, t.text("#preview")];', [["Hi", "Bye"], "", ""])),
      run({ id: "ignore", label: "Other keys and empty messages send nothing", hint: "Return early when the key is not Enter or message.value.trim() is empty." }, steps('t.type("#message", "Hi"); t.key("#message", "a"); t.type("#message", "   "); t.key("#message", "Enter"); return t.count("#sent li");', 0)),
    ],
    estimatedMinutes: 18,
    prerequisites: ["js-modal-window"],
  },
  {
    code: "js-like-delegation",
    lesson: 36,
    title: "One listener for every like",
    description: "Count likes on a list whose items may be added later, with a single event listener.",
    difficulty: "ADVANCED",
    learningObjective: "Use event bubbling and delegation instead of one listener per button.",
    instructions:
      "Every li in the list with id list has a button with class like and a span with class likes.\n- Clicking a like button raises the number in the span of the same li by 1.\n- Clicking anywhere else in the li changes nothing.\n- Items added to the list later must work too, so put one listener on the list and find the button with event.target.\n- The element with id total shows the sum of all likes.",
    starterHtml: page("Likes", '  <p>Total: <strong id="total">0</strong></p>\n  <ul id="list">\n    <li><em>Item 1</em> <button class="like" type="button"><b>Like</b></button> <span class="likes">0</span></li>\n    <li><em>Item 2</em> <button class="like" type="button"><b>Like</b></button> <span class="likes">0</span></li>\n  </ul>'),
    starterCss: "body { font-family: system-ui, sans-serif; margin: 2rem; }\nli { margin-bottom: 0.5rem; }\n",
    starterJs: 'const list = document.querySelector("#list");\n\nlist.addEventListener("click", (event) => {\n  // Which button was clicked?\n});\n',
    checks: [
      run({ id: "like", label: "A like raises the number of its own item", hint: 'const item = event.target.closest("li"); then change item.querySelector(".likes").' }, steps('t.click("#list li:nth-child(2) .like"); t.click("#list li:nth-child(2) .like"); t.click("#list li:nth-child(1) .like"); return t.texts(".likes");', ["1", "2"])),
      run({ id: "nested", label: "A click on the text inside the button counts too", hint: 'event.target may be the <b> inside the button: use event.target.closest(".like").' }, steps('t.click("#list li:nth-child(1) .like b"); return t.texts(".likes");', ["1", "0"])),
      run({ id: "elsewhere", label: "Clicks outside a like button change nothing", hint: "Return early when closest finds no button." }, steps('t.click("#list li em"); t.click("#list"); t.click(".likes"); return [t.texts(".likes"), t.text("#total")];', [["0", "0"], "0"])),
      run({ id: "later", label: "Items added later work", hint: "Listen on the list, not on each button." }, steps('const item = document.createElement("li"); item.innerHTML = \'<button class="like">Like</button> <span class="likes">5</span>\'; t.$("#list").append(item); t.click("#list li:nth-child(3) .like"); return t.texts(".likes");', ["0", "0", "6"])),
      run({ id: "total", label: "The total is the sum of all likes", hint: "Add up the numbers of all .likes elements after every like." }, steps('t.click("#list li:nth-child(1) .like"); t.click("#list li:nth-child(2) .like"); t.click("#list li:nth-child(2) .like"); return t.text("#total");', "3")),
    ],
    estimatedMinutes: 20,
    prerequisites: ["js-modal-window"],
  },

  // ─── Lesson 37: Building a Carousel ───
  {
    code: "js-carousel-next-prev",
    lesson: 37,
    title: "Next and previous slides",
    description: "Build the heart of a carousel: one index, one render function and two buttons.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Keep the state in one variable and wrap it around at both ends.",
    instructions:
      "The array slides holds the slide texts.\n- Start with currentIndex 0 and show the first slide in the element with id slide.\n- The button next shows the following slide; after the last one comes the first.\n- The button prev shows the one before; before the first one comes the last.\n- Write one function render() that puts slides[currentIndex] on the page, and call it after every change.",
    starterHtml: CAROUSEL_PAGE,
    starterCss: CAROUSEL_CSS,
    starterJs: `${SLIDES}let currentIndex = 0;\n\nfunction render() {\n}\n\nrender();\n`,
    checks: [
      run({ id: "first", label: "The first slide is shown at the start", hint: 'document.querySelector("#slide").textContent = slides[currentIndex];' }, { ...steps('return t.text("#slide");', "Mountains"), show: "The slide" }),
      run({ id: "next", label: "Next moves one slide forward", hint: "Change currentIndex, then call render()." }, steps('t.click("#next"); const one = t.text("#slide"); t.click("#next"); return [one, t.text("#slide")];', ["Lake", "Forest"])),
      run({ id: "wrap-next", label: "After the last slide comes the first", hint: "currentIndex = (currentIndex + 1) % slides.length;" }, steps('for (let i = 0; i < 4; i++) t.click("#next"); return t.text("#slide");', "Lake")),
      run({ id: "prev", label: "Previous moves back, and from the first to the last slide", hint: "currentIndex = (currentIndex - 1 + slides.length) % slides.length;" }, steps('t.click("#prev"); const last = t.text("#slide"); t.click("#prev"); t.click("#prev"); t.click("#prev"); return [last, t.text("#slide")];', ["Forest", "Forest"])),
    ],
    estimatedMinutes: 16,
    prerequisites: ["js-modal-window"],
  },
  {
    code: "js-carousel-dots",
    lesson: 37,
    title: "Carousel indicators",
    description: "Create a dot for every slide, highlight the current one and make the dots clickable.",
    difficulty: "INTERMEDIATE",
    learningObjective: "Generate controls from data and keep one active element.",
    instructions:
      "Next and previous already work. Add the dots.\n- Create one button per slide inside the element with id dots. Create them from the slides array.\n- The dot of the current slide has the class active, and no other dot has it.\n- Clicking a dot shows its slide.\n- The active dot also follows the next and prev buttons.",
    starterHtml: CAROUSEL_PAGE,
    starterCss: CAROUSEL_CSS,
    starterJs: `${SLIDES}let currentIndex = 0;
const slide = document.querySelector("#slide");
const dots = document.querySelector("#dots");

// Create the dots here

function render() {
  slide.textContent = slides[currentIndex];
}

function show(index) {
  currentIndex = (index + slides.length) % slides.length;
  render();
}

document.querySelector("#next").addEventListener("click", () => show(currentIndex + 1));
document.querySelector("#prev").addEventListener("click", () => show(currentIndex - 1));
render();
`,
    checks: [
      run({ id: "count", label: "There is one dot per slide", hint: 'slides.forEach((text, index) => { const dot = document.createElement("button"); ... dots.append(dot); });' }, { ...steps('return t.count("#dots button");', 3), show: "The number of dots" }),
      run({ id: "active", label: "Only the first dot is active at the start", hint: "In render() go through all dots: classList.toggle(\"active\", index === currentIndex)." }, steps('return Array.from(t.$("#dots").children, (dot) => dot.classList.contains("active"));', [true, false, false])),
      run({ id: "click", label: "A click on a dot shows its slide", hint: 'dot.addEventListener("click", () => show(index));' }, steps('t.click("#dots button:nth-child(3)"); const third = t.text("#slide"); t.click("#dots button:nth-child(2)"); return [third, t.text("#slide"), t.count("#dots .active"), t.has("#dots button:nth-child(2)", "active")];', ["Forest", "Lake", 1, true])),
      run({ id: "follow", label: "The active dot follows next and prev", hint: "Update the dots in render(), which every change already calls." }, steps('t.click("#next"); const a = t.has("#dots button:nth-child(2)", "active"); t.click("#prev"); t.click("#prev"); return [a, t.has("#dots button:nth-child(3)", "active"), t.count("#dots .active"), t.count("#dots button")];', [true, true, 1, 3])),
    ],
    estimatedMinutes: 18,
    prerequisites: ["js-carousel-next-prev"],
  },
  {
    code: "js-carousel-autoplay",
    lesson: 37,
    title: "Autoplay with a pause",
    description: "Let the carousel move on its own, and hold still while someone is looking at it.",
    difficulty: "ADVANCED",
    learningObjective: "Start and stop setInterval without ever running two timers at once.",
    instructions:
      "show(index) already works. Add the autoplay.\n- Every 3000 milliseconds show the next slide, again and again.\n- When the pointer enters the element with id carousel (mouseenter), stop.\n- When it leaves (mouseleave), continue: the next slide comes 3000 milliseconds later.\n- Entering and leaving many times must not speed the carousel up: call clearInterval before you start a new interval.",
    starterHtml: CAROUSEL_PAGE,
    starterCss: CAROUSEL_CSS,
    starterJs: `${SLIDES}let currentIndex = 0;
const slide = document.querySelector("#slide");

function show(index) {
  currentIndex = (index + slides.length) % slides.length;
  slide.textContent = slides[currentIndex];
}

document.querySelector("#next").addEventListener("click", () => show(currentIndex + 1));
document.querySelector("#prev").addEventListener("click", () => show(currentIndex - 1));
show(0);

// Write start() and stop() here
`,
    checks: [
      run({ id: "autoplay", label: "The slide changes every 3 seconds", hint: "setInterval(() => show(currentIndex + 1), 3000);" }, steps('const seen = [t.text("#slide")]; await t.tick(2900); seen.push(t.text("#slide")); await t.tick(200); seen.push(t.text("#slide")); await t.tick(3000); seen.push(t.text("#slide")); await t.tick(3000); seen.push(t.text("#slide")); return seen;', ["Mountains", "Mountains", "Lake", "Forest", "Mountains"])),
      run({ id: "pause", label: "It stops while the pointer is over the carousel", hint: 'carousel.addEventListener("mouseenter", stop); with clearInterval(timer) inside stop.' }, steps('await t.tick(3000); t.hover("#carousel"); await t.tick(20000); return t.text("#slide");', "Lake")),
      run({ id: "resume", label: "It continues when the pointer leaves", hint: 'carousel.addEventListener("mouseleave", start);' }, steps('t.hover("#carousel"); await t.tick(5000); t.leave("#carousel"); await t.tick(2900); const before = t.text("#slide"); await t.tick(200); return [before, t.text("#slide")];', ["Mountains", "Lake"])),
      run({ id: "single", label: "Entering and leaving many times keeps the same speed", hint: "Call stop() at the beginning of start(), so there is never a second interval." }, steps('for (let i = 0; i < 5; i++) { t.hover("#carousel"); t.leave("#carousel"); } t.leave("#carousel"); await t.tick(3100); return t.text("#slide");', "Lake")),
    ],
    estimatedMinutes: 22,
    prerequisites: ["js-carousel-next-prev"],
  },
];
