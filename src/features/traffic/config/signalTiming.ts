/**
 * Traffic light standard of the city. Uzbekistan follows the Vienna Convention: red, red with yellow, green, flashing
 * green, yellow, red. Seconds. Junctions may override single values in JUNCTION_TIMING, by junction id.
 */
export interface SignalTiming {
  /** Whole green, flashing part included. */
  green: number;
  greenFlashing: number;
  yellow: number;
  allRed: number;
  redYellow: number;
  /** All-red may last this much longer while a vehicle is still inside. */
  clearance: number;
}

export const SIGNAL_TIMING: SignalTiming = { green: 20, greenFlashing: 3, yellow: 3, allRed: 1.5, redYellow: 1, clearance: 4 };

/** The side road of a T-junction serves less traffic; the ring around the plaza needs a shorter cycle than a crossroads. */
export const JUNCTION_TIMING: Readonly<Record<string, Partial<SignalTiming>>> = {
  "plaza-ring": { green: 16 },
};

/** Walking speed that the end of the pedestrian green is reckoned with, m/s. */
export const CLEARANCE_WALK = 1.25;
