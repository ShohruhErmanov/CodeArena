import { getLocale, translate, type TKey } from "@/i18n";
import { formatDate as formatLocaleDate } from "@/i18n/core";
import type { CriterionCode, CriterionRating, ProjectCategory, ProjectEventType, ProjectInput, ProjectStatus, Project, ReviewDecision, SubmissionStatus, VerificationState } from "./api";

const tr = (key: string, params?: Record<string, string | number>) => translate(key as TKey, params);

/**
 * A code → label map whose values are read in the current interface language each time
 * (getters), so components re-rendered after a language switch show the new text.
 */
function labels<K extends string>(prefix: string, keys: readonly K[]): Readonly<Record<K, string>> {
  const out = {} as Record<K, string>;
  for (const key of keys) Object.defineProperty(out, key, { enumerable: true, get: () => tr(`${prefix}.${key}`) });
  return out;
}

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

const CATEGORY_CODES: readonly ProjectCategory[] = ["WEB_APP", "MOBILE_APP", "BACKEND_API", "LIBRARY", "CLI_TOOL", "GAME", "DATA_AI", "DEVOPS", "OTHER"];
const CATEGORY_LABEL = labels("projects.category", CATEGORY_CODES);

export const CATEGORIES: ReadonlyArray<{ value: ProjectCategory; readonly label: string }> = CATEGORY_CODES.map((value) => ({
  value,
  get label() {
    return CATEGORY_LABEL[value];
  },
}));

export const categoryLabel = (value: ProjectCategory | null) => CATEGORIES.find((c) => c.value === value)?.label ?? null;

export const STATUS_LABEL = labels<ProjectStatus>("projects.status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const VERIFICATION_TONE: Record<VerificationState, Tone> = {
  NOT_SUBMITTED: "neutral",
  PENDING_REVIEW: "info",
  VERIFIED: "success",
  OUTDATED: "warning",
  CHANGES_REQUESTED: "warning",
  REJECTED: "danger",
  WITHDRAWN: "neutral",
};

export const VERIFICATION = Object.fromEntries(
  (Object.keys(VERIFICATION_TONE) as VerificationState[]).map((state) => [
    state,
    {
      tone: VERIFICATION_TONE[state],
      get label() {
        return tr(`projects.verification.${state}.label`);
      },
      get hint() {
        return tr(`projects.verification.${state}.hint`);
      },
    },
  ]),
) as Readonly<Record<VerificationState, { tone: Tone; readonly label: string; readonly hint: string }>>;

export const SUBMISSION_LABEL = labels<SubmissionStatus>("projects.submission", ["PENDING_REVIEW", "APPROVED", "CHANGES_REQUESTED", "REJECTED", "WITHDRAWN"]);

export const DECISION_LABEL = labels<ReviewDecision>("projects.decision", ["APPROVED", "CHANGES_REQUESTED", "REJECTED"]);

export const RATINGS: readonly CriterionRating[] = ["MEETS", "PARTIALLY_MEETS", "DOES_NOT_MEET", "NOT_ASSESSED"];

export const RATING_LABEL = labels("projects.rating", RATINGS);

export const EVENT_LABEL = labels<ProjectEventType>("projects.event", ["CREATED", "UPDATED", "PUBLISHED", "RESTORED", "ARCHIVED", "SUBMITTED", "WITHDRAWN", "REVIEWED"]);

const DECISION_WORDS: Record<string, ReviewDecision> = { approved: "APPROVED", "changes requested": "CHANGES_REQUESTED", rejected: "REJECTED" };

