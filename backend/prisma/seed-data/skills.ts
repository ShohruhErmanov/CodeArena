import { INTERMEDIATE_ADDITIONS } from "./intermediate.js";
import { UPPER } from "./upper.js";
import type { PracticalContent, QuestionContent } from "../../src/modules/skills/domain/content.js";
import type { SkillLevelCode } from "../../src/modules/skills/domain/levels.js";

/**
 * Initial skills catalogue and assessments. Educational content for a learning
 * platform. The seed creates rows that do not exist yet (matched by code) and
 * never updates existing ones, so administrator edits are preserved.
 */

export interface SeedCategory {
  code: string;
  name: string;
  description: string;
  skills: SeedSkill[];
}

export interface SeedSkill {
  code: string;
  name: string;
  description: string;
  objectives: string[];
  prerequisites?: Array<{ skill: string; level: SkillLevelCode }>;
}

export interface SeedAssessment {
  code: string;
  title: string;
  instructions: string;
  target: { skill: string; level: SkillLevelCode } | { rank: "JUNIOR" };
  timeLimitSeconds: number;
  passingScore: number;
  maxAttemptsPerDay: number;
  questions?: QuestionContent[];
  practical?: PracticalContent;
}

/** Default verification rules per level (each skill gets one row per level). */
export const LEVEL_RULES: Record<SkillLevelCode, { requiresEvidence: boolean; requiresMentorReview: boolean; description: string }> = {
  BEGINNER: { requiresEvidence: false, requiresMentorReview: false, description: "Pass the Beginner assessment. Verified automatically by the server." },
  INTERMEDIATE: { requiresEvidence: false, requiresMentorReview: true, description: "Pass the Intermediate assessment, then a mentor reviews your result." },
  ADVANCED: { requiresEvidence: true, requiresMentorReview: true, description: "Pass the Advanced assessment and submit project evidence for mentor review." },
  EXPERT: { requiresEvidence: true, requiresMentorReview: true, description: "Pass the Expert assessment and submit substantial project evidence for mentor review." },
};

export const CATEGORIES: SeedCategory[] = [
  {
    code: "frontend",
    name: "Frontend Development",
    description: "Building accessible, responsive user interfaces for the web.",
    skills: [
      {
        code: "html-css",
        name: "HTML & CSS",
        description: "Semantic markup, the box model, layout with flexbox and grid, and accessible structure.",
        objectives: ["Write semantic, accessible HTML", "Explain the CSS box model and specificity", "Build responsive layouts with flexbox and grid"],
      },
      {
        code: "javascript",
        name: "JavaScript",
        description: "The language of the web: types, functions, arrays, objects and asynchronous code.",
        objectives: ["Use let/const, functions and closures correctly", "Transform data with array methods", "Reason about equality, truthiness and types"],
      },
    ],
  },
  {
    code: "backend",
    name: "Backend Development",
    description: "Server-side applications, APIs and the runtime underneath them.",
    skills: [
      {
        code: "nodejs",
        name: "Node.js",
        description: "The Node.js runtime, modules, packages and the event loop.",
        objectives: ["Explain the event loop and non-blocking I/O", "Manage dependencies with npm", "Read configuration from the environment"],
      },
      {
        code: "rest-api-design",
        name: "REST API Design",
        description: "Resource-oriented HTTP APIs: methods, status codes, URLs and idempotency.",
        objectives: ["Choose correct HTTP methods and status codes", "Design resource URLs", "Explain idempotency"],
        prerequisites: [{ skill: "nodejs", level: "BEGINNER" }],
      },
    ],
  },
  {
    code: "database",
    name: "Database Engineering",
    description: "Relational data, SQL and schema design.",
    skills: [
      {
        code: "sql-fundamentals",
        name: "SQL Fundamentals",
        description: "Querying and changing relational data safely.",
        objectives: ["Filter, join and aggregate with SQL", "Explain primary keys", "Prevent SQL injection with parameters"],
      },
      {
        code: "data-modeling",
        name: "Data Modeling",
        description: "Turning a domain into tables, keys and constraints.",
        objectives: ["Model one-to-many and many-to-many relations", "Apply normalization", "Choose column types and constraints"],
        prerequisites: [{ skill: "sql-fundamentals", level: "BEGINNER" }],
      },
    ],
  },
  {
    code: "devops",
    name: "DevOps",
    description: "Version control, containers and delivery practices.",
    skills: [
      {
        code: "git-workflow",
        name: "Git Workflow",
        description: "Everyday Git: commits, branches, ignoring files and recovering from mistakes.",
        objectives: ["Commit and branch with Git", "Keep secrets and build output out of history", "Inspect changes before committing"],
      },
      {
        code: "containers",
        name: "Containers",
        description: "Docker images and containers for reproducible environments.",
        objectives: ["Explain images versus containers", "Write a basic Dockerfile", "Run containers with least privilege"],
      },
    ],
  },
  {
    code: "cybersecurity",
    name: "Cybersecurity",
    description: "Defending web applications and their users.",
    skills: [
      {
        code: "web-security-fundamentals",
        name: "Web Security Fundamentals",
        description: "The most common web vulnerabilities and their standard defences.",
        objectives: ["Recognise XSS and SQL injection", "Explain HTTPS and secure cookies", "Store passwords correctly"],
      },
      {
        code: "secure-authentication",
        name: "Secure Authentication",
        description: "Identity, sessions and access control done right.",
        objectives: ["Distinguish authentication from authorization", "Defend login endpoints", "Enforce access control on the server"],
        prerequisites: [{ skill: "web-security-fundamentals", level: "BEGINNER" }],
      },
    ],
  },
  {
    code: "algorithms",
    name: "Algorithms & Problem Solving",
    description: "Data structures, complexity and systematic problem solving.",
    skills: [
      {
        code: "data-structures",
        name: "Data Structures",
        description: "Arrays, hash maps, sets, stacks and queues, and when to use each.",
        objectives: ["Pick the right structure for a task", "State common operation costs", "Implement a stack-based algorithm"],
      },
      {
        code: "problem-solving",
        name: "Problem Solving",
        description: "Complexity analysis, searching and turning problems into algorithms.",
        objectives: ["Analyse time complexity", "Apply binary search and hashing", "Write correct recursive functions"],
        prerequisites: [{ skill: "data-structures", level: "BEGINNER" }],
      },
    ],
  },
];

