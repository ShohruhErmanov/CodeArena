import { useEffect, useState } from "react";
import { useThree } from "@react-three/fiber";

/**
 * How often this canvas got its graphics context back after losing it (sleep, driver reset).
 * three uploads meshes and textures again by itself; anything drawn on the GPU once is gone,
 * so use the number as a key for it.
 */
export function useContextRestores(): number {
  const canvas = useThree((s) => s.gl.domElement);
  const [restores, setRestores] = useState(0);
  useEffect(() => {
    const restored = () => setRestores((n) => n + 1);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => canvas.removeEventListener("webglcontextrestored", restored);
  }, [canvas]);
  return restores;
}
