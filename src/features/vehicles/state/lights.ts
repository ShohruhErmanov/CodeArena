/** Switches of one car's lamps and what each lamp shows. Pure: the frame loop owns the clock, drawing reads the levels. */
export type Indicator = "off" | "left" | "right" | "hazard";

export interface LightState {
  headlights: boolean;
  indicator: Indicator;
  cabin: boolean;
  /** Seconds since the indicator was switched on: the first flash comes at once. */
  blink: number;
  /** The wheels have been turned the signalled way, so straightening them cancels the signal. */
  turned: boolean;
}

/** Brightness 0…1 of each group of lamps. */
export interface LampLevels {
  head: number;
  tail: number;
  brake: number;
  reverse: number;
  left: number;
  right: number;
  cabin: number;
}

export type LightCommand = "headlights" | "indicateLeft" | "indicateRight" | "hazard" | "cabinLight";

/** One flash and one pause, seconds: 85 flashes a minute, inside the 60–120 road cars must keep. */
export const BLINK_PERIOD = 0.7;
const TURNED = 0.16;
const STRAIGHT = 0.04;

export const createLights = (): LightState => ({ headlights: false, indicator: "off", cabin: false, blink: 0, turned: false });
export const createLevels = (): LampLevels => ({ head: 0, tail: 0, brake: 0, reverse: 0, left: 0, right: 0, cabin: 0 });

export function switchLights(lights: LightState, command: LightCommand): void {
  if (command === "headlights") lights.headlights = !lights.headlights;
  else if (command === "cabinLight") lights.cabin = !lights.cabin;
  else {
    const wanted: Indicator = command === "hazard" ? "hazard" : command === "indicateLeft" ? "left" : "right";
    lights.indicator = lights.indicator === wanted ? "off" : wanted;
    lights.blink = 0;
    lights.turned = false;
  }
}

/** Advances the flasher and cancels a turn signal once the steering has come back (positive steer turns left). */
export function stepLights(lights: LightState, steer: number, dt: number): void {
  if (lights.indicator === "off") return;
  lights.blink += dt;
  if (lights.indicator === "hazard") return;
  const toward = lights.indicator === "left" ? steer : -steer;
  if (toward > TURNED) lights.turned = true;
  else if (lights.turned && toward < STRAIGHT) {
    lights.indicator = "off";
    lights.turned = false;
  }
}

export const flashing = (lights: LightState): boolean => lights.indicator !== "off" && lights.blink % BLINK_PERIOD < BLINK_PERIOD / 2;

/** What every lamp shows now. The cabin lamp also comes on with an open door, as in a real car. */
export function lampLevels(lights: LightState, car: { braking: boolean; reversing: boolean; door: number }, out: LampLevels): LampLevels {
  const flash = flashing(lights) ? 1 : 0;
  out.head = lights.headlights ? 1 : 0;
  out.tail = lights.headlights ? 1 : 0;
  out.brake = car.braking ? 1 : 0;
  out.reverse = car.reversing ? 1 : 0;
  out.left = lights.indicator === "left" || lights.indicator === "hazard" ? flash : 0;
  out.right = lights.indicator === "right" || lights.indicator === "hazard" ? flash : 0;
  out.cabin = lights.cabin ? 1 : Math.min(1, car.door * 4);
  return out;
}
