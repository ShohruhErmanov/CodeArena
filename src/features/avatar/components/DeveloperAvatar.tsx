import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import type { Group, Material, Mesh, MeshStandardMaterial } from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { horizontalSpeed } from "@/features/character/controllers/characterController";
import { recordClip, type CharacterRuntime } from "@/features/character/runtime";
import { AVATAR_URL } from "../assets";
import { AvatarAnimator } from "../animations/AvatarAnimator";
import { resolveAppearanceColors } from "../customization/appearance";
import { useAvatarStore } from "../stores/avatarStore";
import { AVATAR_MATERIAL_NAMES } from "../types/avatar";

interface DeveloperAvatarProps {
  runtime: CharacterRuntime;
  castShadow: boolean;
  /** When false the pose freezes (tour mode renders on demand). */
  animate: boolean;
  onLoaded?: () => void;
}

/**
 * The rigged developer. Suspends while the GLB loads (wrap in Suspense + an
 * error boundary). Each instance gets:
 * - its own skeleton (SkeletonUtils.clone; a plain clone would share bones),
 * - its own material copies so outfits recolour without touching the cache,
 * - an AvatarAnimator (mixer + state machine) fed from the character runtime.
 */
export function DeveloperAvatar({ runtime, castShadow, animate, onLoaded }: DeveloperAvatarProps) {
  const gltf = useManagedGLTF(AVATAR_URL);
  const appearance = useAvatarStore((s) => s.appearance);

  const { model, materials } = useMemo(() => {
    const instance = cloneSkinned(gltf.scene) as Group;
    const owned = new Map<string, MeshStandardMaterial>();
    instance.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false; // skinned bounds are bind-pose only; poses can leave them
      const source = mesh.material as Material;
      const copy = (owned.get(source.name) ?? source.clone()) as MeshStandardMaterial;
      owned.set(source.name, copy);
      mesh.material = copy;
    });
    return { model: instance, materials: owned };
  }, [gltf.scene, castShadow]);

  const animator = useMemo(() => new AvatarAnimator(model, gltf.animations), [model, gltf.animations]);

  // Release per-instance resources: material copies and the mixer (geometry stays with the shared cache).
  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);
  useEffect(() => {
    onLoaded?.();
    return () => animator.dispose();
  }, [animator, onLoaded]);

  useEffect(() => {
    for (const [name, hex] of resolveAppearanceColors(appearance)) {
      const material = materials.get(name);
      if (!material) continue;
      material.color.set(hex);
      if (name === AVATAR_MATERIAL_NAMES.accent) material.emissive.set(hex);
    }
  }, [appearance, materials]);

  useFrame((_, delta) => {
    if (!animate) return;
    const c = runtime.character;
    const clip = animator.update(Math.min(delta, 0.1), {
      grounded: c.grounded,
      speed: horizontalSpeed(c),
      airTime: c.airTime,
      landTimer: c.landTimer,
    });
    recordClip(runtime, clip);
  });

  return <primitive object={model} dispose={null} />;
}
