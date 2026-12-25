import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { inputStore } from "@/features/character/input/inputStore";
import { createCarSound, type CarSound } from "../audio/carSound";
import { createMix, mixOf } from "../audio/mix";
import { useVehicleSound } from "../audio/soundStore";
import { driver, getVehicle } from "../runtime";
import { useVehicleStore } from "../store";

/** Seconds the sound lingers after getting out (the door still has to fall shut). */
const TAIL = 1;

/** Makes the car in use heard. The sound is made when the player first gets in: browsers allow it only after a key press. */
export function VehicleAudio() {
  const sound = useRef<CarSound | null>(null);
  const last = useRef({ door: 0, running: false, tick: false, impact: Infinity, vehicle: null as string | null, idle: 0, mix: createMix() });

  useEffect(
    () => () => {
      sound.current?.dispose();
      sound.current = null;
    },
    [],
  );

  useFrame((_, delta) => {
    const was = last.current;
    const id = driver.machine.vehicleId;
    if (id) was.vehicle = id;
    was.idle = id ? 0 : was.idle + delta;
    const car = getVehicle(was.vehicle);
    if (!car) return;
    if (was.idle > TAIL) {
      sound.current?.rest();
      was.vehicle = null;
      return;
    }
    if (!sound.current) {
      if (!useVehicleSound.getState().on) return;
      sound.current = createCarSound();
      if (!sound.current) return;
    }
    const voice = sound.current;
    voice.wake();
    const handbrake = driver.machine.phase === "seated" && inputStore.getState().keys.has("Space");
    const mix = mixOf(car, handbrake, was.mix);
    voice.update(mix, useVehicleStore.getState().camera === "cockpit" && driver.machine.phase === "seated", useVehicleSound.getState().on);
    const door = car.door.amount;
    if (door > 0 && was.door === 0) voice.play("doorOpen");
    if (door === 0 && was.door > 0) voice.play("doorClose");
    if (car.engine.running && !was.running) voice.play("start");
    if (mix.tick !== was.tick) voice.play(mix.tick ? "tickOn" : "tickOff");
    if (car.state.sinceImpact < was.impact && car.state.sinceImpact < 0.1) voice.play("impact", 0.3 + 0.7 * car.state.impact);
    was.door = door;
    was.running = car.engine.running;
    was.tick = mix.tick;
    was.impact = car.state.sinceImpact;
  });

  return null;
}
