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
];