/** Event notes the server writes in English (stored, never edited); others are shown as written. */
export function eventNoteText(note: string): string {
  const sent = /^Submission (\d+) sent for mentor review$/.exec(note);
  if (sent) return tr("projects.notes.sent", { n: Number(sent[1]) });
  const reviewed = /^Submission (\d+): (approved|changes requested|rejected)$/.exec(note);
  if (reviewed) return tr("projects.notes.reviewed", { n: Number(reviewed[1]), decision: tr(`projects.result.${DECISION_WORDS[reviewed[2]!]}`).toLowerCase() });
  if (note === "Withdrawn because the project was archived") return tr("projects.notes.withdrawnArchived");
  if (note === "Withdrawn by the developer") return tr("projects.notes.withdrawnByDeveloper");
  return note;
}

const BLOCKED: Record<string, string> = {
  "This version of the project is already verified": "alreadyVerified",
  "A mentor rejected this project as verification evidence. That decision is final for this project.": "rejectedFinal",
  "Publish the project before submitting it for verification": "publishFirst",
  "This project has reached the submission limit": "limit",
  "Update the project with the requested changes before resubmitting": "updateFirst",
  "This project is waiting for mentor review. Withdraw the submission to edit it.": "underReview",
  "This project is already waiting for mentor review": "pending",
  "Restore the project before editing it": "restoreFirst",
};

/** Why a project cannot be submitted, from the server's fixed wording. */
export function blockedReasonText(message: string): string {
  const key = BLOCKED[message];
  return key ? tr(`projects.blocked.${key}`) : message;
}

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
  if (text.length > LIMITS.url) return tr("projects.validation.urlTooLong", { max: LIMITS.url });
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return tr("projects.validation.urlFormat");
  }
  if (url.protocol !== "https:") return tr("projects.validation.urlProtocol");
  if (url.username || url.password) return tr("projects.validation.urlCredentials");
  return null;
}

/** Client-side checks, field by field. Messages say how to fix the value. */
export function formProblems(values: FormValues): Partial<Record<keyof FormValues, string>> {
  const problems: Partial<Record<keyof FormValues, string>> = {};
  const length = (key: "title" | "shortDescription" | "description", label: string) => {
    const [min, max] = LIMITS[key];
    const n = values[key].trim().length;
    if (n < min) problems[key] = tr("projects.validation.tooShort", { field: label, min });
    else if (n > max) problems[key] = tr("projects.validation.tooLong", { field: label, max });
  };
  length("title", tr("projects.formTitle"));
  length("shortDescription", tr("projects.summary"));
  length("description", tr("projects.description"));
  if (values.technologies.length < LIMITS.technologies[0]) problems.technologies = tr("projects.validation.techMin");
  if (values.technologies.length > LIMITS.technologies[1]) problems.technologies = tr("projects.validation.techMax", { max: LIMITS.technologies[1] });
  if (values.skills.length < LIMITS.skills[0]) problems.skills = tr("projects.validation.skillsMin");
  if (values.skills.length > LIMITS.skills[1]) problems.skills = tr("projects.validation.skillsMax", { max: LIMITS.skills[1] });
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

export const formatDate = (value: string | null) => (value ? formatLocaleDate(getLocale(), value, "date") : "");
export const formatDateTime = (value: string | null) => (value ? formatLocaleDate(getLocale(), value, "dateTime") : "");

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

export const CRITERION_NAMES = labels<CriterionCode>("projects.criteria", ["COMPLETENESS", "CODE_ORGANIZATION", "SKILL_RELEVANCE", "DOCUMENTATION", "FUNCTIONALITY", "PRESENTATION"]);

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
  if (!draft.decision) problems.push(tr("projects.validation.chooseDecision"));
  const unrated = criteria.filter((c) => !draft.ratings[c]);
  if (unrated.length > 0) problems.push(tr("projects.validation.rateEvery", { count: unrated.length }));
  if (draft.decision === "APPROVED" && criteria.some((c) => draft.ratings[c] === "DOES_NOT_MEET")) problems.push(tr("projects.validation.approveNotMet"));
  if (draft.decision && draft.decision !== "APPROVED" && draft.feedback.trim().length < LIMITS.feedbackMin) problems.push(tr("projects.validation.explain", { min: LIMITS.feedbackMin }));
  return problems;
}
