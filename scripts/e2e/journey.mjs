// The way of a new player, from the registration form to the second sign-in, in a real browser against the real backend.
//   npm run build && npm run api:build && node scripts/e2e/journey.mjs [--shots=.cache/e2e] [--out=result.json] [--audit=audit.json]
// Everything goes through the page with the mouse and the keyboard. Two aids: `stand` replaces minutes of walking between two
// places of the city (it needs ?debug), and the answers are taken from the seed and the tests' reference solutions.
// The database is read at the end, never written. Needs Docker (database and code sandbox) and an installed Chrome.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { audit } from "./audit.mjs";
import { colleagues } from "./city.mjs";
import { openPlayer } from "./player.mjs";
import { firstDay, send, talk } from "./steps.mjs";
import { startWorld } from "./world.mjs";

const { values: options } = parseArgs({ options: { shots: { type: "string" }, out: { type: "string" }, audit: { type: "string" } } });
const VACANCY = "karvonsoy-frontend-junior";
const BUILDING = "company-hq";

const world = await startWorld();
const p = await openPlayer({ url: world.url, shots: options.shots, locale: "en" });
const results = [];
let failed = null;

/** One step of the list. What it returns is written down as what was seen. */
async function step(number, name, action) {
  if (failed) return;
  const began = Date.now();
  try {
    const seen = await action();
    results.push({ number, name, ok: true, seconds: Math.round((Date.now() - began) / 100) / 10, seen });
    console.log(`${String(number).padStart(2)} ok   ${name}: ${seen}`);
  } catch (error) {
    failed = error;
    results.push({ number, name, ok: false, seen: error.message });
    console.log(`${String(number).padStart(2)} FAIL ${name}\n${error.message}`);
  }
  await p.shot(String(number).padStart(2, "0"));
}
const expect = (fact, words) => {
  if (!fact) throw new Error(`Expected: ${words}`);
};
const mission = (title, timeout) => p.until(`the mission “${title}”`, `[...document.querySelectorAll("section[aria-label]")].some((s) => s.innerText.includes(${JSON.stringify(title)}))`, timeout);
const wallet = () => p.evaluate(`Number(__e2e.name(__e2e.find("button", "Wallet")).replace(/\\D/g, ""))`);
const inCity = async () => {
  await p.go("/?debug");
  await p.until("the city", `!!window.__codearena && !!document.querySelector('[aria-label="Open the city map"]') && !document.querySelector("[aria-busy=true]")`, 120_000);
  await p.sleep(3000);
  // The guide calls about a mission that has just opened.
  if (await p.has("button", "Let's go")) await p.click("button", "Let's go");
};
/** The guide's call before a mission: read, and put away. */
const call = async (title) => {
  await p.until(`the guide's call “${title}”`, `(document.querySelector("[role=dialog] h3")?.innerText ?? "") === ${JSON.stringify(title)}`, 20_000);
  await p.sleep(400);
  if (options.shots) await p.shot(`call-${title.toLowerCase().replace(/\W+/g, "-")}`);
  await p.click("button", "Let's go");
};
const prompt = (words) => p.until(`the prompt “${words}”`, `document.body.innerText.includes(${JSON.stringify(words)})`, 20_000);
const drag = async (by) => {
  await p.send("Input.dispatchMouseEvent", { type: "mousePressed", x: 600, y: 450, button: "left", buttons: 1, clickCount: 1 });
  for (let i = 1; i <= 20; i += 1) {
    await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 600 + (by * i) / 20, y: 450, button: "left", buttons: 1 });
    await p.sleep(20);
  }
  await p.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 600 + by, y: 450, button: "left", clickCount: 1 });
};
const walk = async (ms, key = "w") => {
  await p.keyDown(key);
  await p.sleep(ms);
  await p.keyUp(key);
  await p.sleep(700);
};

const { ASSESSMENTS } = await world.read("prisma/seed-data/skills.ts");
const { CAREER_QUIZ } = await world.read("src/config/tutorial.ts");
const { SOLUTIONS } = await world.read("test/unit/practice-solutions.ts");
const { LOCATIONS_BY_ID } = await world.readSite("features/locations/registry/locations.ts");
const [LESSON, DEPOT, CAFE] = ["frontend-lesson-1", "courier-depot", "city-cafe"].map((place) => LOCATIONS_BY_ID.get(place).point);
/** The middle of the starter flat. */
const { center: [homeX, homeZ] } = (await world.readSite("features/interiors/sites.ts")).siteOf("starter-home");
const HOME = { x: homeX, z: homeZ };
const recruitment = await world.read("src/modules/recruitment/content/index.ts");
const { solutionOf } = await world.read("test/unit/recruitment-solutions.ts");
const { dayOf, questionsOf } = await world.read("src/modules/employment/content/index.ts");
const { WORK_SOLUTIONS } = await world.read("test/unit/work-solutions.ts");
const { findTicket } = await world.read("src/modules/work/content/index.ts");

