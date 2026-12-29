import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Section } from "@/features/companies/parts";
import { JobLink, OfferView } from "@/features/employment/OfferView";
import { useI18n } from "@/i18n";
import type { Application } from "./api";
import { WaysToShow } from "./parts";
import { skillOf } from "./words";

/** The decision, what it rests on, and what to do next. */
export function Result({ application: { id, outcome, state, company, vacancy, canApplyAt }, busy, onAgain, onSettled }: { application: Application; busy: boolean; onAgain: () => void; onSettled: () => void }) {
  const { t, dateTime } = useI18n();
  const over = state === "REJECTED" || state === "WITHDRAWN" || state === "OFFER_DECLINED";
  const vacancies = <Link to="/career/vacancies" className={buttonVariants({ variant: "secondary" })}>{t("recruitment.result.others")}</Link>;
  const again = over && (
    <div className="grid justify-items-start gap-3 border-t border-line pt-6">
      <p className="max-w-[70ch]">{canApplyAt ? t(outcome ? "recruitment.result.again" : "recruitment.apply.again", { date: dateTime(canApplyAt) }) : t("recruitment.result.againNow")}</p>
      <div className="flex flex-wrap gap-2">
        {!canApplyAt && <Button disabled={busy} onClick={onAgain}>{t("recruitment.result.apply")}</Button>}
        {vacancies}
      </div>
    </div>
  );
  if (!outcome) return <div className="grid gap-6"><p>{t("recruitment.result.withdrawn")}</p>{again}</div>;
  return (
    <div className="grid gap-8">
      <section className="grid gap-3">
        <h2 className="font-display text-3xl font-semibold tracking-wide">{t(`recruitment.result.${outcome.result}.title`)}</h2>
        <p className="max-w-[65ch] text-lg leading-snug">{t(`recruitment.result.${outcome.result}.text`, { company: company.name, vacancy: outcome.internship?.title ?? vacancy.title })}</p>
        {state === "WITHDRAWN" && <p>{t("recruitment.result.withdrawn")}</p>}
        {state === "OFFER_DECLINED" && <p>{t("employment.offer.declined")}</p>}
        {state === "OFFER_ACCEPTED" && <div className="grid justify-items-start gap-3"><p>{t("employment.offer.accepted")}</p><JobLink /></div>}
      </section>
      {state === "OFFER_PENDING" && <OfferView id={id} onSettled={onSettled} />}

      <section className="grid gap-4">
        <p className="flex items-baseline gap-3 font-medium">{t("recruitment.result.total")} <span className="font-display text-3xl font-semibold tabular-nums">{t("recruitment.path.score", { score: outcome.total })}</span></p>
        <ul className="grid gap-3">
          {outcome.parts.map(({ part, score, weight }) => (
            <li key={part} className="grid gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
                <span><span className="font-medium">{t(`recruitment.result.parts.${part}`)}</span><span className="text-muted">, {t("recruitment.result.share", { weight })}</span></span>
                <span className="font-semibold tabular-nums">{score}</span>
              </div>
              <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={outcome.weak.includes(part) ? "h-full bg-danger" : "h-full bg-primary"} style={{ width: `${score}%` }} /></div>
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{t("recruitment.result.how")}</p>
      </section>

      <Section title={t("recruitment.result.weak")}>
        {outcome.weakSkills.length === 0 ? <p>{t("recruitment.result.weakNone")}</p> : (
          <ul className="divide-y divide-line border-y border-line">
            {outcome.weakSkills.map(({ code, tracks }) => (
              <li key={code} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2.5"><span className="font-medium">{skillOf(t, code)}</span><WaysToShow code={code} tracks={tracks} /></li>
            ))}
          </ul>
        )}
      </Section>
      {again}
    </div>
  );
}
