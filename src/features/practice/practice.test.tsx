// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { matchRoutes, MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeAreaRoute } from "@/app/routes";
import { TopNav } from "@/components/layout/TopNav";
import { useSessionStore } from "@/features/session/sessionStore";
import { ApiRequestError } from "@/lib/api/client";
import PracticeAreaPage from "@/pages/PracticeAreaPage";
import PracticeChallengePage from "@/pages/PracticeChallengePage";
import { practiceApi, type Catalog, type ChallengeDetail, type SubmissionOutcome } from "./api";
import { router } from "@/app/router";
import { areaPath, nextStep } from "./area/areas";
import { useLastArea } from "./area/lastArea";
import { buildPreviewDocument, instructionBlocks, sourceProblem } from "./model";
import { useLocaleStore } from "@/i18n";

// Monaco needs a real browser (workers, layout). Here the same props drive the plain
// fallback editor, so the workspace wiring (state, preview, submit, reset) is what is tested.
vi.mock("./editor/MonacoPracticeEditor", async () => ({ default: (await import("./editor/PlainEditor")).PlainEditor }));

// The compile worker needs a real browser too; the same compiler runs here directly.
vi.mock("./react/compiler", async () => {
  const { compileJsx } = await import("./react/compileJsx");
  return { compileInWorker: async (code: string) => compileJsx(code) };
});

const catalog: Catalog = {
  authorAccess: false,
  progress: { total: 2, completed: 1, available: 1, xpEarned: 10, xpAvailable: 20 },
  lessons: [
    {
      number: 1,
      track: "HTML",
      title: "Introduction to HTML",
      summary: "Documents",
      status: "ACTIVE",
      note: null,
      challenges: [
        { code: "html-first-document", title: "Your first page", description: "d", difficulty: "BEGINNER", xpReward: 10, estimatedMinutes: 5, state: "COMPLETED", completedAt: "2026-12-01T10:00:00Z", prerequisites: [] },
        {
          code: "html-links",
          title: "Links",
          description: "d",
          difficulty: "EASY",
          xpReward: 20,
          estimatedMinutes: 8,
          state: "LOCKED",
          completedAt: null,
          prerequisites: [{ code: "html-article-page", title: "Article page", completed: false }],
        },
      ],
    },
    { number: 13, track: null, title: null, summary: null, status: "PLACEHOLDER", note: "Content for this lesson has not been provided yet.", challenges: [] },
  ],
};

const challenge: ChallengeDetail = {
  code: "html-first-document",
  title: "Your first page",
  description: "Write a page.",
  difficulty: "BEGINNER",
  learningObjective: "Know the skeleton.",
  instructions: "Build it:\n- Add a doctype.\n- Add a title.",
  starterHtml: "<p>start</p>",
  starterCss: "",
  starterJs: "",
  environment: "HTML_CSS",
  xpReward: 10,
  estimatedMinutes: 5,
  lesson: { number: 1, title: "Introduction to HTML", track: "HTML" },
  requirements: [
    { id: "doctype", label: "Starts with a doctype" },
    { id: "title", label: "Has a title" },
  ],
  state: "AVAILABLE",
  completion: null,
  latestSubmission: null,
  submissions: [],
  prerequisites: [],
};

const outcome = (over: Partial<SubmissionOutcome>): SubmissionOutcome => ({
  submissionId: "s1",
  submittedAt: "2026-12-01T10:00:00Z",
  passed: true,
  passedCount: 2,
  totalCount: 2,
  results: [
    { id: "doctype", label: "Starts with a doctype", passed: true },
    { id: "title", label: "Has a title", passed: true },
  ],
  xpAwarded: 10,
  coinsAwarded: 120,
  firstCompletion: true,
  alreadyCompleted: false,
  completion: { completedAt: "2026-12-01T10:00:00Z", xpAwarded: 10 },
  totalXp: 10,
  ...over,
});

// jsdom has no modal dialogs; these follow the standard: close() fires "close" later.
const scrollIntoView = vi.fn();
Object.assign(HTMLDialogElement.prototype, {
  showModal(this: HTMLDialogElement) {
    this.open = true;
  },
  close(this: HTMLDialogElement) {
    this.open = false;
    queueMicrotask(() => this.dispatchEvent(new Event("close")));
  },
});

