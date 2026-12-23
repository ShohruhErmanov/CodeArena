import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { useInteriorStore } from "../store";

/** In a building's panel when its rooms failed to load: says so and tries again. */
export function InteriorRetry({ id, onRetry }: { id: string; onRetry: () => void }) {
  const t = useT();
  const failed = useInteriorStore((s) => s.companyId === id && s.load === "error");
  const retry = useInteriorStore((s) => s.retry);
  if (!failed) return null;
  return (
    <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
      <p>
        {t("interiors.failed")} <span className="text-muted">{t("interiors.failedHint")}</span>
      </p>
      <Button
        size="sm"
        onClick={() => {
          retry();
          onRetry();
        }}
      >
        {t("interiors.retry")}
      </Button>
    </div>
  );
}
