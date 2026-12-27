import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

interface CardProps {
  /** False first, for the way out; the parent then unmounts it. */
  open: boolean;
  onClose: () => void;
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}

/** A notice over the running city: not modal, so the player can walk on. Escape or the cross closes it. */
export function Card({ open, onClose, icon, title, children, className }: CardProps) {
  const t = useT();
  const titleId = useId();
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    // Read out by screen readers; the walking keys listen on window and go on working.
    box.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  return (
    <section
      ref={box}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      inert={!open}
      onKeyDown={(event) => event.code === "Space" && event.target !== event.currentTarget && event.stopPropagation()}
      className={cn(
        "pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[linear-gradient(150deg,rgb(16_28_52/0.94),rgb(7_11_22/0.96)_60%)] shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none backdrop-blur-xl transition-[opacity,translate,scale] duration-300 ease-out starting:translate-y-6 starting:scale-95 starting:opacity-0",
        open ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-[0.98] opacity-0",
        className,
      )}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[linear-gradient(90deg,#22d3ee,#3d8bff_45%,#ffc93c)]" />
      <div className="flex items-start gap-3 p-4 pt-5 sm:gap-4 sm:p-5 sm:pt-6">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#22d3ee] text-[#0b1020] sm:size-12 [&_svg]:size-6">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="pr-8 font-display text-xl leading-tight font-semibold tracking-wide sm:text-2xl">{title}</h2>
          {children}
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label={t("common.close")} title={t("common.close")} className="absolute top-3 right-3 grid size-9 place-items-center rounded-lg text-muted hover:bg-white/10 hover:text-foreground">
        <X aria-hidden="true" className="size-4" />
      </button>
    </section>
  );
}
