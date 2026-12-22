import { ArrowLeft, ChevronRight, CircleCheck, CirclePlay, Lock, LogIn, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CatalogChallenge, ChallengeState } from "@/features/practice/api";
import { getLocale, useI18n, type TFunction } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCatalogStore, type CatalogStatus } from "../catalogStore";
import { MAX_BEACONS } from "../config/layout";
import { buildFrontendCity, challengeTarget, type BuildingState, type CityBuilding } from "../model";
import { useSelectionStore } from "../selectionStore";

const STATE_ICON: Record<ChallengeState, typeof Lock> = { COMPLETED: CircleCheck, AVAILABLE: CirclePlay, LOCKED: Lock };
const STATE_TONE: Record<ChallengeState, "success" | "info" | "neutral"> = { COMPLETED: "success", AVAILABLE: "info", LOCKED: "neutral" };
const BUILDING_TONE: Record<BuildingState, "success" | "info" | "neutral" | "warning"> = {
  COMPLETED: "success",
  OPEN: "info",
  LOCKED: "neutral",
  CLOSED: "warning",
  UNKNOWN: "neutral",
};
const NEIGHBORHOOD_TEXT = { html: "text-cyan-300", css: "text-violet-300", javascript: "text-amber-300" } as const;

function StatusNote({ status, errorCode, hasCatalog, t }: { status: CatalogStatus; errorCode: string | null; hasCatalog: boolean; t: TFunction }) {
  let text: string | null = null;
  if (status === "loading" && !hasCatalog) text = t("frontendCity.panel.loading");
  else if (status === "offline") text = `${t("frontendCity.panel.offline")}${hasCatalog ? ` ${t("frontendCity.panel.stale")}` : ""}`;
  else if (status === "error") text = errorCode === "RATE_LIMITED" ? t("frontendCity.panel.rateLimited") : t("frontendCity.panel.error");
  if (!text) return null;
  return (
    <p role="status" className="mt-4 rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm text-muted">
      {text}
    </p>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface-raised px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-lg leading-tight font-semibold">{value}</dd>
    </div>
  );
}

function ChallengeRow({ challenge, onSelect, t }: { challenge: CatalogChallenge; onSelect: () => void; t: TFunction }) {
  const Icon = STATE_ICON[challenge.state];
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left hover:border-line-strong hover:bg-white/[0.03]"
      >
        <Icon
          aria-hidden="true"
          className={cn("size-5 shrink-0", challenge.state === "COMPLETED" ? "text-success" : challenge.state === "AVAILABLE" ? "text-primary" : "text-muted")}
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{challenge.title}</span>
          <span className="block text-xs text-muted">
            {t(`practice.difficulty.${challenge.difficulty}`)} · {t("common.xp", { value: challenge.xpReward })}
          </span>
        </span>
        <Badge tone={STATE_TONE[challenge.state]}>{t(`practice.state.${challenge.state}`)}</Badge>
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted" />
      </button>
    </li>
  );
}

interface ChallengeDetailProps {
  challenge: CatalogChallenge;
  authorAccess: boolean;
  onBack: () => void;
  onOpen: (path: string) => void;
  t: TFunction;
}