let host: HTMLDivElement;
let app: Root;
beforeEach(() => {
  scrollIntoView.mockClear();
  vi.spyOn(practiceApi, "catalog").mockResolvedValue(catalog);
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useSessionStore.setState({ status: "unknown", user: null });
});

async function settle(ms = 15) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}
async function render(node: ReactNode, path = "/") {
  await act(async () => app.render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>));
  await settle();
}
const challengeRoute = (
  <Routes>
    <Route path="/practice/frontend/:code" element={<PracticeChallengePage />} />
  </Routes>
);
async function type(selector: string, value: string) {
  const field = host.querySelector(selector) as HTMLTextAreaElement;
  const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(field, value);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function click(name: string) {
  const target = Array.from(host.querySelectorAll("button")).find((el) => el.textContent?.trim() === name);
  if (!target) throw new Error(`no button "${name}" in: ${host.textContent}`);
  await act(async () => target.click());
  await settle();
}

async function closeDialog() {
  await act(async () => host.querySelector<HTMLButtonElement>('dialog button[aria-label="Close"]')!.click());
  await settle();
}

/** Lessons of one challenge list each: "a:COMPLETED" is challenge a with that state. */
const lessonsOf = (...lessons: string[][]): Catalog["lessons"] =>
  lessons.map((codes, index) => ({
    ...catalog.lessons[0]!,
    number: index + 1,
    challenges: codes.map((entry) => {
      const [code, state] = entry.split(":") as [string, "LOCKED" | "AVAILABLE" | "COMPLETED"];
      return { ...catalog.lessons[0]!.challenges[0]!, code, state };
    }),
  }));

describe("next challenge", () => {
  const next = (code: string, authorAccess: boolean, lessons: Catalog["lessons"]) => nextStep({ ...catalog, lessons, authorAccess }, code);
  const ready = (code: string) => ({ kind: "ready", code });

  it.each([
    ["follows the order inside a lesson", "a", ["a:COMPLETED", "b:AVAILABLE"], ["c:AVAILABLE"], ready("b")],
    ["moves on to the next lesson", "b", ["a:COMPLETED", "b:COMPLETED"], ["c:AVAILABLE"], ready("c")],
    ["keeps the order when the next one is completed already", "a", ["a:COMPLETED", "b:COMPLETED"], ["c:AVAILABLE"], ready("b")],
    ["passes over locked challenges", "a", ["a:COMPLETED", "b:LOCKED"], ["c:AVAILABLE"], ready("c")],
    ["returns to an unfinished one from the last", "c", ["a:COMPLETED", "b:AVAILABLE"], ["c:COMPLETED"], ready("b")],
    ["ends when everything is completed", "c", ["a:COMPLETED", "b:COMPLETED"], ["c:COMPLETED"], { kind: "done" }],
    ["is not done while the rest is locked", "a", ["a:COMPLETED"], ["c:LOCKED"], { kind: "blocked" }],
  ])("%s", (_name, code, first, second, expected) => {
    expect(next(code, false, lessonsOf(first, second))).toEqual(expected);
  });

  it("lets administrators go on to locked challenges", () => {
    expect(next("a", true, lessonsOf(["a:COMPLETED", "b:LOCKED"]))).toEqual(ready("b"));
  });

  it("stays in its own building", () => {
    const [html, css] = lessonsOf(["a:COMPLETED"], ["b:AVAILABLE"]);
    expect(next("a", false, [html!, { ...css!, track: "CSS" }])).toEqual({ kind: "done" });
  });
});

describe("practice model", () => {
  it("injects the CSS and a no-network policy into the preview document", () => {
    const doc = buildPreviewDocument("<!DOCTYPE html><html><head><title>t</title></head><body><p>x</p></body></html>", "p { color: red }");
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(doc.indexOf("<title>"));
    expect(doc).toContain("<style>p { color: red }</style></head>");
    expect(buildPreviewDocument("<p>x</p>", "a{}")).toMatch(/^<meta http-equiv="Content-Security-Policy".*<p>x<\/p><style>a\{\}<\/style>$/);
  });

  it("keeps CSS from closing the style element", () => {
    expect(buildPreviewDocument("<head></head>", "</style><script>alert(1)</script>")).not.toContain("</style><script>");
  });

  it("turns '- ' lines into lists and flags oversized code", () => {
    expect(instructionBlocks("Intro\n- a\n- b\n\nOutro")).toEqual([
      { kind: "text", text: "Intro" },
      { kind: "list", items: ["a", "b"] },
      { kind: "text", text: "Outro" },
    ]);
    expect(sourceProblem("x".repeat(20_001), "")).toMatch(/at most/);
    expect(sourceProblem("<p>", "")).toBeNull();
  });
});

/** Every building with one lesson (HTML has two), plus a placeholder and a Git lesson that belong to none. */
const city: Catalog = (() => {
  const [h1, h2, css, js, react, git] = lessonsOf(["h-one:COMPLETED", "h-two:AVAILABLE"], ["h-three:LOCKED"], ["c-one:COMPLETED"], ["j-one:LOCKED"], ["r-one:LOCKED"], ["g-one:AVAILABLE"]);
  const locked = { ...js!.challenges[0]!, prerequisites: [{ code: "h-two", title: "Second", completed: false }] };
  return {
    ...catalog,
    lessons: [
      { ...h1!, title: "HTML basics" },
      { ...h2!, title: "HTML links", challenges: [{ ...h2!.challenges[0]!, prerequisites: [{ code: "h-two", title: "Second", completed: false }] }] },
      { ...css!, track: "CSS", title: "CSS basics" },
      { ...js!, track: "JAVASCRIPT", title: "JS basics", number: 24, challenges: [locked] },
      { ...react!, track: "REACT", title: "React basics", number: 42 },
      { ...git!, track: "GIT", title: "Git basics", number: 50 },
      catalog.lessons[1]!,
    ],
  };
})();

describe("technology building", () => {
  const areaRoutes = (
    <Routes>
      <Route path="/" element={<p>the 3D city</p>} />
      <Route path="/practice/:area" element={<PracticeAreaPage />} />
    </Routes>
  );
  const enter = async (path: string, data = city) => {
    vi.spyOn(practiceApi, "catalog").mockResolvedValue(data);
    await render(areaRoutes, path);
  };
  const floors = () => [...host.querySelectorAll<HTMLButtonElement>(".area-floor")];
  const stage = () => host.querySelector(".area-stage")!.textContent!;
  const links = () => [...host.querySelectorAll("a.area-quest")].map((a) => a.getAttribute("href"));

  it.each([
    ["html", ["HTML basics", "HTML links"]],
    ["css", ["CSS basics"]],
    ["javascript", ["JS basics"]],
    ["react", ["React basics"]],
  ])("/practice/%s has only its own lessons", async (slug, titles) => {
    await enter(`/practice/${slug}`);
    expect(floors().map((f) => f.querySelector(".area-floor-title")!.textContent)).toEqual(titles);
    const others = ["HTML basics", "HTML links", "CSS basics", "JS basics", "React basics", "Git basics", "Lesson 13"].filter((title) => !titles.includes(title));
    for (const other of others) expect(host.textContent).not.toContain(other);
    expect([...host.querySelectorAll("main a")].map((a) => a.getAttribute("href")).filter((href) => /^\/practice\/(html|css|javascript|react|frontend)$/.test(href!))).toEqual([]);
  });

  it("sums only this building and continues at the first open challenge", async () => {
    await enter("/practice/html");
    const bar = host.querySelector('[role="progressbar"]')!;
    expect([bar.getAttribute("aria-valuenow"), bar.getAttribute("aria-valuemax")]).toEqual(["1", "3"]);
    expect(host.querySelector("header")!.textContent).toContain("10 / 30");
    expect(host.querySelector("a.area-continue")!.getAttribute("href")).toBe("/practice/frontend/h-two");
    expect(floors().map((f) => f.getAttribute("aria-label"))).toEqual(["Lesson 1: HTML basics. Available", "Lesson 2: HTML links. Locked"]);
    expect(floors()[0]!.getAttribute("aria-current")).toBe("true");
    expect(links()).toEqual(["/practice/frontend/h-one", "/practice/frontend/h-two"]);
  });

  it("opens another floor on click; its locked challenge is no link and names what comes first", async () => {
    await enter("/practice/html");
    await act(async () => floors()[1]!.click());
    expect(stage()).toContain("HTML links");
    expect(links()).toEqual([]);
    expect(stage()).toContain("Complete first: Second");
  });

  it("opens the lesson the city asks for, and ignores a lesson of another building", async () => {
    await enter(areaPath("HTML", 2));
    expect(stage()).toContain("HTML links");
    await act(async () => app.unmount());
    app = createRoot(host);
    await enter("/practice/html?lesson=42");
    expect(stage()).toContain("HTML basics");
  });

  it("says which building opens a closed one", async () => {
    await enter("/practice/javascript");
    expect(host.querySelector(".area-notice")!.textContent).toBe("This building opens after you complete: Second (HTML building).");
    expect(host.querySelector("a.area-continue")).toBeNull();
  });

  it("lets administrators open locked challenges", async () => {
    await enter("/practice/javascript", { ...city, authorAccess: true });
    expect(links()).toEqual(["/practice/frontend/j-one"]);
  });

  it("celebrates a completed building and leads back to the city", async () => {
    await enter("/practice/css");
    expect(host.querySelector(".area-notice")!.textContent).toContain("completed every challenge in this building");
    await act(async () => [...host.querySelectorAll("a")].find((a) => a.textContent!.includes("Back to the city"))!.click());
    expect(host.textContent).toBe("the 3D city");
  });

  it("sends an unknown technology to the city", async () => {
    await enter("/practice/cobol");
    expect(host.textContent).toBe("the 3D city");
  });

  it.each(["/practice", "/practice/frontend"])("%s has no page of its own: it leads to the city", async (path) => {
    const route = matchRoutes(router.routes, path)!.at(-1)!.route;
    await render(
      <Routes>
        <Route path="/" element={<p>the 3D city</p>} />
        <Route path={path} element={route.element} />
      </Routes>,
      path,
    );
    expect(host.textContent).toBe("the 3D city");
  });

  it("explains a failed load", async () => {
    vi.spyOn(practiceApi, "catalog").mockRejectedValue(new ApiRequestError(500, "X", "Try later"));
    await render(areaRoutes, "/practice/html");
    expect(host.querySelector('[role="alert"]')!.textContent).toBe("Try later");
  });

  it("keeps the asked lesson through the sign-in", async () => {
    useSessionStore.setState({ status: "anonymous", user: null });
    const SignIn = () => <p>{useLocation().search}</p>;
    await render(
      <Routes>
        <Route path="/practice/:area" element={<PracticeAreaRoute />} />
        <Route path="/signin" element={<SignIn />} />
      </Routes>,
      "/practice/react?lesson=42",
    );
    expect(decodeURIComponent(host.textContent!)).toBe("?next=/practice/react?lesson=42");
  });

  it("marks Practice in the top navigation inside a building", async () => {
    useSessionStore.setState({ status: "authenticated", user: { id: "u", email: "a@example.com", role: "STUDENT", createdAt: "2026-12-20T10:00:00Z", profile: null } });
    await render(<TopNav />, "/practice/html");
    const link = [...host.querySelectorAll("nav a")].find((a) => a.textContent === "Practice")!;
    expect(link.className).toContain("bg-white/5");
  });

  it("continues the technology opened last from the top navigation, HTML at first", async () => {
    useSessionStore.setState({ status: "authenticated", user: { id: "u", email: "a@example.com", role: "STUDENT", createdAt: "2026-12-20T10:00:00Z", profile: null } });
    useLastArea.setState({ track: "HTML" });
    await enter("/practice/html");
    expect(useLastArea.getState().track).toBe("HTML");
    await act(async () => app.unmount());
    app = createRoot(host);
    await enter("/practice/react");
    await act(async () => app.unmount());
    app = createRoot(host);
    await render(<TopNav />, "/skills");
    expect([...host.querySelectorAll("nav a")].find((a) => a.textContent === "Practice")!.getAttribute("href")).toBe("/practice/react");
  });
});

describe("practice workspace", () => {
  it("renders instructions, requirements, editors and a script-free preview", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    await render(challengeRoute, "/practice/frontend/html-first-document");
    expect(host.querySelectorAll("li").length).toBeGreaterThanOrEqual(4);
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe("<p>start</p>");
    const frame = host.querySelector("iframe")!;
    expect(frame.getAttribute("sandbox")).toBe("");
    expect(frame.getAttribute("srcdoc")).toContain("<p>start</p>");
  });

  it("submits only HTML and CSS and shows the XP feedback, then no XP on a repeat", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValueOnce(outcome({})).mockResolvedValueOnce(outcome({ xpAwarded: 0, firstCompletion: false, alreadyCompleted: true }));
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await click("Check");
    expect(submit).toHaveBeenCalledWith("html-first-document", { html: "<p>start</p>", css: "" });
    expect(host.textContent).toContain("You earned 10 XP!");
    expect(host.querySelectorAll('[aria-labelledby="requirements-heading"] [aria-label="Passed"]')).toHaveLength(2);
    await closeDialog();
    await click("Check");
    expect(host.textContent).toContain("You already earned the XP");
  });

  it("shows failed requirements with their hints", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValue(
      outcome({
        passed: false,
        passedCount: 1,
        xpAwarded: 0,
        firstCompletion: false,
        results: [
          { id: "doctype", label: "Starts with a doctype", passed: false, message: "Add <!DOCTYPE html> first." },
          { id: "title", label: "Has a title", passed: true },
        ],
      }),
    );
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await click("Check");
    expect(host.textContent).toContain("1 of 2 requirements passed");
    expect(host.querySelector('[aria-labelledby="history-heading"]')!.textContent).toMatch(/Latest submissions.*1 \/ 2/);
    expect(host.textContent).toContain("Add <!DOCTYPE html> first.");
  });

  it("updates the live preview shortly after typing, without a button", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await type("#html-source", "<h1>Live</h1>");
    await type("#css-source", "h1 { color: teal }");
    expect(host.querySelector("iframe")!.getAttribute("srcdoc")).not.toContain("Live");
    await settle(400);
    const doc = host.querySelector("iframe")!.getAttribute("srcdoc");
    expect(doc).toContain("<h1>Live</h1>");
    expect(doc).toContain("<style>h1 { color: teal }</style>");
  });

  it("submits the edited code exactly as typed", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await type("#html-source", "<!DOCTYPE html><title>x</title>");
    await type("#css-source", "body { margin: 0 }");
    await click("Check");
    expect(submit).toHaveBeenCalledWith("html-first-document", { html: "<!DOCTYPE html><title>x</title>", css: "body { margin: 0 }" });
  });

  it("resets to the starter code only after confirmation", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
    vi.stubGlobal("confirm", confirm);
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await type("#html-source", "<p>mine</p>");
    await click("Reset to starter");
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe("<p>mine</p>");
    await click("Reset to starter");
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe("<p>start</p>");
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it("keeps the code when the language changes", async () => {
    const load = vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    await render(challengeRoute, "/practice/frontend/html-first-document");
    await type("#html-source", "<p>kept</p>");
    await act(async () => useLocaleStore.getState().setLocale("uz"));
    await settle();
    expect(load).toHaveBeenCalledTimes(2);
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe("<p>kept</p>");
    expect(host.textContent).toContain("Tekshirish");
    await act(async () => useLocaleStore.getState().setLocale("en"));
  });

  it("explains a locked challenge instead of opening it", async () => {
    vi.spyOn(practiceApi, "challenge").mockRejectedValue(new ApiRequestError(403, "CHALLENGE_LOCKED", "Complete the prerequisite challenges first"));
    await render(challengeRoute, "/practice/frontend/html-links");
    expect(host.textContent).toContain("This challenge is locked");
    expect(host.querySelector("textarea")).toBeNull();
  });

  const scripted: ChallengeDetail = {
    ...challenge,
    code: "js-theme-toggle",
    starterHtml: '<head></head><body><button id="theme">Dark</button></body>',
    starterCss: "body { margin: 0 }",
    starterJs: "// start",
    environment: "JS_DOM",
    lesson: { number: 34, title: "DOM", track: "JAVASCRIPT" },
  };
  async function post(data: object, source: unknown = host.querySelector("iframe")!.contentWindow) {
    await act(async () => window.dispatchEvent(new MessageEvent("message", { data, source: source as Window })));
  }

  it("runs JavaScript in a frame that only allows scripts, and keeps the given page read-only", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(scripted);
    await render(challengeRoute, "/practice/frontend/js-theme-toggle");
    expect(host.querySelector("iframe")!.getAttribute("sandbox")).toBe("allow-scripts");
    expect(host.querySelector("iframe")!.getAttribute("srcdoc")).toContain("// start");
    const fields = ["html", "css", "js"].map((file) => host.querySelector(`#${file}-source`) as HTMLTextAreaElement);
    expect(fields.map((f) => f.readOnly)).toEqual([true, true, false]);
  });

  it("shows console output and errors of the current run, only from its own frame", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue({ ...scripted, environment: "JS_CONSOLE", starterHtml: "", starterCss: "" });
    await render(challengeRoute, "/practice/frontend/js-theme-toggle");
    expect(host.querySelector("#html-source")).toBeNull();
    const entry = { codearena: 1, kind: "entry", level: "log", text: "Salom!", line: null };
    await post({ ...entry, text: "forged" }, window);
    await post(entry);
    await post({ ...entry, level: "uncaught", text: "TypeError: x", line: 4 });
    const log = host.querySelector('[role="log"]')!;
    expect(log.textContent).toBe("Salom!TypeError: xline 4");
    await click("Run code");
    expect(host.querySelector('[role="log"]')!.textContent).toBe("Running…");
    await post({ codearena: 2, kind: "done" });
    expect(host.querySelector('[role="log"]')!.textContent).toContain("Nothing printed yet");
  });

  it("submits only the JavaScript of a script challenge and restores it on the next visit", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue({
      ...scripted,
      latestSubmission: { id: "s", passed: false, passedCount: 0, totalCount: 2, createdAt: "2026-12-01T10:00:00Z", html: "", css: "", js: "let mine;", results: [] },
    });
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    await render(challengeRoute, "/practice/frontend/js-theme-toggle");
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe(scripted.starterHtml);
    expect((host.querySelector("#js-source") as HTMLTextAreaElement).value).toBe("let mine;");
    await type("#js-source", "let edited;");
    await click("Check");
    expect(submit).toHaveBeenCalledWith("js-theme-toggle", { html: "", css: "", js: "let edited;" });
  });
});

