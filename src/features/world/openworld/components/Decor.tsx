import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Group, Object3D } from "three";
import { nightShare } from "@/three/lighting/lightingConfig";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { SeeThrough } from "@/three/materials/seeThrough";
import { useCalendar } from "../../climate/calendarStore";
import { cityLamps, lampsAmong } from "../../config/lamps";
import type { QualityProfile } from "../../config/quality";
import type { DecorItem, DecorPiece } from "../decor";
import { DecorBatch, grows, isPictured, lampGlow, picturedMesh, reachOf, setNight } from "../decorBatch";
import { openLayout } from "../layout";
import { VIEW } from "../sectors";

interface DecorProps {
  profile: QualityProfile;
  followRef: RefObject<Object3D | null> | null;
}

/** Everything ready-made that stands in the new quarters: furniture, boats, gardens, houses, shops and trees. */
function decorItems(): DecorItem[] {
  const { blocks, decor, furniture, plants } = openLayout();
  const buildings = blocks.flatMap((b): DecorItem[] => (b.model ? [{ piece: b.model, x: b.x, y: b.y, z: b.z, yaw: b.yaw, scale: b.modelScale ?? 1 }] : []));
  // Working lights are drawn by the traffic, on the same places.
  return [...buildings, ...decor.items, ...furniture.filter((f) => f.piece !== "traffic-light"), ...plants];
}

export function Decor({ profile, followRef }: DecorProps) {
  const { scene } = useManagedGLTF(assetUrl(MODEL_ASSETS.openWorldDecor));
  const group = useRef<Group>(null);
  const batches = useRef<DecorBatch[]>([]);
  const lamps = useRef<Object3D>(null);
  const seeThrough = useRef<SeeThrough>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { tier, shadows } = profile;

  useLayoutEffect(() => {
    const byKind = new Map<DecorPiece, DecorItem[]>();
    for (const item of decorItems()) {
      const same = byKind.get(item.piece);
      if (same) same.push(item);
      else byKind.set(item.piece, [item]);
    }
    const pictured = [...byKind].filter(([piece]) => isPictured(scene, piece)).map(([piece, items]) => picturedMesh(scene, piece, items));
    for (const { mesh } of pictured) mesh.castShadow = shadows;
    const items = [...byKind].flatMap(([piece, own]) => (isPictured(scene, piece) ? [] : own));
    seeThrough.current = new SeeThrough();
    const made = [false, true].map((plants) => {
      const own = items.filter((i) => grows(i.piece) === plants);
      const batch = new DecorBatch(scene, own, own.map((i) => reachOf(i, VIEW[tier], tier === "low")), plants);
      batch.mesh.castShadow = shadows;
      if (plants) seeThrough.current!.apply(batch.material);
      return batch;
    });
    group.current?.add(...made.map((b) => b.mesh), ...pictured.map((p) => p.mesh));
    const glow = lampGlow([...cityLamps(), ...lampsAmong(items)]);
    group.current?.add(glow.points);
    lamps.current = glow.points;
    batches.current = made;
    invalidate();
    return () => {
      batches.current = [];
      lamps.current = null;
      for (const batch of [...made, ...pictured, glow]) batch.dispose();
    };
  }, [scene, tier, shadows, invalidate]);

  useFrame(({ camera }) => {
    const night = nightShare();
    setNight(night);
    if (lamps.current) lamps.current.visible = night > 0.01;
    seeThrough.current?.update(camera, followRef?.current?.position ?? null);
    const winter = useCalendar.getState().season === "winter";
    for (const batch of batches.current) {
      batch.setWinter(winter);
      batch.update(camera.position);
    }
  });
  return <group ref={group} name="open-decor" />;
}
