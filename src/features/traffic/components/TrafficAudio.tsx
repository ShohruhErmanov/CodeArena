import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Camera } from "three";
import type { CharacterRuntime } from "@/features/character/runtime";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useVehicleSound } from "@/features/vehicles/audio/soundStore";
import type { QualityTier } from "@/features/world/config/quality";
import { createTrafficSound, HEARD_WITHIN, type NearCar, type TrafficSound } from "../audio/trafficSound";
import { engineSpeedAt, pullLimit } from "@/features/vehicles/physics/limits";
import { climate } from "@/features/world/climate/climateState";
import { TRAFFIC_CARS } from "../config/trafficVehicles";
import type { Traffic } from "../runtime";

const VOICES: Record<QualityTier, number> = { low: 2, medium: 3, high: 4 };
/** Ten times a second is enough for sounds that glide. */
const EVERY = 0.1;
/** A driver who is kept waiting by the player this long uses the horn, and then not again for a while. */
const HORN = { after: 4.5, again: 9 };

/** The note of a car's engine in the gear its gearbox would choose. */
function ignitions(model: number, speed: number, accel: number): number {
  const { profile, wheelRadius } = TRAFFIC_CARS[model]!;
  const demand = Math.min(1, accel / Math.max(0.3, pullLimit(profile, speed)));
  return (engineSpeedAt(profile, wheelRadius, speed, demand) / 120) * profile.engine.cylinders;
}

/** The traffic around the player is heard; the switch for the car's sound (M in a car) also turns this off. */
export function TrafficAudio({ traffic, runtime, tier }: { traffic: Traffic; runtime: CharacterRuntime; tier: QualityTier }) {
  const state = useRef({ sound: null as TrafficSound | null, since: 0, horn: 0, tick: 0 });
  useEffect(() => {
    const own = state.current;
    return () => {
      own.sound?.dispose();
      own.sound = null;
    };
  }, [tier]);
  useFrame(({ camera }, delta) => {
    const own = state.current;
    own.since += delta;
    own.horn -= delta;
    own.tick -= delta;
    if (own.since < EVERY) return;
    own.since = 0;
    const on = useVehicleSound.getState().on && useInteriorStore.getState().insideId === null && !document.hidden;
    if (!own.sound) {
      // Browsers allow sound only after the player has pressed something.
      if (!on || !navigator.userActivation?.hasBeenActive) return;
      own.sound = createTrafficSound(VOICES[tier]);
      if (!own.sound) return;
    }
    if (!on) {
      own.sound.update([], 0, 0, false);
      own.sound.rest();
      return;
    }
    own.sound.wake();
    play(own.sound, own, traffic, runtime.character, camera);
  });
  return null;
}

function play(sound: TrafficSound, own: { horn: number; tick: number }, traffic: Traffic, player: { x: number; z: number }, camera: Camera): void {
  const { simulation } = traffic;
  const [rx, rz] = [camera.matrixWorld.elements[0]!, camera.matrixWorld.elements[2]!];
  const panOf = (x: number, z: number, distance: number) => ((x - player.x) * rx + (z - player.z) * rz) / Math.max(4, distance);
  const near: NearCar[] = [];
  let others = 0;
  for (const v of simulation.vehicles) {
    const distance = Math.hypot(v.pose.x - player.x, v.pose.z - player.z);
    if (distance < 170 && v.speed > 1) others += 1;
    if (distance < HEARD_WITHIN) near.push({ distance, pan: panOf(v.pose.x, v.pose.z, distance), speed: v.speed, hz: ignitions(v.model, v.speed, Math.max(0, v.accel)), effort: Math.max(0, Math.min(1, v.accel / 1.6)) });
    if (own.horn <= 0 && v.hold === "obstacle" && v.still > HORN.after && distance < 30) {
      sound.horn(distance, panOf(v.pose.x, v.pose.z, distance));
      own.horn = HORN.again;
    }
  }
  near.sort((a, b) => a.distance - b.distance);
  sound.update(near, others, climate.wetness, true);
  if (own.tick > 0) return;
  for (const post of traffic.posts) {
    if (!post.crossing) continue;
    const distance = Math.hypot(post.x - player.x, post.z - player.z);
    if (distance > 12) continue;
    const walk = simulation.signals.walkAt(post.crossing);
    if (!walk || (walk.light !== "GREEN" && walk.light !== "GREEN_FLASHING")) continue;
    sound.tick(distance, panOf(post.x, post.z, distance));
    own.tick = walk.light === "GREEN" ? 0.6 : 0.3;
    return;
  }
}
