import { useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useVacancies, type VacancyRole } from "@/features/companies/api";
import { CompanyFrame, VacancyRows } from "@/features/companies/parts";
import { APPLICATIONS_PATH } from "@/features/recruitment/paths";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

const ROLES: readonly (VacancyRole | null)[] = [null, "FRONTEND", "BACKEND", "FULLSTACK"];

/** All vacancies of the fictional companies, by role. */
export default function VacanciesPage() {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const { data, error } = useVacancies();
  const [role, setRole] = useState<VacancyRole | null>(null);
  const shown = data?.vacancies.filter((v) => role === null || v.role === role) ?? [];
  return (
    <CompanyFrame ready={!!data} error={error}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("companies.vacancies.title")}</h1>
          <p className="mt-2 text-foreground/85">{t("companies.vacancies.lead")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {signedIn && <Link to={APPLICATIONS_PATH} className={buttonVariants({ variant: "secondary" })}>{t("recruitment.mine")}</Link>}
          <Link to="/career/companies" className={buttonVariants({ variant: "secondary" })}>{t("companies.vacancies.companies")}</Link>
        </div>
      </header>
      <div className="grid gap-4">
        <ul className="flex flex-wrap gap-1.5">
          {ROLES.map((r) => (
            <li key={r}>
              <button
                type="button"
                aria-pressed={role === r}
                onClick={() => setRole(r)}
                className={cn("rounded-md border px-3 py-1.5 text-sm", role === r ? "border-primary bg-primary/15 text-foreground" : "border-line text-muted hover:border-line-strong hover:text-foreground")}
              >
                {r === null ? t("companies.vacancies.allRoles") : t(`companies.role.${r}`)}
              </button>
            </li>
          ))}
        </ul>
        {shown.length === 0 ? <p className="text-muted">{t("companies.vacancies.none")}</p> : <VacancyRows withCompany vacancies={shown} />}
      </div>
    </CompanyFrame>
  );
}
