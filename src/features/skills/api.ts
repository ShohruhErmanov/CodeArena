import { api } from "@/lib/api/client";
import type { RankCode } from "@/features/developer/api";

export type SkillLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
export type LevelStatus = "VERIFIED" | "IN_REVIEW" | "AVAILABLE" | "LOCKED";
export type AssessmentKind = "MULTIPLE_CHOICE" | "PRACTICAL_CODE";
export type VerificationStatus = "PENDING_REVIEW" | "APPROVED" | "REJECTED" | "WITHDRAWN";
export type ReviewDecision = "APPROVED" | "REJECTED";

export const LEVEL_NAMES: Record<SkillLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
};

export interface EligibilityReason {
  code: string;
  message: string;
  /** Values in the message, for rendering it in the interface language. */
  params?: Record<string, string | number>;
}

export interface SkillLevelView {
  level: SkillLevel;
  number: number;
  name: string;
  description: string;
  requiresAssessment: boolean;
  requiresEvidence: boolean;
  requiresMentorReview: boolean;
  assessment: { id: number; kind: AssessmentKind; title: string; timeLimitSeconds: number | null; passingScore: number } | null;
  /** Present for signed-in developers only. */
  status?: LevelStatus;
  eligibility?: { allowed: boolean; reasons: EligibilityReason[] };
}

export interface SkillView {
  code: string;
  name: string;
  description: string;
  category: { code: string; name: string };
  learningObjectives: string[];
  prerequisites: Array<{ skillCode: string; skillName: string; level: SkillLevel; met: boolean | null }>;
  /** undefined for visitors, null when signed in without a verified level. */
  myLevel?: { level: SkillLevel; number: number; name: string } | null;
  levels: SkillLevelView[];
}

export interface CategoryTree {
  code: string;
  name: string;
  description: string;
  skills: SkillView[];
}

export interface MySkills {
  verified: Array<{ level: SkillLevel; levelNumber: number; levelName: string; verifiedAt: string; skill: { code: string; name: string; category: { code: string; name: string } } }>;
  verificationRequests: Array<{
    id: string;
    level: SkillLevel;
    status: VerificationStatus;
    createdAt: string;
    decidedAt: string | null;
    evidenceUrl: string | null;
    skill: { code: string; name: string };
    latestReview: { decision: ReviewDecision; feedback: string; createdAt: string } | null;
  }>;
}

export interface ProgressEvent {
  id: string;
  eventType: "ASSESSMENT_PASSED" | "ASSESSMENT_FAILED" | "VERIFICATION_REQUESTED" | "VERIFICATION_WITHDRAWN" | "VERIFICATION_REJECTED" | "LEVEL_VERIFIED";
  level: SkillLevel | null;
  note: string | null;
  createdAt: string;
  attemptId: string | null;
  requestId: string | null;
  skill: { code: string; name: string } | null;
}

export interface QuestionResult {
  questionId: number;
  correct: boolean;
  pointsAwarded: number;
  pointsPossible: number;
}

export interface PracticalTestResult {
  index: number;
  hidden: boolean;
  passed: boolean;
  input?: unknown[];
  expected?: unknown;
  actual?: string;
  error?: string;
}

export interface AttemptView {
  id: string;
  status: "IN_PROGRESS" | "SCORED" | "EXPIRED";
  startedAt: string;
  expiresAt: string | null;
  submittedAt: string | null;
  serverTime: string;
  assessment: {
    id: number;
    title: string;
    instructions: string;
    kind: AssessmentKind;
    purpose: "SKILL_LEVEL" | "RANK_TECHNICAL";
    passingScore: number;
    timeLimitSeconds: number | null;
    skill: { code: string; name: string } | null;
    level: { level: SkillLevel; name: string } | null;
    targetRank: { code: RankCode; title: string } | null;
  };
  questions: Array<{ id: number; prompt: string; options: Array<{ id: string; text: string }>; multiple: boolean; points: number }>;
  practical: { description?: string; signature?: string; maxSourceLength: number; language: string; functionName: string; starterCode: string; examples: Array<{ input: unknown[]; expected: unknown }>; hiddenTestCount: number } | null;
  score: number | null;
  passed: boolean | null;
  result:
    | { earnedPoints: number; totalPoints: number; questions: QuestionResult[] }
    | { runner: string; message?: string; tests: PracticalTestResult[] }
    | null;
  submission: { answers?: Array<{ questionId: number; optionIds: string[] }>; code?: string } | null;
  verificationRequest: { id: string; status: VerificationStatus } | null;
  levelVerified?: boolean;
}

