import { useEffect, useState } from "react";
import { requestInteract } from "@/features/character/input/inputStore";
import { useJobsStore } from "@/features/economy/jobs";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useMiniMapShown } from "@/features/navigation/miniMapShown";
import { promptPlace } from "@/features/world/map/corner";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useScooterStore } from "../store";

const panel = "rounded-xl border border-line bg-surface/90 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md";
const kbd = "rounded border border-line-strong bg-background px-1.5 font-sans text-xs text-foreground";
const KEYS = [["W", "ride"], ["S", "brake"], ["A / D", "turn"], ["E", "off"]] as const;

function NoRoom() {
  const t = useT();
  const serial = useScooterStore((s) => s.noRoom);
  const [expired, setExpired] = useState(serial);
  useEffect(() => {
    const timer = setTimeout(() => setExpired(serial), 3000);
    return () => clearTimeout(timer);
  }, [serial]);
  if (serial === expired) return null;
  return (
    <div role="status" className="pointer-events-none absolute inset-x-0 top-36 z-30 flex justify-center px-4">
      <p className={cn(panel, "px-4 py-2 text-sm")}>{t("scooter.noRoom")}</p>
    </div>
  );
}

/** "Electric scooter [E] Get on" beside it; the speed and the keys while riding. */
export function ScooterOverlay({ touch }: { touch: boolean }) {
  const t = useT();
  const nearby = useScooterStore((s) => s.nearby);
  const riding = useScooterStore((s) => s.phase === "riding");
  const speed = useScooterStore((s) => s.speedKmh);
  const panelOpen = useInteractionStore((s) => s.openId !== null);
  const besideMap = useMiniMapShown();
  const working = useJobsStore((s) => s.shift !== null);
  const place = cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", promptPlace(touch, besideMap, working));

  return (
    <>
      <div aria-live="polite" className={place}>
        {nearby && !panelOpen && (
          <div className={cn(panel, "pointer-events-auto flex items-center gap-3 py-2 pr-2 pl-4")}>
            <p className="font-display text-sm leading-tight font-semibold tracking-wide">{t("scooter.name")}</p>
            <button type="button" onClick={requestInteract} className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70 pointer-coarse:min-h-11">
              {!touch && <kbd className={kbd}>E</kbd>}
              {t("scooter.prompt")}
            </button>
          </div>
        )}
      </div>
      {riding && (
        <div className={place}>
          <div className={cn(panel, "flex items-center gap-4 px-4 py-2")}>
            <p role="img" aria-label={t("scooter.speed", { value: speed })} className="flex items-baseline gap-1 font-display text-xl leading-none font-semibold tabular-nums">
              <span className="min-w-[2ch] text-right">{speed}</span>
              <span className="text-xs font-normal text-muted">{t("scooter.unit")}</span>
            </p>
            {!touch && (
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                {KEYS.map(([key, label]) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <kbd className={kbd}>{key}</kbd>
                    {t(`scooter.keys.${label}`)}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
      <NoRoom />
    </>
  );
}
