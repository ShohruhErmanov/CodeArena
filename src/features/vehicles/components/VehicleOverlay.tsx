import { ArrowBigLeft, ArrowBigRight, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, CircleParking, DoorOpen, Lightbulb, RotateCcw, Sun, TriangleAlert, VolumeX } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { capturePointer } from "@/lib/pointer";
import { holdVirtualKey, requestInteract, pressKey, releaseKey } from "@/features/character/input/inputStore";
import { useMiniMapShown } from "@/features/navigation/miniMapShown";
import { useJobsStore } from "@/features/economy/jobs";
import { promptPlace } from "@/features/world/map/corner";
import { useT } from "@/i18n";
import { useVehicleSound } from "../audio/soundStore";
import type { Aids } from "../physics/chassis";
import { useVehicleStore, type AidLamp } from "../store";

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

/** The lamps that are on, and the sound when it is off. */
function Telltales() {
  const t = useT();
  const headlights = useVehicleStore((s) => s.headlights);
  const indicator = useVehicleStore((s) => s.indicator);
  const cabin = useVehicleStore((s) => s.cabinLight);
  const sound = useVehicleSound((s) => s.on);
  const Signal = { left: ArrowBigLeft, right: ArrowBigRight, hazard: TriangleAlert };
  const Indicator = indicator === "off" ? null : Signal[indicator];
  return (
    <>
      {Indicator && indicator !== "off" && <Indicator role="img" aria-label={t(`vehicles.hud.lights.${indicator}`)} className={cn("size-4 motion-safe:animate-pulse", indicator === "hazard" ? "text-danger" : "fill-current text-success")} />}
      {headlights && <Sun role="img" aria-label={t("vehicles.hud.lights.headlights")} className="size-4 text-primary" />}
      {cabin && <Lightbulb role="img" aria-label={t("vehicles.hud.lights.cabin")} className="size-4 text-amber-200" />}
      {!sound && <VolumeX role="img" aria-label={t("vehicles.hud.lights.muted")} className="size-4 text-muted" />}
    </>
  );
}

const AID_KEYS: Record<keyof Aids, string> = { abs: "KeyB", tcs: "KeyT", esc: "KeyN" };
const AID_LOOK: Record<AidLamp, string> = {
  none: "text-muted/50",
  off: "text-muted line-through",
  ready: "text-success",
  working: "bg-amber-300 text-background",
};

/** ABS, TCS and ESC: green when watching, amber while they act, struck out when switched off. A press switches them. */
function AidLamps() {
  const t = useT();
  const lamps = { abs: useVehicleStore((s) => s.abs), tcs: useVehicleStore((s) => s.tcs), esc: useVehicleStore((s) => s.esc) };
  return (["abs", "tcs", "esc"] as const).map((aid) => (
    <button
      key={aid}
      type="button"
      disabled={lamps[aid] === "none"}
      aria-pressed={lamps[aid] === "ready" || lamps[aid] === "working"}
      aria-label={`${t(`vehicles.hud.aids.${aid}`)}: ${t(`vehicles.hud.aids.state.${lamps[aid]}`)}`}
      title={`${t(`vehicles.hud.aids.${aid}`)}: ${t(`vehicles.hud.aids.state.${lamps[aid]}`)}`}
      onPointerDown={(event) => {
        event.preventDefault(); // the keys stay with the car
        pressKey(AID_KEYS[aid]);
        releaseKey(AID_KEYS[aid]);
      }}
      className={cn("pointer-events-auto rounded px-1 text-[0.6875rem] font-semibold uppercase", AID_LOOK[lamps[aid]])}
    >
      {aid}
    </button>
  ));
}

/** Engine speed as a bar whose end is the redline, and the gear. */
function Tachometer() {
  const t = useT();
  const rpm = useVehicleStore((s) => s.rpm);
  const redline = useVehicleStore((s) => s.redline);
  const gear = useVehicleStore((s) => (s.gear === "D" ? `D${s.forwardGear}` : s.gear));
  const share = Math.min(1, rpm / redline);
  return (
    <div className="flex items-center gap-2">
      <span role="img" aria-label={gear === "R" ? t("vehicles.hud.reverse") : t("vehicles.hud.gear", { value: gear })} className={cn("min-w-[2ch] font-mono text-sm leading-none font-semibold", gear === "R" && "text-accent")}>{gear}</span>
      <div role="img" aria-label={t("vehicles.hud.rpm", { value: rpm })} className="relative h-1.5 flex-1 bg-background/80">
        {/* Plain rectangles: a clipped or animated bar made the browser build shaders of its own when the dashboard appeared (100 ms). */}
        <div className={cn("h-full", share > 0.94 ? "bg-danger" : "bg-accent")} style={{ width: `${Math.round(share * 100)}%` }} />
        <div className="absolute inset-y-0 right-0 w-[6%] bg-danger/60" />
      </div>
      <span aria-hidden="true" className="min-w-[4ch] text-right text-xs text-muted tabular-nums">{rpm}</span>
    </div>
  );
}

