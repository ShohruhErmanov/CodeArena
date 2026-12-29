// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCareerStore } from "@/features/career/store";
import { api, ApiRequestError } from "@/lib/api/client";
import ApplicationPage from "@/pages/ApplicationPage";
import ApplicationsPage from "@/pages/ApplicationsPage";
import ResumePage from "@/pages/ResumePage";
import type { Application, CareerFacts, Current, CurrentTask, Resume, Stage } from "./api";

vi.mock("@/features/practice/editor/PracticeEditor", () => ({
  PracticeEditor: ({ files, onChange }: { files: { file: string; value: string }[]; onChange: (file: string, value: string) => void }) => <textarea aria-label="editor" value={files[0]!.value} onChange={(e) => onChange(files[0]!.file, e.target.value)} />,
}));

const facts: CareerFacts = {
  name: "Somebody", headline: null, skills: [{ code: "javascript", name: "JavaScript", level: "BEGINNER", verifiedAt: "2026-12-01T00:00:00Z" }],
  certificates: [{ title: "JavaScript: Beginner assessment", score: 90, passedAt: "2026-12-01T00:00:00Z" }], practice: [{ track: "HTML", completed: 6 }], projects: [],
};
const content = { objective: "I want to build things with a team.", skills: ["javascript"], education: [], experience: [], languages: [{ name: "Uzbek", level: "NATIVE" as const }], githubUrl: null, portfolioUrl: null };
const resume: Resume = { content: null, version: 0, updatedAt: null, facts, missing: ["OBJECTIVE", "LANGUAGE"], skillOptions: [{ code: "javascript", name: "JavaScript" }, { code: "nodejs", name: "Node.js" }] };
const stage = (position: number, kind: Stage["kind"], over: Partial<Stage> = {}): Stage => ({ position, kind, state: "WAITING", score: null, startedAt: null, completedAt: null, part: "screening", isTask: kind === "ASSESSMENT", person: { name: "Nora", title: "Recruiter" }, ...over });
const application = (over: Partial<Application> = {}): Application => ({
  fictional: true, id: "a1", state: "SUBMITTED", attempt: 1, createdAt: "2026-12-27T10:00:00Z", submittedAt: "2026-12-27T10:00:00Z", decidedAt: null,
  vacancy: { code: "front", title: "Junior developer", role: "FRONTEND", kind: "JOB", pay: { min: 9000, max: 11_000, ticketBonus: 700 } }, company: { code: "firm", name: "Firmacha", buildingId: "company-hq" },
  progress: { done: 0, of: 2 }, letter: "", aiRule: "Explain it.", standing: null, resume: { version: 1, content, facts }, stages: [stage(0, "SCREENING"), stage(1, "ASSESSMENT")],
  current: null, canStart: true, canWithdraw: true, outcome: null, canApplyAt: null, ...over,
});
const running = (current: Current, state: Application["state"] = "UNDER_REVIEW", at = 0) => application({ state, current, canStart: false, stages: [stage(0, "SCREENING", { state: at === 0 ? "IN_PROGRESS" : "COMPLETED" }), stage(1, "ASSESSMENT", { state: at === 1 ? "IN_PROGRESS" : "WAITING" })] });
const eligibility = (eligible: boolean) => ({ eligible, needed: 1, covered: eligible ? 1 : 0, skills: [], level: { asked: "JUNIOR" as const, reached: "JUNIOR" as const, met: true } });
const task = (over: Partial<CurrentTask> = {}): CurrentTask => ({
  type: "task", title: "A basket", intro: "Intro.", part: 0, parts: ["Sums"], submissions: [], left: 3, hint: null, hintCost: null,
  current: { title: "Sums", instructions: "Do this:\n- first", environment: "JS", page: "", css: "", starter: "function total() {}", requirements: [{ id: "a", label: "Adds up" }, { id: "b", label: "Empty is zero" }] }, ...over,
});

