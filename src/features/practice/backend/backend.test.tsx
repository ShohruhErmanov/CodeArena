// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/api/client";
import PracticeAreaPage from "@/pages/PracticeAreaPage";
import PracticeChallengePage from "@/pages/PracticeChallengePage";
import { practiceApi, type Catalog, type ChallengeDetail, type LessonContent, type SubmissionOutcome } from "../api";
import { areaOfSlug, areaPath, challengePath } from "../area/areas";

vi.mock("../editor/MonacoPracticeEditor", async () => ({ default: (await import("../editor/PlainEditor")).PlainEditor }));

const base = {
  description: "d",
  difficulty: "BEGINNER" as const,
  xpReward: 10,
  estimatedMinutes: 5,
  completedAt: null,
  prerequisites: [],
};

const catalog: Catalog = {
  authorAccess: false,
  progress: { total: 2, completed: 0, available: 1, xpEarned: 0, xpAvailable: 30 },
  lessons: [
    {
      number: 62,
      track: "BACKEND",
      title: "What Is Node.js?",
      summary: "JavaScript outside the browser.",
      status: "ACTIVE",
      note: null,
      hasContent: true,
      challenges: [
        { ...base, code: "node-what-is-node", title: "Node.js in five questions", kind: "QUIZ", state: "AVAILABLE" },
        { ...base, code: "node-first-script", title: "Your first script", kind: "CODE", state: "LOCKED", xpReward: 20, prerequisites: [{ code: "node-what-is-node", title: "Node.js in five questions", completed: false }] },
      ],
    },
  ],
};

const quiz: ChallengeDetail = {
  code: "node-what-is-node",
  title: "Node.js in five questions",
  description: "Check what you know.",
  difficulty: "BEGINNER",
  learningObjective: "Know the runtime.",
  instructions: "Answer every question.",
  starterHtml: "",
  starterCss: "",
  starterJs: "",
  environment: "QUIZ",
  kind: "QUIZ",
  questions: [
    { id: "what", kind: "choice", prompt: "What is Node.js?", options: ["A language", "A runtime"] },
    { id: "run-file", kind: "text", prompt: "Which command runs app.js?", placeholder: "node …" },
  ],
  xpReward: 10,
  estimatedMinutes: 5,
  lesson: { number: 62, title: "What Is Node.js?", track: "BACKEND" },
  requirements: [
    { id: "what", label: "What is Node.js?" },
    { id: "run-file", label: "Which command runs app.js?" },
  ],
  state: "AVAILABLE",
  completion: null,
  latestSubmission: null,
  submissions: [],
  prerequisites: [],
};

const code: ChallengeDetail = {
  ...quiz,
  code: "node-first-script",
  title: "Your first script",
  environment: "NODE",
  kind: "CODE",
  questions: [],
  starterJs: "// Print three lines\n",
  requirements: [{ id: "hello", label: "Line 1 is Hello from Node.js!" }],
};

const outcome = (over: Partial<SubmissionOutcome>): SubmissionOutcome => ({
  submissionId: "s1",
  submittedAt: "2026-12-21T10:00:00Z",
  passed: false,
  passedCount: 1,
  totalCount: 2,
  results: [
    { id: "what", label: "What is Node.js?", passed: true },
    { id: "run-file", label: "Which command runs app.js?", passed: false, message: "Type node and the file name: node app.js." },
  ],
  xpAwarded: 0,
  coinsAwarded: 0,
  firstCompletion: false,
  alreadyCompleted: false,
  completion: null,
  totalXp: null,
  ...over,
});

const lessonContent: LessonContent = {
  number: 62,
  track: "BACKEND",
  title: "What Is Node.js?",
  summary: "JavaScript outside the browser.",
  content: {
    objectives: ["Explain what a runtime is."],
    sections: [{ heading: "A runtime", body: "Node.js runs JavaScript.\n- V8\n- libuv", code: 'console.log("hi");' }],
    examples: [{ title: "Hello", body: "Run it.", code: 'console.log("Hello");', output: "Hello" }],
    recap: ["Node.js is not a language."],
  },
};

let host: HTMLDivElement;
let app: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.spyOn(practiceApi, "catalog").mockResolvedValue(catalog);
  vi.spyOn(practiceApi, "materials").mockResolvedValue([
    { code: "backend-month-1-overview", kind: "OVERVIEW", title: "Month 1 overview", intro: "Twelve lessons.", sections: [{ heading: "Lessons", items: ["1. What is Node.js?"] }] },
  ]);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function settle(ms = 15) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}
async function render(node: ReactNode, path: string) {
  await act(async () => app.render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>));
  await settle();
}
async function click(name: string) {
  const target = Array.from(host.querySelectorAll("button")).find((el) => el.textContent?.trim() === name);
  if (!target) throw new Error(`no button "${name}" in: ${host.textContent}`);
  await act(async () => target.click());
  await settle();
}
const routes = (
  <Routes>
    <Route path="/practice/:area" element={<PracticeAreaPage />} />
    <Route path="/practice/backend/:code" element={<PracticeChallengePage />} />
  </Routes>
);

