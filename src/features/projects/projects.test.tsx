// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MentorProjectReviewsRoute, ProjectsRoute } from "@/app/routes";
import { useSessionStore } from "@/features/session/sessionStore";
import { ApiRequestError } from "@/lib/api/client";
import MentorProjectReviewsPage, { ReviewForm } from "@/pages/MentorProjectReviewsPage";
import PortfolioPage from "@/pages/PortfolioPage";
import { ProjectActions } from "@/pages/ProjectDetailPage";
import { ProjectForm } from "@/pages/ProjectFormPage";
import ProjectsPage from "@/pages/ProjectsPage";
import { projectsApi, type Project, type ProjectSummary, type ReviewDetail } from "./api";
import { SafeLink } from "./components";
import { changedInput, coverPlan, EMPTY_FORM, formProblems, isHttpsLink, linkProblem, reviewProblems, toForm, toInput } from "./model";

const project: Project = {
  id: "6f1f2b0e-4a52-4f61-9a43-1c1e2a7b9d10",
  title: "Practice Tracker",
  shortDescription: "Logs coding practice sessions.",
  description: "A web app that records practice sessions and weekly streaks.",
  category: "WEB_APP",
  status: "PUBLISHED",
  visibility: "PRIVATE",
  repositoryUrl: "https://github.com/example/tracker",
  demoUrl: null,
  revision: 3,
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-02T10:00:00Z",
  publishedAt: "2026-12-01T11:00:00Z",
  archivedAt: null,
  technologies: [{ code: "react", name: "React" }],
  skills: [{ code: "javascript", name: "JavaScript" }],
  verification: { state: "NOT_SUBMITTED", verifiedAt: null, canSubmit: true, submitBlockedReason: null },
  latestSubmission: null,
  submissionCount: 0,
};

const summary: ProjectSummary = { total: 5, drafts: 2, published: 3, archived: 0, pendingReview: 1, verified: 1, recentActivity: [] };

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

async function render(node: ReactNode, path = "/") {
  await act(async () => app.render(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>));
  await settle();
}
async function settle(ms = 15) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}
const button = (name: string) => Array.from(host.querySelectorAll("button")).find((el) => el.textContent?.trim() === name);
async function click(name: string) {
  const target = button(name);
  if (!target) throw new Error(`no button "${name}" in: ${host.textContent}`);
  await act(async () => target.click());
  await settle();
}
async function fill(selector: string, value: string) {
  const element = host.querySelector(selector)! as HTMLInputElement;
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value")!.set!;
  await act(async () => {
    setter.call(element, value);
    element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
  });
}
const signIn = (role = "STUDENT") =>
  useSessionStore.setState({
    status: "authenticated",
    user: { id: "u1", email: "dev@example.test", role, createdAt: "", profile: { id: "p1", displayName: "Dev One", avatar: { outfit: "midnight", skinTone: "tone2" }, rank: { code: "INTERN", level: 1, title: "Intern" } } },
  } as never);

