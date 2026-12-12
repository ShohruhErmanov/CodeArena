/** CodeArena mark: a stylised tower inside code brackets. Decorative; the wordmark carries the name. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M9 7 3 16l6 9" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m23 7 6 9-6 9" fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="13" y="10" width="6" height="15" rx="1" fill="var(--primary)" />
      <rect x="14.75" y="5" width="2.5" height="5" rx="0.75" fill="var(--primary)" opacity="0.7" />
      <rect x="11" y="24" width="10" height="2.5" rx="1" fill="var(--foreground)" opacity="0.85" />
    </svg>
  );
}
