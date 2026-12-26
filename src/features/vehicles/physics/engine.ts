import type { Powertrain } from "./powertrain";

/** The engine as it is heard and shown: the powertrain's own values while it runs, running down after it is switched off. */
export interface EngineState {
  running: boolean;
  rpm: number;
  /** Forward gear, from 1; also 1 in reverse. */
  gear: number;
  load: number;
}

export const createEngine = (): EngineState => ({ running: false, rpm: 0, gear: 1, load: 0 });

export function stepEngine(engine: EngineState, drive: Pick<Powertrain, "rpm" | "gear" | "load">, idle: number, dt: number): void {
  const ease = (rate: number) => 1 - Math.exp(-dt * rate);
  if (!engine.running) {
    engine.load += -engine.load * ease(6);
    engine.rpm += -engine.rpm * ease(5);
    if (engine.rpm < 1) engine.rpm = 0;
    engine.gear = 1;
    return;
  }
  engine.gear = Math.max(1, drive.gear);
  engine.load = drive.load;
  // The starter brings it to idle; from then on it is the powertrain's speed.
  engine.rpm += (Math.max(idle, drive.rpm) - engine.rpm) * ease(engine.rpm < idle * 0.9 ? 9 : 60);
}
