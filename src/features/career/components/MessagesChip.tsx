import { Bell } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCareerStore } from "../store";

/** The bell: how many messages are unread. Opens them. Nothing for visitors, who get none. */
export function MessagesChip({ className }: { className?: string }) {
  const { t, number } = useI18n();
  const unread = useCareerStore((s) => s.inbox?.unread);
  const opened = useCareerStore((s) => s.view === "messages");
  const open = useCareerStore((s) => s.open);
  if (unread === undefined) return null;
  const label = unread > 0 ? t("career.messages.chip", { count: unread }) : t("career.messages.title");
  return (
    <button
      type="button"
      onClick={() => open("messages")}
      // As with the money: the city keeps the focus and its keys.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
      aria-haspopup="dialog"
      aria-expanded={opened}
      aria-label={label}
      title={label}
      className={cn("pointer-events-auto relative grid size-8 shrink-0 place-items-center rounded-full border border-line-strong bg-background/80 backdrop-blur-md transition-colors hover:border-primary hover:bg-background pointer-coarse:size-9", className)}
    >
      <Bell aria-hidden="true" className="size-4" />
      {unread > 0 && <span aria-hidden="true" className="absolute -top-1 -right-1 min-w-4 rounded-full bg-accent px-1 text-center text-[0.6875rem] leading-4 font-semibold text-background tabular-nums">{unread > 99 ? "99+" : number(unread)}</span>}
    </button>
  );
}
