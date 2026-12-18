// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PracticeCatalogRoute } from "@/app/routes";
import { useSessionStore } from "@/features/session/sessionStore";
import { ApiRequestError } from "@/lib/api/client";
import PracticeCatalogPage from "@/pages/PracticeCatalogPage";
import PracticeChallengePage from "@/pages/PracticeChallengePage";
import { practiceApi, type Catalog, type ChallengeDetail, type SubmissionOutcome } from "./api";
import { buildPreviewDocument, instructionBlocks, sourceProblem } from "./model";
import { useLocaleStore } from "@/i18n";

// Monaco needs a real browser (workers, layout). Here the same props drive the plain
// fallback editor, so the workspace wiring (state, preview, submit, reset) is what is tested.
vi.mock("./editor/MonacoPracticeEditor", async () => ({ default: (await import("./editor/PlainEditor")).PlainEditor }));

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
  firstCompletion: true,
  alreadyCompleted: false,
  completion: { completedAt: "2026-12-01T10:00:00Z", xpAwarded: 10 },
  totalXp: 10,
  ...over,
});

let host: HTMLDivElement;
let app: Root;
beforeEach(() => {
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

describe("practice catalogue", () => {
  it("sends anonymous visitors to sign in", async () => {
    useSessionStore.setState({ status: "anonymous", user: null });
    await render(
      <Routes>
        <Route path="/practice/frontend" element={<PracticeCatalogRoute />} />
        <Route path="/signin" element={<p>sign in page</p>} />
      </Routes>,
      "/practice/frontend",
    );
    expect(host.textContent).toContain("sign in page");
  });

  it("shows progress, states, XP, locks and the lesson 13 placeholder", async () => {
    vi.spyOn(practiceApi, "catalog").mockResolvedValue(catalog);
    await render(<PracticeCatalogPage />);
    expect(host.textContent).toContain("1 / 2");
    expect(host.querySelector('[aria-label="Your first page: Completed"]')).not.toBeNull();
    expect(host.querySelector('[aria-label="Links: Locked"]')).not.toBeNull();
    expect(host.textContent).toContain("Complete first: Article page");
    expect(host.textContent).toContain("Lesson 13 · Title not provided yet");
    expect(host.textContent).toContain("Content for this lesson has not been provided yet.");
    expect(host.textContent).toContain("20 XP");
  });
});

describe("practice catalogue topics", () => {
  it("filters the lessons by topic and shows each topic's progress", async () => {
    const lesson = catalog.lessons[0]!;
    vi.spyOn(practiceApi, "catalog").mockResolvedValue({
      ...catalog,
      lessons: [...catalog.lessons, { ...lesson, number: 24, track: "JAVASCRIPT", title: "Introduction to JavaScript", challenges: [{ ...lesson.challenges[1]!, code: "js-first-output", title: "Say hello" }] }],
    });
    await render(<PracticeCatalogPage />);
    await click("JavaScript 0/1");
    expect(host.textContent).toContain("Lesson 24 · Introduction to JavaScript");
    expect(host.textContent).not.toContain("Lesson 1 ·");
    expect(host.textContent).not.toContain("Lesson 13");
    await click("All 1/3");
    expect(host.textContent).toContain("Lesson 13");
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
    await click("Submit solution");
    expect(submit).toHaveBeenCalledWith("html-first-document", { html: "<p>start</p>", css: "" });
    expect(host.textContent).toContain("You earned 10 XP!");
    expect(host.querySelectorAll('[aria-labelledby="requirements-heading"] [aria-label="Passed"]')).toHaveLength(2);
    await click("Submit solution");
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
    await click("Submit solution");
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
    await click("Submit solution");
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
    expect(host.textContent).toContain("Yechimni topshirish");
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
    await click("Submit solution");
    expect(submit).toHaveBeenCalledWith("js-theme-toggle", { html: "", css: "", js: "let edited;" });
  });
});
