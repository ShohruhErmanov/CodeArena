import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { ProgramGate } from "@/three/utils/programGate";
import { useWorldStore } from "../store/worldStore";

/** Compiles the city's shaders beside the page instead of in its way (see ProgramGate). Before everything else in the scene. */
export function BackgroundShaders() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const { setCompiling } = useWorldStore.getState();
    setCompiling(true);
    const gate = new ProgramGate(gl, scene, () => invalidate(), (count) => setCompiling(count > 0));
    return () => gate.dispose();
  }, [gl, scene, invalidate]);
  return null;
}
