import { ArrowUp, CornerUpLeft, CornerUpRight, Footprints, LoaderCircle, MapPin, MapPinCheck, MapPinX, MoveUpLeft, MoveUpRight, RotateCw, Undo2, Volume2, VolumeX, X, type LucideIcon } from "lucide-react";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { useI18n, type TFunction } from "@/i18n";
import { cn } from "@/lib/utils";
import { distanceText, placeName } from "../names";
import type { StepKind } from "../route/route";
import { useNavigationStore, type Announcement } from "../store";
import { useStatusText } from "../useStatusText";
import { canSpeak, onVoicesChange, silence, speak } from "../voice";

const STEP_ICONS: Record<StepKind, LucideIcon> = {
  left: CornerUpLeft,
  right: CornerUpRight,
  "slight-left": MoveUpLeft,
  "slight-right": MoveUpRight,
  straight: ArrowUp,
  "turn-around": Undo2,
  roundabout: RotateCw,
  arrive: MapPin,
};

function sentence(t: TFunction, number: (value: number) => string, a: Announcement): string {
  if (a.kind === "arrived") return t("navigation.arrived");
  if (a.kind === "rerouted") return t("navigation.rerouted");
  if (a.kind === "park") return t("navigation.park", { distance: distanceText(t, number, a.metres ?? 0) });
  if (a.kind === "failed") return t(`navigation.failure.${useNavigationStore.getState().failure ?? "no-way"}`);
  const step = a.step ?? "straight";
  return a.metres ? t(`navigation.ahead.${step}`, { distance: distanceText(t, number, a.metres), exit: a.exit ?? 1 }) : t(`navigation.steps.${step}`, { exit: a.exit ?? 1 });
}

/** Each announcement once: read by screen readers and, when switched on, spoken. */
function Announcer() {
  const { t, number, locale } = useI18n();
  const announcement = useNavigationStore((s) => s.announcement);
  const voice = useNavigationStore((s) => s.voice);
  const resting = useNavigationStore((s) => s.status === "idle");
  const text = announcement && !resting ? sentence(t, number, announcement) : "";
  const serial = announcement?.serial ?? 0;
  useEffect(() => {
    if (voice && text) speak(locale, text);
    // A new announcement may have the words of the last one.
  }, [voice, text, serial, locale]);
  useEffect(() => silence, []);
  useEffect(() => {
    if (resting || !voice) silence();
  }, [resting, voice]);
  return <p aria-live="polite" className="sr-only">{text}</p>;
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
      aria-label={label}
      title={label}
      className="pointer-events-auto grid size-8 shrink-0 place-items-center rounded-lg text-foreground/85 hover:bg-white/10 hover:text-foreground disabled:opacity-40 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

/** What to do next, above the mini-map: the turn and its distance, the destination and what is left. */
export function Guidance({ className }: { className?: string }) {
  const { t, number, locale } = useI18n();
  const status = useNavigationStore((s) => s.status);
  const next = useNavigationStore((s) => s.next);
  const remaining = useNavigationStore((s) => s.remaining);
  const waypoint = useNavigationStore((s) => s.waypoint);
  const voice = useNavigationStore((s) => s.voice);
  const clear = useNavigationStore((s) => s.clear);
  const setPrefs = useNavigationStore((s) => s.setPrefs);
  const text = useStatusText();
  const voiced = useSyncExternalStore(onVoicesChange, () => canSpeak(locale), () => false);
  if (status === "idle") return <Announcer />;
  const Icon = status === "active" && next ? STEP_ICONS[next.kind] : status === "arrived" ? MapPinCheck : status === "failed" ? MapPinX : status === "park" ? Footprints : LoaderCircle;
  return (
    <section aria-label={t("navigation.destination")} className={cn("rounded-xl border border-white/20 bg-background/85 p-2 shadow-[0_16px_40px_-14px_rgb(2_6_18/0.95)] backdrop-blur-md", className)}>
      <div className="flex items-center gap-2.5">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-[#0b1020]", status === "failed" ? "bg-danger" : status === "arrived" ? "bg-success" : "bg-[#ffc93c]")}>
          <Icon aria-hidden="true" className={cn("size-5", status === "planning" && "motion-safe:animate-spin")} strokeWidth={2.4} />
        </span>
        <p className="min-w-0 flex-1 text-sm leading-snug font-semibold tabular-nums">{text}</p>
      </div>
      <div className="mt-1 flex items-center gap-1">
        <p className="min-w-0 flex-1 truncate pl-1 text-xs text-muted">
          {status === "active" && <span className="font-semibold text-foreground tabular-nums">{distanceText(t, number, remaining)} · </span>}
          {waypoint && placeName(t, waypoint.place)}
        </p>
        <IconButton
          label={t(!voiced ? "navigation.noVoice" : voice ? "navigation.voiceOff" : "navigation.voiceOn")}
          disabled={!voiced}
          onClick={() => setPrefs({ voice: !voice })}
        >
          {voice && voiced ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
        </IconButton>
        <IconButton label={t("navigation.clear")} onClick={clear}>
          <X aria-hidden="true" />
        </IconButton>
      </div>
      <Announcer />
    </section>
  );
}