let host: HTMLDivElement;
let root: Root;
let answer: unknown;
const load = vi.fn(async () => undefined);
const show = (path: string) => act(async () => root.render(<RouterProvider router={createMemoryRouter([
  { path: "/career/cv", element: <ResumePage /> }, { path: "/career/applications", element: <ApplicationsPage /> }, { path: "/career/applications/:id", element: <ApplicationPage /> }, { path: "*", element: null },
], { initialEntries: [path] })} />));
const page = () => show("/career/applications/a1");
const text = () => host.textContent!;
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent!).trim().startsWith(label))!;
const click = (label: string) => act(async () => button(label).click());
const type = (selector: string, value: string) => act(async () => {
  const field = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")!.set!.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
});

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  load.mockClear();
  useCareerStore.setState({ load });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  vi.spyOn(api, "get").mockImplementation((async () => answer) as typeof api.get);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe("the CV", () => {
  it("shows what is missing and the records, and saves only what the player wrote", async () => {
    answer = resume;
    await show("/career/cv");
    expect(text()).toContain("at least one full sentence");
    expect(text()).toContain("6 tasks solved");
    expect(button("Save CV").disabled).toBe(true);
    await type("#objective", content.objective);
    await click("JavaScript");
    await act(async () => [...host.querySelectorAll("button")].filter((b) => b.textContent!.trim() === "Add").at(-1)!.click());
    await type("#language-0-name", "Uzbek");
    expect(text()).toContain("not saved");
    const put = vi.spyOn(api, "put").mockResolvedValue({ ...resume, content, version: 1, missing: [] });
    await click("Save CV");
    expect(put).toHaveBeenCalledWith("/resume", { ...content, languages: [{ name: "Uzbek", level: "B1" }] });
    expect(text()).toContain("Your CV is complete.");
    expect(load).toHaveBeenCalledOnce();
  });
  it("keeps what was written when the server refuses", async () => {
    answer = resume;
    await show("/career/cv");
    await type("#objective", "Something");
    vi.spyOn(api, "put").mockRejectedValue(new ApiRequestError(400, "VALIDATION_FAILED", "No", ["objective is wrong"]));
    await click("Save CV");
    expect(host.querySelector("[role=alert]")!.textContent).toBe("objective is wrong");
    expect(host.querySelector<HTMLTextAreaElement>("#objective")!.value).toBe("Something");
    expect(button("Save CV").disabled).toBe(false);
  });
});

describe("the list", () => {
  it("shows where each application stands, or how to begin", async () => {
    answer = { applications: [] };
    await show("/career/applications");
    expect(text()).toContain("You have not applied anywhere yet.");
    answer = { applications: [application()] };
    await act(async () => root.render(null));
    await show("/career/applications");
    expect(host.querySelector("a[href='/career/applications/a1']")!.textContent).toContain("0 of 2 steps done");
    expect(text()).toContain("Learning simulation");
  });
});

