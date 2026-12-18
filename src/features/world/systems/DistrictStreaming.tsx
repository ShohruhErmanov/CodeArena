import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Vector3, type Object3D } from "three";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { useDistrictStore } from "../store/districtStore";
import { shouldStream } from "./streaming";

const CHECK_INTERVAL = 0.25; // seconds

interface DistrictStreamingProps {
  /** The avatar in explore mode; null in tour mode, where the orbit target (what the camera looks at) is used. */
  focusRef: RefObject<Object3D | null>;
  /** Upper limit for every district's own radius, metres. */
  reach: number;
}

/**
 * Streams district content in and out by distance (4 Hz check, hysteresis).
 * Components subscribe to `useDistrictStore((s) => s.loaded.has(id))`; unmounting
 * them releases their GLBs through useManagedGLTF.
 */
export function DistrictStreaming({ focusRef, reach }: DistrictStreamingProps) {
  const timer = useRef(CHECK_INTERVAL);
  const target = useRef(new Vector3());
  useFrame((state, delta) => {
    timer.current += delta;
    if (timer.current < CHECK_INTERVAL) return;
    timer.current = 0;
    const controls = state.controls as { getTarget?: (out: Vector3) => Vector3 } | null;
    const focus = focusRef.current?.position ?? controls?.getTarget?.(target.current) ?? state.camera.position;
    const store = useDistrictStore.getState();
    for (const id of DISTRICT_ORDER) {
      const d = DISTRICTS[id];
      const distance = Math.hypot(focus.x - d.position[0], focus.z - d.position[1]);
      store.setLoaded(id, shouldStream(distance, Math.min(d.navigation.streamRadius, reach), store.loaded.has(id)));
    }
  });
  return null;
}
