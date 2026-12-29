import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useVacancy, type VacancyDetail } from "@/features/companies/api";
import { CompanyFrame, Points, Section, Stages } from "@/features/companies/parts";
import { companyPath, vacancyPath } from "@/features/companies/paths";
import { Coins } from "@/features/economy/components/Coins";
import { JobLink } from "@/features/employment/OfferView";
import { recruitmentApi, useStanding, type Standing } from "@/features/recruitment/api";
import { SkillEvidence } from "@/features/recruitment/parts";
import { applicationPath } from "@/features/recruitment/paths";
import { useSessionStore } from "@/features/session/sessionStore";
import { useI18n } from "@/i18n";
import { levelName, skillName } from "@/i18n/content";
import { describeApiError } from "@/lib/api/client";

/** The one next step towards this vacancy: sign in, begin, go on, or wait. */
function Apply({ vacancy, standing }: { vacancy: VacancyDetail; standing?: Standing }) {
  const { t, dateTime } = useI18n();
  const navigate = useNavigate();
  const visitor = useSessionStore((s) => s.status === "anonymous");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const begin = async () => {
    setBusy(true);
    try {
      void navigate(applicationPath((await recruitmentApi.open(vacancy.code)).id));
    } catch (e) {
      setProblem(describeApiError(e));
      setBusy(false);
    }
  };
  const last = standing?.application;
  const over = !last || ["REJECTED", "WITHDRAWN", "OFFER_DECLINED", "OFFER_ACCEPTED"].includes(last.state);
  if (last && !over) return <Link to={applicationPath(last.id)} className={buttonVariants()}>{t("recruitment.apply.resume")}</Link>;
  if (!vacancy.isOpen) return null;
  if (!vacancy.applicationsOpen) return <p className="border-t border-line pt-4 text-sm">{t("companies.vacancy.applyLater")}</p>;
  if (visitor) return <Link to={`/signin?next=${encodeURIComponent(vacancyPath(vacancy.code))}`} className={buttonVariants()}>{t("recruitment.apply.signIn")}</Link>;
  if (!standing) return null;
  if (standing.worksHere) return <div className="grid justify-items-start gap-3 border-t border-line pt-4"><p className="text-sm">{t("recruitment.apply.worksHere")}</p><JobLink /></div>;
  return (
    <div className="grid gap-3">
      {standing.canApplyAt ? <p className="text-sm">{t("recruitment.apply.again", { date: dateTime(standing.canApplyAt) })}</p> : <Button disabled={busy} onClick={() => void begin()}>{t("recruitment.apply.begin")}</Button>}
      {last && <Link to={applicationPath(last.id)} className="text-sm underline underline-offset-4">{t("recruitment.apply.resume")}</Link>}
      {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
    </div>
  );
}

/** One vacancy, with its skills beside what the player's records show. */
export default function VacancyPage() {
  const { t, number } = useI18n();
  const { code = "" } = useParams();
  const { data: v, error } = useVacancy(code);
  const visitor = useSessionStore((s) => s.status === "anonymous");
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const { data: standing } = useStanding(signedIn ? code : null);
  if (!v) return <CompanyFrame ready={false} error={error} />;
  const facts = [
    [t("companies.vacancy.format"), t(`companies.format.${v.format}`)],
    [t("companies.vacancy.level"), v.kind === "INTERNSHIP" ? t("companies.kind.INTERNSHIP") : t(`career.level.${v.level}`)],
    [t("companies.vacancy.department"), v.department],
  ] as const;
  return (
    <CompanyFrame ready>
      <header>
        <Link to={companyPath(v.company.code)} className="text-lg text-blue-200 underline-offset-4 hover:underline">{v.company.name}</Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-3 font-display text-3xl font-semibold tracking-wide sm:text-4xl">
          {v.title}
          {!v.isOpen && <Badge>{t("companies.vacancy.closed")}</Badge>}
        </h1>
        <p className="mt-3 max-w-[65ch] text-lg leading-snug">{v.summary}</p>
      </header>

      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid content-start gap-8">
          <Section title={t("companies.vacancy.duties")}><Points items={v.duties} /></Section>
          <Section title={t("companies.vacancy.expectations")}><Points items={v.expectations} /></Section>
          <Section title={t("companies.vacancy.skills")}>
            {standing ? <SkillEvidence eligibility={standing.eligibility} /> : (
              <ul className="divide-y divide-line border-y border-line">
                {v.skills.map((s) => (
                  <li key={s.code} className="py-2.5">
                    <Link to={`/skills/${s.code}`} className="font-medium underline-offset-4 hover:underline">{skillName(t, s)}</Link>
                    <span className="text-sm text-muted">, {levelName(t, s.level)}. {t(s.required ? "companies.vacancy.required" : "companies.vacancy.extra")}</span>
                  </li>
                ))}
              </ul>
            )}
            {visitor && <p className="text-sm"><Link className="underline underline-offset-4" to={`/signin?next=${encodeURIComponent(vacancyPath(v.code))}`}>{t("companies.vacancy.signIn")}</Link></p>}
          </Section>
          <Section title={t("companies.company.stages")}><Stages stages={v.hiringStages} /></Section>
          <Section title={t("companies.company.ai")}><p className="max-w-[70ch] text-foreground/85">{v.aiRule}</p></Section>
        </div>

        <aside className="grid content-start gap-5 rounded-xl border border-line bg-surface-solid p-5 max-md:row-start-1">
          <div>
            <p className="text-sm text-muted">{t("companies.vacancy.pay")}</p>
            <Coins from={v.pay.min} value={v.pay.max} className="font-display text-2xl font-semibold" />
            <p className="mt-1 text-sm text-muted">{t("companies.vacancy.payHint", { bonus: number(v.pay.ticketBonus) })}</p>
          </div>
          <dl className="grid gap-3 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <Apply vacancy={v} standing={standing} />
        </aside>
      </div>
    </CompanyFrame>
  );
}
