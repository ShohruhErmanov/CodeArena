import type { ReactNode } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { FictionalNote, Points } from "@/features/companies/parts";
import { Coins } from "@/features/economy/components/Coins";
import { WaysToShow } from "@/features/recruitment/parts";
import { skillOf } from "@/features/recruitment/words";
import { WORK_PATH } from "@/features/work/paths";
import { useI18n, useT } from "@/i18n";
import { useEmployment, type Job, type Mentor, type Speaker, type Terms } from "./api";
import { PAY_PATH } from "@/features/payroll/paths";
import { GROWTH_PATH, JOB_PATH } from "./paths";

export const ContractBadge = ({ state }: { state: Job["state"] }) => <Badge tone={state === "ACTIVE" ? "success" : "info"}>{useT()(`employment.job.state.${state}`)}</Badge>;

/** Pay first, then everything else one agrees to. The same list in the offer and in the contract. */
export function TermsList({ terms, start }: { terms: Terms; start: string }) {
  const { t, number } = useI18n();
  const { people, kind } = terms;
  const facts: [string, string][] = [
    [t("employment.offer.schedule"), t("employment.offer.scheduleText", { tickets: terms.sprintTickets })],
    [t("employment.offer.format"), t(`companies.format.${terms.format}`)],
    [t("employment.offer.start"), start],
    [t("employment.offer.probation"), t("employment.offer.probationText", { count: terms.probationSprints })],
    [t("employment.offer.kind"), t(`companies.kind.${kind}`)],
    [t("employment.offer.level"), t(`career.level.${terms.level}`)],
    [t("employment.offer.department"), terms.department],
  ];
  const team = [["hr", people.hr], ["lead", people.lead], ["mentor", people.mentor], ...people.colleagues.map((c) => ["colleague", c] as const)] as const;
  const heading = "font-semibold";
  return (
    <div className="grid gap-7">
      <div>
        <p className="text-sm text-muted">{t("employment.offer.pay")}</p>
        <Coins value={terms.pay} className="font-display text-4xl font-semibold" />
        <p className="mt-1 text-sm text-muted">{t("employment.offer.bonus", { bonus: number(terms.ticketBonus) })}</p>
      </div>
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {facts.map(([label, value]) => <div key={label}><dt className="text-sm text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
      </dl>
      <div className="grid gap-3"><h3 className={heading}>{t("employment.offer.duties")}</h3><Points items={terms.duties} /></div>
      <div className="grid gap-3"><h3 className={heading}>{t("employment.offer.benefits")}</h3><Points items={terms.benefits} /></div>
      <div className="grid gap-3">
        <h3 className={heading}>{t("employment.offer.people")}</h3>
        <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {team.map(([role, { name, title }]) => <li key={name}><span className="font-medium">{name}</span>, {title}<span className="block text-sm text-muted">{t(`employment.offer.${role}`)}</span></li>)}
        </ul>
      </div>
      <div className="grid gap-3"><h3 className={heading}>{t("employment.offer.conditions")}</h3><Points items={terms.conditions} /></div>
    </div>
  );
}

/** What people say, each line under the name of who says it; several lines of one person stand together. `named`: the staff id of somebody whose name stands above already. */
export function Lines({ talk, named }: { talk: readonly { person: Speaker; text: string }[]; named?: string }) {
  return (
    <div className="grid gap-4">
      {talk.map(({ person, text }, i) => (
        <div key={text} className="max-w-[65ch]">
          {talk[i - 1]?.person.code !== person.code && !(i === 0 && named !== undefined && person.staffId === named) && <p className="mb-1 text-sm text-muted"><span className="font-semibold text-foreground">{person.name}</span>, {person.title}</p>}
          <p className="leading-relaxed">{text}</p>
        </div>
      ))}
    </div>
  );
}

/** Questions one can put to the mentor. They explain and ask back; no ticket is solved here. */
export function Topics({ topics }: Pick<Mentor, "topics">) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {topics.map(({ code, question, reply }) => (
        <details key={code} className="py-2.5">
          <summary className="cursor-pointer font-medium">{question}</summary>
          <p className="mt-2 max-w-[65ch] leading-relaxed text-foreground/85">{reply}</p>
        </details>
      ))}
    </div>
  );
}

