import { Building2, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Coins } from "@/features/economy/components/Coins";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useTenant, useVacancies, type HiringStage, type Vacancy } from "./api";
import { companyPath, vacancyPath } from "./paths";

/** Stands on every page and panel with company records. */
export function FictionalNote({ className }: { className?: string }) {
  const t = useT();
  return (
    <p className={cn("flex gap-2.5 rounded-lg border border-line bg-surface-solid px-4 py-3 text-sm text-muted", className)}>
      <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blue-200" />
      {t("companies.notice")}
    </p>
  );
}

/** Frame of the company pages: the note first, then the page, or why there is none. */
export function CompanyFrame({ error, ready, wide = false, children }: { error?: string; ready: boolean; wide?: boolean; children?: ReactNode }) {
  const t = useT();
  return (
    <main className="flex-1 overflow-y-auto">
      <div className={cn("mx-auto grid grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6", wide ? "max-w-7xl" : "max-w-5xl")}>
        <FictionalNote />
        {ready ? children : error ? (
          <div className="grid justify-items-start gap-4">
            <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{error}</p>
            <Link to="/career/companies" className={buttonVariants({ variant: "secondary" })}>{t("companies.vacancies.companies")}</Link>
          </div>
        ) : (
          <p role="status" className="py-12 text-center text-sm text-muted">{t("companies.loading")}</p>
        )}
      </div>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid content-start gap-3">
      <h2 className="font-display text-xl font-semibold tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

export function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="grid max-w-[70ch] gap-2 text-foreground/85">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The steps from an application to the decision, in the company's order. */
export function Stages({ stages }: { stages: readonly HiringStage[] }) {
  const t = useT();
  return (
    <ol className="grid max-w-[70ch] gap-4">
      {stages.map((stage, i) => (
        <li key={stage} className="flex gap-3">
          <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line-strong font-display text-sm font-semibold tabular-nums">{i + 1}</span>
          <div>
            <p className="font-medium">{t(`companies.stage.${stage}.name`)}</p>
            <p className="text-sm text-muted">{t(`companies.stage.${stage}.about`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function VacancyRows({ vacancies, withCompany = false }: { vacancies: readonly Vacancy[]; withCompany?: boolean }) {
  const t = useT();
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-surface-solid">
      {vacancies.map((v) => (
        <li key={v.code}>
          <Link to={vacancyPath(v.code)} className="grid gap-x-6 gap-y-1 px-4 py-4 hover:bg-white/5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                {v.title}
                {!v.isOpen && <Badge>{t("companies.vacancy.closed")}</Badge>}
              </p>
              <p className="mt-1 max-w-[65ch] text-sm text-foreground/80">{v.summary}</p>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 text-sm sm:block sm:text-right">
              <Coins from={v.pay.min} value={v.pay.max} className="font-semibold" />
              <p className="text-muted">{withCompany && <>{v.company.name}, </>}{withCompany ? t(`companies.format.${v.format}`).toLowerCase() : t(`companies.format.${v.format}`)}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Which company has rooms in this building, with the way to its pages. Nothing for a building without one, or without the server. */
export function TenantNote({ buildingId, className }: { buildingId: string; className?: string }) {
  const t = useT();
  const tenant = useTenant(buildingId);
  if (!tenant) return null;
  return (
    <section className={cn("rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm", className)}>
      <p className="flex gap-2.5 font-medium">
        <Building2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
        {t("companies.tenant", { name: tenant.name })}
      </p>
      <p className="mt-1 text-foreground/85">{tenant.tagline}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to={companyPath(tenant.code)} className={buttonVariants({ variant: "secondary", size: "sm" })}>{t("companies.company.page", { name: tenant.name })}</Link>
        <span className="text-muted">{t("companies.openings", { count: tenant.openVacancies })}</span>
      </div>
      <p className="mt-3 text-xs text-muted">{t("companies.notice")}</p>
    </section>
  );
}

/** Every open vacancy, as a program of the computer at home. */
export function OpenVacancies() {
  const t = useT();
  const { data, error } = useVacancies();
  if (!data) return <p role={error ? "alert" : "status"} className="text-sm text-muted">{error ?? t("companies.loading")}</p>;
  return (
    <div className="grid gap-4">
      <FictionalNote className="bg-transparent" />
      <VacancyRows withCompany vacancies={data.vacancies.filter((v) => v.isOpen)} />
    </div>
  );
}
