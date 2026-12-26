import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { createCarSound, type CarSound } from "../audio/carSound";
import { createMix, mixOf } from "../audio/mix";
import { useVehicleSound } from "../audio/soundStore";
import { driver, getVehicle } from "../runtime";
import { useVehicleStore } from "../store";

/** Seconds the sound lingers after getting out (the door still has to fall shut). */
const TAIL = 1;
/** From here on the car is heard less and less when the camera moves away, m. */
const CLOSE = 9;

/** Makes the car in use heard. The sound is made when the player first gets in: browsers allow it only after a key press. */
export function VehicleAudio() {
  const sound = useRef<CarSound | null>(null);
  const last = useRef({ door: 0, running: false, gear: 1, tick: false, impact: Infinity, vehicle: null as string | null, idle: 0, mix: createMix() });

  useEffect(
    () => () => {
      sound.current?.dispose();
      sound.current = null;
    },
    [],
  );

  useFrame(({ camera }, delta) => {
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
    const mix = mixOf(car, was.mix);
    const inside = useVehicleStore.getState().camera === "cockpit" && driver.machine.phase === "seated";
    const { x, y, z } = car.view;
    const away = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
    voice.update(mix, car.spec.profile.engine.cylinders, inside, Math.min(1, CLOSE / Math.max(1, away)), useVehicleSound.getState().on);
    const door = car.door.amount;
    if (door > 0 && was.door === 0) voice.play("doorOpen");
    if (door === 0 && was.door > 0) voice.play("doorClose");
    if (car.engine.running && !was.running) voice.play("start");
    const { gear } = car.engine;
    // A clunk from the gearbox: hardly heard in an automatic, plain where a clutch opens.
    const { kind } = car.spec.profile.gearbox;
    if (gear !== was.gear && car.engine.running && kind !== "cvt") voice.play("shift", kind === "automatic" ? 0.3 : 0.8);
    if (mix.tick !== was.tick) voice.play(mix.tick ? "tickOn" : "tickOff");
    if (car.state.sinceImpact < was.impact && car.state.sinceImpact < 0.1) voice.play("impact", 0.3 + 0.7 * car.state.impact);
    was.door = door;
    was.running = car.engine.running;
    was.gear = gear;
    was.tick = mix.tick;
    was.impact = car.state.sinceImpact;
  });

  return null;
}
