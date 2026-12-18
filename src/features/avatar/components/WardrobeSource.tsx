import { useEffect } from "react";
import type { Group } from "three";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";

/** Loads the wardrobe file and hands its scene over for as long as it is mounted. */
export function WardrobeSource({ url, onScene }: { url: string; onScene: (scene: Group | null) => void }) {
  const { scene } = useManagedGLTF(url);
  const setAssetState = useWorldStore((s) => s.setAssetState);
  useEffect(() => {
    onScene(scene as Group);
    setAssetState("avatarWardrobe", { status: "loaded" });
    return () => onScene(null);
  }, [scene, onScene, setAssetState]);
  return null;
}