/** Finds a question by its code, or an ordering by its items. */
const finder = (questions) => (code, items) =>
  questions.find((q) => (code ? q.code === code : q.ask.type === "order" && q.ask.items.map((i) => i.en).sort().join() === [...items].sort().join()));

const id = randomBytes(4).toString("hex");
const user = { email: `journey-${id}@test.codearena.local`, password: randomBytes(15).toString("base64url"), name: `Journey ${id}` };
const signIn = async (next) => {
  await p.go(`/signin?next=${encodeURIComponent(next)}`);
  await p.type("Email", user.email);
  await p.type("Password", user.password);
  await p.click("button", "Sign in", { nth: -1 });
  await p.until("the page after signing in", `location.pathname === ${JSON.stringify(next)}`);
};
const assessment = async (skill) => {
  await p.go(`/skills/${skill}`);
  await p.click("button", "Start assessment");
  await p.until("the questions", `document.querySelectorAll("main fieldset").length > 0`);
  const { questions } = ASSESSMENTS.find((a) => a.target.skill === skill && a.target.level === "BEGINNER");
  for (const { name, text } of await p.evaluate(`[...document.querySelectorAll("main fieldset")].map((f) => ({ name: f.querySelector("input").name, text: f.querySelector("p").innerText }))`)) {
    for (const option of questions.find((q) => text.includes(q.prompt)).correctOptionIds) await p.pick(name, option);
  }
  await p.click("button", "Submit for scoring");
  await p.sees("Passed with 100%");
};

