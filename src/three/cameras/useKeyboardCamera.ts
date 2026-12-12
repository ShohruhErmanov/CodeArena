import { useEffect, type RefObject } from "react";
import type { CameraControlsImpl } from "@react-three/drei";

type Controls = CameraControlsImpl;

export interface KeyboardCameraOptions {
  /** Metres moved per key press (key repeat produces continuous motion). */
  step?: number;
  /** Radians rotated per key press. */
  rotateStep?: number;
  /** Smooth (true) or instant (false) moves; false under prefers-reduced-motion. */
  smooth: boolean;
  /** Only react while focus is inside this element (or on <body>). */
  scopeRef: RefObject<HTMLElement | null>;
}

const MOVE_KEYS = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "+", "=", "-", "_"]);

function isInScope(scope: HTMLElement | null): boolean {
  const active = document.activeElement;
  return !active || active === document.body || (!!scope && scope.contains(active));
}

/**
 * Keyboard navigation for camera-controls:
 * W/S or ↑/↓ move forward/back, A/D or ←/→ strafe, Q/E orbit, +/- zoom.
 * Uses the controls' own transitions, so it works with frameloop="demand".
 */
export function useKeyboardCamera(controlsRef: RefObject<Controls | null>, options: KeyboardCameraOptions): void {
  const { step = 4, rotateStep = Math.PI / 24, smooth, scopeRef } = options;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (!MOVE_KEYS.has(key) || !isInScope(scopeRef.current)) return;
      const controls = controlsRef.current;
      if (!controls) return;
      event.preventDefault();
      switch (key) {
        case "w":
        case "arrowup":
          void controls.forward(step, smooth);
          break;
        case "s":
        case "arrowdown":
          void controls.forward(-step, smooth);
          break;
        case "a":
        case "arrowleft":
          void controls.truck(-step, 0, smooth);
          break;
        case "d":
        case "arrowright":
          void controls.truck(step, 0, smooth);
          break;
        case "q":
          void controls.rotate(rotateStep, 0, smooth);
          break;
        case "e":
          void controls.rotate(-rotateStep, 0, smooth);
          break;
        case "+":
        case "=":
          void controls.dolly(step * 1.5, smooth);
          break;
        case "-":
        case "_":
          void controls.dolly(-step * 1.5, smooth);
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [controlsRef, rotateStep, scopeRef, smooth, step]);
}
