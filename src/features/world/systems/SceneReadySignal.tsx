import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { useWorldStore } from "../store/worldStore";

/**
 * Marks the scene as ready once its first commit has landed inside the Canvas. A lost graphics
 * context takes that back; the scene stays mounted, so a restored context has to say it again.
 */
export function SceneReadySignal() {
  const invalidate = useThree((s) => s.invalidate);
  const setSceneReady = useWorldStore((s) => s.setSceneReady);
  const contextLost = useWorldStore((s) => s.rendererStatus === "context-lost");
  useEffect(() => {
    if (contextLost) return;
    setSceneReady(true);
    invalidate();
    return () => setSceneReady(false);
  }, [contextLost, invalidate, setSceneReady]);
  return null;
}
