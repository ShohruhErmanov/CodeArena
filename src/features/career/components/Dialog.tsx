import { X } from "lucide-react";
import { useEffect, useId, useRef, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** Keeps Tab inside, and the city's keys out: only Escape is for the game as well. */
// eslint-disable-next-line react-refresh/only-export-components -- shared with the computer at home
export function keepKeys(event: ReactKeyboardEvent<HTMLElement>): void {
  if (event.key !== "Escape") event.stopPropagation();
  if (event.key !== "Tab") return;
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input:not(:disabled)")];
  const edge = event.shiftKey ? stops[0] : stops.at(-1);
  if (document.activeElement !== edge && !(event.shiftKey && document.activeElement === event.currentTarget)) return;
  event.preventDefault();
  (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
}

interface DialogProps {
  title: string;
  onClose: () => void;
  /** "talk": a low card at the bottom, so that whoever speaks stays in view. */
  kind?: "window" | "talk";
  /** It came by itself: a click that was meant for the city must not close it unread. */
  firm?: boolean;
  tabs?: ReactNode;
  children: ReactNode;
}

export function Dialog({ title, onClose, kind = "window", firm = false, tabs, children }: DialogProps) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);
  const talk = kind === "talk";
  return (
    <div
      className={cn("fixed inset-0 z-40 flex justify-center", talk ? "items-end p-3 sm:p-6" : "items-center bg-background/70 backdrop-blur-sm sm:p-6")}
      onClick={(event) => !firm && event.target === event.currentTarget && onClose()}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={keepKeys}
        className={cn(
          "flex w-full flex-col overflow-hidden border border-line bg-surface-solid shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none",
          talk ? "max-h-[70dvh] max-w-xl rounded-2xl" : "h-dvh max-w-2xl sm:h-[min(42rem,100%)] sm:rounded-2xl",
        )}
      >
        <header className="flex shrink-0 items-center gap-3 px-4 pt-3 sm:px-5">
          <h2 id={titleId} className="min-w-0 flex-1 truncate font-display text-xl font-semibold tracking-wide">{title}</h2>
          <Button variant="outline" size="icon" onClick={onClose} aria-label={t("common.close")} title={`${t("common.close")} (Esc)`}><X /></Button>
        </header>
        {tabs}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
