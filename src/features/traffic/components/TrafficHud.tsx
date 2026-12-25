import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { VehicleLight } from "../signals/controller";
import { useLightAhead } from "../store";

const LENSES = [
  { id: "red", burning: "bg-red-500 shadow-[0_0_10px_2px_rgb(239_68_68/0.7)]", lights: ["RED", "RED_AND_YELLOW"] },
  { id: "yellow", burning: "bg-amber-400 shadow-[0_0_10px_2px_rgb(251_191_36/0.7)]", lights: ["RED_AND_YELLOW", "YELLOW", "YELLOW_FLASHING"] },
  { id: "green", burning: "bg-emerald-400 shadow-[0_0_10px_2px_rgb(52_211_153/0.7)]", lights: ["GREEN", "GREEN_FLASHING"] },
] as const satisfies readonly { id: string; burning: string; lights: readonly VehicleLight[] }[];
const FLASHING: readonly VehicleLight[] = ["GREEN_FLASHING", "YELLOW_FLASHING"];

/** The light the player's car drives up to, with its seconds, and why the car does not move on at red. */
export function TrafficHud({ touch }: { touch: boolean }) {
  const t = useT();
  const { light, seconds, holds } = useLightAhead();
  if (!light) return null;
  return (
    <section aria-label={t("traffic.ahead")} className={cn("pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4", touch ? "portrait:top-56 portrait:pr-20 landscape:top-30 landscape:md:top-20" : "top-20")}>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-surface/90 px-4 py-2 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md">
        <span aria-hidden="true" className="flex gap-1.5">
          {LENSES.map(({ id, burning, lights }) => (
            <span key={id} className={cn("size-3.5 rounded-full", (lights as readonly VehicleLight[]).includes(light) ? cn(burning, FLASHING.includes(light) && "motion-safe:animate-pulse") : "bg-foreground/12")} />
          ))}
        </span>
        <p className="text-sm">
          <span role="status">{holds ? t("traffic.held") : t(`traffic.light.${light}`)}</span>
          {seconds !== null && <span className="ml-2 text-muted tabular-nums">{t("traffic.seconds", { count: seconds })}</span>}
        </p>
      </div>
    </section>
  );
}
