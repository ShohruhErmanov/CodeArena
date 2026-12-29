// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCareerStore } from "@/features/career/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { api, ApiRequestError } from "@/lib/api/client";
import TicketPage from "@/pages/TicketPage";
import WorkPage from "@/pages/WorkPage";
import type { Board, BoardTicket, Submission, Ticket, TicketState, WorkJob } from "./api";
import { pipeline } from "./pipeline";

vi.mock("@/features/practice/editor/PracticeEditor", () => ({
  PracticeEditor: ({ files, onChange, onReset }: { files: { file: string; value: string }[]; onChange: (file: string, value: string) => void; onReset: () => void }) => <><textarea aria-label="editor" value={files[0]!.value} onChange={(e) => onChange(files[0]!.file, e.target.value)} /><button onClick={onReset}>reset</button></>,
}));

const people = { mentor: { name: "Max", title: "Developer" }, reviewer: { name: "Rita", title: "Senior developer" }, qa: { name: "Quin", title: "Tester" } };
const company = { code: "firm", name: "Firmacha", buildingId: "company-hq" };
const row = (code: string, state: TicketState | null = null, waitsFor: string[] = []): BoardTicket => ({ code, title: `Ticket ${code}`, difficulty: 2, level: "JUNIOR_PLUS", xp: 30, skills: ["javascript"], state, begun: false, waitsFor: waitsFor.map((w) => ({ code: w, title: `Ticket ${w}` })) });
const board = (over: Partial<WorkJob> = {}): Board => ({
  job: { company, title: "Junior developer", kind: "JOB", state: "PROBATION", onboarded: true, project: { name: "The shop", about: "What customers see." }, people, probation: { completed: 1, needed: 6 }, sprint: null, next: { number: 1, size: 2, suggested: ["a", "b"] }, pool: [row("a"), row("b", null, ["a"]), row("c"), row("d", "COMPLETED")], past: [], ...over },
});
const check = (label: string, passed: boolean, text: string | null = null) => ({ kind: "check" as const, file: "shop/a.js", label, passed, text });
const submission = (over: Partial<Submission> = {}): Submission => ({ number: 1, title: "Show the date", description: "It was missing.", at: "2026-12-29T10:00:00Z", durationMs: 1840, review: { passed: true, remarks: [check("Shows it", true)] }, qa: { passed: true, remarks: [check("Midnight", true)] }, ...over });
const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  code: "firm-a", title: "The date", difficulty: 1, level: "JUNIOR", xp: 20, skills: ["javascript"], why: "Sellers cannot find it.", criteria: [{ file: "shop/a.js", criteria: [{ id: "shows", label: "Shows it" }] }], company, project: "The shop", people, state: "IN_PROGRESS", inSprint: true, branch: "work/a", needs: [], hints: { given: [], left: 3 },
  files: [{ file: "shop/a.js", environment: "JS", about: "One function.", page: "", css: "", starter: "const a = 1;" }], latest: null, submissions: [], completedAt: null, ...over,
});

let host: HTMLDivElement;
let root: Root;
let answer: unknown;
const show = (path: string) => act(async () => root.render(<RouterProvider key={Math.random()} router={createMemoryRouter([{ path: "/work", element: <WorkPage /> }, { path: "/work/tickets/:code", element: <TicketPage /> }, { path: "*", element: <p>elsewhere</p> }], { initialEntries: [path] })} />));
const text = () => host.textContent!;
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent!.trim().startsWith(label))!;
const click = (label: string) => act(async () => button(label).click());
const boxes = () => [...host.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
const write = (selector: string, value: string) => act(async () => {
  const field = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value")!.set!.call(field, value);
  field.dispatchEvent(new Event("input", { bubbles: true }));
});

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  useCareerStore.setState({ load: vi.fn(async () => undefined) });
  useSessionStore.setState({ user: { id: "u1", email: "a@example.com", role: "STUDENT", createdAt: "2026-12-20T10:00:00Z", profile: null } });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  vi.spyOn(api, "get").mockImplementation((async () => answer) as typeof api.get);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.restoreAllMocks();
});

