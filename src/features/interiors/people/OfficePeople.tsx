import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import type { Group } from "three";
import type { QualityProfile } from "@/features/world/config/quality";
import { PeopleBatch } from "@/features/world/people/peopleBatch";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { SeeThrough } from "@/three/materials/seeThrough";
import { computerById } from "../computers/computers";
import { useComputerStore } from "../computers/computerStore";
import { FLOOR_Y } from "../room";
import type { InteriorId } from "../types";
import { CREWS } from "./crew";
import { createStaff, stepStaff, type Staff, type Surroundings } from "./staff";

const SEED = 20261223;

interface OfficePeopleProps {
  id: InteriorId;
  profile: QualityProfile;
  /** The avatar's scene node: people make way for it and never hide it. */
  playerRef: RefObject<Group | null>;
  reducedMotion: boolean;
}

interface Scene {
  staff: Staff;
  batch: PeopleBatch;
  seeThrough: SeeThrough;
  around: Surroundings;
}

/** The player's place and speed, read from the scene. */
function follow(around: Surroundings, node: Group | null, delta: number): void {
  if (!node) return;
  const { player } = around;
  const { x, z } = node.position;
  const moved = Math.hypot(x - player.x, z - player.z);
  const isWalk = delta > 0 && moved < 1; // not a jump to another place
  player.vx = isWalk ? (x - player.x) / delta : 0;
  player.vz = isWalk ? (z - player.z) / delta : 0;
  player.x = x;
  player.z = z;
}

function seatInUse(): readonly [number, number] | null {
  const { computerId } = useComputerStore.getState();
  return (computerId && computerById(computerId)?.seat) || null;
}

/**
 * The team of an office: the city's people, drawn in the same single batch, on its chairs, at its boards and on their
 * way between them. World coordinates. Exists only while the player is in the room.
 */
export function OfficePeople({ id, profile, playerRef, reducedMotion }: OfficePeopleProps) {
  const { scene, animations } = useManagedGLTF(assetUrl(MODEL_ASSETS.cityPeople));
  const groupRef = useRef<Group>(null);
  const sceneRef = useRef<Scene | null>(null);
  const { peopleDetailReach, shadows, tier } = profile;

  useLayoutEffect(() => {
    const staff = createStaff(id, SEED, tier === "low");
    const seeThrough = new SeeThrough();
    const batch = new PeopleBatch(scene, animations, staff.people, {
      castShadow: shadows,
      detailReach: peopleDetailReach,
      contactOpacity: shadows ? 0.3 : 0.5,
      groundAt: () => FLOOR_Y,
      prepareMaterial: seeThrough.apply,
      seats: CREWS[id].heights,
    });
    groupRef.current?.add(batch.mesh, batch.contact);
    sceneRef.current = { staff, batch, seeThrough, around: { player: { x: Infinity, z: Infinity, vx: 0, vz: 0 }, camera: { x: 0, y: 0, z: 0 }, usedSeat: null } };
    return () => {
      sceneRef.current = null;
      batch.dispose();
    };
  }, [id, scene, animations, tier, peopleDetailReach, shadows]);

  useFrame(({ camera }, delta) => {
    const current = sceneRef.current;
    if (!current) return;
    const { staff, batch, seeThrough, around } = current;
    follow(around, playerRef.current, delta);
    around.camera = camera.position;
    around.usedSeat = seatInUse();
    stepStaff(staff, around, reducedMotion ? 0 : delta);
    batch.update(staff.people, camera.position, delta);
    seeThrough.update(camera, playerRef.current?.position ?? null);
  });

  return <group ref={groupRef} name="office-people" />;
}
