import { useI18n } from "@/i18n";
import type { AreaProgress } from "./areas";

/** Completed challenges as one segment each, so every pass visibly fills a piece. */
export function ProgressBar({ progress }: { progress: AreaProgress }) {
  const { t } = useI18n();
  return (
    <div
      role="progressbar"
      aria-label={t("practice.completedLabel")}
      aria-valuemin={0}
      aria-valuemax={progress.total}
      aria-valuenow={progress.completed}
      className="area-progress"
    >
      {Array.from({ length: progress.total }, (_, index) => (
        <i key={index} data-done={index < progress.completed || undefined} />
      ))}
    </div>
  );
}
