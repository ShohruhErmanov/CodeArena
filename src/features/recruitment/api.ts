import { useCallback, useEffect, useRef, useState } from "react";
import type { EmploymentLevel } from "@/features/career/api";
import { useCareerStore } from "@/features/career/store";
import type { HiringStage, VacancyRole } from "@/features/companies/api";
import type { PracticeTrack } from "@/features/practice/api";
import type { SkillLevel } from "@/features/skills/api";
import { useI18n } from "@/i18n";
import { api, describeApiError } from "@/lib/api/client";

/** The CV and job applications. The server scores, decides and keeps every key; the client only shows what it is given. */
export type LanguageLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2" | "NATIVE";
export const LANGUAGE_LEVELS: readonly LanguageLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2", "NATIVE"];
export interface Period { from: number; to: number | null }
export interface Education extends Period { place: string; subject: string }
export interface Experience extends Period { place: string; role: string; about: string }
export interface ResumeContent {
  objective: string;
  skills: string[];
  education: Education[];
  experience: Experience[];
  languages: { name: string; level: LanguageLevel }[];
  githubUrl: string | null;
  portfolioUrl: string | null;
}
/** What the records of CodeArena show; the player cannot write it. */
export interface CareerFacts {
  name: string;
  headline: string | null;
  skills: { code: string; name: string; level: SkillLevel; verifiedAt: string }[];
  certificates: { title: string; score: number; passedAt: string }[];
  practice: { track: PracticeTrack; completed: number }[];
  projects: { title: string; about: string; skills: string[]; verifiedAt: string }[];
}
export type ResumeGap = "OBJECTIVE" | "SKILL" | "LANGUAGE";
export interface Resume {
  content: ResumeContent | null;
  version: number;
  updatedAt: string | null;
  facts: CareerFacts;
  missing: ResumeGap[];
  skillOptions: { code: string; name: string }[];
}

export type ApplicationState =
  | "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "SHORTLISTED" | "ASSESSMENT_REQUIRED" | "ASSESSMENT_IN_PROGRESS" | "INTERVIEW_SCHEDULED" | "INTERVIEW_COMPLETED"
  | "OFFER_PENDING" | "OFFER_ACCEPTED" | "OFFER_DECLINED" | "REJECTED" | "WITHDRAWN";
export type Proof = "VERIFIED" | "PROJECT" | "TEST" | "PRACTICE";
export interface SkillStanding { code: string; name: string; level: SkillLevel; required: boolean; tracks: PracticeTrack[]; proof: Proof | null }
export interface Eligibility { eligible: boolean; needed: number; covered: number; skills: SkillStanding[]; /** The level of the position beside the player's own. */ level: { asked: EmploymentLevel; reached: EmploymentLevel; met: boolean } }
export interface Standing {
  open: boolean;
  /** The player has a job at this company already. */
  worksHere: boolean;
  application: { id: string; state: ApplicationState } | null;
  canApplyAt: string | null;
  missing: ResumeGap[];
  eligibility: Eligibility;
}

export interface ApplicationSummary {
  id: string;
  state: ApplicationState;
  attempt: number;
  createdAt: string;
  submittedAt: string | null;
  decidedAt: string | null;
  vacancy: { code: string; title: string; role: VacancyRole; kind: "JOB" | "INTERNSHIP"; pay: { min: number; max: number; ticketBonus: number } };
  company: { code: string; name: string; buildingId: string };
  progress: { done: number; of: number };
}

export type Question = { code: string; text: string } & (
  | { type: "choose"; options: string[]; snippet?: string }
  | { type: "say"; options: string[] }
  | { type: "order"; options: string[] }
  | { type: "line"; lines: string[] }
);
/** Index of an option or line, or the order of the items. */
export type AnswerValue = number | number[];
export interface Submission { at: string; code: string; passed: string[]; score: number }
export interface TaskPart {
  title: string;
  instructions: string;
  environment: "DOM" | "JS" | "EXPRESS";
  page: string;
  css: string;
  starter: string;
  requirements: { id: string; label: string }[];
}
export interface CurrentTask {
  type: "task";
  title: string;
  intro: string;
  part: number;
  parts: string[];
  current: TaskPart;
  submissions: Submission[];
  left: number;
  hint: string | null;
  hintCost: number | null;
}
export type Current = { type: "questions"; questions: Question[] } | CurrentTask;

