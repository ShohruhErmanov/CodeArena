import { addAfterEffect, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";

export interface RendererSample {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
}

interface RendererStatsProbeProps {
  onSample: (sample: RendererSample) => void;
  /** Minimum time between published samples. */
  intervalMs?: number;
}

/**
 * Reads `renderer.info` after every rendered frame (a cheap property read) and
 * publishes the latest values at most once per interval, trailing, so the final
 * frame of a burst is always reported even under frameloop="demand", where an idle
 * scene renders no further frames. Never sets React state per frame.
 */
export function RendererStatsProbe({ onSample, intervalMs = 1000 }: RendererStatsProbeProps) {
  const latest = useRef<RendererSample | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSampleRef = useRef(onSample);
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    onSampleRef.current = onSample;
  }, [onSample]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  // After-effects run once per rendered frame, after gl.render: info describes this frame.
  useEffect(
    () =>
      addAfterEffect(() => {
        const { render, memory } = gl.info;
        if (render.calls === 0) return;
        latest.current = {
          drawCalls: render.calls,
          triangles: render.triangles,
          geometries: memory.geometries,
          textures: memory.textures,
        };
        if (timer.current) return;
        timer.current = setTimeout(() => {
          timer.current = null;
          if (latest.current) onSampleRef.current(latest.current);
        }, intervalMs);
      }),
    [gl, intervalMs],
  );

  return null;
}
