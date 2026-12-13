import type { CriterionCode, CriterionRating, ProjectCategory, ProjectEventType, ProjectInput, ProjectStatus, Project, ReviewDecision, SubmissionStatus, VerificationState } from "./api";

/** Mirrors the server limits so the form can say so early. The server still decides. */
export const LIMITS = {
  title: [3, 100],
  shortDescription: [10, 200],
  description: [30, 5000],
  technologies: [1, 12],
  skills: [1, 8],
  url: 500,
  feedbackMin: 10,
  feedbackMax: 4000,
  noteMax: 300,
} as const;

export const CATEGORIES: Array<{ value: ProjectCategory; label: string }> = [
  { value: "WEB_APP", label: "Web app" },
  { value: "MOBILE_APP", label: "Mobile app" },
  { value: "BACKEND_API", label: "Backend or API" },
  { value: "LIBRARY", label: "Library" },
  { value: "CLI_TOOL", label: "Command-line tool" },
  { value: "GAME", label: "Game" },
  { value: "DATA_AI", label: "Data or AI" },
  { value: "DEVOPS", label: "DevOps" },
  { value: "OTHER", label: "Other" },
];

export const categoryLabel = (value: ProjectCategory | null) => CATEGORIES.find((c) => c.value === value)?.label ?? null;

export const STATUS_LABEL: Record<ProjectStatus, string> = { DRAFT: "Draft", PUBLISHED: "Published", ARCHIVED: "Archived" };

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

export const VERIFICATION: Record<VerificationState, { label: string; tone: Tone; hint: string }> = {
  NOT_SUBMITTED: { label: "Not submitted", tone: "neutral", hint: "Publish the project, then submit it for mentor verification." },
  PENDING_REVIEW: { label: "Waiting for review", tone: "info", hint: "A mentor will review the version you submitted. Content is locked until then." },
  VERIFIED: { label: "Verified", tone: "success", hint: "A mentor verified this version of the project." },
  OUTDATED: { label: "Changed since verification", tone: "warning", hint: "An earlier version was verified. Submit again to verify the current one." },
  CHANGES_REQUESTED: { label: "Changes requested", tone: "warning", hint: "Read the mentor's feedback, update the project, then submit again." },
  REJECTED: { label: "Not verified", tone: "danger", hint: "A mentor declined to verify this project. This decision is final." },
  WITHDRAWN: { label: "Withdrawn", tone: "neutral", hint: "You withdrew the last submission. You can submit again." },
};

export const SUBMISSION_LABEL: Record<SubmissionStatus, string> = {
  PENDING_REVIEW: "Waiting for review",
  APPROVED: "Verified",
  CHANGES_REQUESTED: "Changes requested",
  REJECTED: "Not verified",
  WITHDRAWN: "Withdrawn",
};

export const DECISION_LABEL: Record<ReviewDecision, string> = {
  APPROVED: "Verify project",
  CHANGES_REQUESTED: "Request changes",
  REJECTED: "Decline verification",
};

export const RATING_LABEL: Record<CriterionRating, string> = {
  MEETS: "Meets",
  PARTIALLY_MEETS: "Partly meets",
  DOES_NOT_MEET: "Does not meet",
  NOT_ASSESSED: "Could not assess",
};

export const RATINGS = Object.keys(RATING_LABEL) as CriterionRating[];

export const EVENT_LABEL: Record<ProjectEventType, string> = {
  CREATED: "Created",
  UPDATED: "Edited",
  PUBLISHED: "Published",
  RESTORED: "Restored",
  ARCHIVED: "Archived",
  SUBMITTED: "Submitted for verification",
  WITHDRAWN: "Submission withdrawn",
  REVIEWED: "Reviewed",
};

export interface FormValues {
  title: string;
  shortDescription: string;
  description: string;
  category: ProjectCategory | "";
  technologies: string[];
  skills: string[];
  repositoryUrl: string;
  demoUrl: string;
  visibility: "PRIVATE" | "PUBLIC";
}

export const EMPTY_FORM: FormValues = {
  title: "",
  shortDescription: "",
  description: "",
  category: "",
  technologies: [],
  skills: [],
  repositoryUrl: "",
  demoUrl: "",
  visibility: "PRIVATE",
};

export function toForm(project: Project): FormValues {
  return {
    title: project.title,
    shortDescription: project.shortDescription,
    description: project.description,
    category: project.category ?? "",
    technologies: project.technologies.map((t) => t.code),
    skills: project.skills.map((s) => s.code),
    repositoryUrl: project.repositoryUrl ?? "",
    demoUrl: project.demoUrl ?? "",
    visibility: project.visibility,
  };
}

export function toInput(values: FormValues): ProjectInput {
  return {
    title: values.title.trim(),
    shortDescription: values.shortDescription.trim(),
    description: values.description.trim(),
    category: values.category || null,
    technologies: values.technologies,
    skills: values.skills,
    repositoryUrl: values.repositoryUrl.trim() || null,
    demoUrl: values.demoUrl.trim() || null,
    visibility: values.visibility,
  };
}

