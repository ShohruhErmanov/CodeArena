import { Check, CircleDashed, Lock } from "lucide-react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import type { EmploymentLevel } from "@/features/career/api";
import { Points, Section } from "@/features/companies/parts";
import { useI18n, useT, type TFunction } from "@/i18n";
import { levelName } from "@/i18n/content";
import { cn } from "@/lib/utils";
import { LEVELS, SKILLS_FOR, type Criterion, type Growth, type GrowthJob, type ReviewEvent } from "./growthApi";

/** The levels in their order: where one has been, where one is, and what is still closed. */
export function Levels({ level, closedLevels }: Pick<Growth, "level" | "closedLevels">) {
  const t = useT();
  const at = LEVELS.indexOf(level);
  return (
    <Section title={t("growth.levels")}>
      <ol className="grid max-w-xl">
        {LEVELS.map((code, i) => {
          const closed = closedLevels.includes(code);
          const said = i === at ? "growth.here" : i < at ? "growth.reached" : closed ? "growth.closed" : null;
          return (
            <li key={code} aria-current={i === at ? "step" : undefined} className={cn("grid grid-cols-[1.75rem_1fr] gap-x-3", closed && "text-muted")}>
              <span aria-hidden="true" className="grid grid-rows-[1.75rem_1fr] justify-items-center">
                <span className={cn("grid size-7 place-items-center rounded-full border", i === at ? "border-primary bg-primary text-primary-foreground" : i < at ? "border-success/60 text-success" : "border-line-strong")}>
                  {i <= at ? <Check className="size-4" /> : closed ? <Lock className="size-3.5" /> : <CircleDashed className="size-3.5" />}
                </span>
                {i < LEVELS.length - 1 && <span className="min-h-3 w-px bg-line-strong" />}
              </span>
              <span className="flex flex-wrap items-baseline justify-between gap-x-4 pt-0.5 pb-2"><span className={cn(i === at && "font-semibold")}>{t(`career.level.${code}`)}</span>{said && <span className="text-sm text-muted">{t(said)}</span>}</span>
            </li>
          );
        })}
      </ol>
      <p className="max-w-[65ch] text-sm text-muted">{t("growth.levelsNote")}</p>
    </Section>
  );
}

function label(t: TFunction, code: Criterion["code"], toLevel: EmploymentLevel | null): string {
  const skill = toLevel === "MIDDLE" ? SKILLS_FOR.MIDDLE : SKILLS_FOR.JUNIOR_PLUS;
  return t(`growth.criterion.${code}.label`, { level: levelName(t, skill) });
}

