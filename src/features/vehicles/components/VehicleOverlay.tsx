import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, CircleParking, DoorOpen, RotateCcw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { capturePointer } from "@/lib/pointer";
import { holdVirtualKey, requestInteract, pressKey, releaseKey } from "@/features/character/input/inputStore";
import { useT } from "@/i18n";
import { useVehicleStore } from "../store";

const panel = "rounded-xl border border-line bg-surface/90 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md";

/** "GENTRA · Press E to get in", only at the driver's door of a free car. */
function DoorPrompt({ touch }: { touch: boolean }) {
  const t = useT();
  const nearby = useVehicleStore((s) => s.nearby);
  const phase = useVehicleStore((s) => s.phase);
  if (!nearby || phase !== "onFoot") return null;
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-24 z-20 flex justify-center px-4 md:top-auto md:bottom-8">
      <div className={cn(panel, "pointer-events-auto flex items-center gap-4 px-4 py-3")}>
        <div className="min-w-0">
          <p className="font-display text-base leading-tight font-semibold tracking-[0.18em] uppercase">{nearby.name}</p>
          <p className="text-sm text-muted">{touch ? t("vehicles.prompt.tap") : t("vehicles.prompt.hint", { key: "E" })}</p>
        </div>
        <button
          type="button"
          onClick={requestInteract}
          className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70"
        >
          {!touch && <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">E</kbd>}
          {t("vehicles.prompt.enter")}
        </button>
      </div>
    </div>
  );
}

/** Speed, gear, handbrake and camera; the key hints on wide screens. Updated about ten times a second. */
function DrivingHud({ touch }: { touch: boolean }) {
  const t = useT();
  const phase = useVehicleStore((s) => s.phase);
  const name = useVehicleStore((s) => s.vehicleName);
  const speed = useVehicleStore((s) => s.speedKmh);
  const gear = useVehicleStore((s) => s.gear);
  const handbrake = useVehicleStore((s) => s.handbrake);
  const camera = useVehicleStore((s) => s.camera);
  if (phase !== "seated" || !name) return null;
  const keys: Array<[string, string]> = [
    ["W / S", t("vehicles.hud.keys.drive")],
    ["A / D", t("vehicles.hud.keys.steer")],
    ["Space", t("vehicles.hud.keys.handbrake")],
    ["C", t("vehicles.hud.keys.camera")],
    ["R", t("vehicles.hud.keys.reset")],
    ["E", t("vehicles.hud.keys.exit")],
  ];
  return (
    <section
      aria-label={t("vehicles.hud.label", { name })}
      className={cn("pointer-events-none absolute z-20", touch ? "top-20 left-1/2 -translate-x-1/2" : "bottom-4 left-20")}
    >
      <div className={cn(panel, "flex items-end gap-5 px-5 py-3")}>
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-muted uppercase">{name}</p>
          <p className="font-display text-4xl leading-none font-semibold tabular-nums" aria-label={`${t("vehicles.hud.speed")}: ${speed} ${t("vehicles.hud.unit")}`}>
            {speed}
            <span className="ml-1 text-sm font-normal text-muted">{t("vehicles.hud.unit")}</span>
          </p>
        </div>
        <div className="flex gap-1" aria-label={`${t("vehicles.hud.gear")}: ${t(`vehicles.hud.gears.${gear}`)}`}>
          {(["R", "N", "D"] as const).map((g) => (
            <span
              key={g}
              aria-hidden="true"
              className={cn("rounded px-1.5 py-0.5 font-mono text-sm", g === gear ? "bg-primary/30 text-foreground" : "text-muted/60")}
            >
              {g}
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-1 text-xs text-muted">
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
      {!touch && (
        <ul className={cn(panel, "mt-2 hidden gap-x-4 gap-y-1 px-4 py-2 text-xs text-muted lg:grid lg:grid-cols-3")}>
          {keys.map(([key, label]) => (
            <li key={key} className="flex items-center gap-2">
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-[11px] text-foreground">{key}</kbd>
              {label}
            </li>
          ))}
        </ul>
      )}
    </section>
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
      className="flex size-12 touch-none items-center justify-center rounded-full border border-line-strong/70 bg-surface/70 text-foreground backdrop-blur-sm select-none [&_svg]:size-5"
    >
      {children}
    </button>
  );
}

/** Touch driving: steering on the left, pedals and handbrake on the right, camera / reset / get out on top. */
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
      <div className="pointer-events-auto absolute top-4 right-4 z-20 flex gap-2">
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
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto flex gap-3">
          <HoldButton code="KeyA" label={t("vehicles.touch.left")}>
            <ArrowLeft aria-hidden="true" />
          </HoldButton>
          <HoldButton code="KeyD" label={t("vehicles.touch.right")}>
            <ArrowRight aria-hidden="true" />
          </HoldButton>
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
    </>
  );
}

/** DOM layer for cars in explore mode. */
export function VehicleOverlay({ touch }: { touch: boolean }) {
  return (
    <>
      <DoorPrompt touch={touch} />
      <DrivingHud touch={touch} />
      <Notice />
      {touch && <DrivingTouch />}
    </>
  );
}
