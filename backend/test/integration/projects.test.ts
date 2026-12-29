import { beforeAll, describe, expect, inject, it } from "vitest";
import { ApiClient, registeredClient } from "./client.js";
import { grantRole, sql } from "./db.js";

const baseUrl = inject("baseUrl");

interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  visibility: string;
  revision: number;
  technologies: Array<{ code: string; name: string }>;
  skills: Array<{ code: string; name: string }>;
  verification: { state: string; canSubmit: boolean; submitBlockedReason: string | null };
}
interface Submission {
  id: string;
  number: number;
  status: string;
  snapshot: { title: string; description: string; technologies: Array<{ code: string }> };
  review: { decision: string; feedback: string; criteria: Array<{ criterion: string; rating: string }>; reviewer: string } | null;
}

const CRITERIA = ["COMPLETENESS", "CODE_ORGANIZATION", "SKILL_RELEVANCE", "DOCUMENTATION", "FUNCTIONALITY", "PRESENTATION"];
const criteria = (rating = "MEETS") => CRITERIA.map((criterion) => ({ criterion, rating }));

function projectBody(overrides: Record<string, unknown> = {}) {
  return {
    title: "Practice Tracker",
    shortDescription: "Logs coding practice sessions and streaks.",
    description: "A web app that records practice sessions and shows weekly streaks. Built with React and Node.js.",
    category: "WEB_APP",
    technologies: ["React", "Node.js", "TypeScript"],
    skills: ["javascript", "nodejs"],
    repositoryUrl: "https://github.com/example/practice-tracker",
    ...overrides,
  };
}

async function signedIn(prefix: string, role?: string) {
  const r = await registeredClient(baseUrl, prefix);
  if (!role) return { ...r, displayName: r.user.displayName };
  grantRole(r.user.email, role);
  const client = new ApiClient(baseUrl);
  expect((await client.post("/auth/login", { email: r.user.email, password: r.user.password })).status).toBe(200);
  return { ...r, client, displayName: r.user.displayName };
}

async function create(client: ApiClient, overrides: Record<string, unknown> = {}) {
  const res = await client.post<Project>("/projects", projectBody(overrides));
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data!;
}

async function publishedProject(client: ApiClient, overrides: Record<string, unknown> = {}) {
  const project = await create(client, overrides);
  expect((await client.post(`/projects/${project.id}/publish`)).status).toBe(200);
  return project;
}

async function submit(client: ApiClient, projectId: string) {
  const res = await client.post<{ id: string; number: number }>(`/projects/${projectId}/submit`);
  expect(res.status, JSON.stringify(res.body)).toBe(201);
  return res.body.data!;
}

let dev: Awaited<ReturnType<typeof signedIn>>;
let other: Awaited<ReturnType<typeof signedIn>>;
let mentor: Awaited<ReturnType<typeof signedIn>>;
let mentor2: Awaited<ReturnType<typeof signedIn>>;

beforeAll(async () => {
  dev = await signedIn("projdev");
  other = await signedIn("projother");
  mentor = await signedIn("projmentor", "MENTOR");
  mentor2 = await signedIn("projmentor2", "MENTOR");
});

