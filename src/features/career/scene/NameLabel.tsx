import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import type { Group, Sprite } from "three";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { useT } from "@/i18n";
import { useCareerStore } from "../store";
import { LABEL, nameTexture } from "./nameTexture";

/** Above the hair of the player character, metres over the feet. */
const HEIGHT = 2.06;
const SIZE: [number, number, number] = [(LABEL.width / 1024) * 1.15, (LABEL.height / 1024) * 1.15, 1];
/** Nearer than this the camera looks past the head: the label would fill the picture. */
const NEAR = 1.9;

function place(sprite: Sprite, target: Group, shown: boolean, camera: { distanceTo: (p: Sprite["position"]) => number }): void {
  sprite.position.copy(target.position);
  sprite.position.y += HEIGHT;
  sprite.visible = shown && camera.distanceTo(sprite.position) > NEAR;
}

/** Who this is and how far they are: the player's name and level above their head, on foot in the city. A small room has no place for it. */
export function NameLabel({ targetRef }: { targetRef: RefObject<Group | null> }) {
  const t = useT();
  const name = useSessionStore((s) => s.user?.profile?.displayName);
  const level = useCareerStore((s) => s.identity?.level);
  const title = level && t(`career.level.${level}`);
  const texture = useMemo(() => (name && title ? nameTexture(name, title) : null), [name, title]);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    return () => texture?.dispose();
  }, [texture, invalidate]);
  const sprite = useRef<Sprite>(null);
  useFrame(({ camera }) => {
    if (!sprite.current || !targetRef.current) return;
    const walking = useVehicleStore.getState().phase === "onFoot" && useInteriorStore.getState().insideId === null;
    place(sprite.current, targetRef.current, walking, camera.position);
  });
  if (!texture) return null;
  return (
    <sprite ref={sprite} name="player-name" scale={SIZE} visible={false} renderOrder={5}>
      <spriteMaterial map={texture} transparent depthWrite={false} toneMapped={false} fog={false} />
    </sprite>
  );
}