describe("React workspace", () => {
  const reactChallenge: ChallengeDetail = {
    ...challenge,
    code: "react-first-component",
    starterHtml: '<!DOCTYPE html><html><head><title>React</title></head><body><div id="root"></div></body></html>',
    starterCss: "body { margin: 0 }",
    starterJs: "export default function App() { return <h1>Start</h1>; }",
    environment: "REACT",
    lesson: { number: 42, title: "React and Vite", track: "REACT" },
  };
  const open = async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(reactChallenge);
    await render(challengeRoute, "/practice/frontend/react-first-component");
  };

  it("edits only App.jsx and previews the compiled app in a frame that only allows scripts", async () => {
    await open();
    const fields = ["html", "css", "jsx"].map((file) => host.querySelector(`#${file}-source`) as HTMLTextAreaElement);
    expect(fields.map((f) => f.readOnly)).toEqual([true, true, false]);
    await vi.waitFor(() => expect(host.querySelector("iframe")).not.toBeNull(), 5000);
    expect(host.querySelector("iframe")!.getAttribute("sandbox")).toBe("allow-scripts");
    expect(host.querySelector("iframe")!.getAttribute("srcdoc")).toContain("jsx_runtime_1.jsx");
  });

  it("submits only the code of App.jsx", async () => {
    await open();
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    await type("#jsx-source", "export default function App() { return <h1>Mine</h1>; }");
    await click("Check");
    expect(submit).toHaveBeenCalledWith("react-first-component", { html: "", css: "", js: "export default function App() { return <h1>Mine</h1>; }" });
  });

  it("shows a syntax error with its line instead of a page", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue({ ...reactChallenge, starterJs: "export default function App() {\n  return <h1>;\n}" });
    await render(challengeRoute, "/practice/frontend/react-first-component");
    await act(async () => vi.waitFor(() => expect(host.querySelector('[role="log"]')!.textContent).toMatch(/SyntaxError: .*line 2/), 5000));
    expect(host.querySelector("iframe")).toBeNull();
  });
});

