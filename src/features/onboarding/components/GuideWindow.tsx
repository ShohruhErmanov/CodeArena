import { ArrowLeft, ArrowRight, BookOpen, CircleCheckBig, Coins, Code, MapPin, PanelsTopLeft, Server, ShoppingBag, Signpost, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { distanceText } from "@/features/navigation/names";
import { roundMetres } from "@/features/navigation/navigator";
import { areaPath } from "@/features/practice/area/areas";
import { useSessionStore } from "@/features/session/sessionStore";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { DIRECTIONS, type Direction } from "../api";
import { destinationOf, distanceTo, setOut } from "../journey";
import { useOnboardingStore } from "../store";

const LOOK: Record<Direction, { Icon: LucideIcon; colour: string; topics: readonly string[] }> = {
  FRONTEND: { Icon: PanelsTopLeft, colour: "#c4b5fd", topics: ["HTML", "CSS", "JavaScript", "React"] },
  BACKEND: { Icon: Server, colour: "#6ee7b7", topics: ["Node.js", "REST API", "Express.js"] },
};
const STEPS = [["s1", Signpost], ["s2", MapPin], ["s3", BookOpen], ["s4", Code], ["s5", CircleCheckBig], ["s6", Coins], ["s7", ShoppingBag]] as const;

function DirectionHead({ direction }: { direction: Direction }) {
  const t = useT();
  const { Icon, colour } = LOOK[direction];
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg text-[#0b1020]" style={{ background: colour }}><Icon className="size-5" /></span>
      <h4 className="font-display text-lg font-semibold tracking-wide">{t(`onboarding.guide.${direction}.name`)}</h4>
    </div>
  );
}

function Introduction() {
  const t = useT();
  const visitor = useSessionStore((s) => s.status === "anonymous");
  return (
    <div className="grid gap-5">
      <p className="max-w-[65ch] leading-relaxed text-foreground/90">{t("onboarding.guide.intro")}</p>
      <section aria-label={t("onboarding.guide.directions")} className="grid gap-3 sm:grid-cols-2">
        {DIRECTIONS.map((direction) => (
          <div key={direction} className="rounded-xl border border-white/12 bg-white/[0.04] p-4">
            <DirectionHead direction={direction} />
            <p className="mt-2.5 text-sm leading-relaxed text-foreground/85">{t(`onboarding.guide.${direction}.text`)}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {[...LOOK[direction].topics, ...(direction === "BACKEND" ? [t("onboarding.guide.BACKEND.http")] : [])].map((topic) => (
                <li key={topic} className="rounded-md border border-white/15 px-2 py-0.5 font-medium">{topic}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section aria-labelledby="onboarding-how">
        <h3 id="onboarding-how" className="font-display text-lg font-semibold tracking-wide">{t("onboarding.guide.how")}</h3>
        <ol className="mt-2.5 grid gap-x-5 gap-y-2.5 text-sm sm:grid-cols-2">
          {STEPS.map(([step, Icon], i) => (
            <li key={step} className="flex items-start gap-2.5">
              <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", step === "s6" ? "text-[#ffc93c]" : "text-[#22d3ee]")} />
              <span className={cn(step === "s6" && "font-semibold")}>{i + 1}. {t(`onboarding.guide.steps.${step}`)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted">{t("onboarding.guide.bonus")}</p>
      </section>
      {visitor && (
        <p className="rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
          {t("onboarding.guide.account")}{" "}
          <Link to={`/signin?mode=register&next=${encodeURIComponent("/")}`} className="font-semibold underline underline-offset-2">{t("onboarding.guide.register")}</Link>
        </p>
      )}
    </div>
  );
}

function Choice({ headingId }: { headingId: string }) {
  const { t, number } = useI18n();
  const no3D = useWorldStore((s) => isRendererUnavailable(s.rendererStatus));
  const [failed, setFailed] = useState(false);
  // Where the player stood when the question came: they stand still while the window is open.
  const [away] = useState(() => ({ FRONTEND: distanceTo("FRONTEND"), BACKEND: distanceTo("BACKEND") }));
  return (
    <div className="grid gap-4">
      <div>
        <h3 id={headingId} tabIndex={-1} className="font-display text-xl font-semibold tracking-wide outline-none">{t("onboarding.guide.choose")}</h3>
        <p className="mt-1 text-sm leading-relaxed text-foreground/85">{t(no3D ? "onboarding.guide.no3D" : "onboarding.guide.chooseText")}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {DIRECTIONS.map((direction) => {
          const metres = away[direction];
          return (
            <div key={direction} className="flex flex-col rounded-xl border border-white/12 bg-white/[0.04] p-4">
              <DirectionHead direction={direction} />
              <p className="mt-2 flex-1 text-sm text-foreground/85">
                {t(`onboarding.places.${direction}`)}
                {!no3D && metres !== null && <span className="text-muted tabular-nums"> · {t("onboarding.guide.away", { distance: distanceText(t, number, roundMetres(metres)) })}</span>}
              </p>
              {no3D ? (
                <Link to={areaPath(direction === "FRONTEND" ? "HTML" : "BACKEND")} className={buttonVariants({ className: "mt-3 h-11" })}>{t("onboarding.guide.openLessons")}</Link>
              ) : (
                <Button className="mt-3 h-11" disabled={!destinationOf(direction)} onClick={() => setFailed(!setOut(direction))} aria-label={`${t("onboarding.guide.go")}: ${t(`onboarding.places.${direction}`)}`}>
                  <MapPin /> {t("onboarding.guide.go")}
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {(failed || DIRECTIONS.some((d) => !destinationOf(d))) && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{t("onboarding.guide.noPlace")}</p>}
    </div>
  );
}

/** How the city works: the two directions, how coins are earned, and the way to a campus. The player stands still meanwhile. */
export default function GuideWindow({ open }: { open: boolean }) {
  const t = useT();
  const titleId = useId();
  const choiceId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const dismiss = useOnboardingStore((s) => s.dismiss);
  // Who had chosen already comes back to the choice.
  const [choosing, setChoosing] = useState(() => useOnboardingStore.getState().target !== null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, dismiss]);

  const show = (choice: boolean) => {
    setChoosing(choice);
    body.current?.scrollTo?.({ top: 0 });
    // The button that was pressed is gone.
    dialog.current?.focus();
  };

  const onKeyDown = (event: ReactKeyboardEvent) => {
    // The game listens on window; only Escape is for it as well.
    if (event.key !== "Escape") event.stopPropagation();
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), select")];
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (document.activeElement !== edge && !(event.shiftKey && document.activeElement === event.currentTarget)) return;
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  };

  return (
    <div
      inert={!open}
      onClick={(event) => event.target === event.currentTarget && dismiss()}
      className={cn("fixed inset-0 z-40 flex items-end justify-center bg-background/65 backdrop-blur-[3px] transition-opacity duration-200 starting:opacity-0 sm:items-center sm:p-6", open ? "opacity-100" : "opacity-0")}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          "relative flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-white/15 bg-[linear-gradient(160deg,#111d36,#0a1020_55%)] shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none transition-[translate,scale] duration-300 ease-out starting:translate-y-8 starting:scale-[0.97] sm:max-h-full sm:rounded-2xl",
          open ? "translate-y-0 scale-100" : "translate-y-4 scale-[0.98]",
        )}
      >
        <span aria-hidden="true" className="h-1 shrink-0 bg-[linear-gradient(90deg,#22d3ee,#3d8bff_45%,#ffc93c)]" />
        <header className="flex shrink-0 items-center gap-2 px-4 pt-3 pb-2 sm:px-6 sm:pt-4">
          <h2 id={titleId} className="min-w-0 flex-1 font-display text-xl leading-tight font-semibold tracking-wide sm:text-2xl">{t("onboarding.guide.title")}</h2>
          <LanguageSwitcher />
          <Button variant="ghost" size="icon" onClick={dismiss} aria-label={t("common.close")} title={`${t("common.close")} (Esc)`}><X /></Button>
        </header>
        <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 [scrollbar-color:rgb(255_255_255/0.25)_transparent] [scrollbar-width:thin] pb-4 sm:px-6">
          {choosing ? <Choice headingId={choiceId} /> : <Introduction />}
        </div>
        <footer className="flex shrink-0 flex-col gap-2.5 border-t border-white/10 bg-black/25 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:px-6 sm:pb-3">
          {!choosing && <p className="flex-1 font-semibold">{t("onboarding.guide.question")}</p>}
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {choosing && <Button variant="ghost" className="h-11" onClick={() => show(false)}><ArrowLeft /> {t("onboarding.guide.back")}</Button>}
            <Button variant="secondary" className="h-11 flex-1 sm:flex-none" onClick={dismiss}>{t("onboarding.guide.no")}</Button>
            {!choosing && <Button className="h-11 flex-1 sm:flex-none" onClick={() => show(true)}>{t("onboarding.guide.yes")} <ArrowRight /></Button>}
          </div>
        </footer>
      </div>
    </div>
  );
}
