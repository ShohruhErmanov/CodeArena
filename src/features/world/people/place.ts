/** Somewhere a pedestrian has a reason to go. */
export interface Place {
  id: string;
  /**
   * door: goes in and comes out again later. gate: the end of an avenue, where people leave the city and arrive.
   * spot: something to look at for a while.
   */
  kind: "door" | "gate" | "spot";
  x: number;
  z: number;
  /** The point looked at from there; behind a door, the point where nobody can be seen any more. */
  faceX: number;
  faceZ: number;
}
