import { useProgress } from "@react-three/drei";
import { useEffect, useState } from "react";
import { startAtHome } from "@/features/career/startAtHome";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useWorldStore } from "@/features/world/store/worldStore";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { useT } from "@/i18n";

/** Once the models are there the shaders get this long, ms. A slow driver must not keep the player out: things then appear one by one. */
const SHADER_PATIENCE = 6000;

/**
 * Covers the canvas until the scene is mounted, the tower and the player have settled (loaded or failed) and the shaders
 * for them are compiled. Progress comes from three's loading manager via drei's useProgress, so it reflects real files,
 * not a timer; the last tenth belongs to the shaders, so the bar is never full while there is work left.
 * A new player begins at home: then it stays until that room is there as well.
 */
export function LoadingOverlay() {
  const t = useT();
  const { progress, loaded, total, errors } = useProgress();
  const sceneReady = useWorldStore((s) => s.sceneReady);
  const towerStatus = useWorldStore((s) => s.assets.developerTower?.status ?? "loading");
  const avatarStatus = useWorldStore((s) => s.assets.developerAvatar?.status ?? "loading");
  const compiling = useWorldStore((s) => s.compiling);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);

  const modelsReady = sceneReady && towerStatus !== "loading" && avatarStatus !== "loading";
  // Later materials compile while the player is already in the city: that does not bring the screen back.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (modelsReady && !useWorldStore.getState().cityOpen) startAtHome();
      setOpened(modelsReady);
    }, modelsReady && compiling ? SHADER_PATIENCE : 0);
    return () => clearTimeout(timer);
  }, [modelsReady, compiling]);
  const starting = useInteriorStore((s) => s.starting);
  const done = modelsReady && opened && !starting;
  // For the browser's performance tools and scripts/perf: how long the models and then the shaders took.
  useEffect(() => void (modelsReady && performance.mark("codearena:models")), [modelsReady]);
  useEffect(() => void (done && performance.mark("codearena:open")), [done]);
  useEffect(() => {
    useWorldStore.setState({ cityOpen: done });
    return () => useWorldStore.setState({ cityOpen: false });
  }, [done]);
  const [mounted, setMounted] = useState(true);
  const [furthest, setFurthest] = useState(0);

  // State changes happen in timer callbacks only: unmount after the fade, remount if loading restarts.
  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(!done);
      if (done) setFurthest(0);
    }, done ? 450 : 0);
    return () => clearTimeout(timer);
  }, [done]);

  if (!mounted) return null;

  // Files that are only discovered on the way would push the bar back: it waits for them instead.
  const reached = done ? 100 : Math.round(total > 0 ? progress * 0.9 : 5);
  if (!done && reached > furthest) setFurthest(reached);
  const percent = Math.max(reached, furthest);
  const message =
    rendererStatus === "checking" && !sceneReady
      ? t("world.startingRenderer")
      : errors.length > 0
        ? t("world.assetsFailed")
        : starting
          ? t("career.home.starting")
        : modelsReady
          ? t("world.preparingShaders")
          : towerStatus === "loading"
            ? t("world.loadingCity")
            : avatarStatus === "loading"
              ? t("world.loadingPlayer")
              : t("world.preparingScene");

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
