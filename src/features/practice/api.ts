import { api } from "@/lib/api/client";

/**
 * HTML & CSS practice API. The server validates every solution and owns XP: the client
 * sends only the learner's HTML and CSS, and never sees the hidden validation rules.
 */
export type Difficulty = "BEGINNER" | "EASY" | "INTERMEDIATE" | "ADVANCED";
export type ChallengeState = "LOCKED" | "AVAILABLE" | "COMPLETED";
export type PracticeTrack = "HTML" | "CSS" | "GIT";
export type LessonStatus = "ACTIVE" | "PLACEHOLDER" | "UNSUPPORTED";

export interface CatalogChallenge {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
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

export interface ChallengeDetail {
  code: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  learningObjective: string;
  instructions: string;
  starterHtml: string;
  starterCss: string;
  xpReward: number;
  estimatedMinutes: number;
  lesson: { number: number; title: string | null; track: PracticeTrack | null };
  requirements: Array<{ id: string; label: string }>;
  state: ChallengeState;
  completion: Completion | null;
  latestSubmission: (SubmissionSummary & { html: string; css: string; results: CheckResult[] }) | null;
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
  firstCompletion: boolean;
  alreadyCompleted: boolean;
  completion: Completion | null;
  totalXp: number | null;
}

export const practiceApi = {
  catalog: () => api.get<Catalog>("/practice/lessons"),
  challenge: (code: string) => api.get<ChallengeDetail>(`/practice/challenges/${encodeURIComponent(code)}`),
  submit: (code: string, solution: { html: string; css: string }) =>
    api.post<SubmissionOutcome>(`/practice/challenges/${encodeURIComponent(code)}/submissions`, solution),
};
