import { api } from "@/lib/api/client";

/**
 * Practice API (HTML, CSS, JavaScript, React, Backend/Node.js and Express.js). The server validates every solution and owns XP: the
 * client sends only the learner's code or quiz answers, and never sees the hidden validation rules or right answers.
 */
export type Difficulty = "BEGINNER" | "EASY" | "INTERMEDIATE" | "ADVANCED";
export type ChallengeState = "LOCKED" | "AVAILABLE" | "COMPLETED";
export type PracticeTrack = "HTML" | "CSS" | "GIT" | "JAVASCRIPT" | "REACT" | "BACKEND" | "EXPRESS";
/**
 * How a solution runs: a static page, JavaScript with a console, JavaScript on a given page, a React app,
 * a Node.js program (run only on the server) or a quiz form.
 */
export type ChallengeEnvironment = "HTML_CSS" | "JS_CONSOLE" | "JS_DOM" | "REACT" | "NODE" | "QUIZ";
/** What a backend challenge asks for; null for the frontend tracks. */
export type ChallengeKind = "QUIZ" | "CODE" | "DEBUG" | "PROJECT" | "TERMINAL";
export type LessonStatus = "ACTIVE" | "PLACEHOLDER" | "UNSUPPORTED";

export interface CatalogChallenge {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  /** Backend challenges only (older servers omit it). */
  kind?: ChallengeKind | null;
  xpReward: number;
  estimatedMinutes: number;
  state: ChallengeState;
  completedAt: string | null;
  prerequisites: Array<{ code: string; title: string; completed: boolean }>;
}

export interface CatalogLesson {
  number: number;
  track: PracticeTrack | null;
  title: string | null;
  summary: string | null;
  status: LessonStatus;
  note: string | null;
  /** The lesson has study text (theory, examples, summary): see practiceApi.lessonContent. */
  hasContent?: boolean;
  challenges: CatalogChallenge[];
}

export interface Catalog {
  authorAccess: boolean;
  progress: { total: number; completed: number; available: number; xpEarned: number; xpAvailable: number };
  lessons: CatalogLesson[];
}

export interface CheckResult {
  id: string;
  label: string;
  passed: boolean;
  message?: string;
}

export interface SubmissionSummary {
  id: string;
  passed: boolean;
  passedCount: number;
  totalCount: number;
  createdAt: string;
}

export interface Completion {
  completedAt: string;
  xpAwarded: number;
}

/** A quiz question. The options' order is fixed; a choice is answered with the option's index. */
export type QuizQuestion =
  | { id: string; kind: "choice"; prompt: string; options: string[]; code?: string }
  | { id: string; kind: "text"; prompt: string; code?: string; placeholder?: string };

export type QuizAnswers = Record<string, string>;

export interface ChallengeDetail {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  learningObjective: string;
  instructions: string;
  starterHtml: string;
  starterCss: string;
  starterJs: string;
  environment: ChallengeEnvironment;
  kind?: ChallengeKind | null;
  /** Quizzes only; empty or missing otherwise. */
  questions?: QuizQuestion[];
  xpReward: number;
  estimatedMinutes: number;
  lesson: { number: number; title: string | null; track: PracticeTrack | null };
  requirements: Array<{ id: string; label: string }>;
  state: ChallengeState;
  completion: Completion | null;
  latestSubmission: (SubmissionSummary & { html: string; css: string; js: string; answers?: QuizAnswers | null; results: CheckResult[] }) | null;
  submissions: SubmissionSummary[];
  prerequisites: Array<{ code: string; title: string }>;
}

export interface SubmissionOutcome {
  submissionId: string;
  submittedAt: string;
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: CheckResult[];
  xpAwarded: number;
  /** CA Coins paid for this submission, bonuses included. */
  coinsAwarded: number;
  firstCompletion: boolean;
  alreadyCompleted: boolean;
  completion: Completion | null;
  totalXp: number | null;
}

/** A lesson's study text in the caller's language. */
export interface LessonContent {
  number: number;
  track: PracticeTrack | null;
  title: string | null;
  summary: string | null;
  content: {
    objectives: string[];
    sections: Array<{ heading: string; body: string; code?: string }>;
    examples: Array<{ title: string; body: string; code: string; output?: string }>;
    recap: string[];
  };
}

export type MaterialKind = "OVERVIEW" | "TEACHER_GUIDE" | "STUDENT_CHECKLIST";

/** Course-level study material of a track (not a challenge). */
export interface StudyMaterial {
  code: string;
  kind: MaterialKind;
  title: string;
  intro: string;
  /** `checks` runs parallel to `items` in a checklist whose items can be ticked. */
  sections: Array<{ heading: string; items: string[]; checks?: ChecklistCheck[] }>;
  /** Codes of the items this learner has ticked; only on a checklist with `checks`. */
  marked?: string[];
}

/** A checklist item that can be ticked, and the lesson that teaches it. */
export interface ChecklistCheck {
  code: string;
  lesson: number;
}

/** Tracks with course-level study materials. */
export type MaterialTrack = Extract<PracticeTrack, "BACKEND" | "EXPRESS">;

export type Solution = { html: string; css: string; js?: string; answers?: QuizAnswers };

export const practiceApi = {
  catalog: () => api.get<Catalog>("/practice/lessons"),
  challenge: (code: string) => api.get<ChallengeDetail>(`/practice/challenges/${encodeURIComponent(code)}`),
  submit: (code: string, solution: Solution) => api.post<SubmissionOutcome>(`/practice/challenges/${encodeURIComponent(code)}/submissions`, solution),
  lessonContent: (lesson: number) => api.get<LessonContent>(`/practice/lessons/${lesson}/content`),
  materials: (track: MaterialTrack) => api.get<StudyMaterial[]>(`/practice/materials/${track.toLowerCase()}`),
  /** A personal note of the learner: it grants no XP and unlocks nothing. */
  markChecklistItem: (item: string, done: boolean) => api.put<{ code: string; done: boolean }>(`/practice/checklist/${encodeURIComponent(item)}`, { done }),
};