export type ScorePart = "screening" | "assessment" | "pairing" | "interview";
export interface Stage {
  position: number;
  kind: HiringStage;
  state: "WAITING" | "IN_PROGRESS" | "COMPLETED";
  score: number | null;
  startedAt: string | null;
  completedAt: string | null;
  part: ScorePart;
  isTask: boolean;
  person: { name: string; title: string } | null;
  /** Of a finished talk: how it went for each skill, never which question was wrong. */
  skills?: { skill: string; right: number; asked: number }[];
  /** Of finished code. */
  task?: string;
  parts?: { score: number; hint: boolean; requirements: { label: string; passed: boolean }[] }[];
}
export interface Outcome {
  result: "JOB" | "INTERNSHIP" | "IMPROVE" | "REJECTED";
  total: number;
  parts: { part: ScorePart; score: number; weight: number }[];
  weak: ScorePart[];
  weakSkills: { code: string; tracks: PracticeTrack[] }[];
  internship: { code: string; title: string } | null;
}
export interface Application extends ApplicationSummary {
  fictional: true;
  letter: string;
  aiRule: string;
  standing: { missing: ResumeGap[]; eligibility: Eligibility; open: boolean } | null;
  resume: { version: number; content: ResumeContent; facts: CareerFacts } | null;
  stages: Stage[];
  current: Current | null;
  canStart: boolean;
  canWithdraw: boolean;
  outcome: Outcome | null;
  canApplyAt: string | null;
}

const of = (id: string) => `/applications/${encodeURIComponent(id)}`;
export const recruitmentApi = {
  saveResume: (content: ResumeContent) => api.put<Resume>("/resume", content),
  open: (vacancyCode: string) => api.post<Application>("/applications", { vacancyCode }),
  saveLetter: (id: string, letter: string) => api.put<Application>(`${of(id)}/letter`, { letter }),
  submit: (id: string) => api.post<Application>(`${of(id)}/submit`),
  withdraw: (id: string) => api.post<Application>(`${of(id)}/withdraw`),
  start: (id: string) => api.post<Application>(`${of(id)}/stage/start`),
  answer: (id: string, answers: { code: string; value: AnswerValue }[]) => api.post<Application>(`${of(id)}/stage/answers`, { answers }),
  /** `codeError`: what stopped the code, when it did not run to its end. */
  hand: (id: string, part: number, code: string) => api.post<Application & { codeError: string | null }>(`${of(id)}/stage/submissions`, { part, code }),
  hint: (id: string, part: number) => api.post<Application>(`${of(id)}/stage/hint`, { part }),
  next: (id: string, part: number) => api.post<Application>(`${of(id)}/stage/next`, { part }),
};

export interface Mine<T> {
  data?: T;
  error?: string;
  /** Takes the newer record a change was answered with. */
  accept: (data: T) => void;
  reload: () => void;
}
/** A record of the signed-in player. Unlike the public pages nothing is kept: the next account must not see it. */
export function useMine<T>(path: string | null): Mine<T> {
  const { locale } = useI18n();
  const [answer, setAnswer] = useState<{ path?: string; data?: T; error?: string }>({});
  const [round, setRound] = useState(0);
  /** A reading that began before a change must not undo it. */
  const change = useRef(0);
  useEffect(() => {
    if (path === null) return;
    let current = true;
    const before = change.current;
    const fresh = () => current && before === change.current;
    api.get<T>(path).then(
      (data) => fresh() && setAnswer({ path, data }),
      (e: unknown) => fresh() && setAnswer((a) => ({ path, data: a.path === path ? a.data : undefined, error: describeApiError(e) })),
    );
    return () => {
      current = false;
    };
  }, [path, locale, round]);
  const accept = useCallback((data: T) => {
    change.current += 1;
    setAnswer({ path: path!, data });
    // The tutorial and the messages follow what was just done.
    void useCareerStore.getState().load();
  }, [path]);
  const reload = useCallback(() => setRound((r) => r + 1), []);
  const own = answer.path === path;
  return { data: own ? answer.data : undefined, error: own ? answer.error : undefined, accept, reload };
}

export const useResume = () => useMine<Resume>("/resume");
export const useApplications = () => useMine<{ applications: ApplicationSummary[] }>("/applications");
export const useApplication = (id: string) => useMine<Application>(of(id));
export const useStanding = (vacancyCode: string | null) => useMine<Standing>(vacancyCode === null ? null : `/applications/standing/${encodeURIComponent(vacancyCode)}`);
