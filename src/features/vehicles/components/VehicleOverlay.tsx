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

/** The speed, and only what is out of the ordinary: reverse gear, the handbrake and the lamps that are on. Updated about ten times a second. */
function Speed({ className }: { className?: string }) {
  const t = useT();
  const phase = useVehicleStore((s) => s.phase);
  const name = useVehicleStore((s) => s.vehicleName);
  const speed = useVehicleStore((s) => s.speedKmh);
  const reverse = useVehicleStore((s) => s.gear === "R");
  const handbrake = useVehicleStore((s) => s.handbrake);
  if (phase !== "seated" || !name) return null;
  return (
    <section aria-label={t("vehicles.hud.label", { name })} className={cn("pointer-events-none flex items-center gap-2 rounded-lg border border-line bg-surface/75 px-2.5 py-1 backdrop-blur-sm", className)}>
      <Telltales />
      {handbrake && <CircleParking role="img" aria-label={t("vehicles.hud.handbrake")} className="size-4 text-accent" />}
      {reverse && <span role="img" aria-label={t("vehicles.hud.reverse")} className="font-mono text-sm font-semibold text-accent">R</span>}
      <p className="flex items-baseline gap-1 font-display text-xl leading-none font-semibold tabular-nums">
        <span className="min-w-[3ch] text-right">{speed}</span>
        <span className="text-xs font-normal text-muted">{t("vehicles.hud.unit")}</span>
      </p>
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
  const keys = [["E", "exit"], ["C", "camera"], ["R", "reset"], ["Space", "handbrake"], ["L", "headlights"], ["Z / X", "indicators"], ["V", "hazard"], ["I", "cabin"], ["H", "horn"], ["M", "sound"]] as const;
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
          {/* A column on an upright phone, a row on one held sideways: clear of the mini-map, the city's panel and the directions. */}
          <div className="flex flex-col items-end gap-2 [@media(max-height:32rem)]:flex-row [@media(max-height:32rem)]:items-center">
            <Speed />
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
      {!touch && <Speed className="absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-20" />}
      {!touch && seated && <KeyHint />}
      <Notice />
      {touch && <DrivingTouch />}
    </>
  );
}