describe("an application", () => {
  it("cannot be sent before the CV and the evidence are there, and sends a changed letter first", async () => {
    const draft = (ready: boolean) => application({ state: "DRAFT", submittedAt: null, resume: null, canStart: false, standing: { missing: ready ? [] : ["SKILL"], eligibility: eligibility(ready), open: true } });
    answer = draft(false);
    await page();
    expect(button("Send application").disabled).toBe(true);
    expect(text()).toContain("At least one skill");
    answer = draft(true);
    await act(async () => root.render(null));
    await page();
    await type("#letter", "Hello");
    const put = vi.spyOn(api, "put").mockResolvedValue(draft(true));
    const post = vi.spyOn(api, "post").mockResolvedValue(application());
    await click("Send application");
    expect(put).toHaveBeenCalledWith("/applications/a1/letter", { letter: "Hello" });
    expect(post).toHaveBeenCalledWith("/applications/a1/submit");
    expect(text()).toContain("Nora has read your CV");
  });

  it("talks one question at a time, keeps the answers over a reload, and sends them together", async () => {
    answer = running({ type: "questions", questions: [
      { code: "q1", text: "What now?", type: "say", options: ["This", "That"] },
      { code: "q2", text: "In which order?", type: "order", options: ["one", "two", "three"] },
      { code: "q3", text: "Where is the mistake?", type: "line", lines: ["a();", "b();"] },
    ] });
    await page();
    expect(button("Next").disabled).toBe(true);
    await act(async () => host.querySelectorAll<HTMLInputElement>("input")[1]!.click());
    await click("Next");
    await click("Move down: one");
    await act(async () => root.render(null));
    await page();
    expect(text()).toContain("Where is the mistake?");
    const post = vi.spyOn(api, "post").mockResolvedValue(application({ state: "ASSESSMENT_REQUIRED", stages: [stage(0, "SCREENING", { state: "COMPLETED", score: 80 }), stage(1, "ASSESSMENT")] }));
    await act(async () => host.querySelectorAll<HTMLInputElement>("input")[0]!.click());
    await click("Finish the talk");
    expect(post).toHaveBeenCalledWith("/applications/a1/stage/answers", { answers: [{ code: "q1", value: 1 }, { code: "q2", value: [1, 0, 2] }, { code: "q3", value: 0 }] });
    expect(localStorage).toHaveLength(0);
    expect(text()).toContain("Open the task");
  });

  it("hands in code, shows what is met and what stopped it, and closes the part only after an attempt", async () => {
    answer = running(task(), "ASSESSMENT_IN_PROGRESS", 1);
    await page();
    expect(button("Finish the task")).toBeUndefined();
    await type("textarea", "function total() { return 1; }");
    const tried = running(task({ left: 2, submissions: [{ at: "", code: "x", passed: ["a"], score: 50 }] }), "ASSESSMENT_IN_PROGRESS", 1);
    const post = vi.spyOn(api, "post").mockResolvedValue({ ...tried, codeError: "x is not defined" });
    await click("Hand in and check");
    expect(post).toHaveBeenCalledWith("/applications/a1/stage/submissions", { part: 0, code: "function total() { return 1; }" });
    expect(text()).toContain("Not met: Empty is zero");
    expect(text()).toContain("x is not defined");
    expect(text()).toContain("2 attempts left. Best so far: 50 of 100");
    post.mockResolvedValue(application({ state: "INTERVIEW_SCHEDULED" }));
    await click("Finish the task");
    expect(post).toHaveBeenLastCalledWith("/applications/a1/stage/next", { part: 0 });
  });

  it("tells the price of a hint before it is asked for", async () => {
    answer = running(task({ hintCost: 5 }), "INTERVIEW_SCHEDULED", 1);
    await page();
    expect(text()).toContain("costs 5 points");
    const post = vi.spyOn(api, "post").mockResolvedValue(running(task({ hintCost: 5, hint: "Look at the empty list." }), "INTERVIEW_SCHEDULED", 1));
    await click("Ask for a hint");
    expect(post).toHaveBeenCalledWith("/applications/a1/stage/hint", { part: 0 });
    expect(text()).toContain("Look at the empty list.");
  });

  it("explains a refusal with ways to learn, and what an offer is for", async () => {
    const outcome = { result: "REJECTED" as const, total: 40, parts: [{ part: "screening" as const, score: 40, weight: 100 }], weak: ["screening" as const], weakSkills: [{ code: "javascript", tracks: ["JAVASCRIPT" as const] }], internship: null };
    answer = application({ state: "REJECTED", canStart: false, canWithdraw: false, outcome, canApplyAt: "2026-12-28T10:00:00Z" });
    await page();
    expect(host.querySelector("a[href='/practice/javascript']")).not.toBeNull();
    expect(text()).toContain("You can apply for this vacancy again from");
    expect(button("Apply again")).toBeUndefined();
    answer = application({ state: "OFFER_PENDING", canStart: false, outcome: { ...outcome, result: "INTERNSHIP", total: 60, weak: [], weakSkills: [], internship: { code: "intern", title: "Frontend intern" } } });
    await act(async () => root.render(null));
    vi.mocked(api.get).mockImplementation((async (path: string) => (path.endsWith("/offer") ? new Promise(() => undefined) : answer)) as typeof api.get);
    await page();
    expect(text()).toContain("Frontend intern");
    expect(api.get).toHaveBeenCalledWith("/applications/a1/offer");
  });

  it("is withdrawn only after a question, and reads the truth again after a conflict", async () => {
    answer = application();
    await page();
    const post = vi.spyOn(api, "post").mockRejectedValue(new ApiRequestError(409, "APPLICATION_WRONG_STATE", "Not possible now"));
    await click("Withdraw application");
    expect(post).not.toHaveBeenCalled();
    answer = application({ state: "WITHDRAWN", canStart: false, canWithdraw: false });
    await click("Yes, withdraw");
    expect(host.querySelector("[role=alert]")!.textContent).toBe("Not possible now");
    expect(text()).toContain("You withdrew this application.");
  });
});
