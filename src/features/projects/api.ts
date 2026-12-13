import type { AvatarConfig } from "@/features/developer/api";
import { api } from "@/lib/api/client";

/**
 * Projects API (Phase 3, Slice 3.1). The server owns status, revision, ownership,
 * verification and every rule; the client only sends content and asks for transitions.
 */
export type ProjectStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type ProjectVisibility = "PRIVATE" | "PUBLIC";
export type ProjectCategory = "WEB_APP" | "MOBILE_APP" | "BACKEND_API" | "LIBRARY" | "CLI_TOOL" | "GAME" | "DATA_AI" | "DEVOPS" | "OTHER";
export type SubmissionStatus = "PENDING_REVIEW" | "APPROVED" | "CHANGES_REQUESTED" | "REJECTED" | "WITHDRAWN";
export type ReviewDecision = "APPROVED" | "CHANGES_REQUESTED" | "REJECTED";
export type VerificationState = "NOT_SUBMITTED" | "PENDING_REVIEW" | "VERIFIED" | "OUTDATED" | "CHANGES_REQUESTED" | "REJECTED" | "WITHDRAWN";
export type CriterionCode = "COMPLETENESS" | "CODE_ORGANIZATION" | "SKILL_RELEVANCE" | "DOCUMENTATION" | "FUNCTIONALITY" | "PRESENTATION";
export type CriterionRating = "MEETS" | "PARTIALLY_MEETS" | "DOES_NOT_MEET" | "NOT_ASSESSED";
export type ProjectEventType = "CREATED" | "UPDATED" | "PUBLISHED" | "RESTORED" | "ARCHIVED" | "SUBMITTED" | "WITHDRAWN" | "REVIEWED";

export interface Tag {
  code: string;
  name: string;
}

export interface ProjectContent {
  title: string;
  shortDescription: string;
  description: string;
  category: ProjectCategory | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
  technologies: Tag[];
  skills: Tag[];
}

export interface Project extends ProjectContent {
  id: string;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  revision: number;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  archivedAt: string | null;
  verification: { state: VerificationState; verifiedAt: string | null; canSubmit: boolean; submitBlockedReason: string | null };
  latestSubmission: { id: string; number: number; status: SubmissionStatus; submittedAt: string; decidedAt: string | null } | null;
  submissionCount: number;
}

export interface CriterionResult {
  criterion: CriterionCode;
  rating: CriterionRating;
  note?: string;
}

export interface Review {
  decision: ReviewDecision;
  feedback: string;
  criteria: CriterionResult[];
  createdAt: string;
  reviewer: string;
}

export interface Submission {
  id: string;
  number: number;
  revision: number;
  status: SubmissionStatus;
  snapshot: ProjectContent;
  submittedAt: string;
  decidedAt: string | null;
  review: Review | null;
}

export interface ProjectEvent {
  id: string;
  eventType: ProjectEventType;
  note: string | null;
  submissionId: string | null;
  createdAt: string;
  actor: string;
}

export interface ProjectSummary {
  total: number;
  drafts: number;
  published: number;
  archived: number;
  pendingReview: number;
  verified: number;
  recentActivity: Array<{ id: string; eventType: ProjectEventType; note: string | null; createdAt: string; project: { id: string; title: string } }>;
}

/** What the form sends. Tags are codes; the server normalises and checks them. */
export interface ProjectInput {
  title: string;
  shortDescription: string;
  description: string;
  category: ProjectCategory | null;
  technologies: string[];
  skills: string[];
  repositoryUrl: string | null;
  demoUrl: string | null;
  visibility?: ProjectVisibility;
}

export interface Developer {
  displayName: string;
  rank: { code: string; title: string };
}

export interface QueueItem {
  id: string;
  number: number;
  status: SubmissionStatus;
  submittedAt: string;
  decidedAt: string | null;
  title: string;
  shortDescription: string;
  technologies: Tag[];
  skills: Tag[];
  developer: Developer | null;
}

export interface ReviewDetail {
  id: string;
  number: number;
  status: SubmissionStatus;
  submittedAt: string;
  decidedAt: string | null;
  snapshot: ProjectContent;
  developer: Developer | null;
  criteria: Array<{ code: CriterionCode; name: string }>;
  history: Array<{ id: string; number: number; status: SubmissionStatus; submittedAt: string; decidedAt: string | null; review: Review | null }>;
}

export interface PublicProject extends ProjectContent {
  id: string;
  publishedAt: string | null;
  verified: boolean;
  verifiedAt: string | null;
}

export interface Portfolio {
  displayName: string;
  headline: string | null;
  avatar: AvatarConfig;
  rank: { code: string; level: number; title: string };
  publicProjects: number;
}

export const PROJECT_PAGE_SIZE = 12;

const q = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
};
const id = (value: string) => encodeURIComponent(value);

export const projectsApi = {
  technologies: () => api.get<Tag[]>("/projects/technologies"),
  summary: () => api.get<ProjectSummary>("/projects/summary"),
  list: (params: { status?: ProjectStatus; search?: string; page?: number }) =>
    api.page<Project>(`/projects${q({ status: params.status, search: params.search?.trim(), page: params.page, pageSize: PROJECT_PAGE_SIZE })}`),
  get: (projectId: string) => api.get<Project>(`/projects/${id(projectId)}`),
  create: (input: ProjectInput) => api.post<Project>("/projects", input),
  /** `revision` guards against overwriting an edit made in another tab. */
  update: (projectId: string, input: Partial<ProjectInput> & { revision?: number }) => api.patch<Project>(`/projects/${id(projectId)}`, input),
  publish: (projectId: string) => api.post<Project>(`/projects/${id(projectId)}/publish`),
  archive: (projectId: string) => api.post<Project>(`/projects/${id(projectId)}/archive`),
  restore: (projectId: string) => api.post<Project>(`/projects/${id(projectId)}/restore`),
  submit: (projectId: string) => api.post<{ id: string; number: number; status: SubmissionStatus }>(`/projects/${id(projectId)}/submit`),
  withdraw: (projectId: string, submissionId: string) => api.post<{ id: string; status: "WITHDRAWN" }>(`/projects/${id(projectId)}/submissions/${id(submissionId)}/withdrawal`),
  submissions: (projectId: string) => api.get<Submission[]>(`/projects/${id(projectId)}/submissions`),
  history: (projectId: string, page = 1) => api.page<ProjectEvent>(`/projects/${id(projectId)}/history${q({ page, pageSize: 25 })}`),

  reviewQueue: (status: SubmissionStatus, page = 1) => api.page<QueueItem>(`/mentor/project-submissions${q({ status, page, pageSize: 20 })}`),
  reviewDetail: (submissionId: string) => api.get<ReviewDetail>(`/mentor/project-submissions/${id(submissionId)}`),
  decide: (submissionId: string, body: { decision: ReviewDecision; feedback: string; criteria: CriterionResult[] }) =>
    api.post<{ id: string; status: SubmissionStatus; decision: ReviewDecision }>(`/mentor/project-submissions/${id(submissionId)}/review`, body),

  portfolio: (name: string) => api.get<Portfolio>(`/portfolio/${id(name)}`),
  portfolioProjects: (name: string, page = 1) => api.page<PublicProject>(`/portfolio/${id(name)}/projects${q({ page, pageSize: PROJECT_PAGE_SIZE })}`),
  portfolioProject: (name: string, projectId: string) => api.get<PublicProject>(`/portfolio/${id(name)}/projects/${id(projectId)}`),
};
