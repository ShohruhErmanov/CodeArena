import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";
import { findNearestInteractable } from "@/features/locations/interactions/proximity";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { interact } from "@/features/interiors/interact";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { computersIn, findComputer } from "@/features/interiors/computers/computers";
import { INTERIOR_SPOTS } from "@/features/interiors/spots";
import { arrivalOf, INTERACTIVE_LOCATIONS } from "@/features/locations/registry/locations";
import { districtAt } from "@/features/world/config/districts";
import { areaAt } from "@/features/world/openworld/areas";
import { DEALER_SPOTS } from "@/features/world/openworld/dealerships/dealerSpots";
import { teleportCharacter } from "../runtimeStore";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { stepCharacter } from "../controllers/characterController";
import { consumeMovement } from "../input/inputStore";
import type { CollisionWorld } from "../physics/collision";
import { drawnHeight } from "@/features/world/config/worldLayout";
import { absorbStep, decayStep } from "../visual/stepSmoothing";
import type { CharacterRuntime } from "../runtime";
import { GUIDE_SPOT } from "@/features/career/guidePlace";
import { driver, requestVehicleEntry } from "@/features/vehicles/runtime";
import { useVehicleStore } from "@/features/vehicles/store";
import { onScooter, requestScooter, scooterInReach } from "@/features/scooter/runtime";
import { useScooterStore } from "@/features/scooter/store";
import { bringScooter } from "@/features/scooter/systems/scooterLoop";
import { carriedHeight, carryRider, controllerConfig, inPassage, isInside, playerWorld, requestEntry, stationsFor } from "@/features/company-interiors/systems/interiorState";
import { activateStation, leaveAtOnce } from "@/features/company-interiors/systems/interiorLoop";

/** Simulation rate. Fixed steps make movement identical at 30, 60 or 144 Hz. */
export const SIMULATION_STEP = 1 / 60;
const MAX_FRAME = 0.1; // after a stall, simulate at most 100 ms instead of jumping ahead

/** People one can talk to, and the cars on show. */
const TALKS = [GUIDE_SPOT, ...DEALER_SPOTS];

interface CharacterSystemProps {
  runtime: CharacterRuntime;
  world: CollisionWorld;
  nodeRef: RefObject<Group | null>;
}

function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/**
 * Explore-mode game loop. Per frame:
 * 1. switch the Canvas to continuous rendering (restored to on-demand on unmount),
 * 2. read input once, run fixed 60 Hz controller steps, carry an unconsumed jump press,
 * 3. place the avatar node, interpolated between the last two steps (no stutter on 144 Hz) and
 *    eased over kerbs (the simulated height is untouched),
 * 4. publish low-frequency changes only: current district, nearby location, interact presses.
 */