describe("project model", () => {
  it("accepts only https links and explains why others fail", () => {
    expect(linkProblem("")).toBeNull();
    expect(linkProblem("https://github.com/a/b")).toBeNull();
    expect(linkProblem("javascript:alert(1)")).toMatch(/https/);
    expect(linkProblem("http://example.com")).toMatch(/https/);
    expect(linkProblem("https://me:pw@example.com")).toMatch(/password/);
    expect(linkProblem("github.com/a")).toMatch(/full link/);
    expect(isHttpsLink("JAVASCRIPT:alert(1)")).toBe(false);
    expect(isHttpsLink("https://ok.example")).toBe(true);
  });

  it("checks lengths and tag counts before sending", () => {
    const problems = formProblems(EMPTY_FORM);
    expect(Object.keys(problems).sort()).toEqual(["description", "shortDescription", "skills", "technologies", "title"]);
    expect(formProblems(toForm(project))).toEqual({});
  });

  it("sends only changed fields on edit, and null for cleared links", () => {
    const values = { ...toForm(project), title: "Practice Tracker 2", repositoryUrl: "  " };
    expect(changedInput(project, values)).toEqual({ title: "Practice Tracker 2", repositoryUrl: null });
    expect(changedInput(project, toForm(project))).toEqual({});
    expect(toInput({ ...EMPTY_FORM, category: "" }).category).toBeNull();
  });

  it("mirrors the mentor review rules", () => {
    const all = ["COMPLETENESS", "CODE_ORGANIZATION"] as const;
    expect(reviewProblems({ decision: null, feedback: "", ratings: {}, notes: {} }, [...all])).toHaveLength(2);
    expect(reviewProblems({ decision: "APPROVED", feedback: "", ratings: { COMPLETENESS: "MEETS", CODE_ORGANIZATION: "DOES_NOT_MEET" }, notes: {} }, [...all])).toEqual([
      "A verified project cannot have a criterion rated Does not meet.",
    ]);
    expect(reviewProblems({ decision: "CHANGES_REQUESTED", feedback: "short", ratings: { COMPLETENESS: "MEETS", CODE_ORGANIZATION: "MEETS" }, notes: {} }, [...all])).toHaveLength(1);
    expect(reviewProblems({ decision: "APPROVED", feedback: "", ratings: { COMPLETENESS: "MEETS", CODE_ORGANIZATION: "NOT_ASSESSED" }, notes: {} }, [...all])).toEqual([]);
  });

  it("draws the same cover for the same project", () => {
    expect(coverPlan(project.id)).toEqual(coverPlan(project.id));
    expect(coverPlan(project.id)).not.toEqual(coverPlan("another"));
  });
});

describe("safe rendering", () => {
  it("never turns a non-https value into a link", async () => {
    await render(
      <>
        <SafeLink href="javascript:alert(1)" label="Repository" />
        <SafeLink href="https://github.com/a/b" label="Demo" />
      </>,
    );
    const links = Array.from(host.querySelectorAll("a"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["https://github.com/a/b"]);
    expect(links[0]!.rel).toContain("noopener");
    expect(host.textContent).toContain("Repository: link unavailable");
  });
});

describe("projects dashboard", () => {
  it("shows real counts, cards and filters by status", async () => {
    vi.spyOn(projectsApi, "summary").mockResolvedValue(summary);
    const list = vi.spyOn(projectsApi, "list").mockResolvedValue({ items: [project], meta: { page: 1, pageSize: 12, total: 1 } });
    await render(<ProjectsPage />);
    expect(host.textContent).toContain("Waiting for review1");
    expect(host.textContent).toContain("Practice Tracker");
    await click("Drafts");
    expect(list).toHaveBeenLastCalledWith({ status: "DRAFT", search: "", page: 1 });
  });

  it("invites a new developer to add a first project", async () => {
    vi.spyOn(projectsApi, "summary").mockResolvedValue({ ...summary, total: 0, drafts: 0, published: 0, pendingReview: 0, verified: 0 });
    vi.spyOn(projectsApi, "list").mockResolvedValue({ items: [], meta: { page: 1, pageSize: 12, total: 0 } });
    await render(<ProjectsPage />);
    expect(host.textContent).toContain("Add your first project");
  });

  it("shows the error and retries", async () => {
    vi.spyOn(projectsApi, "summary").mockResolvedValue(summary);
    const list = vi.spyOn(projectsApi, "list").mockRejectedValueOnce(new ApiRequestError(0, "NETWORK_ERROR", "Can't reach the CodeArena server.")).mockResolvedValue({ items: [project], meta: { page: 1, pageSize: 12, total: 1 } });
    await render(<ProjectsPage />);
    expect(host.querySelector("[role=alert]")!.textContent).toContain("Can't reach");
    await click("Try again");
    expect(list).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain("Practice Tracker");
  });

  it("is for signed-in developers only", async () => {
    useSessionStore.setState({ status: "anonymous", user: null } as never);
    await render(
      <Routes>
        <Route path="/projects" element={<ProjectsRoute />} />
        <Route path="/signin" element={<p>sign in page</p>} />
      </Routes>,
      "/projects",
    );
    expect(host.textContent).toBe("sign in page");
  });
});

describe("project form", () => {
  const techs = [{ code: "react", name: "React" }, { code: "nodejs", name: "Node.js" }];
  const tree = [{ code: "frontend", name: "Frontend", description: "", skills: [{ code: "javascript", name: "JavaScript" }] }] as never;

  it("does not send an incomplete project, then creates a draft with tag codes", async () => {
    const create = vi.spyOn(projectsApi, "create").mockResolvedValue(project);
    const saved = vi.fn();
    await render(<ProjectForm project={null} technologies={techs} tree={tree} onSaved={saved} />);
    await click("Create draft");
    expect(create).not.toHaveBeenCalled();
    expect(host.textContent).toContain("Title needs at least 3 characters.");

    await fill("#title", "Practice Tracker");
    await fill("#shortDescription", "Logs coding practice sessions.");
    await fill("#description", "A web app that records practice sessions and weekly streaks.");
    await fill("#repositoryUrl", "javascript:alert(1)");
    await click("React");
    await click("JavaScript");
    await click("Create draft");
    expect(create).not.toHaveBeenCalled();
    expect(host.textContent).toContain("Only https:// links are accepted.");

    await fill("#repositoryUrl", "https://github.com/example/tracker");
    await click("Create draft");
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ title: "Practice Tracker", technologies: ["react"], skills: ["javascript"], repositoryUrl: "https://github.com/example/tracker", demoUrl: null, visibility: "PRIVATE" }));
    expect(saved).toHaveBeenCalledWith(project);
  });

  it("locks content under review and sends only the visibility with the revision", async () => {
    const update = vi.spyOn(projectsApi, "update").mockResolvedValue(project);
    const pending = { ...project, verification: { ...project.verification, state: "PENDING_REVIEW" as const, canSubmit: false } };
    await render(<ProjectForm project={pending} technologies={techs} tree={tree} onSaved={vi.fn()} />);
    expect((host.querySelector("#title") as HTMLInputElement).disabled).toBe(true);
    await act(async () => (host.querySelector("input[value=PUBLIC]") as HTMLInputElement).click());
    await click("Save changes");
    expect(update).toHaveBeenCalledWith(project.id, { visibility: "PUBLIC", revision: 3 });
  });

  it("explains a conflicting edit from another tab", async () => {
    vi.spyOn(projectsApi, "update").mockRejectedValue(new ApiRequestError(409, "CONCURRENT_UPDATE", "stale"));
    await render(<ProjectForm project={project} technologies={techs} tree={tree} onSaved={vi.fn()} />);
    await fill("#title", "Practice Tracker 2");
    await click("Save changes");
    expect(host.querySelector("[role=alert]")!.textContent).toContain("changed somewhere else");
  });
});

