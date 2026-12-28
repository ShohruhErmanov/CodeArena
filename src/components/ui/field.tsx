import type { ReactNode } from "react";

export const inputClass = "w-full rounded-md border border-line bg-surface-raised px-3 py-2 text-sm aria-[invalid=true]:border-danger";

/** Label, control and either a hint or what is wrong. The control names `${id}-hint` or `${id}-problem` as its description. */
export function Field({ id, label, hint, problem, count, children }: { id: string; label: string; hint?: string; problem?: string; count?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {count && <span className="text-xs text-muted tabular-nums">{count}</span>}
      </div>
      {children}
      {hint && !problem && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {problem && (
        <p id={`${id}-problem`} className="text-xs text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
