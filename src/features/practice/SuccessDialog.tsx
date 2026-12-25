import { ArrowRight, Building2, LayoutGrid, Trophy, X } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { practiceApi, type ChallengeDetail, type SubmissionOutcome } from "./api";
import { areaPath, challengePath, CITY_PATH, nextStep, type NextStep } from "./area/areas";
import "./successDialog.css";
import { cn } from "@/lib/utils";

const CONFETTI_COLORS = ["var(--primary)", "var(--accent)", "var(--success)", "var(--danger)", "#ffd166"];

/** Fixed pseudo-random pieces: rendering stays pure and every celebration looks equally full. */
const CONFETTI = Array.from({ length: 48 }, (_, i) => ({
  "--x": `${(i * 37) % 100}%`,
  "--drift": `${((i * 53) % 140) - 70}px`,
  "--spin": `${360 + ((i * 97) % 720)}deg`,
  "--delay": `${(i * 29) % 900}ms`,
  "--time": `${2200 + ((i * 71) % 1600)}ms`,
  "--color": CONFETTI_COLORS[i % CONFETTI_COLORS.length],
})) as CSSProperties[];

/**
 * Celebrates a passing submission. All numbers are the server's answer; nothing is calculated
 * here. A native modal dialog gives the focus trap, Escape and the inert page behind it.
 * Closing it (the corner button or Escape) keeps the learner on the challenge.
 */
export function SuccessDialog({ challenge, outcome, onClose }: { challenge: ChallengeDetail; outcome: SubmissionOutcome; onClose: () => void }) {
  const { t, number } = useI18n();
  const { code, lesson } = challenge;
  const ref = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState<NextStep | { kind: "loading" } | { kind: "unknown" }>({ kind: "loading" });

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
    // Not a button: Enter held since the check must not leave the page.
    ref.current!.focus();
  }, []);

  // Asked after the check, because passing can unlock the next challenge.
  useEffect(() => {
    let active = true;
    practiceApi
      .catalog()
      .then((catalog) => active && setNext(nextStep(catalog, code)))
      // The menu still works, so a failed lookup only hides the shortcut.
      .catch(() => active && setNext({ kind: "unknown" }));
    return () => {
      active = false;
    };
  }, [code]);

  const { passedCount, totalCount, xpAwarded, coinsAwarded, totalXp } = outcome;
  const ring = { "--done": totalCount === 0 ? 1 : passedCount / totalCount } as CSSProperties;
  return (
    <dialog ref={ref} tabIndex={-1} onClose={onClose} aria-labelledby="success-title" aria-describedby="success-text" className="success-dialog">
      <div aria-hidden="true" className="success-confetti">
        {CONFETTI.map((style, index) => (
          <span key={index} style={style} />
        ))}
      </div>

      <div className="relative grid justify-items-center gap-4 p-6 text-center sm:p-8">
        <div aria-hidden="true" className="success-ring" style={ring}>
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="44" />
            <circle cx="50" cy="50" r="44" pathLength={1} className="success-ring-value" />
          </svg>
          <Trophy className="success-trophy" />
        </div>

        <div className="grid gap-1.5">
          <h2 id="success-title" className="font-display text-2xl font-semibold tracking-wide">
            <span aria-hidden="true">🎉 </span>
            {t("practice.success.title")}
          </h2>
          <p id="success-text" className="text-sm text-foreground/85">
            {t(xpAwarded > 0 ? "practice.success.first" : "practice.success.again")}
          </p>
        </div>

        <dl className={cn("grid w-full gap-2", coinsAwarded > 0 ? "grid-cols-2" : "grid-cols-3")}>
          <Stat label={t("practice.success.requirements")} value={`${number(passedCount)} / ${number(totalCount)}`} />
          <Stat label={t("practice.success.earned")} value={`+${number(xpAwarded)}`} highlight={xpAwarded > 0} />
          {coinsAwarded > 0 && <Stat label={t("economy.currency")} value={`+${number(coinsAwarded)}`} highlight />}
          {totalXp !== null && <Stat label={t("practice.success.total")} value={number(totalXp)} />}
        </dl>

        {next.kind === "done" && (
          <p role="status" className="text-sm font-medium text-success">
            {t("practice.success.allDone")}
          </p>
        )}

        <div className="flex w-full flex-col gap-2 sm:flex-row">
          <Link to={areaPath(lesson.track, lesson.number)} className={buttonVariants({ variant: "secondary", className: "h-11 sm:flex-1" })}>
            <LayoutGrid aria-hidden="true" /> {t("practice.success.menu")}
          </Link>
          {next.kind === "loading" && (
            <Button className="h-11 sm:flex-1" disabled>
              {t("practice.success.next")} <ArrowRight aria-hidden="true" />
            </Button>
          )}
          {next.kind === "ready" && (
            <Link to={challengePath(next.code, challenge.lesson.track)} className={buttonVariants({ className: "h-11 sm:flex-1" })}>
              {t("practice.success.next")} <ArrowRight aria-hidden="true" />
            </Link>
          )}
          {next.kind === "done" && (
            <Link to={CITY_PATH} className={buttonVariants({ className: "h-11 sm:flex-1" })}>
              <Building2 aria-hidden="true" /> {t("practice.area.toCity")}
            </Link>
          )}
        </div>
      </div>

      <Button variant="ghost" size="icon" aria-label={t("common.close")} className="absolute right-2 top-2" onClick={() => ref.current!.close()}>
        <X aria-hidden="true" />
      </Button>
    </dialog>
  );
}

function Stat({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="success-stat flex flex-col justify-between gap-1 rounded-lg border border-line bg-surface-raised px-2 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={highlight ? "text-xl font-semibold tabular-nums text-success" : "text-xl font-semibold tabular-nums"}>{value}</dd>
    </div>
  );
}
