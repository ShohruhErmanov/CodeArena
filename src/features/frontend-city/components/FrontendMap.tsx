import { CircleCheck, CirclePlay, Lock } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCatalogStore } from "../catalogStore";
import { BOULEVARD, GATE, NEIGHBORHOOD_IDS, NEIGHBORHOODS, type NeighborhoodId } from "../config/layout";
import { buildFrontendCity, neighborhoodStats, type BuildingState, type CityBuilding } from "../model";
import { MAP_STATE_COLORS } from "../visuals";
import { useSelectionStore } from "../selectionStore";
import { LessonPanel } from "./LessonPanel";

const LANE_COLORS: Record<NeighborhoodId, string> = { html: "#38d3f2", css: "#a98bff", javascript: "#ffc53d" };

/** The FRONTEND city drawn into the 2D city map's SVG: lanes, the gate and one block per lesson building. */
export function FrontendMapLayer({ onSelect }: { onSelect: (lesson: number) => void }) {
  const { t } = useI18n();
  const catalog = useCatalogStore((s) => s.catalog);
  const city = useMemo(() => buildFrontendCity(catalog), [catalog]);
  return (
    <g aria-hidden="true">
      <rect x={BOULEVARD.minX} y={BOULEVARD.minZ} width={BOULEVARD.maxX - BOULEVARD.minX} height={BOULEVARD.maxZ - BOULEVARD.minZ} fill="#1b2130" />
      {NEIGHBORHOOD_IDS.map((id) => {
        const { lane } = NEIGHBORHOODS[id];
        return <rect key={id} x={lane.minX} y={lane.minZ} width={lane.maxX - lane.minX} height={lane.maxZ - lane.minZ} fill="#11151d" stroke={LANE_COLORS[id]} strokeOpacity={0.6} strokeWidth={0.4} />;
      })}
      {city.buildings.map((b) => {
        const sideways = Math.abs(b.plot.front[0]) > 0.5;
        const [w, d] = sideways ? [b.plot.depth, b.plot.width] : [b.plot.width, b.plot.depth];
        return (
          <rect
            key={b.plot.lesson}
            x={b.plot.x - w / 2}
            y={b.plot.z - d / 2}
            width={w}
            height={d}
            rx={0.6}
            fill={MAP_STATE_COLORS[b.state]}
            stroke={LANE_COLORS[b.plot.neighborhood]}
            strokeWidth={0.5}
            className="cursor-pointer"
            data-lesson={b.plot.lesson}
            onClick={() => onSelect(b.plot.lesson)}
          />
        );
      })}
      <rect x={GATE.x - GATE.width / 2} y={GATE.z - 0.6} width={GATE.width} height={1.2} fill="var(--accent)" />
      {/* On the boulevard, clear of the district's own label at the top of the quadrant. */}
      <text x={(BOULEVARD.minX + BOULEVARD.maxX) / 2} y={(BOULEVARD.minZ + BOULEVARD.maxZ) / 2 + 1.8} textAnchor="middle" fontSize={5} fill="var(--foreground)" opacity={0.9}>
        {t("frontendCity.areaShort")}
      </text>
    </g>
  );
}

function StateIcon({ state }: { state: BuildingState }) {
  if (state === "COMPLETED") return <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />;
  if (state === "OPEN") return <CirclePlay aria-hidden="true" className="size-4 shrink-0 text-primary" />;
  return <Lock aria-hidden="true" className="size-4 shrink-0 text-muted" />;
}

function LessonButton({ building, onSelect }: { building: CityBuilding; onSelect: () => void }) {
  const { t } = useI18n();
  const { plot, lesson, stats, state } = building;
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left text-sm hover:border-line-strong hover:bg-white/[0.03]"
      >
        <StateIcon state={state} />
        <span className="w-8 shrink-0 font-display text-muted">{plot.lesson}</span>
        <span className="min-w-0 flex-1 truncate">{lesson?.title ?? t("frontendCity.lessonN", { n: plot.lesson })}</span>
        {stats.total > 0 && <span className="shrink-0 text-xs text-muted">{t("frontendCity.map.progress", { completed: stats.completed, total: stats.total })}</span>}
      </button>
    </li>
  );
}

/** Modal around the lesson panel for the map (the 3D world has its own in LocationPanel). */
export function LessonDialog({ lesson, onClose }: { lesson: number; onClose: () => void }) {
  const { t } = useI18n();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/60 p-3 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-line bg-surface-solid p-5 shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none"
      >
        <LessonPanel lessonNumber={lesson} titleId={titleId} onClose={onClose} closeLabel={t("common.close")} />
      </div>
    </div>
  );
}

/**
 * The FRONTEND city on the 2D map: pick a neighborhood, then a lesson, then a challenge in the
 * same lesson panel as in 3D. Same catalogue and same model, so the two views always agree.
 */
export function FrontendMapSection({ openLesson, onOpenLesson }: { openLesson: number | null; onOpenLesson: (lesson: number | null) => void }) {
  const { t } = useI18n();
  const catalog = useCatalogStore((s) => s.catalog);
  const status = useCatalogStore((s) => s.status);
  const city = useMemo(() => buildFrontendCity(catalog), [catalog]);
  const [hood, setHood] = useState<NeighborhoodId>("html");
  const select = useSelectionStore((s) => s.select);
  const lessons = city.buildings.filter((b) => b.plot.neighborhood === hood);
  const close = useCallback(() => onOpenLesson(null), [onOpenLesson]);

  return (
    <section aria-labelledby="frontend-map-heading" className="rounded-xl border border-line bg-surface p-4">
      <h2 id="frontend-map-heading" className="font-display text-lg font-semibold tracking-wide">
        {t("frontendCity.map.title")}
      </h2>
      <p className="mt-1 text-sm text-muted">{t("frontendCity.map.intro")}</p>
      {status === "signed-out" && <p className="mt-2 text-sm text-muted">{t("frontendCity.prompt.signedOut")}</p>}
      <div role="tablist" aria-label={t("frontendCity.map.title")} className="mt-3 grid grid-cols-3 gap-2">
        {NEIGHBORHOOD_IDS.map((id) => {
          const stats = neighborhoodStats(city, id);
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={hood === id}
              onClick={() => setHood(id)}
              className={cn(
                "rounded-lg border px-3 py-2 text-left text-sm",
                hood === id ? "border-primary/60 bg-primary/10" : "border-line hover:border-line-strong",
              )}
            >
              <span className="block font-semibold">{t(`frontendCity.neighborhood.${id}`)}</span>
              <span className="block text-xs text-muted">
                {stats.total > 0 ? t("frontendCity.map.progress", { completed: stats.completed, total: stats.total }) : t("frontendCity.map.lessons", { count: stats.lessons })}
              </span>
            </button>
          );
        })}
      </div>
      <ul role="tabpanel" aria-label={t(`frontendCity.neighborhoodLong.${hood}`)} className="mt-3 grid gap-1.5">
        {lessons.map((b) => (
          <LessonButton
            key={b.plot.lesson}
            building={b}
            onSelect={() => {
              select(null);
              onOpenLesson(b.plot.lesson);
            }}
          />
        ))}
      </ul>
      {openLesson !== null && <LessonDialog lesson={openLesson} onClose={close} />}
    </section>
  );
}
