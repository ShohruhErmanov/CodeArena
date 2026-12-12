import { Canvas, type RootState } from "@react-three/fiber";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { NoToneMapping, ACESFilmicToneMapping } from "three";
import type { Vec3 } from "@/features/world/config/locations";

export interface ThreeDCanvasProps {
  children: ReactNode;
  /** Upper DPR clamp; the canvas never renders below 1× or above this. */
  maxDpr: number;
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
 * - DPR is clamped to [1, maxDpr] to cap fill-rate on high-density screens.
 * - Context loss is reported instead of leaving a frozen canvas.
 */
export function ThreeDCanvas({
  children,
  maxDpr,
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
  const cleanupRef = useRef<(() => void) | null>(null);

  const handleCreated = useCallback(
    (state: RootState) => {
      const canvas = state.gl.domElement;
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", label);
      state.gl.toneMapping = toneMapped ? ACESFilmicToneMapping : NoToneMapping;

      const lost = (event: Event) => {
        event.preventDefault(); // allows the browser to restore the context
        onContextLost?.();
      };
      const restored = () => onContextRestored?.();
      canvas.addEventListener("webglcontextlost", lost);
      canvas.addEventListener("webglcontextrestored", restored);
      cleanupRef.current = () => {
        canvas.removeEventListener("webglcontextlost", lost);
        canvas.removeEventListener("webglcontextrestored", restored);
      };
      onCreated?.(state);
    },
    [label, onContextLost, onContextRestored, onCreated, toneMapped],
  );

  useEffect(() => () => cleanupRef.current?.(), []);

  return (
    <Canvas
      className={className}
      frameloop="demand"
      dpr={[1, maxDpr]}
      shadows={shadows ? "percentage" : false}
      camera={{ position: [...cameraPosition], fov, near: 0.5, far: 900 }}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      onCreated={handleCreated}
    >
      {children}
    </Canvas>
  );
}
