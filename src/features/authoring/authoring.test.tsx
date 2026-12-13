// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AssessmentList, StudentPreview } from "@/pages/AuthoringPage";
import { AuthoringRoute } from "@/app/routes";
import { useSessionStore } from "@/features/session/sessionStore";
import { Editor } from "./Editor";
import { authoring, canAuthor, newPractical, payload, root, toDraft, type Detail } from "./model";

const detail: Detail = {
  id: 22, title: "Cache design", skill: { code: "nodejs", name: "Node.js" }, level: "EXPERT",
  instructions: "Answer carefully", passingScore: 80, timeLimitSeconds: 60, maxAttemptsPerDay: 2,
  status: "DRAFT", version: 2, revision: 4, kind: "MULTIPLE_CHOICE", practical: null, targetRank: null,
  updatedAt: "2026-12-13T10:00:00Z", _count: { questions: 0, attempts: 0 }, questions: [],
};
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
async function render(node: ReactNode) {
  await act(async () => app.render(<MemoryRouter initialEntries={[root + "/22/edit"]}>{node}</MemoryRouter>));
}
function button(name: string) {
  return Array.from(host.querySelectorAll("button")).find((el) => el.textContent === name)!;
}
async function click(name: string) {
  await act(async () => button(name).click());
}
async function fill(selector: string, value: string) {
  const element = host.querySelector(selector)!;
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
}
const editor = <Editor tree={[]} ranks={[]} initial={detail} />;

it("lists the target, version, state and draft actions with pagination", async () => {
  const list = vi.spyOn(authoring, "list").mockResolvedValue({ items: [detail], meta: { total: 11, page: 1, pageSize: 10 } });
  await render(<AssessmentList />);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 15)); });
  expect(host.textContent).toContain("Cache design · v2");
  expect(host.textContent).toContain("Node.js EXPERT");
  expect(host.textContent).toContain("Edit draft");
  await click("Next");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 15)); });
  expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: "2" }));
});

it("combines debounced search and filters on the first page", async () => {
  const list = vi.spyOn(authoring, "list").mockResolvedValue({ items: [], meta: { total: 0, page: 1, pageSize: 10 } });
  await render(<AssessmentList />);
  await fill("input[type=search]", "cache");
  await fill("select[aria-label=Status]", "DRAFT");
  await fill("select[aria-label=Level]", "EXPERT");
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 300)); });
  expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ search: "cache", status: "DRAFT", level: "EXPERT", page: "1" }));
  expect(host.textContent).toContain("No assessments match");
});

it("adds questions and options, configures a key and saves ordered edits", async () => {
  const save = vi.spyOn(authoring, "save").mockResolvedValue(detail);
  await render(editor);
  await click("Add question");
  await fill("section[aria-label] textarea", "Choose a cache.");
  await click("Add option");
  await fill("input[aria-label='Option c']", "LRU");
  await act(async () => host.querySelector<HTMLInputElement>("input[aria-label='Correct c']")!.click());
  await click("Add question");
  await click("Move down");
  await click("Save draft");
  expect(save.mock.calls[0]![0].questions[1]).toMatchObject({ prompt: "Choose a cache.", correctOptionIds: ["c"] });
  expect(save.mock.calls[0]![0].questions[1]!.options[2]?.text).toBe("LRU");
});

it("shows server validation errors and blocks publication", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.spyOn(authoring, "validate").mockResolvedValue({ valid: false, errors: ["Missing question"] });
  const action = vi.spyOn(authoring, "action");
  await render(editor);
  await click("Publish");
  expect(host.querySelector("[role=alert]")?.textContent).toContain("Missing question");
  expect(action).not.toHaveBeenCalled();
});

it("publishes the revision returned by saving the current edits", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.spyOn(authoring, "save").mockResolvedValue({ ...detail, revision: 5 });
  vi.spyOn(authoring, "validate").mockResolvedValue({ valid: true, errors: [] });
  const action = vi.spyOn(authoring, "action").mockResolvedValue({ ...detail, status: "PUBLISHED" });
  await render(editor);
  await fill("input[maxlength='120']", "New title");
  await click("Publish");
  expect(action).toHaveBeenCalledWith(expect.objectContaining({ revision: 5 }), "publish");
});

it("shows learner examples and the hidden count without private test data", async () => {
  await render(<StudentPreview data={{ ...detail, questions: [], practical: {
    language: "javascript", functionName: "double", starterCode: "function double(n) {}", maxSourceLength: 200,
    examples: [{ input: [2], expected: 4 }], hiddenTestCount: 3,
  } }} />);
  expect(host.textContent).toContain("double(2) → 4");
  expect(host.textContent).toContain("3 hidden tests");
  expect(host.querySelector("button")).toBeNull();
});

it("parses JSON cases and rejects invalid argument shapes", () => {
  const practical = newPractical();
  const draft = { ...toDraft(detail), kind: "PRACTICAL_CODE" as const, practical };
  practical.tests[0]!.input = "42";
  expect(() => payload(draft)).toThrow(/Case 1/);
  practical.tests[0]!.input = "[42]";
  expect(payload(draft).practical?.tests[0]?.input).toEqual([42]);
});

it("redirects non-author sessions and limits authoring to both administrator roles", async () => {
  expect(["STUDENT", "MENTOR", "COMPANY_OWNER", "ADMIN", "SUPER_ADMIN"].filter(canAuthor)).toEqual(["ADMIN", "SUPER_ADMIN"]);
  useSessionStore.setState({ status: "authenticated", user: null });
  await render(<Routes><Route path="/admin/*" element={<AuthoringRoute />} /><Route path="/skills" element={<p>Skills only</p>} /></Routes>);
  expect(host.textContent).toBe("Skills only");
});
