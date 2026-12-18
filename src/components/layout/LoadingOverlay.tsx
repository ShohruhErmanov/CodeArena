import { useProgress } from "@react-three/drei";
import { useEffect, useState } from "react";
import { useWorldStore } from "@/features/world/store/worldStore";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { useT } from "@/i18n";

/**
 * Covers the canvas until the scene is mounted and the tower asset has settled
 * (loaded or failed). Progress comes from three's loading manager via drei's
 * useProgress, so it reflects real bytes, not a timer.
 */
export function LoadingOverlay() {
  const t = useT();
  const { progress, loaded, total, errors } = useProgress();
  const sceneReady = useWorldStore((s) => s.sceneReady);
  const towerStatus = useWorldStore((s) => s.assets.developerTower?.status ?? "loading");
  const rendererStatus = useWorldStore((s) => s.rendererStatus);

  const done = sceneReady && towerStatus !== "loading";
  const [mounted, setMounted] = useState(true);

  // State changes happen in timer callbacks only: unmount after the fade, remount if loading restarts.
  useEffect(() => {
    const timer = setTimeout(() => setMounted(!done), done ? 450 : 0);
    return () => clearTimeout(timer);
  }, [done]);

  if (!mounted) return null;

  const percent = Math.round(total > 0 ? progress : sceneReady ? 100 : 8);
  const message =
    rendererStatus === "checking" && !sceneReady
      ? t("world.startingRenderer")
      : errors.length > 0
        ? t("world.assetsFailed")
        : t("world.loadingCity");

  return (
    <div
      className={cn(
        "absolute inset-0 z-10 flex items-center justify-center bg-background transition-opacity duration-400",
        done ? "pointer-events-none opacity-0" : "opacity-100",
      )}
      aria-hidden={done}
    >
      <div role="status" aria-live="polite" className="flex w-72 flex-col items-center gap-5 text-center">
        <BrandMark className="size-12" />
        <p className="font-display text-lg tracking-wide">{message}</p>
        <div
          className="h-1 w-full overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-label={t("world.loadingProgress")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        <p className="text-sm text-muted">
          {total > 0 ? t("world.filesLoaded", { loaded, total }) : t("world.preparingScene")}
        </p>
      </div>
    </div>
  );
}