describe("checking only on request", () => {
  const passedBefore = { id: "s", passed: true, passedCount: 2, totalCount: 2, createdAt: "2026-12-01T10:00:00Z", html: "<p>mine</p>", css: "", js: "let mine;", results: outcome({}).results };
  const page = '<!DOCTYPE html><html><head></head><body><div id="root"></div></body></html>';
  const modules: Array<[string, string, Partial<ChallengeDetail>]> = [
    ["HTML", "#html-source", {}],
    ["CSS", "#css-source", { lesson: { number: 6, title: "CSS", track: "CSS" } }],
    ["JavaScript page", "#js-source", { environment: "JS_DOM", starterHtml: page }],
    ["JavaScript console", "#js-source", { environment: "JS_CONSOLE", starterHtml: "" }],
    ["React", "#jsx-source", { environment: "REACT", starterHtml: page, starterJs: "export default function App() { return null; }" }],
  ];
  const marks = () => host.querySelectorAll('[aria-labelledby="requirements-heading"] :is([aria-label="Passed"], [aria-label="Not passed"])').length;
  const modal = () => host.querySelector("dialog");
  const shown = () => ({ marks: marks(), feedback: host.querySelector('p[role="status"]') !== null, modal: modal() !== null });
  const nothing = { marks: 0, feedback: false, modal: false };

  it.each(modules)("%s: neither opening, typing nor running the code checks it", async (_name, field, over) => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue({ ...challenge, ...over, state: "COMPLETED", latestSubmission: passedBefore, submissions: [passedBefore] });
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    await render(challengeRoute, "/practice/frontend/x");
    expect(shown()).toEqual(nothing);
    await type(field, "a b");
    // Longer than the script preview's pause, so every live timer has fired.
    await settle(1_000);
    await click(over.environment ? "Run code" : "Run preview");
    expect(submit).not.toHaveBeenCalled();
    expect(shown()).toEqual(nothing);

    await click("Check");
    expect(submit).toHaveBeenCalledTimes(1);
    expect(shown()).toEqual({ marks: 2, feedback: true, modal: true });
    await closeDialog();
    expect(shown()).toEqual({ marks: 2, feedback: true, modal: false });

    await type(field, "a b c");
    expect(shown()).toEqual(nothing);
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("clears the result on reset to the starter", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({ passed: false, passedCount: 1 }));
    vi.stubGlobal("confirm", () => true);
    await render(challengeRoute, "/practice/frontend/x");
    await click("Check");
    expect(shown()).toEqual({ marks: 2, feedback: true, modal: false });
    await click("Reset to starter");
    expect(shown()).toEqual(nothing);
  });

  it("sends one request while a check is running", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    const submit = vi.spyOn(practiceApi, "submit").mockReturnValue(new Promise(() => {}));
    await render(challengeRoute, "/practice/frontend/x");
    await click("Check");
    await click("Checking…");
    expect(submit).toHaveBeenCalledTimes(1);
  });
});

