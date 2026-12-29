import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { skillsApi, type AttemptSummary, type ProgressEvent } from "@/features/skills/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/i18n";
import { assessmentTitle, levelName, progressNote, skillName } from "@/i18n/content";

function Pager({ page, onPage }: { page: Page<unknown>; onPage: (n: number) => void }) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(page.meta.total / page.meta.pageSize));
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex items-center gap-3 text-sm">
      <Button variant="secondary" size="sm" disabled={page.meta.page <= 1} onClick={() => onPage(page.meta.page - 1)}>
        {t("skills.history.newer")}
      </Button>
      <span className="text-muted tabular-nums">{t("skills.history.pageOf", { page: page.meta.page, pages })}</span>
      <Button variant="secondary" size="sm" disabled={page.meta.page >= pages} onClick={() => onPage(page.meta.page + 1)}>
        {t("skills.history.older")}
      </Button>
    </div>
  );
}

/** Skill Progress History: the append-only event log plus your assessment attempts. */
export default function SkillHistoryPage() {
  const { t, dateTime, locale } = useI18n();
  const [events, setEvents] = useState<Page<ProgressEvent> | null>(null);
  const [attempts, setAttempts] = useState<Page<AttemptSummary> | null>(null);
  const [eventPage, setEventPage] = useState(1);
  const [attemptPage, setAttemptPage] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    skillsApi
      .history(eventPage)
      .then((p) => active && setEvents(p))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [eventPage, locale]);

  useEffect(() => {
    let active = true;
    skillsApi
      .attempts(attemptPage)
      .then((p) => active && setAttempts(p))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [attemptPage, locale]);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <Link to="/skills" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> {t("skills.history.back")}
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-wide">{t("skills.history.title")}</h1>
        {error && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {error}
          </p>
        )}

        <section aria-labelledby="events-heading" className="rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="events-heading" className="font-display text-lg font-semibold tracking-wide">
            {t("skills.history.events")}
          </h2>
          <p className="text-sm text-muted">{t("skills.history.permanent")}</p>
          {events && events.items.length === 0 && <p className="mt-3 text-sm text-muted">{t("skills.history.noEvents")}</p>}
          <ol className="mt-3 divide-y divide-line/70">
            {events?.items.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className={cn(event.eventType === "LEVEL_VERIFIED" && "font-medium text-success")}>{t(`skills.history.event.${event.eventType}`)}</span>
                  {event.skill && (
                    <>
                      {": "}
                      <Link to={`/skills/${event.skill.code}`} className="underline underline-offset-4">
                        {skillName(t, event.skill)}
                      </Link>{" "}
                      {event.level ? levelName(t, event.level) : ""}
                    </>
                  )}
                  {event.note && <span className="block text-muted">{progressNote(t, event)}</span>}
                </span>
                <time dateTime={event.createdAt} className="text-muted">
                  {dateTime(event.createdAt)}
                </time>
              </li>
            ))}
          </ol>
          {events && <Pager page={events} onPage={setEventPage} />}
        </section>

        <section aria-labelledby="attempts-heading" className="rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="attempts-heading" className="font-display text-lg font-semibold tracking-wide">
            {t("skills.history.attempts")}
          </h2>
          {attempts && attempts.items.length === 0 && <p className="mt-3 text-sm text-muted">{t("skills.history.noAttempts")}</p>}
          <ol className="mt-3 divide-y divide-line/70">
            {attempts?.items.map((attempt) => (
              <li key={attempt.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <Link to={`/assessments/attempts/${attempt.id}`} className="min-w-0 underline-offset-4 hover:underline">
                  {assessmentTitle(t, attempt.assessment.title, { skill: attempt.assessment.skill, rank: attempt.assessment.targetRank })}
                </Link>
                <span className="flex items-baseline gap-4">
                  <span className={cn("tabular-nums", attempt.passed ? "text-success" : "text-muted")}>
                    {attempt.status === "SCORED"
                      ? t(attempt.passed ? "skills.history.passed" : "skills.history.notPassed", { score: attempt.score ?? 0 })
                      : attempt.status === "IN_PROGRESS"
                        ? t("skills.history.inProgress")
                        : t("skills.history.expired")}
                  </span>
                  <time dateTime={attempt.startedAt} className="text-muted">
                    {dateTime(attempt.startedAt)}
                  </time>
                </span>
              </li>
            ))}
          </ol>
          {attempts && <Pager page={attempts} onPage={setAttemptPage} />}
        </section>
      </div>
    </main>
  );
}
