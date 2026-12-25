import { api } from "@/lib/api/client";
import type { OutfitId, SkinToneId } from "@/features/avatar/types/avatar";

export type UserRole = "STUDENT" | "MENTOR" | "COMPANY_OWNER" | "ADMIN" | "SUPER_ADMIN";
export type RankCode = "INTERN" | "JUNIOR" | "MIDDLE" | "SENIOR" | "TECH_LEAD" | "PRINCIPAL" | "DISTINGUISHED";
export type RequirementKind =
  | "MIN_XP"
  | "MIN_REP"
  | "VERIFIED_SKILLS"
  | "VERIFIED_PROJECTS"
  | "MIN_AVERAGE_CODE_QUALITY"
  | "TECHNICAL_ASSESSMENT"
  | "ACTIVE_WEEKS"
  | "MENTOR_APPROVAL";

export interface RankSummary {
  code: RankCode;
  level: number;
  title: string;
}

export interface Rank extends RankSummary {
  description: string;
}

export interface AvatarConfig {
  outfit: OutfitId;
  skinTone: SkinToneId;
}

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
  profile: { id: string; displayName: string; avatar: AvatarConfig; rank: RankSummary } | null;
}

export interface DeveloperProfile {
  id: string;
  displayName: string;
  headline: string | null;
  avatar: AvatarConfig;
  rank: RankSummary;
  /** All XP ever earned: ranks count this. */
  xp: number;
  /** What is left of it to spend. */
  xpBalance: number;
  rep: number;
  role: UserRole;
  memberSince: string;
}

export interface RequirementCheck {
  kind: RequirementKind;
  description: string;
  met: boolean;
  current: number | boolean | null;
  required: number | boolean;
  /** Rule parameters (absent from older servers): used to word the requirement in the interface language. */
  params?: unknown;
}

export interface PromotionEvaluation {
  eligible: boolean;
  checks: RequirementCheck[];
  pendingCapabilities: RequirementKind[];
}

export interface CareerEvent {
  id: string;
  eventType: "JOINED" | "PROMOTED" | "RANK_ADJUSTED";
  note: string | null;
  createdAt: string;
  fromRank: { code: RankCode; title: string } | null;
  toRank: { code: RankCode; title: string } | null;
}

export interface Career {
  rank: Rank;
  xp: number;
  rep: number;
  nextRank: Rank | null;
  evaluation: PromotionEvaluation | null;
  history: CareerEvent[];
}

export interface LadderRank extends Rank {
  requirements: Array<{ kind: RequirementKind; params: Record<string, unknown>; description: string }>;
}

export const developerApi = {
  register: (input: { email: string; password: string; displayName: string }) => api.post<SessionUser>("/auth/register", input),
  login: (input: { email: string; password: string }) => api.post<SessionUser>("/auth/login", input),
  logout: () => api.post<{ signedOut: boolean }>("/auth/logout"),
  me: () => api.get<SessionUser>("/auth/me"),
  /** 200 with null for visitors: no 401 noise on every page load. */
  session: () => api.get<SessionUser | null>("/auth/session"),
  profile: () => api.get<DeveloperProfile>("/developer/profile"),
  updateProfile: (input: { displayName?: string; headline?: string; avatar?: AvatarConfig }) =>
    api.patch<DeveloperProfile>("/developer/profile", input),
  career: () => api.get<Career>("/developer/career"),
  requestPromotion: () => api.post<{ rank: RankSummary; evaluation: PromotionEvaluation }>("/developer/career/promotions"),
  ranks: () => api.get<LadderRank[]>("/career/ranks"),
};
