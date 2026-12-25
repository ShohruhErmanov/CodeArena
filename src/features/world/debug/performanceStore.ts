import { create } from "zustand";
import { FrameLog } from "./frameLog";

export interface PerformanceSample {
  fps: number;
  /** Mean over the last ten seconds. */
  averageFps: number;
  /** Milliseconds: the typical frame of the last half second, and the longest of the last ten seconds. */
  frameTime: number;
  worstFrame: number;
  drawCalls: number;
  triangles: number;
  programs: number;
  geometries: number;
  textures: number;
  meshes: number;
  parkedCars: number;
  trafficCars: number;
  trafficCost: number;
  trafficLights: number;
  people: number;
  /** What the player's body does. Everybody else is posed on the graphics card. */
  clip: string;
}

interface PerformanceState {
  on: boolean;
  sample: PerformanceSample | null;
  toggle: () => void;
  publish: (sample: PerformanceSample) => void;
}

/** Development only (or `?debug`): F9 shows and hides it. While it is hidden nothing is measured. */
export const usePerformance = create<PerformanceState>()((set) => ({
  on: false,
  sample: null,
  toggle: () => set((s) => ({ on: !s.on, sample: null })),
  publish: (sample) => set({ sample }),
}));

export const createFrameLog = () => new FrameLog(10);
