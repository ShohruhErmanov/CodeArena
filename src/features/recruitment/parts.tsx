import { Check, CircleDashed } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { FictionalNote } from "@/features/companies/parts";
import { areaPath } from "@/features/practice/area/areas";
import type { PracticeTrack } from "@/features/practice/api";
import { useI18n, useT } from "@/i18n";
import { assessmentTitle, levelName, skillName } from "@/i18n/content";
import { cn } from "@/lib/utils";
import { useApplications, type ApplicationState, type ApplicationSummary, type CareerFacts, type Eligibility, type ResumeContent } from "./api";
import { GROWTH_PATH } from "@/features/employment/paths";
import { applicationPath, RESUME_PATH } from "./paths";
import { skillOf } from "./words";

const TONE: Record<ApplicationState, BadgeProps["tone"]> = {
  DRAFT: "neutral", SUBMITTED: "info", UNDER_REVIEW: "info", SHORTLISTED: "info", ASSESSMENT_REQUIRED: "warning", ASSESSMENT_IN_PROGRESS: "warning", INTERVIEW_SCHEDULED: "warning", INTERVIEW_COMPLETED: "info",
  OFFER_PENDING: "success", OFFER_ACCEPTED: "success", OFFER_DECLINED: "neutral", REJECTED: "danger", WITHDRAWN: "neutral",
};
export const StateBadge = ({ state }: { state: ApplicationState }) => <Badge tone={TONE[state]}>{useT()(`recruitment.state.${state}`)}</Badge>;

/** Where a skill can be learned and shown. */
export function WaysToShow({ code, tracks }: { code: string; tracks: readonly PracticeTrack[] }) {
  const t = useT();
  const link = "underline underline-offset-4 hover:text-foreground";
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground/85">
      {tracks.map((track) => <Link key={track} to={areaPath(track)} className={link}>{t("recruitment.apply.practise", { track: t(`practice.tracks.${track}`) })}</Link>)}
      <Link to={`/skills/${code}`} className={link}>{t("recruitment.apply.prove")}</Link>
    </span>
  );
}

/** The skills of a vacancy beside what the player's records show of them. */
export function SkillEvidence({ eligibility: { skills, eligible, needed, covered, level } }: { eligibility: Eligibility }) {
  const t = useT();
  return (
    <>
      <ul className="divide-y divide-line border-y border-line">
        {skills.map((s) => (
          <li key={s.code} className="grid gap-1 py-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span>
                <Link to={`/skills/${s.code}`} className="font-medium underline-offset-4 hover:underline">{skillName(t, s)}</Link>
                <span className="text-sm text-muted">, {levelName(t, s.level)}. {t(s.required ? "companies.vacancy.required" : "companies.vacancy.extra")}</span>
              </span>
              <span className={cn("inline-flex items-center gap-1.5 text-sm", s.proof ? "text-success" : "text-muted")}>
                {s.proof ? <Check aria-hidden="true" className="size-4" /> : <CircleDashed aria-hidden="true" className="size-3.5" />}
                {t(`recruitment.apply.proof.${s.proof ?? "none"}`)}
              </span>
            </div>
            {!s.proof && <WaysToShow code={s.code} tracks={s.tracks} />}
          </li>
        ))}
      </ul>
      {!level.met && <p className="max-w-[65ch] text-sm">{t("recruitment.apply.level", { asked: t(`career.level.${level.asked}`), reached: t(`career.level.${level.reached}`) })} <Link to={GROWTH_PATH} className="underline underline-offset-4">{t("growth.open")}</Link></p>}
      {(level.met || covered < needed) && <p className="text-sm">{eligible ? t("recruitment.apply.enough") : t("recruitment.apply.short", { needed, covered })}</p>}
    </>
  );
}

function Records({ title, children }: { title: string; children: ReactNode[] }) {
  const t = useT();
  return (
    <section className="grid gap-1.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children.length === 0 ? <p className="text-sm text-muted">{t("recruitment.cv.facts.none")}</p> : <ul className="grid gap-1.5 text-sm">{children}</ul>}
    </section>
  );
}

