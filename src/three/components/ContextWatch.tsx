import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

interface ContextWatchProps {
  onLost?: () => void;
  onRestored?: () => void;
}

/** Reports a lost graphics context instead of leaving a frozen canvas, and lets the browser bring it back. */
export function ContextWatch({ onLost, onRestored }: ContextWatchProps) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const lost = (event: Event) => {
      event.preventDefault(); // without this the browser never restores the context
      onLost?.();
    };
    const restored = () => onRestored?.();
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
    };
  }, [canvas, onLost, onRestored]);
  return null;
}
