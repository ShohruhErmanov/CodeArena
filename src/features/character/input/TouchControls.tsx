import { ArrowBigUpDash, Hand, Minus, Plus, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { capturePointer } from "@/lib/pointer";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { holdVirtualKey, requestInteract, requestJump, setJoystick, setSprintToggle } from "./inputStore";
import { JOYSTICK_RADIUS as RADIUS, joystickAxes } from "./joystick";
import { useScooterStore } from "@/features/scooter/store";
import { useT } from "@/i18n";

function Joystick() {
  const t = useT();
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const rect = base.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const k = length > RADIUS ? RADIUS / length : 1;
    setKnob({ x: dx * k, y: dy * k });
    const axes = joystickAxes(dx, dy);
    setJoystick(axes.x, axes.y);
  }, []);

  const end = useCallback(() => {
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    setJoystick(0, 0);
  }, []);

  useEffect(() => end, [end]);

  return (
    <div
      ref={base}
      role="application"
      aria-label={t("world.touch.joystick")}
      className="relative size-36 touch-none rounded-full border border-line-strong/70 bg-surface/70 backdrop-blur-sm select-none"
      onPointerDown={(event) => {
        if (pointer.current !== null) return;
        pointer.current = event.pointerId;
        capturePointer(event.currentTarget, event.pointerId);
        update(event);
      }}
      onPointerMove={(event) => {
        if (event.pointerId === pointer.current) update(event);
      }}
      onPointerUp={(event) => {
        if (event.pointerId === pointer.current) end();
      }}
      onPointerCancel={end}
    >
      <div
        aria-hidden="true"
        className="absolute top-1/2 left-1/2 size-14 rounded-full border border-primary/60 bg-primary/25"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

function ActionButton({
  label,
  onPress,
  active,
  children,
  className,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onPointerDown={(event) => {
        event.preventDefault(); // no focus ring flash, no delayed click
        onPress();
      }}
      className={cn(
        "flex size-16 touch-none items-center justify-center rounded-full border text-foreground backdrop-blur-sm select-none [&_svg]:size-6",
        active ? "border-primary bg-primary/35" : "border-line-strong/70 bg-surface/70",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Zooms while pressed, with the keyboard's own codes. */
function ZoomButton({ code, label, children }: { code: string; label: string; children: ReactNode }) {
  const release = () => holdVirtualKey(code, false);
  useEffect(() => () => holdVirtualKey(code, false), [code]);
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(event) => {
        event.preventDefault();
        capturePointer(event.currentTarget, event.pointerId);
        holdVirtualKey(code, true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      className="flex size-11 touch-none items-center justify-center text-foreground select-none active:bg-primary/35 [&_svg]:size-5"
    >
      {children}
    </button>
  );
}

/**
 * On-screen controls for touch devices: joystick (left), jump / sprint toggle /
 * interact (right). Each control has `touch-action: none`, so gestures on them
 * never scroll or zoom the page; the rest of the page keeps normal scrolling.
 * Camera orbit and pinch zoom happen on the 3D view itself; + and − do the zoom with one thumb.
 */
export function TouchControls() {
  const t = useT();
  const [sprinting, setSprinting] = useState(false);
  const nearby = useInteractionStore((s) => s.nearbyId);
  const atScooter = useScooterStore((s) => s.nearby || s.phase === "riding");
  const riding = useScooterStore((s) => s.phase !== "parked");
  const panelOpen = useInteractionStore((s) => s.openId !== null);

  useEffect(() => () => setSprintToggle(false), []);
  if (panelOpen) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="pointer-events-auto">
        <Joystick />
      </div>
      {/* Above the action buttons; on a phone held sideways beside them, where there is no height for it. */}
      <div className="flex flex-col items-end gap-3 [@media(max-height:32rem)]:flex-row">
        <div className="pointer-events-auto flex flex-col divide-y divide-line-strong/50 overflow-hidden rounded-full border border-line-strong/70 bg-surface/70 backdrop-blur-sm">
          <ZoomButton code="Equal" label={t("world.touch.zoomIn")}>
            <Plus aria-hidden="true" />
          </ZoomButton>
          <ZoomButton code="Minus" label={t("world.touch.zoomOut")}>
            <Minus aria-hidden="true" />
          </ZoomButton>
        </div>
        <div className="pointer-events-auto grid grid-cols-2 gap-3">
          {!riding && <ActionButton
            label={sprinting ? t("world.touch.stopSprint") : t("world.touch.sprint")}
            active={sprinting}
            onPress={() => {
              const next = !sprinting;
              setSprinting(next);
              setSprintToggle(next);
            }}
          >
            <Zap aria-hidden="true" />
          </ActionButton>}
          {!riding && <ActionButton label={t("world.touch.jump")} onPress={requestJump}>
            <ArrowBigUpDash aria-hidden="true" />
          </ActionButton>}
          {(nearby || atScooter) && (
            <ActionButton label={t("world.touch.interact")} onPress={requestInteract} className="col-span-2 w-full border-accent/70 bg-accent/30">
              <Hand aria-hidden="true" />
            </ActionButton>
          )}
        </div>
      </div>
    </div>
  );
}
