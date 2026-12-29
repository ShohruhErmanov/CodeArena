import { ArrowRight, Building2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import type { Catalog } from "@/features/practice/api";
import { areaLessons, areaOfSlug, areaProgress, challengePath, CITY_PATH, currentChallenge, missingPrerequisites, type AreaTrack } from "@/features/practice/area/areas";
import { CatalogStatus } from "@/features/practice/area/CatalogStatus";
import { Emblem } from "@/features/practice/area/Emblem";
import { Materials } from "@/features/practice/backend/Materials";
import { useLastArea } from "@/features/practice/area/lastArea";
import { ProgressBar } from "@/features/practice/area/ProgressBar";
import { Stage } from "@/features/practice/area/Stage";
import { Tower } from "@/features/practice/area/Tower";
import { useCatalog } from "@/features/practice/area/useCatalog";
import { useI18n } from "@/i18n";
import "@/features/practice/area/area.css";

/** /practice/html, /css, /javascript, /react, /backend, /express: one technology building and nothing of the others. */
export default function PracticeAreaPage() {
  const track = areaOfSlug(useParams().area);
  const { catalog, error } = useCatalog();
  if (track === null) return <Navigate to={CITY_PATH} replace />;
  if (!catalog) return <CatalogStatus error={error} />;
  return <Area key={track} track={track} catalog={catalog} />;
}

function Area({ track, catalog }: { track: AreaTrack; catalog: Catalog }) {
  const { t, number } = useI18n();
  const [params, setParams] = useSearchParams();
  const stage = useRef<HTMLDivElement>(null);
  const picked = useRef(false);

  const lessons = areaLessons(catalog, track);
  const progress = areaProgress(lessons);
  const current = currentChallenge(lessons);
  // ?lesson=<number> opens a floor, so the city can link to a lesson. Anything else: where the learner is.
  const asked = Number(params.get("lesson"));
  const lesson = lessons.find((l) => l.number === asked) ?? current?.lesson ?? lessons[0];
  const selected = lesson?.number;

  // On phones the lesson is below the tower: bring it up, but only after the learner's own tap.
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    const box = stage.current!.getBoundingClientRect();
    if (box.top > window.innerHeight * 0.6) stage.current!.scrollIntoView({ block: "start" });
  }, [selected]);

  useEffect(() => {
    useLastArea.setState({ track });
  }, [track]);

  const name = t("practice.area.building", { name: t(`practice.tracks.${track}`) });
  const gate = current === null && progress.completed < progress.total && lessons[0] ? missingPrerequisites(catalog, lessons[0].challenges[0]!) : [];

  return (
    <main data-track={track} className="area flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-6 sm:px-6">
        <header className="area-header">
          <span className="area-emblem">
            <Emblem track={track} className="size-full" />
          </span>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <h1 className="font-display text-3xl leading-tight font-semibold sm:text-4xl">{name}</h1>
              <Link to={CITY_PATH} className={buttonVariants({ variant: "secondary" })}>
                <Building2 aria-hidden="true" /> {t("practice.area.toCity")}
              </Link>
            </div>
            <ProgressBar progress={progress} />
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
              <dl className="flex flex-wrap gap-x-8 gap-y-2">
                <Stat label={t("practice.completedLabel")} value={`${number(progress.completed)} / ${number(progress.total)}`} />
                <Stat label={t("practice.area.xp")} value={`${number(progress.xpEarned)} / ${number(progress.xpTotal)}`} />
              </dl>
              {current && (
                <Link to={challengePath(current.challenge.code, track)} className="area-continue">
                  <span className="min-w-0">
                    <span className="block text-sm">{t(progress.completed === 0 ? "practice.area.begin" : "practice.area.continue")}</span>
                    <span className="block truncate font-display text-lg font-semibold">{current.challenge.title}</span>
                  </span>
                  <ArrowRight aria-hidden="true" className="size-6 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        </header>

        {catalog.authorAccess && <p className="text-sm text-violet-200">{t("practice.adminAccess")}</p>}
        {progress.total > 0 && progress.completed === progress.total && <p className="area-notice">{t("practice.area.allDone")}</p>}
        {gate.length > 0 && (
          <p className="area-notice">
            {t("practice.area.closed", {
              list: gate.map((p) => (p.track ? `${p.title} (${t("practice.area.building", { name: t(`practice.tracks.${p.track}`) })})` : p.title)).join(", "),
            })}
          </p>
        )}

        {lesson && (
          <div className="area-map">
            <Tower
              track={track}
              lessons={lessons}
              selected={lesson.number}
              currentCode={current?.challenge.code ?? null}
              onSelect={(next) => {
                picked.current = true;
                setParams({ lesson: String(next) }, { replace: true });
              }}
            />
            <div ref={stage} key={lesson.number} className="area-stage-slot">
              <Stage catalog={catalog} lesson={lesson} />
            </div>
          </div>
        )}

        {(track === "BACKEND" || track === "EXPRESS") && <Materials track={track} lessons={lessons} />}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="area-accent font-display text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