describe("project creation and validation", () => {
  it("serves the technology catalogue publicly", async () => {
    const res = await new ApiClient(baseUrl).get<Array<{ code: string; name: string }>>("/projects/technologies");
    expect(res.status).toBe(200);
    expect(res.body.data!.length).toBeGreaterThanOrEqual(60);
    expect(res.body.data).toContainEqual({ code: "typescript", name: "TypeScript" });
  });

  it("creates a private draft owned by the session user, with normalised tags", async () => {
    const project = await create(dev.client);
    expect(project).toMatchObject({ status: "DRAFT", visibility: "PRIVATE", revision: 1, verification: { state: "NOT_SUBMITTED", canSubmit: false } });
    expect(project.technologies.map((t) => t.code)).toEqual(["react", "nodejs", "typescript"]);
    const [row] = await sql<{ owner_id: string }>("select owner_id from projects where id = $1", [project.id]);
    expect(row!.owner_id).toBe(dev.userId);
  });

  it("rejects server-controlled fields, unsafe links, unknown tags and anonymous or CSRF-less requests", async () => {
    for (const patch of [{ ownerId: other.userId }, { status: "PUBLISHED" }, { verified: true }, { xp: 500 }]) {
      expect((await dev.client.post("/projects", projectBody(patch))).status, JSON.stringify(patch)).toBe(400);
    }
    for (const url of ["javascript:alert(1)", "data:text/html,hi", "file:///etc/passwd", "http://example.com", "https://127.0.0.1/x"]) {
      const res = await dev.client.post("/projects", projectBody({ demoUrl: url }));
      expect(res.status, url).toBe(400);
      expect(res.body.error!.code).toBe("VALIDATION_FAILED");
    }
    const unknownTech = await dev.client.post("/projects", projectBody({ technologies: ["react", "not-a-real-tech"] }));
    expect(unknownTech.status).toBe(400);
    expect(JSON.stringify(unknownTech.body.error!.details)).toContain("notarealtech");
    expect((await dev.client.post("/projects", projectBody({ skills: ["quantum-knitting"] }))).status).toBe(400);
    expect((await new ApiClient(baseUrl).post("/projects", projectBody())).status).toBe(401);
    const noCsrf = await dev.client.post("/projects", projectBody(), { csrf: false });
    expect(noCsrf.status).toBe(403);
  });
});

describe("ownership (IDOR)", () => {
  it("answers 404 to another developer for every project endpoint and changes nothing", async () => {
    const project = await create(dev.client);
    const id = project.id;
    const attempts = [
      other.client.get(`/projects/${id}`),
      other.client.patch(`/projects/${id}`, { title: "Stolen project" }),
      other.client.post(`/projects/${id}/publish`),
      other.client.post(`/projects/${id}/archive`),
      other.client.post(`/projects/${id}/submit`),
      other.client.get(`/projects/${id}/submissions`),
      other.client.get(`/projects/${id}/history`),
    ];
    for (const res of await Promise.all(attempts)) expect(res.status).toBe(404);
    const list = await other.client.get<Project[]>("/projects");
    expect(list.body.data!.some((p) => p.id === id)).toBe(false);
    const [row] = await sql<{ title: string; status: string }>("select title, status from projects where id = $1", [id]);
    expect(row).toEqual({ title: "Practice Tracker", status: "DRAFT" });
  });
});

describe("lifecycle", () => {
  it("edits make new revisions, stale edits are refused, drafts cannot be submitted", async () => {
    const project = await create(dev.client);
    const edited = await dev.client.patch<Project>(`/projects/${project.id}`, { revision: 1, title: "Practice Tracker 2" });
    expect(edited.status).toBe(200);
    expect(edited.body.data!.revision).toBe(2);
    const stale = await dev.client.patch(`/projects/${project.id}`, { revision: 1, title: "Lost update" });
    expect(stale.status).toBe(409);
    expect(stale.body.error!.code).toBe("CONCURRENT_UPDATE");
    const draftSubmit = await dev.client.post(`/projects/${project.id}/submit`);
    expect(draftSubmit.status).toBe(422);
    expect(draftSubmit.body.error!.code).toBe("NOT_ELIGIBLE");
    expect((await dev.client.post(`/projects/${project.id}/publish`)).status).toBe(200);
    expect((await dev.client.post(`/projects/${project.id}/publish`)).status).toBe(422);
  });

  it("archiving withdraws a pending submission, which a mentor can then no longer decide; restore returns it to PUBLISHED", async () => {
    const project = await publishedProject(dev.client);
    const submission = await submit(dev.client, project.id);
    const archived = await dev.client.post<Project>(`/projects/${project.id}/archive`);
    expect(archived.body.data!.status).toBe("ARCHIVED");
    expect(archived.body.data!.verification.state).toBe("WITHDRAWN");
    const late = await mentor.client.post(`/mentor/project-submissions/${submission.id}/review`, { decision: "APPROVED", feedback: "", criteria: criteria() });
    expect(late.status).toBe(409);
    expect(late.body.error!.code).toBe("ALREADY_DECIDED");
    expect((await dev.client.patch(`/projects/${project.id}`, { title: "Edit while archived" })).status).toBe(422);
    const restored = await dev.client.post<Project>(`/projects/${project.id}/restore`);
    expect(restored.body.data!.status).toBe("PUBLISHED");
  });

  it("a withdrawn submission can be withdrawn only once", async () => {
    const project = await publishedProject(dev.client);
    const submission = await submit(dev.client, project.id);
    expect((await dev.client.post(`/projects/${project.id}/submissions/${submission.id}/withdrawal`)).status).toBe(200);
    expect((await dev.client.post(`/projects/${project.id}/submissions/${submission.id}/withdrawal`)).status).toBe(409);
    expect((await other.client.post(`/projects/${project.id}/submissions/${submission.id}/withdrawal`)).status).toBe(404);
  });
});

