import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MeshBasicMaterial, type Group, type Mesh } from "three";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { useDisposables } from "@/three/utils/useDisposables";
import { contactShadowAt, createContactShadowGeometry } from "../visual/contactShadow";
import type { CollisionWorld } from "../physics/collision";
import { playerWorld } from "@/features/company-interiors/systems/interiorState";

interface ContactShadowProps {
  world: CollisionWorld;
  targetRef: RefObject<Group | null>;
  /** Darkness at the centre when standing, 0 to 1. */
  opacity: number;
}

const LIFT = 0.02; // above the surface, clear of z-fighting

/** Soft shadow under the feet. It grounds the avatar on Low (no shadow map) and shows where a jump will land. */
export function ContactShadow({ world, targetRef, opacity }: ContactShadowProps) {
  const ref = useRef<Mesh>(null);
  const { geometry, material } = useDisposables(() => ({
    geometry: createContactShadowGeometry(),
    material: new MeshBasicMaterial({ color: "#05070d", vertexColors: true, transparent: true, depthWrite: false }),
  }));

  useFrame(() => {
    const mesh = ref.current;
    const target = targetRef.current;
    if (!mesh || !target) return;
    const { x, y, z } = target.position;
    const ground = visualGroundHeight(playerWorld(world), x, z, y + 0.4);
    const { strength, scale } = contactShadowAt(y - ground);
    mesh.position.set(x, ground + LIFT, z);
    mesh.scale.setScalar(scale);
    (mesh.material as MeshBasicMaterial).opacity = opacity * strength;
  });

  return <mesh ref={ref} name="contact-shadow" geometry={geometry} material={material} />;
}
