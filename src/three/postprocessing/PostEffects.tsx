import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { showThrough } from "../utils/programGate";
import { ScenePost, type PostQuality } from "./ScenePost";

/** Puts the post stage between the scene and the screen. Must stand after BackgroundShaders in the scene. */
export function PostEffects({ quality, night }: { quality: PostQuality; night: () => number }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    const post = new ScenePost(quality, night);
    const remove = showThrough(gl, post);
    invalidate();
    return () => {
      remove();
      post.dispose();
      invalidate();
    };
  }, [gl, quality, night, invalidate]);
  return null;
}
