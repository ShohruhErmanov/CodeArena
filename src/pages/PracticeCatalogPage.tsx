import { CheckCircle2, Clock, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { practiceApi, type Catalog, type CatalogChallenge, type CatalogLesson, type PracticeTrack } from "@/features/practice/api";
import { DIFFICULTY_TONE } from "@/features/practice/model";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/i18n";

const TRACKS = ["HTML", "CSS", "JAVASCRIPT"] as const satisfies readonly PracticeTrack[];

/** /practice/frontend: the frontend curriculum (HTML, CSS, JavaScript) with the caller's progress. */
export default function PracticeCatalogPage() {
  const { t, number, locale } = useI18n();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [track, setTrack] = useState<(typeof TRACKS)[number] | null>(null);

  useEffect(() => {
    let active = true;
    practiceApi
      .catalog()
      .then((c) => active && setCatalog(c))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
    // The server localizes lesson and challenge text: reload it when the language changes.
  }, [locale]);

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      </main>
    );
  }
  if (!catalog) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        {t("practice.loading")}
      </main>
    );
  }

  const { progress } = catalog;
  const percent = progress.total === 0 ? 0 : Math.round((progress.completed / progress.total) * 100);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="grid gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("practice.title")}</h1>
          <p className="max-w-2xl text-foreground/85">{t("practice.lead")}</p>
          {catalog.authorAccess && (
            <p className="text-sm text-violet-200">{t("practice.adminAccess")}</p>
          )}
        </header>

        <section aria-labelledby="progress-heading" className="grid gap-3 rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="progress-heading" className="font-display text-lg font-semibold tracking-wide">
            {t("practice.progress")}
          </h2>
          <div
            role="progressbar"
            aria-label={t("practice.completedLabel")}
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.completed}
            className="h-2 overflow-hidden rounded-full bg-surface-raised"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label={t("practice.stats.completed")} value={`${number(progress.completed)} / ${number(progress.total)}`} />
            <Stat label={t("practice.stats.available")} value={number(progress.available)} />
            <Stat label={t("practice.stats.xpEarned")} value={number(progress.xpEarned)} />
            <Stat label={t("practice.stats.xpLeft")} value={number(progress.xpAvailable)} />
          </dl>
        </section>

        <div role="group" aria-label={t("practice.tracks.label")} className="flex flex-wrap gap-2">
          {[null, ...TRACKS].map((option) => (
            <button
              key={option ?? "all"}
              type="button"
              aria-pressed={track === option}
              onClick={() => setTrack(option)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-primary",
                track === option ? "border-primary bg-primary/15" : "border-line text-muted hover:text-foreground",
              )}
            >
              {t(`practice.tracks.${option ?? "all"}`)} <span className="tabular-nums text-muted">{trackProgress(catalog.lessons, option)}</span>
            </button>
          ))}
        </div>

        {lessonsOf(catalog.lessons, track).map((lesson) => (
          <LessonSection key={lesson.number} lesson={lesson} />
        ))}
      </div>
    </main>
  );
}

/** Lessons without a track (placeholders, Git) are listed only under "All". */
const lessonsOf = (lessons: CatalogLesson[], track: PracticeTrack | null) => (track === null ? lessons : lessons.filter((lesson) => lesson.track === track));

function trackProgress(lessons: CatalogLesson[], track: PracticeTrack | null): string {
  const challenges = lessonsOf(lessons, track).flatMap((lesson) => lesson.challenges);
  return `${challenges.filter((challenge) => challenge.state === "COMPLETED").length}/${challenges.length}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function LessonSection({ lesson }: { lesson: CatalogLesson }) {
  const t = useT();
  const headingId = `lesson-${lesson.number}`;
  const title = lesson.title ?? t("practice.noTitle");
  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <div>
        <h2 id={headingId} className="font-display text-xl font-semibold tracking-wide">
          <span className="text-muted">{t("practice.lesson", { number: lesson.number })} · </span>
          {title}
        </h2>
        {lesson.summary && <p className="text-sm text-muted">{lesson.summary}</p>}
      </div>
      {lesson.status !== "ACTIVE" ? (
        <p className="rounded-lg border border-dashed border-line px-4 py-3 text-sm text-muted">{lesson.note ?? t("practice.noChallenges")}</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {lesson.challenges.map((challenge) => (
            <li key={challenge.code}>
              <ChallengeCard challenge={challenge} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ChallengeCard({ challenge }: { challenge: CatalogChallenge }) {
  const t = useT();
  const locked = challenge.state === "LOCKED";
  const missing = challenge.prerequisites.filter((p) => !p.completed);
  return (
    <Link
      to={`/practice/frontend/${challenge.code}`}
      aria-label={`${challenge.title}: ${t(`practice.state.${challenge.state}`)}`}
      className={cn(
        "group grid h-full gap-2 rounded-xl border bg-surface-solid p-4 hover:border-line-strong focus-visible:outline-2 focus-visible:outline-primary",
        challenge.state === "COMPLETED" ? "border-success/40" : "border-line",
        locked && "opacity-75",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="font-medium group-hover:text-blue-100">{challenge.title}</span>
        <StateIcon state={challenge.state} />
      </div>
      <p className="text-sm text-muted">{challenge.description}</p>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge tone={DIFFICULTY_TONE[challenge.difficulty]}>{t(`practice.difficulty.${challenge.difficulty}`)}</Badge>
        <span className="text-foreground/85">{challenge.xpReward} XP</span>
        <span className="inline-flex items-center gap-1 text-muted">
          <Clock aria-hidden="true" className="size-3.5" />
          {t("practice.aboutMinutes", { count: challenge.estimatedMinutes })}
        </span>
      </div>
      {locked && missing.length > 0 && <p className="text-xs text-muted">{t("practice.completeFirst", { list: missing.map((p) => p.title).join(", ") })}</p>}
    </Link>
  );
}

function StateIcon({ state }: { state: CatalogChallenge["state"] }) {
  const t = useT();
  if (state === "COMPLETED") return <CheckCircle2 aria-hidden="true" className="size-5 shrink-0 text-success" />;
  if (state === "LOCKED") return <Lock aria-hidden="true" className="size-4 shrink-0 text-muted" />;
  return <span className="shrink-0 text-xs text-blue-200">{t("practice.start")}</span>;
}