export function CharacterSystem({ runtime, world, nodeRef }: CharacterSystemProps) {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const accumulator = useRef(0);
  const jumpLatch = useRef(false);
  const previous = useRef({ x: runtime.character.x, y: drawnHeight(runtime.character), z: runtime.character.z, yaw: runtime.character.yaw });
  const step = useRef({ offset: 0 });

  useEffect(() => {
    setFrameloop("always");
    return () => setFrameloop("demand");
  }, [setFrameloop]);

  // QA hook: with ?debug in the URL, expose the runtime read-only for browser automation.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("debug")) return;
    const target = window as unknown as { __codearena?: { readonly runtime: CharacterRuntime } };
    target.__codearena = Object.freeze({ runtime });
    return () => {
      delete target.__codearena;
    };
  }, [runtime]);

  useFrame((_, delta) => {
    const c = runtime.character;
    // In or around a car the vehicle system owns the body, on the scooter its own system, in a company's entrance the interior system does; resume from
    // wherever they leave the player.
    if (driver.machine.phase !== "onFoot" || inPassage() || onScooter()) {
      accumulator.current = 0;
      previous.current = { x: c.x, y: drawnHeight(c), z: c.z, yaw: c.yaw };
      step.current.offset = 0;
      return;
    }
    const travel = useDistrictStore.getState().consumeTravel();
    if (travel && useInteriorStore.getState().insideId) {
      // The room must be gone before the player stands in the city: travel on the next frame.
      useInteriorStore.getState().reset();
      useDistrictStore.setState({ travelRequest: travel });
    } else if (travel) {
      leaveAtOnce(runtime);
      const { point, yaw } = arrivalOf(travel);
      teleportCharacter(world, point[0], point[1], yaw);
      bringScooter(world, c);
      previous.current = { x: c.x, y: drawnHeight(c), z: c.z, yaw: c.yaw };
      step.current.offset = 0;
      accumulator.current = 0;
    }
    const input = consumeMovement();
    jumpLatch.current ||= input.jumpPressed;
    const surroundings = playerWorld(world);
    const config = controllerConfig();

    carryRider(c); // the lift has moved this frame already
    accumulator.current += Math.min(delta, MAX_FRAME);
    while (accumulator.current >= SIMULATION_STEP) {
      previous.current.x = c.x;
      previous.current.y = drawnHeight(c);
      previous.current.z = c.z;
      previous.current.yaw = c.yaw;
      const wasGrounded = c.grounded;
      stepCharacter(c, { x: input.x, y: input.y, sprint: input.sprint, jumpPressed: jumpLatch.current }, runtime.cameraYaw, SIMULATION_STEP, surroundings, config);
      jumpLatch.current = false;
      if (wasGrounded && c.grounded) {
        const height = drawnHeight(c);
        absorbStep(step.current, previous.current.y, height);
        previous.current.y = height;
      }
      accumulator.current -= SIMULATION_STEP;
    }

    const alpha = accumulator.current / SIMULATION_STEP;
    const node = nodeRef.current;
    const carried = carriedHeight(c); // by the lift
    if (carried !== null) step.current.offset = 0;
    if (node) {
      const p = previous.current;
      const y = carried ?? p.y + (drawnHeight(c) - p.y) * alpha + decayStep(step.current, Math.min(delta, MAX_FRAME));
      node.position.set(p.x + (c.x - p.x) * alpha, y, p.z + (c.z - p.z) * alpha);
      // All three: a car left on a slope hands the body over tilted.
      node.rotation.set(0, lerpAngle(p.yaw, c.yaw, alpha), 0);
    }

    // Low-frequency publications: the stores ignore unchanged values.
    useDistrictStore.getState().setCurrent(districtAt(c.x, c.z), areaAt(c.x, c.z));
    const interaction = useInteractionStore.getState();
    const { insideId } = useInteriorStore.getState();
    const inside = isInside();
    const nearby = inside
      ? findNearestInteractable(stationsFor(c), c.x, c.z, interaction.nearbyId, 0.2)
      : insideId
        ? (findComputer(computersIn(insideId), world, c.x, c.z, runtime.cameraYaw, interaction.nearbyId) ??
          findNearestInteractable(INTERIOR_SPOTS[insideId], c.x, c.z, interaction.nearbyId))
        : (findNearestInteractable(TALKS, c.x, c.z, interaction.nearbyId, 0.3) ?? findNearestInteractable(INTERACTIVE_LOCATIONS, c.x, c.z, interaction.nearbyId));
    interaction.setNearby(nearby?.id ?? null);
    const atCar = useVehicleStore.getState().nearby;
    const atScooter = !inside && !insideId && !atCar && c.grounded && scooterInReach(c.x, c.z, nearby && "point" in nearby ? nearby.point : null);
    useScooterStore.getState().set({ nearby: atScooter });
    if (input.interactPressed && interaction.openId === null) {
      if (inside) {
        if (nearby) activateStation(nearby.id, runtime);
        return;
      }
      // A car's driver's door takes E before a building entrance.
      if (atCar) requestVehicleEntry(atCar.id);
      else if (atScooter) requestScooter();
      else if (nearby && !requestEntry(nearby.id)) interact(nearby.id);
    }
  });

  return null;
}