const TRACTION = { holds: "bg-success", limit: "bg-amber-300", sliding: "bg-danger", floating: "bg-sky-400" } as const;

/** What the tyres stand on and whether they hold. */
function Road() {
  const t = useT();
  const road = useVehicleStore((s) => s.road);
  const traction = useVehicleStore((s) => s.traction);
  const temperature = useVehicleStore((s) => s.temperature);
  return (
    <p className="flex items-center gap-1.5 text-xs text-muted">
      <span role="img" aria-label={t(`vehicles.hud.traction.${traction}`)} className={cn("size-2 shrink-0 rounded-full", TRACTION[traction])} />
      <span className="truncate text-foreground/90">{traction === "holds" ? t(`vehicles.hud.road.${road}`) : t(`vehicles.hud.traction.${traction}`)}</span>
      <span aria-label={t("vehicles.hud.temperature", { value: temperature })} className="ml-auto tabular-nums">{temperature}°</span>
    </p>
  );
}

/** The limit of the road as its sign shows it; the player is told, not held. Three km/h over are within the error of the needle. */
function LimitSign({ limit }: { limit: number }) {
  const t = useT();
  return (
    <span role="img" aria-label={t("vehicles.hud.limit", { value: limit })} className="mr-auto flex size-6 shrink-0 items-center justify-center rounded-full border-[3px] border-red-600 bg-white font-sans text-[0.625rem] leading-none font-bold text-neutral-900">
      {limit}
    </span>
  );
}

/** The dashboard: speed, lamps, engine, driving aids and road, all from the simulation. Updated about ten times a second. */
function Dashboard({ className }: { className?: string }) {
  const t = useT();
  const phase = useVehicleStore((s) => s.phase);
  const name = useVehicleStore((s) => s.vehicleName);
  const speed = useVehicleStore((s) => s.speedKmh);
  const handbrake = useVehicleStore((s) => s.handbrake);
  const limit = useVehicleStore((s) => s.speedLimit);
  if (phase !== "seated" || !name) return null;
  return (
    <section aria-label={t("vehicles.hud.label", { name })} className={cn("pointer-events-none flex w-44 flex-col gap-1.5 rounded-lg border border-line bg-surface/75 px-2.5 py-1.5 backdrop-blur-sm", className)}>
      <div className="flex items-center justify-end gap-2">
      {limit !== null && <LimitSign limit={limit} />}
      <Telltales />
      {handbrake && <CircleParking role="img" aria-label={t("vehicles.hud.handbrake")} className="size-4 text-accent" />}
      <p className={cn("flex items-baseline gap-1 font-display text-xl leading-none font-semibold tabular-nums", limit !== null && speed > limit + 3 && "text-amber-300")}>
        <span className="min-w-[3ch] text-right">{speed}</span>
        <span className="text-xs font-normal text-muted">{t("vehicles.hud.unit")}</span>
      </p>
      </div>
      <Tachometer />
      <Road />
      <div className="flex justify-between">
        <AidLamps />
      </div>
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
  const keys = [["E", "exit"], ["C", "camera"], ["R", "reset"], ["Space", "handbrake"], ["L", "headlights"], ["Z / X", "indicators"], ["V", "hazard"], ["I", "cabin"], ["H", "horn"], ["M", "sound"], ["B / T / N", "aids"]] as const;
  return (
    <div className={cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", promptPlace(false, besideMap, working), "md:pr-52 xl:pr-52")}>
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

/** Touch driving: steering on the left, pedals and handbrake on the right, speed, camera, lights, reset and get out above them. */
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
          {/* A column on an upright phone. On one held sideways a row, with the dashboard beside the pedals: clear of the mini-map, the city's panel and the directions. */}
          <div className="flex flex-col items-end gap-2 [@media(max-height:32rem)]:flex-row [@media(max-height:32rem)]:items-center">
            <Dashboard className="[@media(max-height:32rem)]:absolute [@media(max-height:32rem)]:right-[calc(140px+1.75rem)] [@media(max-height:32rem)]:bottom-[max(1rem,env(safe-area-inset-bottom))]" />
            <div className="flex flex-col gap-1.5 [@media(max-height:32rem)]:flex-row">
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
      {!touch && <Dashboard className="absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20" />}
      {!touch && seated && <KeyHint />}
      <Notice />
      {touch && <DrivingTouch />}
    </>
  );
}