describe("success dialog", () => {
  const dialogText = () => host.querySelector("dialog")!.textContent!;

  it("shows the server's numbers, then returns to the check button", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({ xpAwarded: 35, totalXp: 1235 }));
    await render(challengeRoute, "/practice/frontend/x");
    await click("Check");
    expect(host.querySelector("dialog")!.open).toBe(true);
    expect(dialogText()).toContain("Awesome! Every requirement is met!");
    expect([...host.querySelectorAll("dialog dd")].map((d) => d.textContent)).toEqual(["2 / 2", "+35", "+120", "1,235"]);
    await closeDialog();
    expect(host.querySelector("dialog")).toBeNull();
    expect(document.activeElement?.textContent).toContain("Check");
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("gives no XP on a repeat and says so", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({ xpAwarded: 0, firstCompletion: false, alreadyCompleted: true }));
    await render(challengeRoute, "/practice/frontend/x");
    await click("Check");
    expect(dialogText()).toContain("You already have the XP");
    expect(dialogText()).toContain("+0");
  });

  it("stays away when the check fails or the server refuses", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValueOnce(outcome({ passed: false, passedCount: 1, xpAwarded: 0 })).mockRejectedValueOnce(new ApiRequestError(503, "X", "Try later"));
    await render(challengeRoute, "/practice/frontend/x");
    await click("Check");
    expect(host.querySelector("dialog")).toBeNull();
    await click("Check");
    expect(host.querySelector("dialog")).toBeNull();
    expect(host.textContent).toContain("Try later");
  });

  const actions = () => [...host.querySelectorAll("dialog a, dialog button:not([aria-label])")].map((el) => el.textContent!.trim());
  async function pass(lessons: Catalog["lessons"]) {
    const load = vi.spyOn(practiceApi, "challenge").mockImplementation(async (code) => ({ ...challenge, code, title: `Title of ${code}` }));
    vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    vi.spyOn(practiceApi, "catalog").mockResolvedValue({ ...catalog, lessons });
    await render(
      <Routes>
        <Route path="/practice/:area" element={<PracticeAreaPage />} />
        <Route path="/practice/frontend/:code" element={<PracticeChallengePage />} />
      </Routes>,
      "/practice/frontend/a",
    );
    await type("#html-source", "<p>typed in a</p>");
    await click("Check");
    return load;
  }
  async function follow(name: string) {
    const link = [...host.querySelectorAll<HTMLAnchorElement>("dialog a")].find((a) => a.textContent!.trim() === name)!;
    await act(async () => link.click());
    await settle();
  }

  it("opens the next challenge with its own code and no old result", async () => {
    const load = await pass(lessonsOf(["a:COMPLETED", "b:AVAILABLE"]));
    expect(actions()).toEqual(["Back to menu", "Next challenge"]);
    await follow("Next challenge");
    expect(load).toHaveBeenLastCalledWith("b");
    expect(host.querySelector("h1")!.textContent).toBe("Title of b");
    expect(host.querySelector("dialog")).toBeNull();
    expect((host.querySelector("#html-source") as HTMLTextAreaElement).value).toBe("<p>start</p>");
    expect(host.querySelector('[aria-labelledby="requirements-heading"] [aria-label="Passed"]')).toBeNull();
  });

  it("goes back to the building of the challenge", async () => {
    await pass(lessonsOf(["a:COMPLETED", "b:AVAILABLE"]));
    await follow("Back to menu");
    expect(host.querySelector("h1")!.textContent).toBe("HTML building");
    expect(host.querySelector("dialog")).toBeNull();
  });

  it("says so instead of a next button when everything is completed", async () => {
    await pass(lessonsOf(["a:COMPLETED", "b:COMPLETED"].reverse()));
    expect(actions()).toEqual(["Back to menu", "Back to the city"]);
    expect(dialogText()).toContain("All challenges completed");
  });

  it("looks for the next challenge only after the check, and keeps the menu when that fails", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(challenge);
    vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    const lookup = vi.spyOn(practiceApi, "catalog").mockRejectedValue(new ApiRequestError(0, "NETWORK_ERROR", "offline"));
    await render(challengeRoute, "/practice/frontend/x");
    expect(lookup).not.toHaveBeenCalled();
    await click("Check");
    expect(lookup).toHaveBeenCalledTimes(1);
    expect(actions()).toEqual(["Back to menu"]);
    expect(dialogText()).not.toContain("All challenges completed");
  });
});