describe("the board", () => {
  it("says what has to come first", async () => {
    answer = { job: null };
    await show("/work");
    expect(text()).toContain("You have no job at the moment");
    answer = board({ onboarded: false });
    await show("/work");
    expect(text()).toContain("Finish your first working day first");
    expect(host.querySelector("a[href='/career/job']")).not.toBeNull();
  });

  it("plans a sprint from the suggestion or one's own choice, never without what a ticket waits for", async () => {
    answer = board();
    await show("/work");
    for (const said of ["Plan sprint 1", "Choose 2 tickets. Max", "1 of 6 tickets", "Learning simulation", "every completed ticket brings its share"]) expect(text()).toContain(said);
    expect(text()).not.toContain("Ticket d");
    expect(text()).not.toContain("Your code from last time is kept.");
    expect(boxes().map((b) => [b.checked, b.disabled])).toEqual([[true, false], [true, false], [false, true]]);
    await act(async () => boxes()[0]!.click());
    expect(button("Start the sprint").disabled).toBe(true);
    await act(async () => boxes()[2]!.click());
    expect(text()).toContain("“Ticket b” also needs “Ticket a”.");
    expect(button("Start the sprint").disabled).toBe(true);
    await act(async () => boxes()[1]!.click());
    await act(async () => boxes()[0]!.click());
    const post = vi.spyOn(api, "post").mockResolvedValue(board({ sprint: { number: 1, startedAt: "2026-12-29T10:00:00Z", tickets: [row("a", "ASSIGNED"), row("c", "ASSIGNED")] } }));
    await click("Start the sprint");
    expect(post).toHaveBeenCalledWith("/work/sprints", { tickets: ["c", "a"] });
    expect(text()).toContain("Sprint 1");
  });

  it("shows where each ticket stands, and closes early only after a question", async () => {
    answer = board({ sprint: { number: 2, startedAt: "2026-12-29T10:00:00Z", tickets: [row("a", "QA_FAILED"), row("b", "ASSIGNED", ["a"]), row("c", "COMPLETED")] } });
    await show("/work");
    const column = (name: string) => host.querySelector(`section[aria-label='${name}']`)!.textContent;
    expect(column("In progress")).toContain("QA found something");
    expect(column("To do")).toContain("Waits for: Ticket a");
    expect(column("Done")).toContain("Ticket c");
    const post = vi.spyOn(api, "post").mockResolvedValue(board({ past: [{ number: 2, startedAt: "2026-12-29T10:00:00Z", closedAt: "2026-12-29T12:00:00Z", planned: 3, completed: 1, payslip: { amount: 4033, payableAt: "2026-12-30T08:00:00Z", paidAt: null } }] }));
    await click("Close the sprint early");
    expect(text()).toContain("2 unfinished tickets go back");
    expect(post).not.toHaveBeenCalled();
    await click("Yes, close it");
    expect(post).toHaveBeenCalledWith("/work/sprints/close");
    expect(text()).toContain("1 of 3 tickets done");
    expect(text()).toContain("4,033");
    expect(text()).toContain("Will be paid Dec 30, 2026");
    answer = board({ sprint: { number: 2, startedAt: "2026-12-29T10:00:00Z", tickets: [row("a", "APPROVED")] } });
    await show("/work");
    expect(button("Close the sprint early")).toBeUndefined();
    answer = board({ pool: [row("a", "BACKLOG"), { ...row("c", "BACKLOG"), begun: true }] });
    await show("/work");
    expect(text().split("Your code from last time is kept.")).toHaveLength(2);
    answer = board({ next: { number: 9, size: 0, suggested: [] }, state: "ACTIVE", probation: { completed: 8, needed: 6 } });
    await show("/work");
    expect(text()).toContain("Every ticket is done");
    expect(text()).toContain("Probation is over. 8 tickets");
  });
});

