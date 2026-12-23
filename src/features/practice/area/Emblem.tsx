import type { PracticeTrack } from "../api";

/** The sign of a technology, drawn from its own syntax. Decorative: the name is always written next to it. */
export function Emblem({ track, className }: { track: PracticeTrack | null; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      {track === "HTML" && <path d="M15 13 5 24l10 11M33 13l10 11-10 11M28 9l-8 30" />}
      {track === "CSS" && <path d="M17 8c-6 0-6 3-6 8s-1 7-5 8c4 1 5 3 5 8s0 8 6 8M31 8c6 0 6 3 6 8s1 7 5 8c-4 1-5 3-5 8s0 8-6 8M24 18v.1M24 30v.1" />}
      {track === "JAVASCRIPT" && <path d="M12 9C4 19 4 29 12 39M36 9c8 10 8 20 0 30M17 24h13M25 18l6 6-6 6" />}
      {track === "BACKEND" && <path d="M24 4 41 14v20L24 44 7 34V14ZM16 20l6 4-6 4M25 30h8" />}
      {track === "EXPRESS" && <path d="M4 14h12M8 24h10M4 34h12M24 12l12 12-12 12M42 12v24" />}
      {track === "REACT" && (
        <>
          <ellipse cx="24" cy="24" rx="20" ry="8" />
          <ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(60 24 24)" />
          <ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(120 24 24)" />
          <circle cx="24" cy="24" r="1.6" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
