import { ArrowRight, CheckCircle2, Clock, Lock, RotateCcw, Zap } from "lucide-react";
import { Link } from "react-router";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Catalog, CatalogChallenge, CatalogLesson, Difficulty } from "../api";
import { LessonStudy } from "../backend/LessonStudy";
import { challengePath, missingPrerequisites } from "./areas";

const DIFFICULTY_STEPS: Record<Difficulty, number> = { BEGINNER: 1, EASY: 2, INTERMEDIATE: 3, ADVANCED: 4 };

/** The chosen lesson with its challenges. */
export function Stage({ catalog, lesson }: { catalog: Catalog; lesson: CatalogLesson }) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="stage-heading" className="area-stage">
      <header className="grid gap-1.5">
        <p className="area-accent font-display font-semibold">{t("practice.lesson", { number: lesson.number })}</p>
        <h2 id="stage-heading" className="font-display text-2xl leading-tight font-semibold sm:text-3xl">
          {lesson.title ?? t("practice.noTitle")}
        </h2>
        {lesson.summary && <p className="max-w-[62ch] text-foreground/80">{lesson.summary}</p>}
      </header>
      {lesson.hasContent && <LessonStudy lesson={lesson.number} />}
      <ol className="grid gap-3">
        {lesson.challenges.map((challenge) => (
          <li key={challenge.code}>
            <Quest catalog={catalog} challenge={challenge} />
          </li>
        ))}
      </ol>
    </section>
  );
}

/** A challenge card. A locked one is not a link, except for administrators, who may open it. */
function Quest({ catalog, challenge }: { catalog: Catalog; challenge: CatalogChallenge }) {
  const { t, number } = useI18n();
  const { state } = challenge;
  const label = `${challenge.title}: ${t(`practice.state.${state}`)}`;
  const body = (
    <>
      <span className="area-quest-sign">
        {state === "COMPLETED" ? <CheckCircle2 aria-hidden="true" /> : state === "LOCKED" ? <Lock aria-hidden="true" /> : <Zap aria-hidden="true" />}
      </span>
      <span className="grid min-w-0 gap-1.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4">
          <span className="text-lg leading-snug font-semibold">{challenge.title}</span>
          <span className="area-quest-xp tabular-nums">{t("common.xp", { value: number(challenge.xpReward) })}</span>
        </span>
        <span className="text-sm text-foreground/75">{challenge.description}</span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-sm text-muted">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="area-difficulty" data-steps={DIFFICULTY_STEPS[challenge.difficulty]}>
              <i /><i /><i /><i />
            </span>
            {t(`practice.difficulty.${challenge.difficulty}`)}
          </span>
          {challenge.kind && <span className="rounded-full border border-line px-2 py-0.5 text-xs">{t(`practice.kinds.${challenge.kind}`)}</span>}
          <span className="inline-flex items-center gap-1.5">
            <Clock aria-hidden="true" className="size-3.5" />
            {t("practice.aboutMinutes", { count: challenge.estimatedMinutes })}
          </span>
          <Action state={state} authorAccess={catalog.authorAccess} />
        </span>
        {state === "LOCKED" && <Missing catalog={catalog} challenge={challenge} />}
      </span>
    </>
  );
  if (state === "LOCKED" && !catalog.authorAccess) {
    return (
      <article aria-label={label} data-state={state} className="area-quest">
        {body}
      </article>
    );
  }
  return (
    <Link to={challengePath(challenge.code, catalog.lessons.find((l) => l.challenges.includes(challenge))?.track ?? null)} aria-label={label} data-state={state} className="area-quest">
      {body}
    </Link>
  );
}

function Action({ state, authorAccess }: { state: CatalogChallenge["state"]; authorAccess: boolean }) {
  const { t } = useI18n();
  if (state === "LOCKED" && !authorAccess) return null;
  const Icon = state === "COMPLETED" ? RotateCcw : ArrowRight;
  return (
    <span className={cn("ml-auto inline-flex items-center gap-1.5 font-medium", state === "AVAILABLE" ? "area-accent" : "text-foreground/85")}>
      {t(state === "COMPLETED" ? "practice.area.again" : "practice.start")} <Icon aria-hidden="true" className="area-quest-arrow size-4" />
    </span>
  );
}

function Missing({ catalog, challenge }: { catalog: Catalog; challenge: CatalogChallenge }) {
  const { t } = useI18n();
  const own = catalog.lessons.find((lesson) => lesson.challenges.includes(challenge))?.track;
  const missing = missingPrerequisites(catalog, challenge);
  if (missing.length === 0) return null;
  const list = missing.map((p) => (p.track === null || p.track === own ? p.title : `${p.title} (${t("practice.area.building", { name: t(`practice.tracks.${p.track}`) })})`)).join(", ");
  return <span className="text-sm text-foreground/85">{t("practice.completeFirst", { list })}</span>;
}