export interface AttemptSummary {
  id: string;
  status: AttemptView["status"];
  score: number | null;
  passed: boolean | null;
  startedAt: string;
  submittedAt: string | null;
  verificationRequest: { id: string; status: VerificationStatus } | null;
  assessment: { id: number; title: string; kind: AssessmentKind; purpose: AttemptView["assessment"]["purpose"]; level: SkillLevel | null; skill: { code: string; name: string } | null; targetRank: { code: RankCode; title: string } | null };
}

export interface RankAssessment {
  id: number;
  title: string;
  kind: AssessmentKind;
  timeLimitSeconds: number | null;
  passingScore: number;
  targetRank: { code: RankCode; title: string; level: number };
  passed: boolean;
  open: boolean;
}

export interface ReviewQueueItem {
  id: string;
  level: SkillLevel;
  levelName: string;
  status: VerificationStatus;
  createdAt: string;
  evidenceUrl: string | null;
  skill: { code: string; name: string; category: { name: string } };
  developer: { displayName: string; rank: { title: string } } | null;
  attempt: { score: number | null } | null;
}

export interface ReviewDetail {
  id: string;
  status: VerificationStatus;
  level: SkillLevel;
  levelName: string;
  createdAt: string;
  decidedAt: string | null;
  evidenceUrl: string | null;
  evidenceNotes: string | null;
  requirement: { description: string; requiresEvidence: boolean; requiresMentorReview: boolean } | null;
  skill: { code: string; name: string; description: string; learningObjectives: string[] };
  developer: { displayName: string; rank: { title: string } } | null;
  attempt: {
    id: string;
    score: number | null;
    passed: boolean | null;
    submittedAt: string | null;
    submission: AttemptView["submission"];
    result: AttemptView["result"];
    assessment: { title: string; kind: AssessmentKind; passingScore: number; questions: Array<{ id: number; prompt: string }> };
  } | null;
  reviews: Array<{ decision: ReviewDecision; feedback: string; createdAt: string; reviewer: string }>;
}

const q = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined) search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const skillsApi = {
  tree: () => api.get<CategoryTree[]>("/skills/tree"),
  skill: (code: string) => api.get<SkillView>(`/skills/${encodeURIComponent(code)}`),
  mine: () => api.get<MySkills>("/developer/skills"),
  history: (page = 1) => api.page<ProgressEvent>(`/developer/skills/history${q({ page, pageSize: 25 })}`),
  attempts: (page = 1) => api.page<AttemptSummary>(`/developer/assessment-attempts${q({ page, pageSize: 25 })}`),
  rankAssessments: () => api.get<RankAssessment[]>("/developer/rank-assessments"),
  startAttempt: (assessmentId: number) => api.post<AttemptView>(`/assessments/${assessmentId}/attempts`),
  attempt: (id: string) => api.get<AttemptView>(`/assessment-attempts/${id}`),
  /** Only answers or code: the server scores it. */
  submit: (id: string, body: { answers?: Array<{ questionId: number; optionIds: string[] }>; code?: string }) =>
    api.post<AttemptView>(`/assessment-attempts/${id}/submission`, body),
  requestVerification: (body: { attemptId: string; evidenceUrl?: string; evidenceNotes?: string }) =>
    api.post<{ id: string }>("/developer/skill-verifications", body),
  withdrawVerification: (id: string) => api.post<{ id: string }>(`/developer/skill-verifications/${id}/withdrawal`),
  reviewQueue: (status: VerificationStatus, page = 1) => api.page<ReviewQueueItem>(`/mentor/skill-reviews${q({ status, page, pageSize: 25 })}`),
  review: (id: string) => api.get<ReviewDetail>(`/mentor/skill-reviews/${id}`),
  decide: (id: string, body: { decision: ReviewDecision; feedback: string }) => api.post<{ id: string; status: string }>(`/mentor/skill-reviews/${id}/decision`, body),
};

export function isReviewer(role: string | undefined): boolean {
  return role === "MENTOR" || role === "ADMIN" || role === "SUPER_ADMIN";
}
