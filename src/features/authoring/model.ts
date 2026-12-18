import type { AssessmentKind, AttemptView, SkillLevel } from "@/features/skills/api";
import type { RankCode } from "@/features/developer/api";
import { translate } from "@/i18n";
import { api } from "@/lib/api/client";

export const root = "/admin/assessments";
export const canAuthor = (role?: string) => role === "ADMIN" || role === "SUPER_ADMIN";
export const statuses = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
/** Kind labels in the current interface language (read on each render). */
export const kinds: Readonly<Record<AssessmentKind, string>> = {
  get MULTIPLE_CHOICE() {
    return translate("authoring.kinds.MULTIPLE_CHOICE");
  },
  get PRACTICAL_CODE() {
    return translate("authoring.kinds.PRACTICAL_CODE");
  },
};

export interface Summary {
  id: number;
  title: string;
  kind: AssessmentKind;
  skill: { code: string; name: string } | null;
  level: SkillLevel | null;
  targetRank: { code: RankCode; title: string } | null;
  version: number;
  revision: number;
  status: typeof statuses[number];
  updatedAt: string;
  _count: { questions: number; attempts: number };
}

export interface Question {
  prompt: string;
  options: { id: string; text: string }[];
  correctOptionIds: string[];
  explanation?: string;
  difficulty?: SkillLevel;
  points: number;
  multiple: boolean;
}

export interface TestCase {
  input: string;
  expected: string;
  points: number;
  hidden: boolean;
}

interface Rules {
  title: string;
  instructions: string;
  timeLimitSeconds: number | null;
  passingScore: number;
  maxAttemptsPerDay: number;
}

export interface Draft extends Rules {
  skillCode?: string;
  rankCode?: RankCode;
  level?: SkillLevel;
  kind: AssessmentKind;
  questions: Question[];
  practical?: {
    language: "javascript";
    functionName: string;
    signature: string;
    description: string;
    starterCode: string;
    maxSourceLength: number;
    tests: TestCase[];
  };
}

export type Detail = Summary & Rules & {
  questions: Question[];
  practical: (Omit<NonNullable<Draft["practical"]>, "tests"> & {
    tests: Array<{ input: unknown[]; expected: unknown; points?: number; hidden: boolean }>;
  }) | null;
};
export type Preview = Rules & Pick<Summary, "status"> & Pick<AttemptView, "questions" | "practical">;
export interface History {
  versions: Summary[];
  events: Array<{ createdAt: string; action: string; actorUserId: string; metadata: { version: number; revision: number } }>;
}

export function newQuestion(): Question {
  return { prompt: "", options: [{ id: "a", text: "" }, { id: "b", text: "" }],
    correctOptionIds: [], multiple: false, explanation: "", points: 1 };
}

export function newPractical(): NonNullable<Draft["practical"]> {
  return { language: "javascript", functionName: "solve", signature: "solve(input)",
    description: "", starterCode: "function solve(input) {\n  \n}", maxSourceLength: 20000,
    tests: [false, true].map((hidden) => ({ input: "[]", expected: "null", points: 1, hidden })) };
}

export function toDraft(row?: Detail): Draft {
  if (!row) return { title: "", instructions: "", skillCode: "", level: "BEGINNER", kind: "MULTIPLE_CHOICE",
    timeLimitSeconds: 1200, passingScore: 80, maxAttemptsPerDay: 3, questions: [] };
  const { title, instructions, kind, timeLimitSeconds, passingScore, maxAttemptsPerDay, practical } = row;
  return {
    title, instructions, kind, timeLimitSeconds, passingScore, maxAttemptsPerDay,
    ...(row.skill ? { skillCode: row.skill.code, level: row.level! } : { rankCode: row.targetRank!.code }),
    questions: row.questions.map(({ prompt, options, correctOptionIds, explanation, difficulty, points, multiple }) =>
      ({ prompt, options, correctOptionIds, explanation: explanation ?? "", difficulty: difficulty ?? undefined, points, multiple })),
    practical: practical ? {
      language: "javascript", description: practical.description ?? instructions,
      signature: practical.signature ?? practical.functionName + "(input)", functionName: practical.functionName,
      starterCode: practical.starterCode, maxSourceLength: practical.maxSourceLength ?? 20000,
      tests: practical.tests.map((t) => ({ input: JSON.stringify(t.input), expected: JSON.stringify(t.expected),
        points: t.points ?? 1, hidden: t.hidden })),
    } : undefined,
  };
}

export function payload(draft: Draft) {
  if (!draft.rankCode && !draft.skillCode) throw new Error(translate("authoring.selectTarget"));
  const p = draft.practical;
  if (!p) return draft;
  const tests = p.tests.map((t, i) => {
    try {
      const input: unknown = JSON.parse(t.input);
      if (!Array.isArray(input)) throw new Error();
      return { ...t, input, expected: JSON.parse(t.expected) as unknown };
    } catch {
      throw new Error(translate("authoring.caseJson", { n: i + 1 }));
    }
  });
  return { ...draft, practical: { ...p, tests } };
}

export const authoring = {
  list: (filters: Record<string, string>) => api.page<Summary>(root + "?" + new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value !== ""),
  )),
  detail: (id: number) => api.get<Detail>(root + "/" + id),
  preview: (id: number) => api.get<Preview>(root + "/" + id + "/preview"),
  history: (id: number) => api.get<History>(root + "/" + id + "/history"),
  validate: (id: number) => api.get<{ valid: boolean; errors: string[] }>(root + "/" + id + "/validate"),
  save: (draft: Draft, row?: Summary) => row
    ? api.put<Detail>(root + "/" + row.id, { ...payload(draft), revision: row.revision })
    : api.post<Detail>(root, payload(draft)),
  action: (row: Summary, action: "revise" | "publish" | "archive") =>
    api.post<Detail>(root + "/" + row.id + "/" + action, { revision: row.revision }),
};
