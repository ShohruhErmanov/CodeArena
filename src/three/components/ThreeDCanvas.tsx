import { Canvas, type RootState } from "@react-three/fiber";
import { useCallback, type ReactNode } from "react";
import { NoToneMapping } from "three";
import type { Vec3 } from "@/features/world/config/locations";
import { applyToneMapping } from "../lighting/atmosphere";
import { ContextWatch } from "./ContextWatch";

export interface ThreeDCanvasProps {
  children: ReactNode;
  /** Upper DPR clamp; the canvas never renders below 1× or above this. */
  maxDpr: number;
  /** Below 1 draws fewer pixels than that, for devices that cannot keep up. */
  resolutionScale?: number;
  shadows: boolean;
  cameraPosition: Vec3;
  fov?: number;
  /** Accessible description of the scene for screen readers. */
  label: string;
  onCreated?: (state: RootState) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  toneMapped?: boolean;
  className?: string;
}

/**
 * The single WebGL2 surface of the app.
 *
 * - Renders on demand: frames are produced only when React state changes or
 *   something calls `invalidate()` (camera controls do), so an idle world costs ~0 GPU.
 * - DPR is clamped to [1, maxDpr] to cap fill-rate on high-density screens, then scaled.
 * - Context loss is reported instead of leaving a frozen canvas.
 */
export function ThreeDCanvas({
  children,
  maxDpr,
  resolutionScale = 1,
  shadows,
  cameraPosition,
  fov = 45,
  label,
  onCreated,
  onContextLost,
  onContextRestored,
  toneMapped = true,
  className,
}: ThreeDCanvasProps) {
  const handleCreated = useCallback(
    (state: RootState) => {
      const canvas = state.gl.domElement;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", label);
      if (toneMapped) applyToneMapping(state.gl);
      else state.gl.toneMapping = NoToneMapping;
      onCreated?.(state);
    },
    [label, onCreated, toneMapped],
  );

  return (
    <Canvas
      className={className}
      frameloop="demand"
      dpr={resolutionScale === 1 ? [1, maxDpr] : Math.min(maxDpr, Math.max(1, window.devicePixelRatio)) * resolutionScale}
      shadows={shadows ? "percentage" : false}
      camera={{ position: [...cameraPosition], fov, near: 0.5, far: 900 }}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      onCreated={handleCreated}
    >
      <ContextWatch onLost={onContextLost} onRestored={onContextRestored} />
      {children}
    </Canvas>
  );
}
