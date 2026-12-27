import { Check, Circle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { useVacancy } from "@/features/companies/api";
import { CompanyFrame, Points, Section, Stages } from "@/features/companies/parts";
import { companyPath, vacancyPath } from "@/features/companies/paths";
import { Coins } from "@/features/economy/components/Coins";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type SkillLevel } from "@/features/skills/api";
import { useI18n } from "@/i18n";
import { levelName, skillName } from "@/i18n/content";
import { cn } from "@/lib/utils";

const LEVELS: readonly SkillLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];

/** Verified level of each of the player's skills; null for visitors and while it is not known. */
function useVerified(): Map<string, SkillLevel> | null {
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const [levels, setLevels] = useState<Map<string, SkillLevel> | null>(null);
  useEffect(() => {
    if (!signedIn) return;
    let current = true;
    skillsApi.mine().then(
      ({ verified }) => current && setLevels(new Map(verified.map((v) => [v.skill.code, v.level]))),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [signedIn]);
  return signedIn ? levels : null;
}

/** One vacancy, with its skills beside those the player has had verified. */
export default function VacancyPage() {
  const { t, number } = useI18n();
  const { code = "" } = useParams();
  const { data: v, error } = useVacancy(code);
  const visitor = useSessionStore((s) => s.status === "anonymous");
  const verified = useVerified();
  if (!v) return <CompanyFrame ready={false} error={error} />;
  const has = (skill: { code: string; level: SkillLevel }) => {
    const level = verified?.get(skill.code);
    return level !== undefined && LEVELS.indexOf(level) >= LEVELS.indexOf(skill.level);
  };
  const missing = v.skills.filter((s) => s.required && !has(s)).length;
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
            <ul className="divide-y divide-line border-y border-line">
              {v.skills.map((s) => (
                <li key={s.code} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2.5">
                  <span>
                    <Link to={`/skills/${s.code}`} className="font-medium underline-offset-4 hover:underline">{skillName(t, s)}</Link>
                    <span className="text-sm text-muted">, {levelName(t, s.level)}. {t(s.required ? "companies.vacancy.required" : "companies.vacancy.extra")}</span>
                  </span>
                  {verified && (
                    <span className={cn("inline-flex items-center gap-1.5 text-sm", has(s) ? "text-success" : "text-muted")}>
                      {has(s) ? <Check aria-hidden="true" className="size-4" /> : <Circle aria-hidden="true" className="size-3" />}
                      {t(has(s) ? "companies.vacancy.verified" : "companies.vacancy.notYet")}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {verified && <p className="text-sm">{missing === 0 ? t("companies.vacancy.ready") : t("companies.vacancy.missing", { count: missing })}</p>}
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
          {v.isOpen && !v.applicationsOpen && <p className="border-t border-line pt-4 text-sm">{t("companies.vacancy.applyLater")}</p>}
        </aside>
      </div>
    </CompanyFrame>
  );
}