/** Only the fields that differ from the saved project, so an edit never resends everything. */
export function changedInput(project: Project, values: FormValues): Partial<ProjectInput> {
  const before = toInput(toForm(project));
  const after = toInput(values);
  const changed: Partial<ProjectInput> = {};
  for (const key of Object.keys(after) as Array<keyof ProjectInput>) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) Object.assign(changed, { [key]: after[key] });
  }
  return changed;
}

/** A plausible public https link. The server applies the full rules and never fetches it. */
export function linkProblem(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (text.length > LIMITS.url) return `Use at most ${LIMITS.url} characters.`;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "Enter a full link starting with https://";
  }
  if (url.protocol !== "https:") return "Only https:// links are accepted.";
  if (url.username || url.password) return "Remove the user name or password from the link.";
  return null;
}

/** Client-side checks, field by field. Messages say how to fix the value. */
export function formProblems(values: FormValues): Partial<Record<keyof FormValues, string>> {
  const problems: Partial<Record<keyof FormValues, string>> = {};
  const length = (key: "title" | "shortDescription" | "description", label: string) => {
    const [min, max] = LIMITS[key];
    const n = values[key].trim().length;
    if (n < min) problems[key] = `${label} needs at least ${min} characters.`;
    else if (n > max) problems[key] = `${label} can be at most ${max} characters.`;
  };
  length("title", "Title");
  length("shortDescription", "Summary");
  length("description", "Description");
  if (values.technologies.length < LIMITS.technologies[0]) problems.technologies = "Choose at least one technology.";
  if (values.technologies.length > LIMITS.technologies[1]) problems.technologies = `Choose at most ${LIMITS.technologies[1]} technologies.`;
  if (values.skills.length < LIMITS.skills[0]) problems.skills = "Link at least one skill this project shows.";
  if (values.skills.length > LIMITS.skills[1]) problems.skills = `Link at most ${LIMITS.skills[1]} skills.`;
  const repo = linkProblem(values.repositoryUrl);
  if (repo) problems.repositoryUrl = repo;
  const demo = linkProblem(values.demoUrl);
  if (demo) problems.demoUrl = demo;
  return problems;
}

/** A stable number from a string, for the generated cover art. */
export function seedOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export const DATE = new Intl.DateTimeFormat("en", { dateStyle: "medium" });
export const DATE_TIME = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });
export const formatDate = (value: string | null) => (value ? DATE.format(new Date(value)) : "");
export const formatDateTime = (value: string | null) => (value ? DATE_TIME.format(new Date(value)) : "");

/** Links to portfolio pages use the display name as typed; the server matches it case-insensitively. */
export const portfolioPath = (displayName: string) => `/portfolio/${encodeURIComponent(displayName)}`;

/** A deterministic block plan for the generated cover (no images exist yet). */
export function coverPlan(seed: string): { hue: number; blocks: Array<{ x: number; y: number; w: number; h: number; o: number }> } {
  let state = seedOf(seed) || 1;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  const hue = 200 + Math.floor(next() * 80);
  const blocks: Array<{ x: number; y: number; w: number; h: number; o: number }> = [];
  for (let row = 0; row < 4; row += 1) {
    let x = 0;
    while (x < 12) {
      const w = Math.min(12 - x, 1 + Math.floor(next() * 4));
      if (next() > 0.35) blocks.push({ x, y: row, w, h: next() > 0.85 && row < 3 ? 2 : 1, o: 0.18 + next() * 0.55 });
      x += w;
    }
  }
  return { hue, blocks };
}

/** Only https links are ever rendered as links. */
export function isHttpsLink(href: string): boolean {
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

export const CRITERION_NAMES: Record<CriterionCode, string> = {
  COMPLETENESS: "Project completeness",
  CODE_ORGANIZATION: "Code organisation evidence",
  SKILL_RELEVANCE: "Skill relevance",
  DOCUMENTATION: "Documentation quality",
  FUNCTIONALITY: "Practical functionality evidence",
  PRESENTATION: "Overall presentation",
};

export interface ReviewDraft {
  decision: ReviewDecision | null;
  feedback: string;
  ratings: Partial<Record<CriterionCode, CriterionRating>>;
  notes: Partial<Record<CriterionCode, string>>;
}

export const EMPTY_REVIEW: ReviewDraft = { decision: null, feedback: "", ratings: {}, notes: {} };

/** What is still missing before a review can be sent. Mirrors the server rules. */
export function reviewProblems(draft: ReviewDraft, criteria: CriterionCode[]): string[] {
  const problems: string[] = [];
  if (!draft.decision) problems.push("Choose a decision.");
  const unrated = criteria.filter((c) => !draft.ratings[c]);
  if (unrated.length > 0) problems.push(`Rate every criterion (${unrated.length} left).`);
  if (draft.decision === "APPROVED" && criteria.some((c) => draft.ratings[c] === "DOES_NOT_MEET")) problems.push("A verified project cannot have a criterion rated Does not meet.");
  if (draft.decision && draft.decision !== "APPROVED" && draft.feedback.trim().length < LIMITS.feedbackMin) problems.push(`Explain what to change in at least ${LIMITS.feedbackMin} characters.`);
  return problems;
}
