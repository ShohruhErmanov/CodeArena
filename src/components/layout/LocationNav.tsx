import { LOCATION_ORDER } from "@/features/world/config/locations";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";
import { stopText } from "@/i18n/world";

interface LocationNavProps {
  variant: "bar" | "segmented";
  className?: string;
}

/**
 * Main navigation for Phase 1: the places that exist in the world today.
 * "bar" sits in the header on wide screens; "segmented" docks at the bottom on phones.
 */
export function LocationNav({ variant, className }: LocationNavProps) {
  const t = useT();
  const touring = useCameraStore((s) => s.mode === "tour");
  const setMode = useCameraStore((s) => s.setMode);
  // Highlight a stop only while touring; in explore mode these buttons start a tour.
  const active = useWorldStore((s) => (touring ? s.activeLocation : null));
  const goTo = useWorldStore((s) => s.goTo);

  return (
    <nav aria-label={t("world.locationsNav")} className={className}>
      <ul
        className={cn(
          "flex items-center",
          variant === "bar" ? "gap-1" : "w-full gap-1 rounded-lg border border-line bg-surface p-1 backdrop-blur-md",
        )}
      >
        {LOCATION_ORDER.map((id) => {
          const isActive = id === active;
          return (
            <li key={id} className={variant === "segmented" ? "flex-1" : undefined}>
              <button
                type="button"
                onClick={() => {
                  setMode("tour");
                  goTo(id);
                }}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative w-full rounded-md px-3 text-sm whitespace-nowrap transition-colors",
                  variant === "bar" ? "h-9" : "h-10",
                  isActive ? "bg-primary/15 text-foreground" : "text-muted hover:bg-white/5 hover:text-foreground",
                )}
              >
                {stopText(t, id, variant === "bar" ? "label" : "shortLabel")}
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
