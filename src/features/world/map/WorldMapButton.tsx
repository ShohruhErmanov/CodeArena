import { Map as MapIcon } from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { useMiniMapShown } from "@/features/navigation/miniMapShown";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { loadMap, useMapWindow } from "./mapWindow";
import { isRendererUnavailable, useWorldStore } from "../store/worldStore";

const WorldMap = lazy(loadMap);
/** The closing animation, ms (duration-200 in WorldMap). */
const CLOSE_MS = 200;

/**
 * The city's full map with the navigation, which replaces the header on the world page only. The mini-map opens it; where
 * that is not shown (inside a building, on the tour, switched off) a small glass button stands in its corner instead. Stacking: above the world's own overlays (z-20), below its dialogs and the map (z-40).
 */
export function WorldMapButton() {
  const t = useT();
  const { phase, open, close, closed } = useMapWindow();
  const touch = useIsTouchDevice();
  const exploring = useCameraStore((s) => s.mode === "explore");
  const in3D = useWorldStore((s) => s.viewMode === "3d" && !isRendererUnavailable(s.rendererStatus));
  const miniMap = useMiniMapShown();
  // A link in the map may lead to another page; coming back starts in the city.
  useEffect(() => closed, [closed]);

  useEffect(() => {
    if (phase !== "closing") return;
    const timer = setTimeout(closed, CLOSE_MS);
    return () => clearTimeout(timer);
  }, [phase, closed]);

  return (
    <>
      {!miniMap && <button
        type="button"
        onClick={open}
        onPointerEnter={() => void loadMap()}
        // A mouse click must not take the focus from the city: Space would then press the button instead of jumping.
        onMouseDown={(event) => event.preventDefault()}
        // Reached with Tab, Space presses it; the walking keys listen on window.
        onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
        aria-haspopup="dialog"
        aria-expanded={phase === "open"}
        aria-label={t("world.map.open")}
        title={t("world.map.open")}
        className={cn(
          "fixed left-[max(1rem,env(safe-area-inset-left))] z-30 grid size-12 place-items-center rounded-xl border border-white/20 bg-background/40 text-foreground shadow-[0_12px_30px_-10px_rgb(2_6_18/0.9)] backdrop-blur-lg backdrop-brightness-50 transition-colors hover:border-white/45 hover:bg-primary/25",
          // On touch devices the joystick and the steering buttons own the corner itself.
          touch && exploring && in3D ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+10rem)]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]",
        )}
      >
        <MapIcon aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </button>}
      {phase !== "closed" && (
        <Suspense fallback={null}>
          <WorldMap open={phase === "open"} onClose={close} />
        </Suspense>
      )}
    </>
  );
}