export function MentorNotes({ mentor: { name, title, topics, progress, learn } }: { mentor: Mentor }) {
  const t = useT();
  return (
    <div className="grid gap-6">
      <p><span className="font-medium">{name}</span>, {title}. <span className="text-foreground/85">{t("employment.mentor.progress", progress)}</span></p>
      <div className="grid gap-2">
        <h3 className="font-semibold">{t("employment.mentor.learn")}</h3>
        {learn.length === 0 ? <p className="text-sm">{t("employment.mentor.learnNone")}</p> : (
          <ul className="divide-y divide-line border-y border-line">
            {learn.map(({ code, tracks }) => <li key={code} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2.5"><span className="font-medium">{skillOf(t, code)}</span><WaysToShow code={code} tracks={tracks} /></li>)}
          </ul>
        )}
      </div>
      <div className="grid gap-2"><h3 className="font-semibold">{t("employment.mentor.ask", { name })}</h3><Topics topics={topics} /></div>
    </div>
  );
}

/** The job in a few lines, as a program of the computer at home. */
export function MyJob() {
  const { t, date } = useI18n();
  const { data, error } = useEmployment();
  if (!data) return <p role={error ? "alert" : "status"} className="text-sm text-muted">{error ?? t("recruitment.loading")}</p>;
  const { job } = data;
  if (!job) {
    return (
      <div className="grid justify-items-start gap-3">
        <p className="font-medium">{t("employment.job.none")}</p>
        <p className="text-sm text-foreground/85">{t("employment.job.noneNext")}</p>
        <Link to="/career/vacancies" className={buttonVariants()}>{t("recruitment.list.vacancies")}</Link>
      </div>
    );
  }
  return (
    <div className="grid justify-items-start gap-4">
      <div>
        <h3 className="flex flex-wrap items-center gap-3 font-display text-2xl font-semibold tracking-wide">{job.title} <ContractBadge state={job.state} /></h3>
        <p className="text-sm text-muted">{job.company.name}. {t("employment.job.since", { date: date(job.startedAt) })}</p>
      </div>
      {job.firstDay.now && <p>{t("employment.job.today", { step: t(`employment.day.steps.${job.firstDay.now}`) })}</p>}
      <p className="text-sm text-muted">{t("employment.job.pay")}<br /><Coins value={job.pay} className="font-display text-2xl font-semibold text-foreground" /></p>
      <div className="flex flex-wrap gap-2">
        {!job.firstDay.now && <Link to={WORK_PATH} className={buttonVariants()}>{t("employment.job.board")}</Link>}
        <Link to={JOB_PATH} className={buttonVariants({ variant: job.firstDay.now ? "default" : "secondary" })}>{t("employment.job.open")}</Link>
        {!job.firstDay.now && <Link to={PAY_PATH} className={buttonVariants({ variant: "secondary" })}>{t("payroll.open")}</Link>}
        <Link to={GROWTH_PATH} className={buttonVariants({ variant: "secondary" })}>{t("growth.open")}</Link>
      </div>
      <FictionalNote className="bg-transparent" />
    </div>
  );
}

/** Jobs for the profile: the present one and those before it. */
export function Experience({ none }: { none: ReactNode }) {
  const t = useT();
  const { data } = useEmployment();
  const rows = data ? [...(data.job ? [data.job] : []), ...data.past] : [];
  if (rows.length === 0) return none;
  return <>{rows.map((r) => <span key={r.id} className="block">{r.title}, {r.company.name}{"endedAt" in r && <span className="text-muted">. {t(`employment.job.ended.${r.endReason}`)}</span>}</span>)}</>;
}
