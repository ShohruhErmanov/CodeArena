import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { FrameSampler, judgeFrames } from "../config/adaptiveQuality";
import { readDeviceHints, resolveAutoTier } from "../config/quality";
import { useWorldStore } from "../store/worldStore";

const SETTLE = 4; // seconds

/**
 * Lowers automatic quality when walking through the city is slow. Mount it only while frames run
 * continuously: on demand, the gaps between frames say nothing about speed.
 */
export function AdaptiveQuality() {
  const [sampler] = useState(() => new FrameSampler(SETTLE));
  const drop = useWorldStore((s) => s.auto.drop);
  useEffect(() => sampler.restart(), [sampler, drop]);
  useFrame((_, delta) => {
    // Browsers slow down windows nobody is using; that is not the speed of the city.
    if (!document.hasFocus()) {
      sampler.restart();
      return;
    }
    const frameTime = sampler.add(delta);
    if (frameTime === null) return;
    const { auto, setAuto } = useWorldStore.getState();
    const next = judgeFrames(auto, resolveAutoTier(readDeviceHints()), frameTime);
    if (next !== auto) setAuto(next);
  });
  return null;
}
