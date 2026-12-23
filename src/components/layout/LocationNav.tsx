import { LOCATION_ORDER } from "@/features/world/config/locations";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";
import { stopText } from "@/i18n/world";

/** Tour stops: the camera flies to one of the central places. Shown in the city map, which `onGo` closes. */
export function LocationNav({ onGo }: { onGo?: () => void }) {
  const t = useT();
  const touring = useCameraStore((s) => s.mode === "tour");
  const setMode = useCameraStore((s) => s.setMode);
  // Highlight a stop only while touring; in explore mode these buttons start a tour.
  const active = useWorldStore((s) => (touring ? s.activeLocation : null));
  const goTo = useWorldStore((s) => s.goTo);

  return (
    <nav aria-label={t("world.locationsNav")}>
      <ul className="flex items-center gap-1.5">
        {LOCATION_ORDER.map((id) => {
          const isActive = id === active;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                onClick={() => {
                  setMode("tour");
                  goTo(id);
                  onGo?.();
                }}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative h-9 w-full rounded-md px-2 text-sm whitespace-nowrap transition-colors",
                  isActive ? "bg-primary/25 text-foreground" : "bg-white/5 text-foreground/90 hover:bg-white/10",
                )}
              >
                {stopText(t, id, "shortLabel")}
                {isActive && (
                  <span aria-hidden="true" className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-primary" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
