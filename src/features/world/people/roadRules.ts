/** What people need to know about the traffic. The traffic implements it; without it they cross as if there were none. */
export interface RoadRules {
  /**
   * Asked at every step of somebody who walks: may this person go on in this direction? False only at the kerb of a
   * crossing. Somebody who is on the road already is never stopped.
   */
  mayGoOn: (x: number, z: number, vx: number, vz: number, pace: number) => boolean;
  /** Forget who was on the crossings; called before everybody is asked again. */
  begin: () => void;
  /** Painted crossings: both ends on the pavement. */
  crossings: readonly { ends: readonly [readonly [number, number], readonly [number, number]] }[];
}
