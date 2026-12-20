import type { CatalogChallenge } from "../api";

/** One floor of windows. Decorative: the same states are written out next to it. */
export function Windows({ challenges, currentCode = null }: { challenges: CatalogChallenge[]; currentCode?: string | null }) {
  return (
    <span aria-hidden="true" className="area-windows">
      {challenges.map((c) => (
        <i key={c.code} data-state={c.state} data-current={c.code === currentCode || undefined} />
      ))}
    </span>
  );
}