describe("project actions", () => {
  it("asks before archiving, and archives only on confirmation", async () => {
    const archive = vi.spyOn(projectsApi, "archive").mockResolvedValue({ ...project, status: "ARCHIVED" });
    const onChange = vi.fn();
    await render(<ProjectActions project={project} onChange={onChange} />);
    expect(host.textContent).toContain("Submit for verification");
    await click("Archive");
    expect(archive).not.toHaveBeenCalled();
    await click("Keep it");
    expect(archive).not.toHaveBeenCalled();
    await click("Archive");
    await click("Archive project");
    expect(archive).toHaveBeenCalledWith(project.id);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ status: "ARCHIVED" }));
  });

  it("offers publish for drafts and restore for archived projects, never both", async () => {
    await render(<ProjectActions project={{ ...project, status: "DRAFT", verification: { ...project.verification, canSubmit: false } }} onChange={vi.fn()} />);
    expect(button("Publish")).toBeDefined();
    expect(button("Restore")).toBeUndefined();
    expect(host.textContent).not.toContain("Submit for verification");
  });
});

describe("mentor review", () => {
  const detail: ReviewDetail = {
    id: "s1",
    number: 2,
    status: "PENDING_REVIEW",
    submittedAt: "2026-12-03T10:00:00Z",
    decidedAt: null,
    snapshot: project,
    developer: { displayName: "Dev One", rank: { code: "INTERN", title: "Intern" } },
    criteria: [
      { code: "COMPLETENESS", name: "Project completeness" },
      { code: "DOCUMENTATION", name: "Documentation quality" },
    ],
    history: [],
  };

  it("needs every criterion and a confirmation before the decision is sent", async () => {
    const decide = vi.spyOn(projectsApi, "decide").mockResolvedValue({ id: "s1", status: "CHANGES_REQUESTED", decision: "CHANGES_REQUESTED" });
    const decided = vi.fn();
    await render(<ReviewForm detail={detail} onDecided={decided} />);
    await click("Review decision");
    expect(host.textContent).toContain("Choose a decision.");
    expect(host.textContent).toContain("Rate every criterion (2 left).");

    await act(async () => (host.querySelector("input[name=decision][value=CHANGES_REQUESTED]") as HTMLInputElement).click());
    await act(async () => (host.querySelector("input[name=rating-COMPLETENESS][value=MEETS]") as HTMLInputElement).click());
    await act(async () => (host.querySelector("input[name=rating-DOCUMENTATION][value=DOES_NOT_MEET]") as HTMLInputElement).click());
    await fill("[aria-label='Note on Documentation quality (optional)']", "No setup steps.");
    await fill("#project-feedback", "Add setup steps to the README, then submit again.");
    await click("Review decision");
    expect(decide).not.toHaveBeenCalled();
    expect(host.querySelector("[role=alertdialog]")!.textContent).toContain("Request changes for submission 2");

    await click("Confirm decision");
    expect(decide).toHaveBeenCalledWith("s1", {
      decision: "CHANGES_REQUESTED",
      feedback: "Add setup steps to the README, then submit again.",
      criteria: [
        { criterion: "COMPLETENESS", rating: "MEETS" },
        { criterion: "DOCUMENTATION", rating: "DOES_NOT_MEET", note: "No setup steps." },
      ],
    });
    expect(decided).toHaveBeenCalled();
  });

  it("steps back a page when a decision empties the last one", async () => {
    const item = { id: "s9", number: 1, status: "PENDING_REVIEW" as const, submittedAt: "2026-12-03T10:00:00Z", decidedAt: null, title: "Last one", shortDescription: "x", technologies: [], skills: [], developer: null };
    const queue = vi
      .spyOn(projectsApi, "reviewQueue")
      .mockResolvedValueOnce({ items: [item], meta: { page: 1, pageSize: 20, total: 21 } })
      .mockResolvedValueOnce({ items: [], meta: { page: 2, pageSize: 20, total: 20 } })
      .mockResolvedValue({ items: [item], meta: { page: 1, pageSize: 20, total: 20 } });
    await render(<MentorProjectReviewsPage />);
    await click("Next");
    expect(queue.mock.calls.map((call) => call[1])).toEqual([1, 2, 1]);
    expect(host.textContent).not.toContain("No projects are waiting for review.");
    expect(host.textContent).toContain("Last one");
  });

  it("keeps the review page from developers", async () => {
    signIn("STUDENT");
    await render(<MentorProjectReviewsRoute />);
    expect(host.textContent).toBe("Project reviews are for mentors.");
  });
});