let application = "";
let coins = 0;
try {
  await step(1, "Register", async () => {
    await p.go("/signin?mode=register&next=%2F");
    await p.type("Display name", user.name);
    await p.type("Email", user.email);
    await p.type("Password", user.password);
    await p.click("button", "Create account", { nth: -1 });
    await p.until("the city's address", "location.pathname === '/'");
    return "the form made the account and led to the city";
  });
  await step(2, "Wake up at home", async () => {
    await p.go("/?debug");
    await call("Your first morning");
    const { x, z } = await p.spot();
    expect(Math.abs(x - HOME.x) < 3.6 && Math.abs(z - HOME.z) < 3, `inside the flat, not at ${x}, ${z}`);
    await p.shot("02-home");
    // Six metres in a small room: to and fro.
    for (const key of ["s", "w", "s", "w", "s"]) await walk(900, key);
    await mission("Look around");
    return "the new player stands in their own flat, the guide calls, W and S walk";
  });
  await step(3, "Character, Junior role, home and starting money", async () => {
    expect((await wallet()) === 5000, "5,000 CA Coins at the start");
    await drag(300);
    await drag(-300);
    await call("Your own home");
    await mission("Sit down at your computer");
    // At the door, facing the desk.
    await p.stand(HOME.x + 1.9, HOME.z + 1, Math.PI);
    await p.sleep(700);
    await p.shot("03-marker");
    await walk(1300);
    await p.press("e");
    await p.sees("What would you like to open?");
    await p.click("button", "Profile Now");
    const profile = await p.until("the profile", `(document.querySelector("dl")?.innerText ?? "").includes("Junior Developer") && document.querySelector("dl").innerText.replace(/\\n+/g, " / ")`);
    expect(/Starter flat/.test(profile), "the starter flat");
    await p.click("button", "Wallet Now");
    await p.sees("Welcome to the city");
    await p.click("button", "Belongings Now");
    await p.sleep(1000);
    return `5,000 coins; ${profile}`;
  });
  await step(4, "Career path, the city and its guide, the first lesson", async () => {
    await p.sees("Read the career path");
    await p.shot("04-computer");
    await p.click("button", "Career path", { nth: 0 });
    await p.click("button", "I have read it");
    for (const { code, answer } of CAREER_QUIZ) await p.pick(code, answer);
    await p.click("button", "Check my answers");
    await p.sees("Go out: walk to the door");
    await p.press("Escape");
    await call("Out into the city");
    await p.stand(HOME.x + 2.5, HOME.z + 2.2, 0);
    await p.sleep(700);
    await p.press("e");
    await mission("Open the city map");
    await p.sleep(1500);
    await p.shot("04-outside");
    await p.click("button", "Open the city map");
    await p.sees("Your Home");
    await p.sleep(1200);
    await p.press("Escape");
    await mission("Talk to the guide");
    await p.sleep(1500);
    await p.shot("04-way");
    // Beside the guide, away from the scooter.
    await p.stand(1.5, 19.9, Math.PI);
    await prompt("City guide");
    await p.press("e");
    for (let i = 0; i < 3; i += 1) await p.click("button", "Next", { exact: true });
    await call("Your first lesson");
    await p.stand(...LESSON, Math.PI);
    await mission("Solve your first practice challenge");
    await p.click("link", "Open the page");
    await p.sees("Read the lesson, write the code");
    await p.go("/practice/frontend/html-first-document");
    await p.write(SOLUTIONS["html-first-document"].html);
    await p.click("button", "Check", { exact: true });
    await p.sees("Mission complete: Your first lesson");
    return "three questions, the way out, the map, the guide on the plaza and a first solved challenge";
  });
  await step(5, "Visit an IT company", async () => {
    await inCity();
    await mission("Courier Depot");
    await p.stand(...DEPOT, Math.PI);
    await mission("City Café");
    await p.stand(...CAFE, Math.PI);
    await call("Where developers work");
    await p.stand(58.5, 66.4, Math.PI);
    await mission("Innovation Hub");
    await p.sleep(2500);
    await p.press("e");
    await p.sleep(4500);
    await walk(1700);
    await prompt("Reception");
    await p.press("e");
    await p.sees("Welcome to Karvonsoy");
    await p.click("link", "About Karvonsoy");
    await p.sees("An online shop for things made by small workshops.");
    await inCity();
    await p.stand(56, -41.5, Math.PI);
    await mission("Cloud Data Center");
    await p.stand(90, -40.5, Math.PI);
    await call("Prove two skills");
    return "talked at the reception, read the company's page, saw two more buildings";
  });
  await step(6, "Browse vacancies", async () => {
    await p.go("/career/vacancies");
    await p.sees("Junior frontend developer");
    const count = await p.evaluate(`document.querySelectorAll('main a[href^="/career/vacancies/"]').length`);
    await p.click("link", "Junior frontend developer", { nth: 0 });
    await p.sees("You have 0.");
    return `${count} vacancies; the page says that evidence of 2 skills is missing`;
  });
  await step(7, "Prove two skills and write a CV", async () => {
    await assessment("html-css");
    await assessment("javascript");
    await p.go("/career/cv");
    await p.sees("Say what you are looking for and choose the skills");
    await p.type("What you are looking for", "I build small, careful web pages and want to learn how a team ships them every week.");
    await p.click("button", "HTML & CSS", { exact: true });
    await p.click("button", "JavaScript", { exact: true });
    await p.click("button", "Add: Languages");
    await p.type("Language", "Uzbek", { nth: -1 });
    await p.click("button", "Save CV");
    await p.sees("Your CV is complete.");
    return "two assessments passed, the CV is complete";
  });
  await step(8, "Send an application", async () => {
    await p.go(`/career/vacancies/${VACANCY}`);
    await p.click("button", "Start an application");
    await p.until("the application", "location.pathname.startsWith('/career/applications/')");
    application = await p.evaluate("location.pathname");
    await p.type("Cover letter", "I like small, careful changes, and I would like to learn from your reviews.");
    await p.click("button", "Send application");
    await p.click("button", "Start the talk");
    await talk(p, finder(recruitment.QUESTIONS), "Finish the talk");
    await p.sees("Task waiting for you");
    return "sent; the talk with the recruiter is over";
  });
  await step(9, "Pass the practical assessment", async () => {
    await p.click("button", "Open the task");
    await p.until("the task", `!!document.querySelector(".monaco-editor .view-lines")`, 60_000);
    const title = await p.evaluate(`document.querySelector("main h2").innerText`);
    const task = recruitment.TASKS.find((x) => x.title.en === title);
    for (const [part] of task.parts.entries()) {
      await p.write(solutionOf(task.code, task.kind, part));
      await p.click("button", "Hand in and check");
      await p.sees("Best so far: 100 of 100", 120_000);
      await p.click("button", part === task.parts.length - 1 ? "Finish the task" : "Go on to the next part");
    }
    await p.click("button", "Start the interview");
    return `“${title}”: 100 of 100, checked in the sandbox`;
  });
  await step(10, "Complete the interview", async () => {
    await talk(p, finder(recruitment.QUESTIONS), "Finish the talk");
    await p.sees("They want you");
    return "answered; the decision came at once";
  });
  await step(11, "Receive an offer", async () => {
    // The offer is a record of its own and arrives after the decision.
    const offer = await p.until("the offer", `document.querySelector("main").innerText.match(/Pay for a sprint\\s+([\\d,]+)/)?.[1]`);
    return `${offer} coins for a sprint`;
  });
  await step(12, "Accept the job", async () => {
    await p.click("button", "Accept the offer");
    await p.click("button", "Yes, accept");
    await p.sees("You accepted this offer.");
    return "accepted after a second question";
  });
  await step(13, "First day: meet the team and the mentor", async () => {
    await inCity();
    await p.stand(58.5, 66.4, Math.PI);
    await p.sleep(3500);
    await p.press("e");
    await p.sleep(4500);
    await walk(900);
    await p.sees("Go and meet Dilnoza");
    const people = await colleagues(world.readSite, BUILDING);
    for (const [staff, name] of [["recruiter", "Dilnoza"], ["team-lead", "Nargiza"], ["developer-1", "Jasur"]]) {
      const { x, y, z } = people.find((s) => s.id === staff);
      await p.evaluate(`(Object.assign(__codearena.runtime.character, { x: ${x}, y: ${y}, z: ${z}, vx: 0, vz: 0, vy: 0 }), true)`);
      await p.sleep(1500);
      await p.press("e");
      await p.until(`${name} speaking`, `document.querySelector("[role=dialog] h2")?.innerText === "${name}"`);
      await p.click("button", "Go on", { exact: true });
      await p.sleep(1200);
    }
    await p.go("/career/job");
    const { ONBOARDING_STEPS } = await world.read("src/config/employment.ts");
    await firstDay(p, finder(ONBOARDING_STEPS.flatMap((s) => questionsOf(s, dayOf("karvonsoy")) ?? [])));
    await p.sees("Open the board");
    return "Dilnoza, Nargiza and the mentor Jasur met in their rooms, the rest at the page";
  });
  const first = "karvonsoy-empty-basket";
  const others = [["How much is 1250000?", "karvonsoy-readable-price"], ["Nobody finds", "karvonsoy-apostrophe-search"]];
  await step(14, "Receive the work", async () => {
    await p.go("/work");
    await p.click("button", "Start the sprint");
    await p.click("link", "The empty basket says nothing");
    await p.click("button", "Begin the ticket");
    return "sprint 1 with three tickets, the first one begun";
  });
  await step(15, "Write code in the workspace", async () => {
    await p.until("the code editor", `!!document.querySelector(".monaco-editor .view-lines")`, 60_000);
    await p.write(findTicket(first).files[0].starter);
    return "the project's file is open in the editor";
  });
  await step(16, "Send it for review", async () => {
    const seen = await send(p, findTicket(first).files.map((f) => f.starter), "Say that the basket is empty");
    expect(seen.includes("Changes requested"), "unfinished code is not accepted");
    return seen.replace(/\n+/g, ": ");
  });
  await step(17, "Repair what the review found", async () => {
    const careless = WORK_SOLUTIONS[first].files.map((code, i) => WORK_SOLUTIONS[first].careless.filter(([file]) => file === i).reduce((text, [, from, to]) => text.replace(from, to), code));
    const seen = await send(p, careless, "Say that the basket is empty");
    expect(seen.includes("QA found something"), "the review passes and QA finds the unusual case");
    return seen.replace(/\n+/g, ": ");
  });
  await step(18, "Pass QA", async () => {
    const seen = await send(p, WORK_SOLUTIONS[first].files, "Say that the basket is empty");
    expect(seen.includes("Approved"), "approved by the review and QA");
    return seen.replace(/\n+/g, ": ");
  });
  await step(19, "Complete the tickets", async () => {
    await p.click("button", "Merge", { exact: true });
    await p.sees("The ticket is done.");
    for (const [title, code] of others) {
      await p.go("/work");
      await p.click("link", title);
      await p.click("button", "Begin the ticket");
      coins = await wallet();
      expect((await send(p, WORK_SOLUTIONS[code].files, `Finish: ${title}`)).includes("Approved"), `${code} approved`);
      await p.click("button", "Merge", { exact: true });
      await p.sees("The ticket is done.");
    }
    return "three of three merged, the sprint closed by itself";
  });
  await step(20, "Get paid", async () => {
    const paid = 9500 + 3 * 700;
    await p.until("the new balance", `Number(__e2e.name(__e2e.find("button", "Wallet")).replace(/\\D/g, "")) === ${coins + paid}`);
    await p.go("/career/pay");
    await p.sees("Pay for 3 of 3 tickets");
    return `${paid} coins: 9,500 and three bonuses of 700; none for a clean sprint, because one ticket needed two rounds`;
  });
  await step(21, "Check the wallet's records", async () => {
    await p.click("button", "Wallet");
    await p.sees("Karvonsoy: sprint 1");
    await p.press("Escape");
    const [row] = await world.sql("SELECT w.balance, sum(c.amount)::int AS sum, count(*)::int AS entries, count(DISTINCT c.idempotency_key)::int AS keys FROM users u JOIN wallets w ON w.user_id = u.id JOIN coin_transactions c ON c.user_id = u.id WHERE u.email = $1 GROUP BY w.balance", [user.email]);
    expect(row.balance === row.sum && row.balance === (await wallet()), `the balance equals the sum of the records: ${JSON.stringify(row)}`);
    return `${row.entries} records add up to ${row.sum}, the balance on the page`;
  });
  await step(22, "Buy something", async () => {
    coins = await wallet();
    await p.go("/career/home");
    await p.click("button", "Buy: Second monitor");
    await p.click("button", "Yes, buy it");
    await p.until("the new balance", `Number(__e2e.name(__e2e.find("button", "Wallet")).replace(/\\D/g, "")) === ${coins - 5000}`);
    await p.click("a", "Everything you own");
    await p.until("the monitor among the property and the payments", `/Second monitor\\s+In your home/.test(document.querySelector("main")?.innerText ?? "") && __e2e.find("section", "Payments")?.innerText.includes("Second monitor")`);
    return "a second monitor for 5,000 coins, listed with the property and the payments";
  });
  await step(23, "Still there after signing out and in", async () => {
    await p.go("/developer");
    await p.click("button", "Sign out");
    await p.until("the signed-out city", `location.pathname === "/" && !__e2e.find("button", "Wallet")`);
    await p.go(application);
    await p.until("nothing of the account", `!document.body.innerText.includes("Your payslips") && !document.body.innerText.includes(${JSON.stringify(user.name)})`);
    await signIn("/career/home");
    await p.until("the monitor", `/Second monitor\\s+In your home/.test(document.querySelector("main")?.innerText ?? "")`);
    expect((await wallet()) === coins - 5000, "the same balance");
    await inCity();
    const [row] = await world.sql("SELECT count(*)::int AS entries, count(*) FILTER (WHERE type = 'INITIAL_BALANCE')::int AS starts, (SELECT count(*)::int FROM home_ownerships h JOIN users x ON x.id = h.user_id WHERE x.email = $1) AS homes FROM coin_transactions c JOIN users u ON u.id = c.user_id WHERE u.email = $1", [user.email]);
    expect(row.starts === 1, "one starting balance");
    return `monitor, balance and job kept; ${row.entries} records, one of them the starting balance`;
  });
  if (failed) console.log(await p.look());
  else if (options.audit) {
    const pages = [
      "/developer", "/skills", "/skills/javascript", "/career/companies", "/career/companies/karvonsoy", "/career/vacancies", `/career/vacancies/${VACANCY}`, "/career/cv", "/career/applications", application,
      "/career/job", "/career/growth", "/career/pay", "/career/home", "/career/property", "/work", "/work/tickets/karvonsoy-empty-basket", "/practice/html", "/projects", "/credits",
    ];
    writeFileSync(options.audit, JSON.stringify(await audit(p, pages), null, 1));
  }
} finally {
  if (p.problems.length) console.log("problems in the browser:\n" + [...new Set(p.problems)].join("\n"));
  if (options.out) writeFileSync(options.out, JSON.stringify({ date: new Date().toISOString(), results, problems: p.problems }, null, 1));
  await p.close();
  await world.stop();
}
console.log(failed ? "FAILED" : `all ${results.length} steps passed`);
process.exit(failed ? 1 : 0);
