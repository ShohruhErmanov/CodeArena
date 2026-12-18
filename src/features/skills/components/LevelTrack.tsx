import { Check, Hourglass, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LevelStatus, SkillLevelView } from "../api";
import { useT } from "@/i18n";
import { levelName } from "@/i18n/content";

/**
 * The four levels of one skill as a connected track. Without a session every
 * node is neutral (the catalogue is public; progress is personal).
 */
export function LevelTrack({ levels, size = "md", className }: { levels: SkillLevelView[]; size?: "sm" | "md"; className?: string }) {
  const t = useT();
  return (
    <ol className={cn("flex items-center", className)} aria-label={t("skills.levelsLabel")}>
      {levels.map((level, index) => {
        const status = level.status;
        const name = levelName(t, level.level, level.name);
        const node = size === "sm" ? "size-6" : "size-8";
        return (
          <li key={level.level} className="flex flex-1 items-center last:flex-none">
            <span
              title={`${name}${status ? `: ${t(`skills.status.${status}`)}` : ""}`}
              className={cn(
                "flex shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums",
                node,
                status === "VERIFIED" && "border-primary bg-primary text-primary-foreground",
                status === "IN_REVIEW" && "border-accent bg-accent/15 text-violet-200",
                status === "AVAILABLE" && "border-primary/70 bg-primary/10 text-blue-100",
                (status === "LOCKED" || !status) && "border-line bg-surface-raised text-muted",
              )}
            >
              {status === "VERIFIED" ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : status === "IN_REVIEW" ? (
                <Hourglass aria-hidden="true" className="size-3" />
              ) : status === "LOCKED" ? (
                <Lock aria-hidden="true" className="size-3" />
              ) : (
                level.number
              )}
              <span className="sr-only">
                {name}
                {status ? `, ${t(`skills.status.${status}`)}` : ""}
              </span>
            </span>
            {index < levels.length - 1 && (
              <span
                aria-hidden="true"
                className={cn("mx-1 h-0.5 flex-1 rounded-full", status === "VERIFIED" ? "bg-primary/70" : "bg-line")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function LevelStatusBadge({ status }: { status: LevelStatus | undefined }) {
  const t = useT();
  if (!status) return null;
  const tone = status === "VERIFIED" ? "text-success" : status === "IN_REVIEW" ? "text-violet-200" : status === "AVAILABLE" ? "text-blue-200" : "text-muted";
  return <span className={cn("text-xs font-medium", tone)}>{t(`skills.badge.${status}`)}</span>;
}