describe("a ticket", () => {
  it("begins only in the sprint and when nothing is missing", async () => {
    answer = ticket({ state: null, inSprint: false, files: [] });
    await show("/work/tickets/firm-a");
    expect(text()).toContain("not in your sprint");
    answer = ticket({ state: "ASSIGNED", files: [], needs: [{ code: "firm-z", title: "The clock", done: false }] });
    await show("/work/tickets/firm-a");
    expect(text()).toContain("begins when “The clock” is done");
    answer = ticket({ state: "ASSIGNED", files: [] });
    await show("/work/tickets/firm-a");
    const post = vi.spyOn(api, "post").mockResolvedValue(ticket());
    await click("Begin the ticket");
    expect(post).toHaveBeenCalledWith("/work/tickets/firm-a/start");
    expect(host.querySelector("textarea[aria-label=editor]")).not.toBeNull();
  });

  it("sends code with a title, shows the comments of the reviewer, and keeps the draft", async () => {
    answer = ticket();
    await show("/work/tickets/firm-a");
    expect(button("Send for review").disabled).toBe(true);
    await write("[aria-label=editor]", "const a = 2;");
    await write("#pull-title", "Show the date");
    // A reload loses nothing, and another account on this computer sees nothing of it.
    await show("/work/tickets/firm-a");
    expect(host.querySelector<HTMLTextAreaElement>("[aria-label=editor]")!.value).toBe("const a = 2;");
    useSessionStore.setState((s) => ({ user: { ...s.user!, id: "u2" } }));
    await show("/work/tickets/firm-a");
    expect(host.querySelector<HTMLTextAreaElement>("[aria-label=editor]")!.value).toBe("const a = 1;");
    useSessionStore.setState((s) => ({ user: { ...s.user!, id: "u1" } }));
    await show("/work/tickets/firm-a");
    let done!: (t: Ticket) => void;
    const post = vi.spyOn(api, "post").mockReturnValue(new Promise((ok) => { done = ok as typeof done; }));
    await click("Send for review");
    expect(post).toHaveBeenCalledWith("/work/tickets/firm-a/pull-requests", { title: "Show the date", description: "", files: ["const a = 2;"] });
    expect(text()).toContain("Checking…");
    expect(button("Send for review").disabled).toBe(true);
    await act(async () => done(ticket({ state: "CHANGES_REQUESTED", submissions: [submission({ qa: null, review: { passed: false, remarks: [check("Shows it", false, "I see no date."), { kind: "note", file: "shop/a.js", line: 1, text: "Better const." }] } })] })));
    for (const said of ["Rita", "Asks for changes", "I see no date.", "shop/a.js, line 1:", "Better const.", "The checks ran for 1.8 s."]) expect(text()).toContain(said);
    expect(text()).not.toContain("Quin, Tester");
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Answer to your pull request");
    expect(button("Send again")).toBeDefined();
  });

  it("asks the mentor, and reads the truth again after a conflict", async () => {
    answer = ticket();
    await show("/work/tickets/firm-a");
    const post = vi.spyOn(api, "post").mockResolvedValue(ticket({ hints: { given: ["What does it return?"], left: 2 } }));
    await click("Ask for a hint");
    expect(post).toHaveBeenCalledWith("/work/tickets/firm-a/hint");
    expect(text()).toContain("What does it return?");
    expect(text()).toContain("2 hints left");
    post.mockRejectedValue(new ApiRequestError(409, "TICKET_STATE", "Not possible now"));
    answer = ticket({ state: "APPROVED", submissions: [submission()] });
    await click("Ask for a hint");
    expect(host.querySelector("[role=alert]")!.textContent).toBe("Not possible now");
    expect(button("Merge")).toBeDefined();
  });

  it("is merged when both are content, and drops the draft", async () => {
    localStorage.setItem("codearena.application.work.u1.firm-a", "{}");
    answer = ticket({ state: "APPROVED", submissions: [submission({ number: 2 }), submission({ qa: { passed: false, remarks: [check("Midnight", false, "At midnight it is wrong.")] } })] });
    await show("/work/tickets/firm-a");
    expect(host.querySelector("[aria-label=editor]")).toBeNull();
    expect(text()).toContain("Rita and Quin are content.");
    expect(text()).toContain("At midnight it is wrong.");
    const post = vi.spyOn(api, "post").mockResolvedValue(ticket({ state: "COMPLETED", submissions: [submission()], latest: [{ file: "shop/a.js", code: "const a = 3;" }] }));
    await click("Merge");
    expect(post).toHaveBeenCalledWith("/work/tickets/firm-a/merge");
    expect(text()).toContain("The ticket is done.");
    expect(text()).toContain("const a = 3;");
    expect(localStorage).toHaveLength(0);
  });

  it("keeps the files of a ticket apart", async () => {
    const [file] = ticket().files;
    answer = ticket({ files: [{ ...file!, file: "api/a.js", environment: "EXPRESS", starter: "server" }, { ...file!, starter: "page" }] });
    await show("/work/tickets/firm-a");
    expect(text()).toContain("Server code runs only when you send it");
    await click("shop/a.js");
    expect(text()).not.toContain("Server code runs only when you send it");
    await write("[aria-label=editor]", "page 2");
    await click("api/a.js");
    expect(host.querySelector<HTMLTextAreaElement>("[aria-label=editor]")!.value).toBe("server");
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await click("shop/a.js");
    await click("reset");
    expect(host.querySelector<HTMLTextAreaElement>("[aria-label=editor]")!.value).toBe("page");
  });
});

describe("the pipeline", () => {
  const states = (s: Submission | undefined, state: TicketState) => pipeline(s, state).map((p) => p.state).join(" ");
  it("shows only what the server recorded", () => {
    expect(states(undefined, "IN_PROGRESS")).toBe("waiting waiting waiting waiting waiting");
    expect(states(submission({ qa: null, review: { passed: false, remarks: [{ kind: "error", file: "a", text: "x" }, check("Shows it", false)] } }), "CHANGES_REQUESTED")).toBe("failed waiting failed waiting waiting");
    expect(states(submission({ qa: null, review: { passed: false, remarks: [check("Shows it", false)] } }), "CHANGES_REQUESTED")).toBe("passed failed failed waiting waiting");
    expect(states(submission({ qa: { passed: false, remarks: [check("Midnight", false)] } }), "QA_FAILED")).toBe("passed passed passed failed waiting");
    expect(states(submission(), "APPROVED")).toBe("passed passed passed passed now");
    expect(states(submission(), "COMPLETED")).toBe("passed passed passed passed passed");
  });
});
