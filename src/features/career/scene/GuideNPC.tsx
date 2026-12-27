import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { Group } from "three";
import { playerSpot } from "@/features/character/playerSpot";
import type { CollisionWorld } from "@/features/character/physics/collision";
import type { QualityProfile } from "@/features/world/config/quality";
import { visualGroundHeight } from "@/features/world/config/worldLayout";
import { GESTURE_SECONDS, type Look } from "@/features/world/people/look";
import { PeopleBatch, type Figure } from "@/features/world/people/peopleBatch";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { GUIDE } from "../guidePlace";
import { useCareerStore } from "../store";

/** In a jacket of the city's colour, so that nobody takes them for a passer-by. */
const LOOK: Look = { model: "Woman_Casual", rig: "Woman", scale: 1, skin: "#bd8458", hair: "#1c1512", top: "#6d4bd8", arms: "#6d4bd8", bottom: "#1f242d", legs: "#1f242d" };
/** Metres at which the guide sees somebody coming. */
const NOTICE = 7;

interface Guide extends Figure {
  near: boolean;
}

/** Turns to the player, waves once when they come, and talks while spoken to. */
function step(guide: Guide, talking: boolean, still: boolean, delta: number): void {
  const player = playerSpot();
  const [dx, dz] = player ? [player.x - guide.x, player.z - guide.z] : [Infinity, Infinity];
  const near = Math.hypot(dx, dz) < NOTICE;
  const wanted = near ? Math.atan2(dx, dz) : GUIDE.heading;
  const turn = ((((wanted - guide.heading) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  guide.heading += turn * (still ? 1 : 1 - Math.exp(-delta * 4));
  if (still) return;
  guide.idle += delta;
  if (talking && guide.gesture !== "Talk") [guide.gesture, guide.gestureTime] = ["Talk", 0];
  else if (near && !guide.near) [guide.gesture, guide.gestureTime] = ["Wave", 0];
  guide.near = near;
  if (guide.gesture) {
    guide.gestureTime += delta;
    const length = GESTURE_SECONDS[guide.look.rig][guide.gesture];
    if (guide.gestureTime > length) {
      if (talking) guide.gestureTime -= length;
      else guide.gesture = null;
    }
  }
  guide.gestureWeight += ((guide.gesture ? 1 : 0) - guide.gestureWeight) * (1 - Math.exp(-delta * 8));
}

/** The city guide on the plaza, one of the city's own people (their file is loaded with them). */
export function GuideNPC({ world, profile, reducedMotion }: { world: CollisionWorld; profile: QualityProfile; reducedMotion: boolean }) {
  const { scene, animations } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  const group = useRef<Group>(null);
  const shown = useRef<{ guide: Guide; batch: PeopleBatch } | null>(null);
  const { shadows, peopleDetailReach } = profile;
  useLayoutEffect(() => {
    const guide: Guide = { look: LOOK, x: GUIDE.x, z: GUIDE.z, heading: GUIDE.heading, near: false, gait: 0, moving: 0, idle: 0, gesture: null, gestureTime: 0, gestureWeight: 0, opacity: 1 };
    const batch = new PeopleBatch(scene, animations, [guide], {
      castShadow: shadows,
      detailReach: Math.min(peopleDetailReach, 16),
      contactOpacity: 0.4,
      // The paving, and not the collider of the guide, who stands in it.
      groundAt: (x, z) => visualGroundHeight(world, x, z),
    });
    group.current?.add(batch.mesh, batch.contact);
    shown.current = { guide, batch };
    return () => {
      shown.current = null;
      batch.dispose();
    };
  }, [scene, animations, world, shadows, peopleDetailReach]);
  useFrame(({ camera }, delta) => {
    if (!shown.current) return;
    const dt = Math.min(delta, 0.1);
    step(shown.current.guide, useCareerStore.getState().view === "guide", reducedMotion, dt);
    shown.current.batch.update([shown.current.guide], camera.position, dt);
  });
  return <group ref={group} name="city-guide" />;
}