function ChallengeDetail({ challenge, authorAccess, onBack, onOpen, t }: ChallengeDetailProps) {
  const target = challengeTarget(challenge, authorAccess);
  return (
    <section aria-labelledby="challenge-heading" className="mt-5">
      <Button variant="ghost" size="sm" onClick={onBack} className="-ml-2">
        <ArrowLeft aria-hidden="true" /> {t("frontendCity.panel.allChallenges")}
      </Button>
      <h3 id="challenge-heading" className="mt-2 font-display text-xl leading-tight font-semibold">
        {challenge.title}
      </h3>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <Badge tone={STATE_TONE[challenge.state]}>{t(`practice.state.${challenge.state}`)}</Badge>
        <Badge>{t(`practice.difficulty.${challenge.difficulty}`)}</Badge>
        <span className="text-muted">
          {t("common.xp", { value: challenge.xpReward })} · {t("common.minutes", { count: challenge.estimatedMinutes })}
        </span>
      </div>
      <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{challenge.description}</p>

      {target.kind === "locked" ? (
        <div role="note" className="mt-4 rounded-lg border border-line bg-surface-raised px-3 py-3 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <Lock aria-hidden="true" className="size-4" /> {t("frontendCity.panel.lockedTitle")}
          </p>
          {target.missing.length > 0 ? (
            <>
              <p className="mt-1 text-muted">{t("frontendCity.panel.lockedBody")}</p>
              <ul className="mt-2 grid gap-1">
                {target.missing.map((p) => (
                  <li key={p.code} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
                    {p.title}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-muted">{t("frontendCity.panel.lockedNoList")}</p>
          )}
        </div>
      ) : (
        <>
          {challenge.state === "LOCKED" && <p className="mt-4 text-sm text-muted">{t("frontendCity.panel.adminBypass")}</p>}
          <Button className="mt-4" onClick={() => onOpen(target.path)}>
            {t(challenge.state === "COMPLETED" ? "frontendCity.panel.review" : "frontendCity.panel.open")}
          </Button>
        </>
      )}
    </section>
  );
}

interface LessonPanelProps {
  lessonNumber: number;
  titleId: string;
  onClose: () => void;
  /** Label of the closing button at the bottom ("Back to the city", or "Close" on the map). */
  closeLabel: string;
}

/**
 * A lesson building: title, progress, its challenges and, for one chosen challenge, what it asks
 * and the way in. Read-only: it opens the Practice page and never submits, scores or unlocks.
 */
export function LessonPanel({ lessonNumber, titleId, onClose, closeLabel }: LessonPanelProps) {
  const { t, number } = useI18n();
  const navigate = useNavigate();
  const status = useCatalogStore((s) => s.status);
  const catalog = useCatalogStore((s) => s.catalog);
  const errorCode = useCatalogStore((s) => s.error?.code ?? null);
  const load = useCatalogStore((s) => s.load);
  const selected = useSelectionStore((s) => s.challengeCode);
  const select = useSelectionStore((s) => s.select);
  const city = useMemo(() => buildFrontendCity(catalog), [catalog]);
  // The next building opens on its list, whichever way this one was closed.
  useEffect(() => () => select(null), [select]);
  const building: CityBuilding | undefined = city.byLesson.get(lessonNumber);
  if (!building) return null;

  const { plot, lesson, stats, state, challenges } = building;
  const title = lesson?.title ?? t("frontendCity.lessonN", { n: lessonNumber });
  const challenge = challenges.find((c) => c.code === selected) ?? null;
  const signedOut = status === "signed-out";
  const go = (path: string) => {
    onClose();
    select(null);
    navigate(path);
  };

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={cn("text-xs font-semibold tracking-[0.14em] uppercase", NEIGHBORHOOD_TEXT[plot.neighborhood])}>
            {t("frontendCity.areaShort")} · {t(`frontendCity.neighborhood.${plot.neighborhood}`)}
          </p>
          <h2 id={titleId} className="mt-1 font-display text-2xl leading-tight font-semibold tracking-wide">
            {title}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted">
            {t("frontendCity.lessonN", { n: lessonNumber })}
            <Badge tone={BUILDING_TONE[state]}>{t(`frontendCity.building.${state}`)}</Badge>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label={t("common.close")}>
          <X />
        </Button>
      </div>

      {lesson?.summary && <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{lesson.summary}</p>}

      {signedOut ? (
        <div className="mt-4 rounded-lg border border-line bg-surface-raised px-3 py-3 text-sm">
          <p>{t("frontendCity.panel.signInBody")}</p>
          <Button className="mt-3" onClick={() => go("/signin?next=%2F")}>
            <LogIn aria-hidden="true" /> {t("frontendCity.panel.signIn")}
          </Button>
        </div>
      ) : (
        <StatusNote status={status} errorCode={errorCode} hasCatalog={catalog !== null} t={t} />
      )}

      {catalog && state === "CLOSED" && (
        <p className="mt-4 text-sm text-muted">{lesson?.note ?? (lesson ? t("frontendCity.panel.closed") : t("frontendCity.panel.notInCatalog"))}</p>
      )}

      {catalog && lesson && state !== "CLOSED" && (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label={t("frontendCity.panel.statChallenges")} value={number(stats.total)} />
            <Stat label={t("frontendCity.panel.statCompleted")} value={number(stats.completed)} />
            <Stat label={t("frontendCity.panel.statAvailable")} value={number(stats.available)} />
            <Stat label={t("frontendCity.panel.statXp")} value={t("common.xp", { value: number(stats.xp) })} />
          </dl>
          {challenge ? (
            <ChallengeDetail challenge={challenge} authorAccess={city.authorAccess} onBack={() => select(null)} onOpen={go} t={t} />
          ) : (
            <section aria-labelledby="challenges-heading" className="mt-5">
              <h3 id="challenges-heading" className="text-sm font-semibold">
                {t("frontendCity.panel.challenges")}
              </h3>
              {challenges.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t("frontendCity.panel.empty")}</p>
              ) : (
                <>
                  <p className="mt-1 text-sm text-muted">{t("frontendCity.panel.choose")}</p>
                  <ul className="mt-3 grid gap-2">
                    {challenges.map((c) => (
                      <ChallengeRow key={c.code} challenge={c} onSelect={() => select(c.code)} t={t} />
                    ))}
                  </ul>
                  {challenges.length > MAX_BEACONS && <p className="mt-2 text-xs text-muted">{t("frontendCity.panel.extra")}</p>}
                </>
              )}
            </section>
          )}
        </>
      )}

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {!signedOut && status !== "idle" && (
          <Button variant="ghost" disabled={status === "loading"} onClick={() => void load(getLocale(), { force: true })}>
            <RefreshCw aria-hidden="true" /> {status === "loading" ? t("frontendCity.panel.refreshing") : t("frontendCity.panel.refresh")}
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          {closeLabel}
        </Button>
      </div>
    </>
  );
}