describe("backend addresses", () => {
  it("has its own area and challenge paths", () => {
    expect(areaOfSlug("backend")).toBe("BACKEND");
    expect(areaPath("BACKEND", 64)).toBe("/practice/backend?lesson=64");
    expect(challengePath("node-greet-cli", "BACKEND")).toBe("/practice/backend/node-greet-cli");
    expect(challengePath("html-links", "HTML")).toBe("/practice/frontend/html-links");
  });
});

describe("backend building", () => {
  it("lists the lessons with challenge kinds, links challenges under /practice/backend and shows the course materials", async () => {
    await render(routes, "/practice/backend");
    expect(host.textContent).toContain("Backend building");
    expect(host.textContent).toContain("Quiz");
    expect(host.querySelector('a[href="/practice/backend/node-what-is-node"]')).not.toBeNull();
    // The locked challenge is no link.
    expect(host.querySelector('a[href="/practice/backend/node-first-script"]')).toBeNull();
    expect(host.textContent).toContain("Course materials");
    expect(host.textContent).toContain("Month 1 overview");
  });

  it("loads the lesson's study text only when it is opened", async () => {
    const load = vi.spyOn(practiceApi, "lessonContent").mockResolvedValue(lessonContent);
    await render(routes, "/practice/backend");
    expect(load).not.toHaveBeenCalled();
    await click("Study the lesson");
    expect(load).toHaveBeenCalledWith(62);
    expect(host.textContent).toContain("You will learn");
    expect(host.textContent).toContain("Explain what a runtime is.");
    expect(host.querySelector("pre")?.textContent).toBe('console.log("hi");');
    expect(host.textContent).toContain("Summary");
  });

  it("explains a locked lesson", async () => {
    vi.spyOn(practiceApi, "lessonContent").mockRejectedValue(new ApiRequestError(403, "LESSON_LOCKED", "Complete the previous lesson first"));
    await render(routes, "/practice/backend");
    await click("Study the lesson");
    expect(host.textContent).toContain("This lesson opens when you finish the previous one.");
  });
});

describe("quiz workspace", () => {
  it("sends only the answers and shows each question's verdict and explanation", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(quiz);
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({}));
    await render(routes, "/practice/backend/node-what-is-node");
    expect(host.querySelector("textarea")).toBeNull();
    expect(host.querySelector("iframe")).toBeNull();
    expect(host.textContent).toContain("2 questions have no answer yet");

    await act(async () => (host.querySelector('input[name="what"][value="1"]') as HTMLInputElement).click());
    const field = host.querySelector('input[type="text"]') as HTMLInputElement;
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    await act(async () => {
      setValue.call(field, "node app");
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click("Check");
    expect(submit).toHaveBeenCalledWith("node-what-is-node", { html: "", css: "", answers: { what: "1", "run-file": "node app" } });
    expect(host.textContent).toContain("Type node and the file name: node app.js.");
    expect(host.querySelectorAll('[aria-labelledby="quiz-heading"] [aria-label="Passed"]')).toHaveLength(1);
  });

  it("restores the last answers", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue({
      ...quiz,
      latestSubmission: { id: "s1", passed: false, passedCount: 1, totalCount: 2, createdAt: "2026-12-21T10:00:00Z", html: "", css: "", js: "", answers: { what: "0", "run-file": "node x.js" }, results: [] },
    });
    await render(routes, "/practice/backend/node-what-is-node");
    expect((host.querySelector('input[name="what"][value="0"]') as HTMLInputElement).checked).toBe(true);
    expect((host.querySelector('input[type="text"]') as HTMLInputElement).value).toBe("node x.js");
  });
});

describe("Node.js workspace", () => {
  it("edits index.js, never runs it in the browser, and sends it to the server", async () => {
    vi.spyOn(practiceApi, "challenge").mockResolvedValue(code);
    const submit = vi.spyOn(practiceApi, "submit").mockResolvedValue(outcome({ results: [{ id: "hello", label: "Line 1 is Hello from Node.js!", passed: false, message: "Line 1 is undefined." }] }));
    await render(routes, "/practice/backend/node-first-script");
    const editor = host.querySelector("#node-source") as HTMLTextAreaElement;
    expect(editor.value).toBe("// Print three lines\n");
    expect(host.textContent).toContain("index.js");
    expect(host.querySelector("iframe")).toBeNull();
    expect(Array.from(host.querySelectorAll("button")).some((b) => b.textContent?.trim() === "Run code")).toBe(false);
    expect(host.textContent).toContain("How your code runs");
    await click("Check");
    expect(submit).toHaveBeenCalledWith("node-first-script", { html: "", css: "", js: "// Print three lines\n" });
    expect(host.textContent).toContain("Line 1 is undefined.");
  });
});