const single = (prompt: string, options: string[], correctIndex: number): QuestionContent => ({
  prompt,
  options: options.map((text, i) => ({ id: String.fromCharCode(97 + i), text })),
  correctOptionIds: [String.fromCharCode(97 + correctIndex)],
});

const multi = (prompt: string, options: string[], correctIndexes: number[]): QuestionContent => ({
  prompt,
  options: options.map((text, i) => ({ id: String.fromCharCode(97 + i), text })),
  correctOptionIds: correctIndexes.map((i) => String.fromCharCode(97 + i)),
  multiple: true,
});

const beginner = (skill: string, name: string, questions: QuestionContent[]): SeedAssessment => ({
  code: `${skill}-beginner`,
  title: `${name}: Beginner assessment`,
  instructions: "Answer every question. Some questions accept several answers and say so. You need 80% to pass.",
  target: { skill, level: "BEGINNER" },
  timeLimitSeconds: 600,
  passingScore: 80,
  maxAttemptsPerDay: 3,
  questions,
});

export const ASSESSMENTS: SeedAssessment[] = [
  ...UPPER,
  ...INTERMEDIATE_ADDITIONS,
  beginner("html-css", "HTML & CSS", [
    single("Which element is most appropriate for a page's main navigation links?", ['<div class="nav">', "<nav>", "<menu-bar>", "<section>"], 1),
    single("In the CSS box model, which property adds space inside an element's border?", ["margin", "padding", "outline", "gap"], 1),
    single("Which selector has the highest specificity?", [".card p", "#main", "div p", "p"], 1),
    single("What does `display: flex` on a container do?", ["Hides its children", "Lays out its direct children along a main axis", "Floats the element left", "Makes the text bold"], 1),
    single("Which attribute gives an image a text alternative for screen readers?", ["title", "alt", "src", "aria-hidden"], 1),
  ]),
  beginner("javascript", "JavaScript", [
    single("What does `typeof null` return?", ['"null"', '"object"', '"undefined"', '"number"'], 1),
    single("Which declaration creates a block-scoped binding that cannot be reassigned?", ["var", "let", "const", "static"], 2),
    single("What is the result of `[1, 2, 3].map(n => n * 2)`?", ["[2, 4, 6]", "12", "[1, 2, 3, 2]", "undefined"], 0),
    single("Which operator compares both value and type?", ["==", "===", "=", "=>"], 1),
    multi("Select every value that is falsy in JavaScript.", ["0", '""', '"0"', "[]", "null"], [0, 1, 4]),
  ]),
  beginner("nodejs", "Node.js", [
    single("What is Node.js?", ["A web browser", "A JavaScript runtime built on the V8 engine", "A database", "A CSS framework"], 1),
    single("Which file lists a Node.js project's dependencies and scripts?", ["package.json", "node.config", "index.html", ".gitignore"], 0),
    single("Why should a web server usually read files with asynchronous APIs?", ["They return smaller files", "They do not block the event loop while waiting for I/O", "They only work on Linux", "They encrypt the file"], 1),
    single("Which global gives access to environment variables?", ["process.env", "window.env", "global.config", "require.env"], 0),
    single("Which command installs exactly the versions recorded in package-lock.json?", ["npm ci", "npm start", "npm publish", "npm init"], 0),
  ]),
  beginner("rest-api-design", "REST API Design", [
    single("Which HTTP method conventionally creates a new resource in a collection?", ["GET", "POST", "DELETE", "HEAD"], 1),
    single("Which status code means the request was understood but the user is not allowed to do it?", ["200", "401", "403", "500"], 2),
    multi("Which methods are idempotent by definition?", ["GET", "PUT", "POST", "DELETE"], [0, 1, 3]),
    single("Which URL best identifies the order with id 42?", ["/getOrder?id=42", "/orders/42", "/order-42-get", "/api?action=order&id=42"], 1),
    single("Which status code fits a successful create?", ["201 Created", "204 No Content", "302 Found", "404 Not Found"], 0),
  ]),
  beginner("sql-fundamentals", "SQL Fundamentals", [
    single("Which clause filters rows before grouping?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], 0),
    single("Which join returns only rows that have a match in both tables?", ["LEFT JOIN", "INNER JOIN", "FULL OUTER JOIN", "CROSS JOIN"], 1),
    single("What does a PRIMARY KEY guarantee?", ["Values are unique and not null", "Values are sorted", "The column is hashed", "Values are encrypted"], 0),
    single("Which statement removes the rows that match a condition?", ["DROP", "DELETE", "TRUNCATE", "REMOVE"], 1),
    single("Why use parameterised queries instead of concatenating user input into SQL?", ["They are always faster", "They keep user input as data, preventing SQL injection", "They compress results", "SQL syntax requires them"], 1),
  ]),
  beginner("data-modeling", "Data Modeling", [
    single("A user has many orders and each order belongs to one user. Where does the foreign key go?", ["users.order_id", "orders.user_id", "A separate table is required", "In both tables"], 1),
    single("How is a many-to-many relation such as students and courses usually modelled?", ["A comma-separated list column", "A join table with two foreign keys", "Duplicate rows in both tables", "A JSON array in each row"], 1),
    single("What is normalisation mainly for?", ["Making queries slower", "Reducing duplicated data and update anomalies", "Encrypting tables", "Creating backups"], 1),
    single("Which constraint stops an order from referencing a user that does not exist?", ["UNIQUE", "CHECK", "FOREIGN KEY", "DEFAULT"], 2),
    single("Which column type stores integer amounts such as coins exactly?", ["FLOAT", "INTEGER or BIGINT", "TEXT", "BOOLEAN"], 1),
  ]),
  beginner("git-workflow", "Git Workflow", [
    single("What does `git commit` do?", ["Uploads changes to GitHub", "Records the staged changes in the local history", "Deletes untracked files", "Creates a branch"], 1),
    single("Which command creates and switches to a new branch named feature?", ["git switch -c feature", "git push feature", "git merge feature", "git stash feature"], 0),
    single("What is a .gitignore file for?", ["Listing files Git should not track", "Listing branches to delete", "Storing passwords safely", "Configuring the remote"], 0),
    single("You pushed a commit that contains a secret. What is the right first step?", ["Delete the file in a new commit", "Revoke and rotate the secret", "Rename the repository", "Do nothing"], 1),
    single("Which command shows changes that are not staged yet?", ["git diff", "git log", "git tag", "git fetch"], 0),
  ]),
  beginner("containers", "Containers", [
    single("What is a Docker image?", ["A running process", "A read-only template used to create containers", "A virtual machine disk", "A screenshot of a container"], 1),
    single("Which Dockerfile instruction sets the base image?", ["FROM", "RUN", "CMD", "EXPOSE"], 0),
    single("Why should containers avoid running as root?", ["Root is slower", "It limits the damage if the container is compromised", "Root cannot use the network", "Images cannot contain root"], 1),
    single("What does `-p 8080:80` do in `docker run`?", ["Publishes container port 80 on host port 8080", "Limits CPU to 80%", "Starts 8080 processes", "Mounts a volume"], 0),
    single("Where should a container get its secrets from at runtime?", ["Hard-coded in the Dockerfile", "Environment variables or a secret store, not the image", "The image tag", "A public README"], 1),
  ]),
  beginner("web-security-fundamentals", "Web Security Fundamentals", [
    single("What is cross-site scripting (XSS)?", ["Injecting script that runs in other users' browsers", "Flooding a server with requests", "Guessing passwords", "Stealing hardware"], 0),
    single("Which defence stops SQL injection?", ["Hiding error messages", "Parameterised queries", "Using HTTPS", "Longer passwords"], 1),
    single("What does HTTPS provide?", ["Encryption and server authentication for traffic", "Pages without a server", "Complete XSS protection", "Password storage"], 0),
    single("What does the HttpOnly cookie flag do?", ["Hides the cookie from page JavaScript", "Sends it only over plain HTTP", "Deletes it after one request", "Encrypts it"], 0),
    multi("Which are good practices for storing passwords?", ["A slow salted hash such as scrypt, bcrypt or Argon2", "Reversible encryption", "Plain text in a private table", "A unique salt per password"], [0, 3]),
  ]),
  beginner("secure-authentication", "Secure Authentication", [
    single("What is the difference between authentication and authorization?", ["Authentication verifies who you are; authorization decides what you may do", "They are the same", "Authorization verifies identity", "Authentication only applies to admins"], 0),
    single("Why should a login error not reveal whether the email or the password was wrong?", ["It prevents account enumeration", "It is faster", "It hides bugs", "Browsers require it"], 0),
    single("What does rate-limiting a login endpoint defend against?", ["Brute-force and credential stuffing", "XSS", "SQL injection", "Clickjacking"], 0),
    single("What should happen to a user's sessions after a password change?", ["They should be revoked", "Nothing", "They should be extended", "They should be shared"], 0),
    single("Where must an admin-only permission check be enforced?", ["On the server, for every request", "Only by hiding the button", "In localStorage", "In CSS"], 0),
  ]),
  beginner("data-structures", "Data Structures", [
    single("Which structure gives average O(1) lookup by key?", ["Scanning an array", "A hash map", "A linked list", "A sorted array with linear search"], 1),
    single("A stack processes items in which order?", ["First in, first out", "Last in, first out", "Random", "By priority"], 1),
    single("Which structure processes items first in, first out?", ["Queue", "Stack", "Set", "Tree"], 0),
    single("What is the time complexity of reading arr[i] from an array?", ["O(1)", "O(n)", "O(log n)", "O(n²)"], 0),
    single("Which structure keeps only unique values?", ["Set", "Array", "Queue", "Stack"], 0),
  ]),
  beginner("problem-solving", "Problem Solving", [
    single("What is the time complexity of binary search on a sorted array?", ["O(n)", "O(log n)", "O(1)", "O(n log n)"], 1),
    single("What must be true of an array before binary search works?", ["It is sorted", "Its values are unique", "Its length is even", "It contains only numbers"], 0),
    single("A recursive function must have what in order to terminate?", ["A base case", "A global variable", "A loop", "The async keyword"], 0),
    single("Two nested loops over the same n items usually cost what?", ["O(n)", "O(n²)", "O(log n)", "O(1)"], 1),
    single("Which approach finds a pair that sums to a target in a single pass?", ["Store the numbers seen so far in a hash set", "Sort, then reverse", "Try random pairs", "Recursion without memoisation"], 0),
  ]),

  // ── Intermediate practical (JavaScript, run in an isolated sandbox) ──
  {
    code: "javascript-intermediate",
    title: "JavaScript: Intermediate practical",
    instructions:
      "Write a function groupBy(items, key) that returns an object mapping each distinct value of item[key] to the array of items with that value, in their original order. Do not modify the input.",
    target: { skill: "javascript", level: "INTERMEDIATE" },
    timeLimitSeconds: 1800,
    passingScore: 80,
    maxAttemptsPerDay: 3,
    practical: {
      language: "javascript",
      functionName: "groupBy",
      starterCode: "function groupBy(items, key) {\n  // your code\n}\n",
      tests: [
        { input: [[{ t: "a", v: 1 }, { t: "b", v: 2 }, { t: "a", v: 3 }], "t"], expected: { a: [{ t: "a", v: 1 }, { t: "a", v: 3 }], b: [{ t: "b", v: 2 }] }, hidden: false },
        { input: [[], "t"], expected: {}, hidden: false },
        { input: [[{ n: 1 }, { n: 1 }, { n: 2 }], "n"], expected: { "1": [{ n: 1 }, { n: 1 }], "2": [{ n: 2 }] }, hidden: true },
        { input: [[{ k: "x", i: 0 }], "k"], expected: { x: [{ k: "x", i: 0 }] }, hidden: true },
        { input: [[{ c: "red" }, { c: "blue" }, { c: "red" }, { c: "red" }], "c"], expected: { red: [{ c: "red" }, { c: "red" }, { c: "red" }], blue: [{ c: "blue" }] }, hidden: true },
      ],
    },
  },
  {
    code: "data-structures-intermediate",
    title: "Data Structures: Intermediate practical",
    instructions: "Write a function isBalanced(text) that returns true when every bracket (), [] and {} in text is closed in the correct order, and false otherwise. Other characters are ignored.",
    target: { skill: "data-structures", level: "INTERMEDIATE" },
    timeLimitSeconds: 1800,
    passingScore: 80,
    maxAttemptsPerDay: 3,
    practical: {
      language: "javascript",
      functionName: "isBalanced",
      starterCode: "function isBalanced(text) {\n  // your code\n}\n",
      tests: [
        { input: ["([]{})"], expected: true, hidden: false },
        { input: ["([)]"], expected: false, hidden: false },
        { input: [""], expected: true, hidden: true },
        { input: ["((("], expected: false, hidden: true },
        { input: ["{[a(b)c](d)}"], expected: true, hidden: true },
        { input: ["}"], expected: false, hidden: true },
      ],
    },
  },
  {
    code: "problem-solving-intermediate",
    title: "Problem Solving: Intermediate practical",
    instructions:
      "Write a function twoSum(nums, target) that returns [i, j] with i < j such that nums[i] + nums[j] === target, or null when no pair exists. Each test has at most one valid pair. Aim for a single pass.",
    target: { skill: "problem-solving", level: "INTERMEDIATE" },
    timeLimitSeconds: 1800,
    passingScore: 80,
    maxAttemptsPerDay: 3,
    practical: {
      language: "javascript",
      functionName: "twoSum",
      starterCode: "function twoSum(nums, target) {\n  // your code\n}\n",
      tests: [
        { input: [[2, 7, 11, 15], 9], expected: [0, 1], hidden: false },
        { input: [[3, 2, 4], 6], expected: [1, 2], hidden: false },
        { input: [[1, 2, 3], 7], expected: null, hidden: true },
        { input: [[3, 3], 6], expected: [0, 1], hidden: true },
        { input: [[-3, 10, 4, 7], 4], expected: [0, 3], hidden: true },
      ],
    },
  },

  // ── Rank technical assessment (feeds the TECHNICAL_ASSESSMENT promotion requirement) ──
  {
    code: "rank-junior-technical",
    title: "Junior Developer technical assessment",
    instructions: "Eight questions across APIs, databases, testing and code quality. You need 75% to pass. Passing it satisfies the technical assessment requirement for Junior Developer.",
    target: { rank: "JUNIOR" },
    timeLimitSeconds: 1200,
    passingScore: 75,
    maxAttemptsPerDay: 2,
    questions: [
      single("An endpoint must return the current user's own data. Where should the user id come from?", ["The authenticated session on the server", "A query parameter", "localStorage", "The request body"], 0),
      single("What does `await` do inside an async function?", ["Pauses that function until the promise settles", "Blocks the whole Node.js process", "Runs code on another thread", "Cancels the promise"], 0),
      single("Which status code fits a request whose body fails validation?", ["400", "200", "302", "503"], 0),
      single("A query filtering a large table by email is slow. What is the first thing to try?", ["Add an index on email", "Load every row and filter in code", "Add RAM to the browser", "Rename the column"], 0),
      single("A function unexpectedly mutates the array passed to it. What is the best fix?", ["Return a new array instead of mutating the input", "Add a comment", "Rename the function", "Wrap it in try/catch"], 0),
      multi("Which of these belong in version control?", ["Source code", "Database migration files", "A .env file with real secrets", "node_modules"], [0, 1]),
      single("What does a unit test verify?", ["A small unit of code in isolation", "The whole deployed system", "Network speed", "UI colours"], 0),
      single("Two requests update the same balance at the same time. What prevents a lost update?", ["A transaction with locking or a conditional update", "Hoping they never collide", "Client-side validation", "Logging"], 0),
    ],
  },
];
