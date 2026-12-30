import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CollisionWorld } from "@/features/character/physics/collision";
import type { CharacterRuntime } from "@/features/character/runtime";
import { teleportCharacter } from "@/features/character/runtimeStore";
import { currentStep, useCareerStore } from "@/features/career/store";
import { leaveAtOnce } from "@/features/company-interiors/systems/interiorLoop";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { assetUrl, MODEL_ASSETS } from "@/three/loaders/assetRegistry";
import { useManagedGLTF } from "@/three/loaders/useManagedGLTF";
import { bringScooter } from "@/features/scooter/systems/scooterLoop";
import { useInteriorStore } from "../interiorStore";
import { planOf } from "../homes";
import { hasInterior, INTERIORS } from "../plans";
import { interiorWorld, isInRoom, toWorld } from "../room";
import type { InteriorId } from "../types";

/** The room the player's body stands in. Kept outside React like the player itself: a new canvas must not move anyone. */
let bodyIn: InteriorId | null = null;

interface InteriorDoorProps {
  runtime: CharacterRuntime;
  city: CollisionWorld;
  inside: InteriorId | null;
  exploring: boolean;
}

/**
 * Moves the player through the door while the screen is dark: into the room facing its middle, or back to where the
 * building's prompt appears, facing the street. Also fetches a room's files as soon as the player stands at its door.
 */
export function InteriorDoor({ runtime, city, inside, exploring }: InteriorDoorProps) {
  const framesOutside = useRef(0);

  useLayoutEffect(() => {
    if (inside && bodyIn !== inside) {
      const plan = INTERIORS[inside];
      // The Node.js Building has rooms behind its door as well: whoever comes from there has left them now.
      leaveAtOnce(runtime);
      const at = (useInteriorStore.getState().starting && plan.wake) || plan.entry;
      teleportCharacter(interiorWorld(inside), ...toWorld(plan, at.x, at.z), Math.PI);
    } else if (!inside && bodyIn) {
      const { x, z } = runtime.character;
      // Fast travel may already have taken the player elsewhere.
      if (isInRoom(bodyIn, x, z)) {
        teleportCharacter(city, ...LOCATIONS_BY_ID.get(bodyIn)!.point, 0);
        // A new player leaves home for the first time: the way to the plaza is long, so the scooter waits at the door.
        if (currentStep(useCareerStore.getState().tutorial) === "leave-home") bringScooter(city, runtime.character);
      }
    }
    bodyIn = inside;
    framesOutside.current = 0;
  }, [inside, city, runtime]);

  // The tour camera shows the city: nobody stays in a room.
  useEffect(() => {
    if (!exploring) useInteriorStore.getState().reset();
  }, [exploring]);

  useEffect(
    () =>
      useInteractionStore.subscribe(({ nearbyId }) => {
        if (!nearbyId || !hasInterior(nearbyId)) return;
        const { asset, extra } = planOf(nearbyId);
        for (const file of extra ? [asset, extra] : [asset]) useManagedGLTF.preload(assetUrl(MODEL_ASSETS[file]));
      }),
    [],
  );

  useFrame(() => {
    if (inside || useInteriorStore.getState().phase !== "loading") return;
    if (++framesOutside.current >= 3) useInteriorStore.getState().ready();
  });
  return null;
}
