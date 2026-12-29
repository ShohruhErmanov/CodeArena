import { useEffect, useState } from "react";
import type { EmploymentLevel } from "@/features/career/api";
import type { SkillLevel } from "@/features/skills/api";
import { useI18n } from "@/i18n";
import { api, describeApiError } from "@/lib/api/client";

/** Read-only: companies and vacancies are records of the server, invented and marked so. */
export type Industry = "ECOMMERCE" | "SAAS" | "FINTECH";
export type HiringStage = "SCREENING" | "ASSESSMENT" | "PAIRING" | "TECHNICAL_INTERVIEW" | "FINAL_INTERVIEW";
export type VacancyRole = "FRONTEND" | "BACKEND" | "FULLSTACK";

export interface CompanySummary {
  code: string;
  name: string;
  industry: Industry;
  /** Place of the city (locations registry) it has its rooms in. */
  buildingId: string;
  tagline: string;
  technologies: string[];
  openVacancies: number;
}
export type WorkFormat = "OFFICE" | "HYBRID" | "REMOTE";
export interface Vacancy {
  code: string;
  title: string;
  summary: string;
  role: VacancyRole;
  kind: "JOB" | "INTERNSHIP";
  level: EmploymentLevel;
  format: WorkFormat;
  isOpen: boolean;
  pay: { min: number; max: number; ticketBonus: number };
  company: { code: string; name: string; industry: Industry; buildingId: string };
  skills: { code: string; name: string; level: SkillLevel; required: boolean }[];
}
export interface VacancyDetail extends Vacancy {
  applicationsOpen: boolean;
  duties: string[];
  expectations: string[];
  department: string;
  tagline: string;
  aiRule: string;
  hiringStages: HiringStage[];
}
export interface CompanyPerson { code: string; department: string; staffId: string | null; name: string; title: string; says: string }
export interface Company extends Omit<CompanySummary, "openVacancies"> {
  applicationsOpen: boolean;
  about: string;
  product: string;
  culture: string[];
  aiRule: string;
  hiringStages: HiringStage[];
  departments: { code: string; name: string; about: string }[];
  people: CompanyPerson[];
  vacancies: Vacancy[];
}

export interface Answer<T> { data?: T; error?: string }
/** Last answers, so that a page seen before shows at once while it is asked for again. */
const seen = new Map<string, unknown>();

/** The server's answer to a public GET, in the reader's language. Null: nothing to ask yet. */
export function useAnswer<T>(path: string | null): Answer<T> {
  const { locale } = useI18n();
  const key = `${locale} ${path}`;
  const [answer, setAnswer] = useState<Answer<unknown> & { path?: string | null; key?: string }>({});
  useEffect(() => {
    if (path === null) return;
    let current = true;
    api.get<T>(path).then(
      (data) => {
        seen.set(key, data);
        if (current) setAnswer({ path, key, data });
      },
      (e: unknown) => current && setAnswer({ path, key, error: describeApiError(e) }),
    );
    return () => {
      current = false;
    };
  }, [path, key]);
  if (path === null) return {};
  if (answer.key === key) return { data: answer.data as T, error: answer.error };
  // Another language is on its way: the page stays, with the words it has.
  return { data: (seen.get(key) ?? (answer.path === path ? answer.data : undefined)) as T | undefined };
}

export const useCompanies = () => useAnswer<{ companies: CompanySummary[] }>("/companies");
export const useCompany = (code: string | null) => useAnswer<Company>(code === null ? null : `/companies/${encodeURIComponent(code)}`);
export const useVacancies = () => useAnswer<{ applicationsOpen: boolean; vacancies: Vacancy[] }>("/vacancies");
export const useVacancy = (code: string) => useAnswer<VacancyDetail>(`/vacancies/${encodeURIComponent(code)}`);

/** The company with rooms in this building; null: none, undefined: not known (yet). */
export function useTenant(buildingId: string): CompanySummary | null | undefined {
  const { data } = useCompanies();
  return data && (data.companies.find((c) => c.buildingId === buildingId) ?? null);
}