describe("submission and mentor verification", () => {
  let project: Project;
  let first: { id: string; number: number };
  let firstSnapshotDescription: string;

  it("submits once; duplicates and content edits are refused while pending, visibility can still change", async () => {
    project = await publishedProject(dev.client);
    first = await submit(dev.client, project.id);
    expect(first.number).toBe(1);
    const again = await dev.client.post(`/projects/${project.id}/submit`);
    expect(again.status).toBe(409);
    expect(again.body.error!.code).toBe("SUBMISSION_PENDING");
    const edit = await dev.client.patch(`/projects/${project.id}`, { description: "Changed while the mentor is reviewing it, which is not allowed." });
    expect(edit.status).toBe(409);
    expect(edit.body.error!.code).toBe("PROJECT_UNDER_REVIEW");
    expect((await dev.client.patch(`/projects/${project.id}`, { visibility: "PUBLIC" })).status).toBe(200);
    firstSnapshotDescription = project.description;
  });

  it("two simultaneous submissions of one project create exactly one", async () => {
    const fresh = await publishedProject(dev.client);
    const results = await Promise.all([dev.client.post(`/projects/${fresh.id}/submit`), dev.client.post(`/projects/${fresh.id}/submit`), dev.client.post(`/projects/${fresh.id}/submit`)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
    const [count] = await sql<{ n: number }>("select count(*)::int as n from project_submissions where project_id = $1", [fresh.id]);
    expect(count!.n).toBe(1);
  });

  it("only reviewers see the queue, and it never shows their own projects", async () => {
    expect((await dev.client.get("/mentor/project-submissions")).status).toBe(403);
    const own = await publishedProject(mentor.client, { title: "Mentor side project" });
    const ownSubmission = await submit(mentor.client, own.id);

    // The queue is oldest first, and the test database keeps what earlier runs left waiting: look at every page.
    const waiting = async (reviewer: typeof mentor) => {
      const ids: string[] = [];
      for (let page = 1; ; page += 1) {
        const queue = await reviewer.client.get<Array<{ id: string }>>(`/mentor/project-submissions?pageSize=50&page=${page}`);
        expect(queue.status).toBe(200);
        ids.push(...queue.body.data!.map((s) => s.id));
        if (queue.body.data!.length < 50) return ids;
      }
    };
    expect(await waiting(mentor)).not.toContain(ownSubmission.id);
    const detail = await mentor.client.get(`/mentor/project-submissions/${ownSubmission.id}`);
    expect(detail.status).toBe(403);
    expect(detail.body.error!.code).toBe("SELF_REVIEW_FORBIDDEN");
    const selfReview = await mentor.client.post(`/mentor/project-submissions/${ownSubmission.id}/review`, { decision: "APPROVED", feedback: "", criteria: criteria() });
    expect(selfReview.status).toBe(403);
    expect(selfReview.body.error!.code).toBe("SELF_REVIEW_FORBIDDEN");

    expect(await waiting(mentor2)).toContain(ownSubmission.id);
  });

  it("a mentor sees the snapshot and requests changes with structured feedback", async () => {
    const detail = await mentor.client.get<{ snapshot: { title: string; repositoryUrl: string }; developer: { displayName: string }; criteria: unknown[]; history: unknown[] }>(`/mentor/project-submissions/${first.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data!.snapshot.repositoryUrl).toBe("https://github.com/example/practice-tracker");
    expect(detail.body.data!.developer.displayName).toBe(dev.displayName);
    expect(detail.body.data!.criteria).toHaveLength(6);
    expect(JSON.stringify(detail.body.data)).not.toContain(dev.user.email);

    const noFeedback = await mentor.client.post(`/mentor/project-submissions/${first.id}/review`, { decision: "CHANGES_REQUESTED", feedback: "", criteria: criteria("PARTIALLY_MEETS") });
    expect(noFeedback.status).toBe(400);
    const decided = await mentor.client.post(`/mentor/project-submissions/${first.id}/review`, {
      decision: "CHANGES_REQUESTED",
      feedback: "Add setup steps to the README and describe how streaks are computed.",
      criteria: criteria("PARTIALLY_MEETS").map((c) => (c.criterion === "DOCUMENTATION" ? { ...c, rating: "DOES_NOT_MEET", note: "No README section on setup." } : c)),
    });
    expect(decided.status).toBe(200);
  });

  it("resubmitting needs a change; the new submission is new and the first snapshot stays as it was", async () => {
    const unchanged = await dev.client.post(`/projects/${project.id}/submit`);
    expect(unchanged.status).toBe(422);
    const edited = await dev.client.patch<Project>(`/projects/${project.id}`, { description: "Records practice sessions and weekly streaks. README now documents setup and the streak rule." });
    expect(edited.body.data!.verification.state).toBe("CHANGES_REQUESTED");
    const second = await submit(dev.client, project.id);
    expect(second.number).toBe(2);

    const submissions = await dev.client.get<Submission[]>(`/projects/${project.id}/submissions`);
    expect(submissions.body.data!.map((s) => s.number)).toEqual([2, 1]);
    const old = submissions.body.data!.find((s) => s.number === 1)!;
    expect(old.status).toBe("CHANGES_REQUESTED");
    expect(old.snapshot.description).toBe(firstSnapshotDescription);
    expect(old.review).toMatchObject({ decision: "CHANGES_REQUESTED", reviewer: mentor.displayName });
    expect(old.review!.criteria.find((c) => c.criterion === "DOCUMENTATION")).toMatchObject({ rating: "DOES_NOT_MEET", note: "No README section on setup." });
  });

  it("two mentors deciding the same submission at once produce exactly one decision", async () => {
    const [submission] = await sql<{ id: string }>("select id from project_submissions where project_id = $1 and number = 2", [project.id]);
    const body = { decision: "APPROVED", feedback: "Clear documentation and a working demo description.", criteria: criteria() };
    const results = await Promise.all([
      mentor.client.post(`/mentor/project-submissions/${submission!.id}/review`, body),
      mentor2.client.post(`/mentor/project-submissions/${submission!.id}/review`, body),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)!.body.error!.code).toBe("ALREADY_DECIDED");
    const reviews = await sql<{ decision: string }>("select decision from project_reviews where submission_id = $1", [submission!.id]);
    expect(reviews).toEqual([{ decision: "APPROVED" }]);
    const [row] = await sql<{ status: string }>("select status from project_submissions where id = $1", [submission!.id]);
    expect(row!.status).toBe("APPROVED");
    expect((await dev.client.get<Project>(`/projects/${project.id}`)).body.data!.verification.state).toBe("VERIFIED");
  });

  it("brings REP once; XP, skill levels and rank are unchanged after an approval", async () => {
    const career = await dev.client.get("/developer/profile");
    expect(career.body.data).toMatchObject({ xp: 0, rep: 15, rank: { code: "INTERN" } });
    expect(await sql("select amount, source, source_id from rep_ledger where user_id = $1", [dev.userId])).toEqual([{ amount: 15, source: "PROJECT", source_id: project.id }]);
    const [skills] = await sql<{ n: number }>("select count(*)::int as n from developer_skills where user_id = $1", [dev.userId]);
    expect(skills!.n).toBe(0);
  });

  it("writes history and audit entries for the whole workflow", async () => {
    const history = await dev.client.get<Array<{ eventType: string; actor: string }>>(`/projects/${project.id}/history?pageSize=50`);
    const types = history.body.data!.map((e) => e.eventType);
    for (const type of ["CREATED", "PUBLISHED", "UPDATED", "SUBMITTED", "REVIEWED"]) expect(types).toContain(type);
    expect(history.body.data!.find((e) => e.eventType === "CREATED")!.actor).toBe("You");
    const audit = await sql<{ action: string }>(
      "select action from audit_logs where entity_id = $1::text or entity_id in (select id::text from project_submissions where project_id = $1::uuid)",
      [project.id],
    );
    const actions = new Set(audit.map((a) => a.action));
    for (const action of ["PROJECT_CREATED", "PROJECT_PUBLISHED", "PROJECT_UPDATED", "PROJECT_SUBMITTED", "PROJECT_REVIEW_DECIDED"]) expect(actions).toContain(action);
  });

  it("a rejection is final for the project", async () => {
    const doomed = await publishedProject(dev.client, { title: "Copied tutorial" });
    const submission = await submit(dev.client, doomed.id);
    const rejected = await mentor.client.post(`/mentor/project-submissions/${submission.id}/review`, { decision: "REJECTED", feedback: "This is the tutorial project verbatim.", criteria: criteria("DOES_NOT_MEET") });
    expect(rejected.status).toBe(200);
    await dev.client.patch(`/projects/${doomed.id}`, { title: "Copied tutorial, edited" });
    const retry = await dev.client.post(`/projects/${doomed.id}/submit`);
    expect(retry.status).toBe(422);
    expect(retry.body.error!.message).toContain("final");
  });
});

describe("database history protection", () => {
  it("rejects changing reviews, events and decided submissions, and deleting any of them", async () => {
    const [review] = await sql<{ id: string; submission_id: string }>("select r.id, r.submission_id from project_reviews r join project_submissions s on s.id = r.submission_id join projects p on p.id = s.project_id where p.owner_id = $1 limit 1", [dev.userId]);
    await expect(sql("update project_reviews set feedback = 'rewritten history' where id = $1", [review!.id])).rejects.toThrow(/append-only/);
    await expect(sql("delete from project_reviews where id = $1", [review!.id])).rejects.toThrow(/append-only/);
    await expect(sql("update project_submissions set status = 'APPROVED' where id = $1", [review!.submission_id])).rejects.toThrow(/final/);
    await expect(sql("delete from project_submissions where id = $1", [review!.submission_id])).rejects.toThrow(/cannot be deleted/);
    await expect(sql("delete from project_events where project_id in (select id from projects where owner_id = $1)", [dev.userId])).rejects.toThrow(/append-only/);

    const pendingProject = await publishedProject(dev.client, { title: "Snapshot guard" });
    const pending = await submit(dev.client, pendingProject.id);
    await expect(sql(`update project_submissions set snapshot = '{"title":"forged"}' where id = $1`, [pending.id])).rejects.toThrow(/immutable/);
    await expect(sql("insert into project_submissions (id, project_id, submitted_by_id, number, revision, snapshot) values (gen_random_uuid(), $1, $2, 99, 1, '{}')", [pendingProject.id, dev.userId])).rejects.toThrow(/one_pending/);
  });
});

describe("public portfolio", () => {
  let owner: Awaited<ReturnType<typeof signedIn>>;
  let publicProject: Project;
  let privateProject: Project;
  let publicDraft: Project;

  beforeAll(async () => {
    owner = await signedIn("portfolio");
    publicProject = await publishedProject(owner.client, { title: "Public showcase", visibility: "PUBLIC" });
    privateProject = await publishedProject(owner.client, { title: "Private notes app", visibility: "PRIVATE" });
    publicDraft = await create(owner.client, { title: "Unfinished public draft", visibility: "PUBLIC" });
  });

  const path = (suffix = "") => `/portfolio/${encodeURIComponent(owner.displayName)}${suffix}`;

  it("shows only public, published projects, to anyone, without private data", async () => {
    const visitor = new ApiClient(baseUrl);
    const profile = await visitor.get<Record<string, unknown>>(path());
    expect(profile.status).toBe(200);
    expect(Object.keys(profile.body.data!).sort()).toEqual(["avatar", "displayName", "headline", "publicProjects", "rank"]);
    expect(profile.body.data!.publicProjects).toBe(1);
    const projects = await visitor.get<Array<{ id: string; title: string; verified: boolean }>>(path("/projects"));
    expect(projects.body.data!.map((p) => p.title)).toEqual(["Public showcase"]);
    expect(projects.body.data![0]!.verified).toBe(false);
    const raw = JSON.stringify([profile.body, projects.body]);
    for (const secret of [owner.userId, owner.user.email, privateProject.id, publicDraft.id, "revision", "submission", "ownerId", "xp"]) expect(raw).not.toContain(secret);
    expect((await visitor.get(path(`/projects/${privateProject.id}`))).status).toBe(404);
    expect((await visitor.get(path(`/projects/${publicDraft.id}`))).status).toBe(404);
    expect((await visitor.get(path(`/projects/${publicProject.id}`))).status).toBe(200);
    expect((await visitor.get(`/portfolio/${encodeURIComponent(dev.displayName)}/projects/${publicProject.id}`)).status).toBe(404);
  });

  it("is the same 404 for unknown names and for developers without public projects", async () => {
    const visitor = new ApiClient(baseUrl);
    const quiet = await signedIn("quietdev");
    await publishedProject(quiet.client, { visibility: "PRIVATE" });
    const unknown = await visitor.get("/portfolio/nobody-has-this-name");
    const noPublic = await visitor.get(`/portfolio/${encodeURIComponent(quiet.displayName)}`);
    expect(unknown.status).toBe(404);
    expect(noPublic.status).toBe(404);
    expect(noPublic.body).toEqual(unknown.body);
  });

  it("shows the verified mark only while the approved version is current", async () => {
    const submission = await submit(owner.client, publicProject.id);
    const visitor = new ApiClient(baseUrl);
    const pending = await visitor.get<{ verified: boolean }>(path(`/projects/${publicProject.id}`));
    expect(pending.body.data!.verified).toBe(false);
    expect((await mentor.client.post(`/mentor/project-submissions/${submission.id}/review`, { decision: "APPROVED", feedback: "", criteria: criteria() })).status).toBe(200);
    const verified = await visitor.get<{ verified: boolean; verifiedAt: string | null }>(path(`/projects/${publicProject.id}`));
    expect(verified.body.data).toMatchObject({ verified: true });
    expect(verified.body.data!.verifiedAt).not.toBeNull();
    const edited = await owner.client.patch<Project>(`/projects/${publicProject.id}`, { shortDescription: "Now with a different summary after approval." });
    expect(edited.body.data!.verification.state).toBe("OUTDATED");
    expect((await visitor.get<{ verified: boolean }>(path(`/projects/${publicProject.id}`))).body.data!.verified).toBe(false);
  });

  it("disappears when the last public project is archived", async () => {
    expect((await owner.client.post(`/projects/${publicProject.id}/archive`)).status).toBe(200);
    expect((await new ApiClient(baseUrl).get(path())).status).toBe(404);
  });
});

describe("dashboard", () => {
  it("reports real counts and recent activity for the caller only", async () => {
    const fresh = await signedIn("dashdev");
    const empty = await fresh.client.get<{ total: number; recentActivity: unknown[] }>("/projects/summary");
    expect(empty.body.data).toMatchObject({ total: 0, drafts: 0, published: 0, pendingReview: 0, verified: 0, recentActivity: [] });
    const a = await create(fresh.client, { title: "Alpha", shortDescription: "A tool for juggling cron schedules." });
    const b = await publishedProject(fresh.client, { title: "Beta" });
    await submit(fresh.client, b.id);
    const summary = await fresh.client.get<{ total: number; drafts: number; published: number; pendingReview: number; recentActivity: Array<{ project: { id: string } }> }>("/projects/summary");
    expect(summary.body.data).toMatchObject({ total: 2, drafts: 1, published: 1, pendingReview: 1, verified: 0 });
    expect(summary.body.data!.recentActivity.every((e) => [a.id, b.id].includes(e.project.id))).toBe(true);

    const page = await fresh.client.get<Project[]>("/projects?status=DRAFT&pageSize=1");
    expect(page.body.data!.map((p) => p.title)).toEqual(["Alpha"]);
    expect(page.body.meta).toMatchObject({ page: 1, pageSize: 1, total: 1 });
    const search = await fresh.client.get<Project[]>("/projects?search=bet");
    expect(search.body.data!.map((p) => p.title)).toEqual(["Beta"]);
    const bySummary = await fresh.client.get<Project[]>("/projects?search=JUGGLING");
    expect(bySummary.body.data!.map((p) => p.title)).toEqual(["Alpha"]);
    expect((await fresh.client.get("/projects?pageSize=500")).status).toBe(400);
  });
});