/** The half of a CV that comes from the records. */
export function Facts({ facts }: { facts: CareerFacts }) {
  const { t, date } = useI18n();
  const row = "flex flex-wrap justify-between gap-x-4";
  return (
    <>
      <p className="font-display text-xl font-semibold tracking-wide">{facts.name}</p>
      <Records title={t("recruitment.cv.facts.skills")}>
        {facts.skills.map((s) => <li key={s.code} className={row}><span>{skillName(t, s)}</span><span className="text-muted">{levelName(t, s.level)}</span></li>)}
      </Records>
      <Records title={t("recruitment.cv.facts.certificates")}>
        {facts.certificates.map((c) => (
          <li key={c.title} className={row}>
            <span>{assessmentTitle(t, c.title, { skill: facts.skills.find((s) => c.title.startsWith(`${s.name}:`)) })}</span>
            <span className="text-muted">{t("recruitment.cv.facts.score", { score: c.score })}, {date(c.passedAt)}</span>
          </li>
        ))}
      </Records>
      <Records title={t("recruitment.cv.facts.practice")}>
        {facts.practice.map((p) => <li key={p.track} className={row}><span>{t(`practice.tracks.${p.track}`)}</span><span className="text-muted">{t("recruitment.cv.facts.solved", { count: p.completed })}</span></li>)}
      </Records>
      <Records title={t("recruitment.cv.facts.projects")}>
        {facts.projects.map((p) => <li key={p.title}><span className="font-medium">{p.title}</span><span className="block text-foreground/80">{p.about}</span></li>)}
      </Records>
    </>
  );
}

/** The other half, as it was sent. */
export function Written({ content }: { content: ResumeContent }) {
  const t = useT();
  const years = ({ from, to }: { from: number; to: number | null }) => `${from}–${to ?? ""}`;
  return (
    <>
      <p className="max-w-[70ch] whitespace-pre-line">{content.objective}</p>
      {content.skills.length > 0 && <Records title={t("recruitment.cv.skills")}>{[<li key="all">{content.skills.map((code) => skillOf(t, code)).join(", ")}</li>]}</Records>}
      {content.experience.length > 0 && (
        <Records title={t("recruitment.cv.experience")}>
          {content.experience.map((e, i) => <li key={i}><span className="font-medium">{e.role}, {e.place}</span> <span className="text-muted">{years(e)}</span><span className="block text-foreground/80">{e.about}</span></li>)}
        </Records>
      )}
      {content.education.length > 0 && <Records title={t("recruitment.cv.education")}>{content.education.map((e, i) => <li key={i}>{[e.place, e.subject].filter(Boolean).join(", ")} <span className="text-muted">{years(e)}</span></li>)}</Records>}
      <Records title={t("recruitment.cv.languages")}>{content.languages.map((l) => <li key={l.name}>{l.name} <span className="text-muted">{t(`recruitment.cv.levels.${l.level}`)}</span></li>)}</Records>
    </>
  );
}

export function ApplicationRows({ applications }: { applications: readonly ApplicationSummary[] }) {
  const { t, date } = useI18n();
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-surface-solid">
      {applications.map(({ id, state, attempt, vacancy, company, progress, createdAt, submittedAt }) => (
        <li key={id}>
          <Link to={applicationPath(id)} className="grid gap-x-6 gap-y-1 px-4 py-4 hover:bg-white/5 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-5">
            <span>
              <span className="block font-medium">{vacancy.title}</span>
              <span className="text-sm text-muted">{company.name}{attempt > 1 && `, ${t("recruitment.list.attempt", { number: attempt }).toLowerCase()}`}</span>
            </span>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:grid sm:justify-items-end">
              <StateBadge state={state} />
              <span className="text-muted">{submittedAt === null ? t("recruitment.list.opened", { date: date(createdAt) }) : state === "WITHDRAWN" || state === "REJECTED" ? t("recruitment.list.sent", { date: date(submittedAt) }) : t("recruitment.list.steps", progress)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Every application of the player: a page of its own, and a program of the computer at home. */
export function MyApplications() {
  const t = useT();
  const { data, error, reload } = useApplications();
  if (!data) {
    return error === undefined ? <p role="status" className="text-sm text-muted">{t("recruitment.loading")}</p> : (
      <div className="grid justify-items-start gap-3">
        <p role="alert" className="text-sm">{error}</p>
        <button type="button" className={buttonVariants({ variant: "secondary" })} onClick={reload}>{t("recruitment.retry")}</button>
      </div>
    );
  }
  return (
    <div className="grid gap-4">
      {data.applications.length === 0 ? (
        <div className="grid gap-1">
          <p className="font-medium">{t("recruitment.list.none")}</p>
          <p className="text-sm text-foreground/85">{t("recruitment.list.noneNext")}</p>
        </div>
      ) : <ApplicationRows applications={data.applications} />}
      <div className="flex flex-wrap gap-2">
        <Link to="/career/vacancies" className={buttonVariants()}>{t("recruitment.list.vacancies")}</Link>
        <Link to={RESUME_PATH} className={buttonVariants({ variant: "secondary" })}>{t("recruitment.list.cv")}</Link>
      </div>
      <FictionalNote className="bg-transparent" />
    </div>
  );
}
