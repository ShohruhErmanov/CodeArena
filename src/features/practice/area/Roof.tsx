import type { AreaTrack } from "./areas";

/** Every building has its own silhouette against the sky. */
const SHAPES: Record<AreaTrack, string> = {
  HTML: "M10 40 50 8l40 32M50 8V0",
  CSS: "M8 40V28h20V16h44v12h20v12",
  JAVASCRIPT: "M8 40V22h84v18M72 22V2M64 8h16",
  REACT: "M8 40a42 30 0 0 1 84 0M50 10V0",
  BACKEND: "M8 40V24h28V12h28v12h28v16M22 24V8M78 24V8",
  EXPRESS: "M8 40 24 16h60l8 24M36 16V4h28v12",
};

export function Roof({ track }: { track: AreaTrack }) {
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="area-roof">
      <path d={SHAPES[track]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