describe("public portfolio", () => {
  const renderPortfolio = () =>
    render(
      <Routes>
        <Route path="/portfolio/:name" element={<PortfolioPage />} />
      </Routes>,
      "/portfolio/Dev%20One",
    );

  it("shows public projects with the verified mark and no owner controls", async () => {
    const portfolio = vi.spyOn(projectsApi, "portfolio").mockResolvedValue({ displayName: "Dev One", headline: "Builds tools", avatar: { outfit: "midnight", skinTone: "tone2" }, rank: { code: "INTERN", level: 1, title: "Intern" }, publicProjects: 1 });
    vi.spyOn(projectsApi, "portfolioProjects").mockResolvedValue({
      items: [{ ...project, verified: true, verifiedAt: "2026-12-04T10:00:00Z" }],
      meta: { page: 1, pageSize: 12, total: 1 },
    });
    await renderPortfolio();
    expect(portfolio).toHaveBeenCalledWith("Dev One");
    expect(host.textContent).toContain("Dev One");
    expect(host.textContent).toContain("Mentor verified");
    expect(host.textContent).not.toContain("Edit");
    expect(host.textContent).not.toContain("Archive");
  });

  it("shows one neutral message when the portfolio is not available", async () => {
    vi.spyOn(projectsApi, "portfolio").mockRejectedValue(new ApiRequestError(404, "NOT_FOUND", "Portfolio not found"));
    vi.spyOn(projectsApi, "portfolioProjects").mockRejectedValue(new ApiRequestError(404, "NOT_FOUND", "Portfolio not found"));
    await renderPortfolio();
    expect(host.textContent).toContain("This portfolio is not available");
  });
});
