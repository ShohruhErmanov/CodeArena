import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { skillsApi, type AttemptSummary, type ProgressEvent } from "@/features/skills/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const DATE_TIME = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

const EVENT_TEXT: Record<ProgressEvent["eventType"], string> = {
  ASSESSMENT_PASSED: "Passed the assessment",
  ASSESSMENT_FAILED: "Did not pass the assessment",
  VERIFICATION_REQUESTED: "Asked for mentor review",
  VERIFICATION_WITHDRAWN: "Withdrew the review request",
  VERIFICATION_REJECTED: "Mentor asked for more work",
  LEVEL_VERIFIED: "Level verified",
};

function levelName(level: string | null): string {
  return level ? level.charAt(0) + level.slice(1).toLowerCase() : "";
}

function Pager({ page, onPage }: { page: Page<unknown>; onPage: (n: number) => void }) {
  const pages = Math.max(1, Math.ceil(page.meta.total / page.meta.pageSize));
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex items-center gap-3 text-sm">
      <Button variant="secondary" size="sm" disabled={page.meta.page <= 1} onClick={() => onPage(page.meta.page - 1)}>
        Newer
      </Button>
      <span className="text-muted tabular-nums">
        Page {page.meta.page} of {pages}
      </span>
      <Button variant="secondary" size="sm" disabled={page.meta.page >= pages} onClick={() => onPage(page.meta.page + 1)}>
        Older
      </Button>
    </div>
  );
}

/** Skill Progress History: the append-only event log plus your assessment attempts. */
export default function SkillHistoryPage() {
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
  }, [eventPage]);

  useEffect(() => {
    let active = true;
    skillsApi
      .attempts(attemptPage)
      .then((p) => active && setAttempts(p))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [attemptPage]);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-4xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <Link to="/skills" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> Skills
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-wide">Progress history</h1>
        {error && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {error}
          </p>
        )}

        <section aria-labelledby="events-heading" className="rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="events-heading" className="font-display text-lg font-semibold tracking-wide">
            Skill events
          </h2>
          <p className="text-sm text-muted">A permanent record: entries are never edited or removed.</p>
          {events && events.items.length === 0 && <p className="mt-3 text-sm text-muted">Nothing yet. Your first assessment will appear here.</p>}
          <ol className="mt-3 divide-y divide-line/70">
            {events?.items.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className={cn(event.eventType === "LEVEL_VERIFIED" && "font-medium text-success")}>{EVENT_TEXT[event.eventType]}</span>
                  {event.skill && (
                    <>
                      {": "}
                      <Link to={`/skills/${event.skill.code}`} className="underline underline-offset-4">
                        {event.skill.name}
                      </Link>{" "}
                      {levelName(event.level)}
                    </>
                  )}
                  {event.note && <span className="block text-muted">{event.note}</span>}
                </span>
                <time dateTime={event.createdAt} className="text-muted">
                  {DATE_TIME.format(new Date(event.createdAt))}
                </time>
              </li>
            ))}
          </ol>
          {events && <Pager page={events} onPage={setEventPage} />}
        </section>

        <section aria-labelledby="attempts-heading" className="rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="attempts-heading" className="font-display text-lg font-semibold tracking-wide">
            Assessment attempts
          </h2>
          {attempts && attempts.items.length === 0 && <p className="mt-3 text-sm text-muted">No attempts yet.</p>}
          <ol className="mt-3 divide-y divide-line/70">
            {attempts?.items.map((attempt) => (
              <li key={attempt.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
                <Link to={`/assessments/attempts/${attempt.id}`} className="min-w-0 underline-offset-4 hover:underline">
                  {attempt.assessment.title}
                </Link>
                <span className="flex items-baseline gap-4">
                  <span className={cn("tabular-nums", attempt.passed ? "text-success" : "text-muted")}>
                    {attempt.status === "SCORED" ? `${attempt.score}% ${attempt.passed ? "passed" : "not passed"}` : attempt.status === "IN_PROGRESS" ? "in progress" : "expired"}
                  </span>
                  <time dateTime={attempt.startedAt} className="text-muted">
                    {DATE_TIME.format(new Date(attempt.startedAt))}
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