/** What a step asks for beside what the records show, and how to get what is missing. */
export function Criteria({ criteria, toLevel, advise = true }: { criteria: readonly Criterion[]; toLevel: EmploymentLevel | null; advise?: boolean }) {
  const t = useT();
  const link = "underline underline-offset-4 hover:text-foreground";
  return (
    <ul className="divide-y divide-line border-y border-line">
      {criteria.map(({ code, current, needed, met }) => (
        <li key={code} className="grid gap-1 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <span className="font-medium">{label(t, code, toLevel)}</span>
            <span className={cn("inline-flex items-center gap-1.5 text-sm tabular-nums", met ? "text-success" : "text-foreground/85")}>
              {met ? <Check aria-hidden="true" className="size-4" /> : <CircleDashed aria-hidden="true" className="size-3.5" />}
              {code === "PROBATION" || code === "JUNIOR_TEST" ? t(met ? "growth.value.yes" : "growth.value.no") : t(code === "QUALITY" ? "growth.value.percent" : "growth.value.count", { current, needed })}
            </span>
          </div>
          {advise && !met && (
            <p className="max-w-[65ch] text-sm text-muted">
              {t(`growth.criterion.${code}.how`)}
              {code === "SKILLS" && <> <Link to="/skills" className={link}>{t("growth.toSkills")}</Link></>}
              {code === "JUNIOR_TEST" && <> <Link to="/developer" className={link}>{t("growth.toTest")}</Link></>}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** The next step up, the pay, and the question for a review, or `last`: what the latest one said. */
export function NextStep({ job: { step, raise, outcome, canAsk, reviewer, pay, left }, last, busy, onAsk }: { job: GrowthJob; last: ReviewEvent | null; busy: boolean; onAsk: () => void }) {
  const { t, number } = useI18n();
  return (
    <>
      <section className="grid justify-items-start gap-3 rounded-xl border border-line bg-surface-solid p-5 sm:p-6">
        <h2 className="font-display text-xl font-semibold tracking-wide">{t(last ? "growth.ask.last" : "growth.ask.title")}</h2>
        {last ? <div aria-live="polite" className="grid w-full gap-3"><Event event={last} open /></div> : <p className="max-w-[65ch]">{t("growth.ask.text", { name: reviewer.name })}</p>}
        {outcome && <p className="max-w-[65ch] font-medium text-success">{t(`growth.ask.ready.${outcome.type}`, { pay: number(outcome.pay) })}</p>}
        {canAsk ? <Button disabled={busy} onClick={onAsk}>{t("growth.ask.button")}</Button> : <p className="text-sm text-muted">{t("growth.ask.wait")}</p>}
      </section>
      <Section title={step ? t(`growth.next.${step.type}`, { title: step.title }) : t("growth.title")}>
        {step ? <Criteria criteria={step.criteria} toLevel={step.level} /> : <p className="max-w-[65ch]">{t("growth.top")}</p>}
        {left === 0 && step?.met !== true && (
          <div className="grid justify-items-start gap-3"><p className="max-w-[65ch]">{t("growth.left.none")}</p><Link to="/career/vacancies" className={buttonVariants({ variant: "secondary" })}>{t("growth.left.link")}</Link></div>
        )}
      </Section>
      <Section title={t("growth.raise.title")}>
        <p>{t("growth.raise.now", { pay: number(pay) })}</p>
        <p className="max-w-[65ch] text-sm text-muted">{t(raise === null ? "growth.raise.intern" : raise.top ? "growth.raise.top" : "growth.raise.rule")}</p>
        {raise && !raise.top && <Criteria criteria={raise.criteria} toLevel={null} advise={false} />}
      </Section>
    </>
  );
}

function Feedback({ feedback: { from, ...said } }: { feedback: NonNullable<ReviewEvent["feedback"]> }) {
  const t = useT();
  return (
    <div className="grid gap-4 text-sm sm:grid-cols-2">
      {(["strengths", "advice"] as const).map((part) => said[part].length > 0 && <div key={part} className="grid content-start gap-2"><h4 className="font-semibold">{t(`growth.${part}`, { name: from.name })}</h4><Points items={said[part]} /></div>)}
    </div>
  );
}
function Event({ event: { type, at, company, title, from, to, criteria, toLevel, feedback }, open = false }: { event: ReviewEvent; open?: boolean }) {
  const { t, number, date } = useI18n();
  const missing = criteria.filter((c) => !c.met);
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="font-medium">{t(`growth.event.${type}`, { title, company })}</h3>
        <p className="text-sm text-muted">{type === "TRANSFERRED" ? "" : `${company}, `}{date(at)}</p>
      </div>
      {from && to && <p className="text-sm tabular-nums">{t("growth.pay", { from: number(from.pay), to: number(to.pay) })}</p>}
      {type !== "TAKEN_ON" && type !== "PROMOTED" && missing.length > 0 && <p className="max-w-[70ch] text-sm text-muted">{t("growth.missing", { list: missing.map((c) => label(t, c.code, toLevel)).join("; ") })}</p>}
      {feedback && open && <Feedback feedback={feedback} />}
      {feedback && !open && (
        <details className="text-sm">
          <summary className="cursor-pointer">{(["strengths", "advice"] as const).filter((part) => feedback[part].length > 0).map((part) => t(`growth.${part}`, { name: feedback.from.name })).join(". ")}</summary>
          <div className="mt-3"><Feedback feedback={feedback} /></div>
        </details>
      )}
    </>
  );
}
export function History({ history }: Pick<Growth, "history">) {
  const t = useT();
  if (history.length === 0) return null;
  return <Section title={t("growth.history")}><ul className="divide-y divide-line border-y border-line">{history.map((event) => <li key={event.id} className="grid gap-3 py-4"><Event event={event} /></li>)}</ul></Section>;
}

export function Reputation({ rep: { total, latest } }: Pick<Growth, "rep">) {
  const { t, number, date } = useI18n();
  return (
    <Section title={t("growth.rep.title")}>
      <p className="font-display text-2xl font-semibold tabular-nums">{t("growth.rep.total", { total: number(total) })}</p>
      <p className="max-w-[65ch] text-sm text-muted">{t(latest.length > 0 ? "growth.rep.text" : "growth.rep.none")}</p>
      {latest.length > 0 && (
        <ul className="max-h-80 divide-y divide-line overflow-y-auto border-y border-line text-sm" tabIndex={0} aria-label={t("growth.rep.title")}>
          {latest.map(({ source, title, amount, at }) => <li key={source + title + at} className="flex flex-wrap items-baseline justify-between gap-x-6 py-2"><span>{t(`growth.rep.source.${source}`, { title })}</span><span className="text-muted tabular-nums">+{amount}, {date(at)}</span></li>)}
        </ul>
      )}
    </Section>
  );
}
