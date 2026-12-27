import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useCompanies } from "@/features/companies/api";
import { CompanyFrame } from "@/features/companies/parts";
import { companyPath } from "@/features/companies/paths";
import { useT } from "@/i18n";

/** The fictional companies of the city, one after the other as in a directory by the door. */
export default function CompaniesPage() {
  const t = useT();
  const { data, error } = useCompanies();
  return (
    <CompanyFrame ready={!!data} error={error}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("companies.list.title")}</h1>
          <p className="mt-2 text-foreground/85">{t("companies.list.lead")}</p>
        </div>
        <Link to="/career/vacancies" className={buttonVariants({ variant: "secondary" })}>{t("companies.list.all")}</Link>
      </header>
      {data?.companies.length === 0 && <p className="text-muted">{t("companies.list.none")}</p>}
      <ul className="border-t border-line">
        {data?.companies.map((c) => (
          <li key={c.code} className="border-b border-line">
            <Link to={companyPath(c.code)} className="group grid gap-x-8 gap-y-3 py-6 sm:grid-cols-[14rem_minmax(0,1fr)_auto]">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-wide group-hover:text-blue-200">{c.name}</h2>
                <p className="mt-1 text-sm text-muted">{t(`companies.industry.${c.industry}`)}</p>
              </div>
              <div>
                <p className="max-w-[55ch] text-lg leading-snug">{c.tagline}</p>
                <p className="mt-2 text-sm text-muted">{c.technologies.join(", ")}</p>
              </div>
              <p className="flex items-center gap-2 self-center text-sm">
                {t("companies.openings", { count: c.openVacancies })}
                <ArrowRight aria-hidden="true" className="size-4 text-muted" />
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </CompanyFrame>
  );
}
