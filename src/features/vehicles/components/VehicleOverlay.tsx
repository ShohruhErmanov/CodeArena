import { ArrowBigLeft, ArrowBigRight, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, CircleParking, DoorOpen, Keyboard, Lightbulb, RotateCcw, Sun, TriangleAlert, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { capturePointer } from "@/lib/pointer";
import { holdVirtualKey, requestInteract, pressKey, releaseKey } from "@/features/character/input/inputStore";
import { useMiniMapShown } from "@/features/navigation/miniMapShown";
import { useJobsStore } from "@/features/economy/jobs";
import { promptPlace } from "@/features/world/map/corner";
import { useT } from "@/i18n";
import { useVehicleSound } from "../audio/soundStore";
import { useVehicleStore } from "../store";

const panel = "rounded-xl border border-line bg-surface/90 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md";
const kbd = "rounded border border-line-strong bg-background px-1.5 font-sans text-xs text-foreground";

/** "GENTRA [E] Get in", only at the driver's door of a free car. */
function DoorPrompt({ touch }: { touch: boolean }) {
  const t = useT();
  const nearby = useVehicleStore((s) => s.nearby);
  const phase = useVehicleStore((s) => s.phase);
  const besideMap = useMiniMapShown();
  const working = useJobsStore((s) => s.shift !== null);
  if (!nearby || phase !== "onFoot") return null;
  return (
    <div aria-live="polite" className={cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", promptPlace(touch, besideMap, working))}>
      <div className={cn(panel, "pointer-events-auto flex items-center gap-3 py-2 pr-2 pl-4")}>
        <p className="font-display text-sm leading-tight font-semibold tracking-[0.14em] uppercase">{nearby.name}</p>
        <button
          type="button"
          onClick={requestInteract}
          className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70 pointer-coarse:min-h-11"
        >
          {!touch && <kbd className={kbd}>E</kbd>}
          {t("vehicles.prompt.enter")}
        </button>
      </div>
    </div>
  );
}

<<<<<<< HEAD
/** The speed, and only what is out of the ordinary: reverse gear and the handbrake. Updated about ten times a second. */
function Speed({ className }: { className?: string }) {
=======
const TELLTALE = "size-4 transition-colors";
const DARK = "text-muted/35";

/** The dashboard's warning lights: turn signals, headlights, hazard, cabin light and sound. */
function Telltales() {
  const t = useT();
  const headlights = useVehicleStore((s) => s.headlights);
  const indicator = useVehicleStore((s) => s.indicator);
  const cabin = useVehicleStore((s) => s.cabinLight);
  const sound = useVehicleSound((s) => s.on);
  const signals = (side: "left" | "right") => indicator === side || indicator === "hazard";
  const Speaker = sound ? Volume2 : VolumeX;
  const lit = [
    headlights && t("vehicles.hud.lights.headlights"),
    indicator !== "off" && t(`vehicles.hud.lights.${indicator}`),
    cabin && t("vehicles.hud.lights.cabin"),
    !sound && t("vehicles.hud.lights.muted"),
  ].filter(Boolean);
  return (
    <div role="img" aria-label={`${t("vehicles.hud.lights.label")}: ${lit.join(", ") || t("vehicles.hud.lights.none")}`} className="mt-2 flex items-center gap-2.5">
      <ArrowBigLeft className={cn(TELLTALE, signals("left") ? "fill-current text-success motion-safe:animate-pulse" : DARK)} />
      <Sun className={cn(TELLTALE, headlights ? "text-primary" : DARK)} />
      <TriangleAlert className={cn(TELLTALE, indicator === "hazard" ? "text-danger motion-safe:animate-pulse" : DARK)} />
      <Lightbulb className={cn(TELLTALE, cabin ? "text-amber-200" : DARK)} />
      <Speaker className={cn(TELLTALE, sound ? "text-muted" : DARK)} />
      <ArrowBigRight className={cn(TELLTALE, signals("right") ? "fill-current text-success motion-safe:animate-pulse" : DARK)} />
    </div>
  );
}

/** The key hints stay up this long after getting in, then only the "?" button brings them back. */
const HINTS_SECONDS = 9;

function KeyHints() {
  const t = useT();
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setOpen(false), HINTS_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, []);
  const keys: Array<[string, string]> = [
    ["W / S", t("vehicles.hud.keys.drive")],
    ["A / D", t("vehicles.hud.keys.steer")],
    ["Space", t("vehicles.hud.keys.handbrake")],
    ["C", t("vehicles.hud.keys.camera")],
    ["L", t("vehicles.hud.keys.headlights")],
    ["Z / X", t("vehicles.hud.keys.indicators")],
    ["V", t("vehicles.hud.keys.hazard")],
    ["I", t("vehicles.hud.keys.cabin")],
    ["H", t("vehicles.hud.keys.horn")],
    ["M", t("vehicles.hud.keys.sound")],
    ["R", t("vehicles.hud.keys.reset")],
    ["E", t("vehicles.hud.keys.exit")],
  ];
  return (
    <div className="hidden items-end gap-2 lg:flex">
      <button
        type="button"
        aria-expanded={open}
        aria-label={t("vehicles.hud.keys.toggle")}
        title={t("vehicles.hud.keys.toggle")}
        // The game listens to the keyboard: a focused button would also react to Space.
        onKeyDown={(event) => event.code === "Space" && event.preventDefault()}
        onClick={(event) => {
          setOpen((now) => !now);
          event.currentTarget.blur();
        }}
        className={cn(panel, "pointer-events-auto flex size-9 shrink-0 items-center justify-center text-muted hover:text-foreground [&_svg]:size-4")}
      >
        <Keyboard aria-hidden="true" />
      </button>
      {open && (
        <ul className={cn(panel, "grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-2 text-xs text-muted 2xl:grid-cols-3")}>
          {keys.map(([key, label]) => (
            <li key={key} className="flex items-center gap-2 whitespace-nowrap">
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-[11px] text-foreground">{key}</kbd>
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Speed, gear, lights, handbrake and camera, in the corner so that the car stays in view; the key hints on wide screens. Updated about ten times a second. */
function DrivingHud({ touch }: { touch: boolean }) {
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  const t = useT();
  const phase = useVehicleStore((s) => s.phase);
  const name = useVehicleStore((s) => s.vehicleName);
  const speed = useVehicleStore((s) => s.speedKmh);
<<<<<<< HEAD
  const reverse = useVehicleStore((s) => s.gear === "R");
=======
  const gear = useVehicleStore((s) => s.gear);
  const forwardGear = useVehicleStore((s) => s.forwardGear);
  const status = useVehicleStore((s) => s.status);
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
  const handbrake = useVehicleStore((s) => s.handbrake);
  if (phase !== "seated" || !name) return null;
  return (
<<<<<<< HEAD
    <section aria-label={t("vehicles.hud.label", { name })} className={cn("pointer-events-none flex items-center gap-2 rounded-lg border border-line bg-surface/75 px-2.5 py-1 backdrop-blur-sm", className)}>
      {handbrake && <CircleParking role="img" aria-label={t("vehicles.hud.handbrake")} className="size-4 text-accent" />}
      {reverse && <span role="img" aria-label={t("vehicles.hud.reverse")} className="font-mono text-sm font-semibold text-accent">R</span>}
      <p className="flex items-baseline gap-1 font-display text-xl leading-none font-semibold tabular-nums">
        <span className="min-w-[3ch] text-right">{speed}</span>
        <span className="text-xs font-normal text-muted">{t("vehicles.hud.unit")}</span>
      </p>
=======
    <section
      aria-label={t("vehicles.hud.label", { name })}
      className={cn("pointer-events-none absolute z-20", touch ? "portrait:top-20 portrait:left-1/2 portrait:-translate-x-1/2 landscape:top-3 landscape:max-md:right-3 landscape:md:left-3" : "bottom-4 left-20 flex items-end gap-2")}
    >
      <div className={cn(panel, "flex shrink-0 items-end gap-4 px-4 py-3")}>
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-muted uppercase">{name}</p>
          <p className="font-display text-4xl leading-none font-semibold tabular-nums" aria-label={`${t("vehicles.hud.speed")}: ${speed} ${t("vehicles.hud.unit")}`}>
            {speed}
            <span className="ml-1 text-sm font-normal text-muted">{t("vehicles.hud.unit")}</span>
          </p>
          <Telltales />
        </div>
        <div className="flex gap-1" aria-label={`${t("vehicles.hud.gear")}: ${t(`vehicles.hud.gears.${gear}`)}`}>
          {(["R", "N", "D"] as const).map((g) => (
            <span
              key={g}
              aria-hidden="true"
              className={cn("rounded px-1.5 py-0.5 font-mono text-sm", g === gear ? "bg-primary/30 text-foreground" : "text-muted/60")}
            >
              {g}
              {g === "D" && gear === "D" && <sub className="ml-0.5 text-[10px]">{forwardGear}</sub>}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-1 text-xs text-muted">
          <span className={cn(status === "braking" && "text-danger", status === "reversing" && "text-accent")}>{t(`vehicles.hud.status.${status}`)}</span>
          <span className={cn("flex items-center gap-1", handbrake && "text-accent")}>
            <CircleParking aria-hidden="true" className="size-3.5" />
            {handbrake ? t("vehicles.hud.handbrake") : ""}
          </span>
          <span className="flex items-center gap-1">
            <Camera aria-hidden="true" className="size-3.5" />
            {t(`vehicles.hud.cameras.${camera}`)}
          </span>
        </div>
      </div>
      {!touch && <KeyHints />}
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
    </section>
  );
}

const HINT_MS = 6000;
/** The keys nobody can guess, for a few seconds after getting in; then the road is all there is to see. */
function KeyHint() {
  const t = useT();
  const besideMap = useMiniMapShown();
  const working = useJobsStore((s) => s.shift !== null);
  const [over, setOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setOver(true), HINT_MS);
    return () => clearTimeout(timer);
  }, []);
  if (over) return null;
  const keys = [["E", "exit"], ["C", "camera"], ["R", "reset"], ["Space", "handbrake"]] as const;
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", promptPlace(false, besideMap, working), "md:pr-36 xl:pr-36")}>
      <ul className={cn(panel, "flex flex-wrap justify-center gap-x-4 gap-y-1 px-3 py-1.5 text-xs text-muted")}>
        {keys.map(([key, label]) => (
          <li key={key} className="flex items-center gap-1.5">
            <kbd className={kbd}>{key}</kbd>
            {t(`vehicles.hud.keys.${label}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Refusals ("Stop the vehicle before exiting.") for three seconds. */
function Notice() {
  const t = useT();
  const notice = useVehicleStore((s) => s.notice);
  const [expired, setExpired] = useState<number | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setExpired(notice.serial), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice || expired === notice.serial) return null;
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-36 z-30 flex justify-center px-4">
      <p className={cn(panel, "px-4 py-2 text-sm")}>{t(`vehicles.notice.${notice.reason}`)}</p>
    </div>
  );
}

/** A button that holds a key while pressed: pedals and steering use the keyboard's own codes. */
function HoldButton({ code, label, children, className }: { code: string; label: string; children: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        capturePointer(event.currentTarget, event.pointerId);
        holdVirtualKey(code, true);
      }}
      onPointerUp={() => holdVirtualKey(code, false)}
      onPointerCancel={() => holdVirtualKey(code, false)}
      onLostPointerCapture={() => holdVirtualKey(code, false)}
      className={cn(
        "flex size-16 touch-none items-center justify-center rounded-full border border-line-strong/70 bg-surface/70 text-foreground backdrop-blur-sm select-none active:border-primary active:bg-primary/35 [&_svg]:size-6",
        className,
      )}
    >
      {children}
    </button>
  );
}

function TapButton({ code, label, children }: { code: string; label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        pressKey(code);
        releaseKey(code);
      }}
      className="pointer-events-auto flex size-11 touch-none items-center justify-center rounded-full border border-line-strong/70 bg-surface/70 text-foreground backdrop-blur-sm select-none [&_svg]:size-5"
    >
      {children}
    </button>
  );
}

<<<<<<< HEAD
/** Touch driving: steering on the left, pedals and handbrake on the right, speed, camera, reset and get out above them. */
=======
/** Touch driving: steering on the left, pedals and handbrake on the right, camera, lights, reset and get out down the right side, or along the bottom of a phone held sideways (the district button owns the top). */
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
function DrivingTouch() {
  const t = useT();
  const phase = useVehicleStore((s) => s.phase);
  useEffect(
    () => () => {
      for (const code of ["KeyW", "KeyS", "KeyA", "KeyD", "Space"]) holdVirtualKey(code, false);
    },
    [],
  );
  if (phase !== "seated") return null;
  return (
    <>
<<<<<<< HEAD
=======
      <div className="pointer-events-auto absolute z-20 flex gap-2 portrait:top-48 portrait:right-4 portrait:flex-col landscape:bottom-4 landscape:left-1/2 landscape:-translate-x-1/2">
        <TapButton code="KeyC" label={t("vehicles.touch.camera")}>
          <Camera aria-hidden="true" />
        </TapButton>
        <TapButton code="KeyL" label={t("vehicles.touch.headlights")}>
          <Sun aria-hidden="true" />
        </TapButton>
        <TapButton code="KeyV" label={t("vehicles.touch.hazard")}>
          <TriangleAlert aria-hidden="true" />
        </TapButton>
        <TapButton code="KeyR" label={t("vehicles.touch.reset")}>
          <RotateCcw aria-hidden="true" />
        </TapButton>
        <TapButton code="KeyE" label={t("vehicles.touch.exit")}>
          <DoorOpen aria-hidden="true" />
        </TapButton>
      </div>
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex gap-3">
          <HoldButton code="KeyA" label={t("vehicles.touch.left")}>
            <ArrowLeft aria-hidden="true" />
          </HoldButton>
          <HoldButton code="KeyD" label={t("vehicles.touch.right")}>
            <ArrowRight aria-hidden="true" />
          </HoldButton>
        </div>
        <div className="flex flex-col items-end gap-3">
          {/* A column on an upright phone, a row on one held sideways: clear of the mini-map, the city's panel and the directions. */}
          <div className="flex flex-col items-end gap-2 [@media(max-height:32rem)]:flex-row [@media(max-height:32rem)]:items-center">
            <Speed />
            <div className="flex flex-col gap-1.5 [@media(max-height:32rem)]:flex-row">
              <TapButton code="KeyC" label={t("vehicles.touch.camera")}>
                <Camera aria-hidden="true" />
              </TapButton>
              <TapButton code="KeyR" label={t("vehicles.touch.reset")}>
                <RotateCcw aria-hidden="true" />
              </TapButton>
              <TapButton code="KeyE" label={t("vehicles.touch.exit")}>
                <DoorOpen aria-hidden="true" />
              </TapButton>
            </div>
          </div>
          <div className="pointer-events-auto grid grid-cols-2 gap-3">
            <HoldButton code="Space" label={t("vehicles.touch.handbrake")} className="col-span-2 h-12 w-full rounded-xl">
              <CircleParking aria-hidden="true" />
            </HoldButton>
            <HoldButton code="KeyS" label={t("vehicles.touch.brake")}>
              <ArrowDown aria-hidden="true" />
            </HoldButton>
            <HoldButton code="KeyW" label={t("vehicles.touch.accelerate")} className="border-primary/60">
              <ArrowUp aria-hidden="true" />
            </HoldButton>
          </div>
        </div>
      </div>
    </>
  );
}

/** DOM layer for cars in explore mode. */
export function VehicleOverlay({ touch }: { touch: boolean }) {
  const seated = useVehicleStore((s) => s.phase === "seated");
  return (
    <>
      <DoorPrompt touch={touch} />
      {!touch && <Speed className="absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20" />}
      {!touch && seated && <KeyHint />}
      <Notice />
      {touch && <DrivingTouch />}
    </>
  );
}
