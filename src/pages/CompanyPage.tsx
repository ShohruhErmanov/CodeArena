import { Route } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { useCompany } from "@/features/companies/api";
import { CompanyFrame, Points, Section, Stages, VacancyRows } from "@/features/companies/parts";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { useT } from "@/i18n";
import { placeText } from "@/i18n/world";

/** One fictional company: what it does, who works there, how it chooses people and what it offers. */
export default function CompanyPage() {
  const t = useT();
  const navigate = useNavigate();
  const { code = "" } = useParams();
  const { data: c, error } = useCompany(code);
  if (!c) return <CompanyFrame ready={false} error={error} />;
  const place = LOCATIONS_BY_ID.get(c.buildingId);
  const showWay = async () => {
    if (!place) return;
    // The ground of the whole city comes with it; a page of text does not need that before it is asked for.
    const { navigateToPoint } = await import("@/features/navigation/destination");
    navigateToPoint(place.point[0], place.point[1], { kind: "location", id: place.id });
    void navigate("/");
  };
  return (
    <CompanyFrame ready>
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-semibold tracking-wide sm:text-5xl">{c.name}</h1>
          <p className="mt-3 text-xl leading-snug">{c.tagline}</p>
        </div>
        {place && (
          <div className="grid justify-items-start gap-2 text-sm">
            <p><span className="text-muted">{t("companies.company.rooms")}</span><br />{placeText(t, place.id, "name", place.name)}</p>
            <Button variant="secondary" size="sm" onClick={() => void showWay()}><Route /> {t("companies.company.route")}</Button>
          </div>
        )}
      </header>

      <Section title={t("companies.company.vacancies")}>
        {c.vacancies.length === 0 ? <p className="text-muted">{t("companies.vacancies.none")}</p> : <VacancyRows vacancies={c.vacancies} />}
      </Section>

      <div className="grid gap-8 md:grid-cols-2">
        <Section title={t("companies.company.about")}><p className="text-foreground/85">{c.about}</p></Section>
        <Section title={t("companies.company.product")}>
          <p className="text-foreground/85">{c.product}</p>
          <p className="text-sm"><span className="text-muted">{t("companies.company.technologies")}: </span>{c.technologies.join(", ")}</p>
        </Section>
        <Section title={t("companies.company.culture")}><Points items={c.culture} /></Section>
        <Section title={t("companies.company.stages")}><Stages stages={c.hiringStages} /></Section>
        <Section title={t("companies.company.ai")}><p className="text-foreground/85">{c.aiRule}</p></Section>
      </div>

      <Section title={t("companies.company.people")}>
        <ul className="border-t border-line">
          {c.departments.map((d) => (
            <li key={d.code} className="grid gap-x-8 gap-y-3 border-b border-line py-5 sm:grid-cols-[14rem_minmax(0,1fr)]">
              <div>
                <h3 className="font-medium">{d.name}</h3>
                <p className="mt-1 text-sm text-muted">{d.about}</p>
              </div>
              <ul className="grid gap-4">
                {c.people.filter((p) => p.department === d.code).map((p) => (
                  <li key={p.code}>
                    <p><span className="font-medium">{p.name}</span>, <span className="text-muted">{p.title}</span></p>
                    <p className="max-w-[65ch] text-sm text-foreground/85">{p.says}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>
    </CompanyFrame>
  );
}
