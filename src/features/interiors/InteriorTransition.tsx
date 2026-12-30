import { useT } from "@/i18n";
import { placeText } from "@/i18n/world";
import { cn } from "@/lib/utils";
import { FADE_MS, useInteriorStore } from "./interiorStore";

/** The dark moment between the street and an office. */
export function InteriorTransition() {
  const t = useT();
  const phase = useInteriorStore((s) => s.phase);
  const targetId = useInteriorStore((s) => s.targetId);
  // At the very beginning the loading screen of the city is still there.
  const starting = useInteriorStore((s) => s.starting);
  const dark = !starting && (phase === "closing" || phase === "loading");
  return (
    <div
      role="status"
      className={cn("absolute inset-0 z-30 flex items-center justify-center bg-background transition-opacity ease-in-out", dark ? "opacity-100" : "opacity-0", phase === "idle" && "pointer-events-none")}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {phase !== "idle" && !starting && (
        <p className="font-display text-lg tracking-wide text-foreground/90">
          {targetId ? t("world.interior.entering", { name: placeText(t, targetId, "name", targetId) }) : t("world.interior.leaving")}
        </p>
      )}
    </div>
  );
}
