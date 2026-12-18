import type { SeedLesson } from "./types.js";

const GIT_NOTE =
  "Git practice needs a terminal or a repository sandbox, which CodeArena does not have yet. " +
  "This lesson has no challenges until one exists; HTML/CSS tasks do not stand in for Git commands.";

/** The frontend curriculum, in order. Lesson 13 is a documented placeholder: its title and content were not provided. */
export const PRACTICE_LESSONS: SeedLesson[] = [
  { number: 1, track: "HTML", title: "Introduction to Frontend Development", summary: "What a web page is made of: the HTML document, the browser and your first tags.", status: "ACTIVE" },
  { number: 2, track: "HTML", title: "HTML Structure and Content Pages", summary: "Headings, paragraphs, quotes and lists that give a page a readable structure.", status: "ACTIVE" },
  { number: 3, track: "HTML", title: "Links, Images and Media Elements", summary: "Connect pages with links and add images, video and audio with accessible fallbacks.", status: "ACTIVE" },
  { number: 4, track: "HTML", title: "Semantic HTML and Multi-page Websites", summary: "Landmark elements that describe a page, and navigation that ties several pages together.", status: "ACTIVE" },
  { number: 5, track: "HTML", title: "Tables, Forms and Maps", summary: "Tabular data, accessible forms and an embedded map on a contact page.", status: "ACTIVE" },
  { number: 6, track: "CSS", title: "CSS Fundamentals and Selectors", summary: "Linking a stylesheet, writing rules and choosing elements with type, class, id and combinator selectors.", status: "ACTIVE" },
  { number: 7, track: "CSS", title: "Colors, Backgrounds and CSS Units", summary: "Colour formats, gradients and background images, and when to use px, rem, % and viewport units.", status: "ACTIVE" },
  { number: 8, track: "CSS", title: "Box Model and Professional Cards", summary: "Content, padding, border and margin, box-sizing, and polished card components.", status: "ACTIVE" },
  { number: 9, track: "CSS", title: "Display and Flexbox", summary: "Block, inline and inline-block, then one-dimensional layouts with Flexbox.", status: "ACTIVE" },
  { number: 10, track: "CSS", title: "Advanced Flexbox Practice", summary: "Centering, wrapping and sidebar layouts with flex-grow, flex-basis, order and gap.", status: "ACTIVE" },
  { number: 11, track: "CSS", title: "Converting Figma Designs into HTML Structures", summary: "Reading a design, naming its parts and turning it into clean HTML with a layout plan.", status: "ACTIVE" },
  { number: 12, track: "GIT", title: "Git and Project History", summary: "Recording project history with Git.", status: "UNSUPPORTED", note: GIT_NOTE },
  {
    number: 13,
    track: null,
    title: null,
    summary: "Placeholder: the title and content of lesson 13 have not been provided.",
    status: "PLACEHOLDER",
    note: "Lesson 13 is reserved. Its title and content were not provided, so no challenges were invented for it. Add them in prisma/seed-data/practice once the curriculum owner supplies them.",
  },
  { number: 14, track: "CSS", title: "CSS Position and Layers", summary: "relative, absolute, fixed and sticky positioning, and stacking with z-index.", status: "ACTIVE" },
  { number: 15, track: "CSS", title: "Pseudo-classes and Pseudo-elements", summary: "Interaction states, structural pseudo-classes and generated content with ::before and ::after.", status: "ACTIVE" },
  { number: 16, track: "CSS", title: "Flexbox and Grid Combination", summary: "Two-dimensional layouts with CSS Grid, and Flexbox inside grid items.", status: "ACTIVE" },
  { number: 17, track: "CSS", title: "Responsive Design", summary: "The viewport, fluid media and media queries for layouts that work on any screen.", status: "ACTIVE" },
  { number: 18, track: "CSS", title: "Responsive Navbar and Components", summary: "Navigation bars and components that adapt from phone to desktop.", status: "ACTIVE" },
  {
    number: 19,
    track: "CSS",
    title: "Pseudo-classes and Pseudo-elements: Advanced Practice",
    summary: "Form-state pseudo-classes, CSS counters and attribute-driven tooltips (beyond the basics of lesson 15).",
    status: "ACTIVE",
  },
  { number: 20, track: "CSS", title: "Transform, Transition and Animation", summary: "Smooth state changes with transitions, keyframe animations and respecting reduced motion.", status: "ACTIVE" },
  { number: 21, track: "CSS", title: "CSS Architecture and BEM", summary: "Block, element, modifier naming, design tokens with custom properties and reusable components.", status: "ACTIVE" },
  { number: 22, track: "GIT", title: "Git and Project History (Part 2)", summary: "Branches, merges and a clean project history.", status: "UNSUPPORTED", note: GIT_NOTE },
  {
    number: 23,
    track: "GIT",
    title: "GitHub and GitHub Pages",
    summary: "Publishing a repository on GitHub and a site on GitHub Pages.",
    status: "UNSUPPORTED",
    note: "Publishing needs a real GitHub account and repository, and the CodeArena server never fetches submitted links, so a published site cannot be verified here. No challenges until a safe verification method exists.",
  },
  // JavaScript (the javascript neighbourhood). Lesson 30: its source presentation teaches React controlled forms;
  // React is a later track, so only the validation rules from it are practised, in plain JavaScript.
  { number: 24, track: "JAVASCRIPT", title: "Introduction to JavaScript", summary: "What JavaScript does on a page, the app.js file, the console and your first commands.", status: "ACTIVE" },
  { number: 25, track: "JAVASCRIPT", title: "Variables and Data Types", summary: "let and const, naming, the primitive types and typeof.", status: "ACTIVE" },
  { number: 26, track: "JAVASCRIPT", title: "Operators", summary: "Arithmetic, comparison and logical operators, type conversion and template literals.", status: "ACTIVE" },
  { number: 27, track: "JAVASCRIPT", title: "Conditional Statements", summary: "if, else if, else, switch, the ternary operator and combined conditions.", status: "ACTIVE" },
  { number: 28, track: "JAVASCRIPT", title: "Loops", summary: "for, while and do…while, with break and continue.", status: "ACTIVE" },
  { number: 29, track: "JAVASCRIPT", title: "Functions and Scope", summary: "Parameters, return values, arrow functions, default parameters and global, local and block scope.", status: "ACTIVE" },
  { number: 30, track: "JAVASCRIPT", title: "Practice: Form Validation", summary: "Checking form data with the language so far: required fields, phone, email, age and error messages.", status: "ACTIVE" },
  { number: 31, track: "JAVASCRIPT", title: "Modern Array Methods", summary: "map, filter, find, some, every, reduce and sort on lists of products.", status: "ACTIVE" },
  { number: 32, track: "JAVASCRIPT", title: "Objects", summary: "Properties, methods and this, dynamic keys, nested objects and lists of objects.", status: "ACTIVE" },
  { number: 33, track: "JAVASCRIPT", title: "Modern JavaScript: ES6+ and Quiz", summary: "Template literals, destructuring, spread, ?. and ??, put together in a quiz.", status: "ACTIVE" },
  { number: 34, track: "JAVASCRIPT", title: "Selecting Page Elements with the DOM", summary: "Finding elements and changing their text, attributes, style and classes.", status: "ACTIVE" },
  { number: 35, track: "JAVASCRIPT", title: "Creating Elements", summary: "createElement, attributes, append, prepend and remove: pages built from data.", status: "ACTIVE" },
  { number: 36, track: "JAVASCRIPT", title: "Responding to User Actions", summary: "Click, input, change and keydown events, the event object and delegation.", status: "ACTIVE" },
  { number: 37, track: "JAVASCRIPT", title: "Building a Carousel", summary: "The active index, next and previous, indicators and autoplay.", status: "ACTIVE" },
  { number: 38, track: "JAVASCRIPT", title: "JSON and LocalStorage", summary: "JSON.stringify and JSON.parse, saving data in the browser and a CRUD to-do list.", status: "ACTIVE" },
  { number: 39, track: "JAVASCRIPT", title: "Advanced Functions", summary: "Callbacks, higher-order functions, closures and pure functions.", status: "ACTIVE" },
  { number: 40, track: "JAVASCRIPT", title: "Classes and Object-Oriented Programming", summary: "Classes, constructors, this, methods, inheritance with extends and super.", status: "ACTIVE" },
  { number: 41, track: "JAVASCRIPT", title: "Asynchronous JavaScript", summary: "Timers, promises, async/await, and loading, error and retry states.", status: "ACTIVE" },
];
