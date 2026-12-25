import { CarFront, Footprints, MapPin, Route as RouteIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MapPlace } from "@/features/world/map/places";
import { useI18n, useT } from "@/i18n";
import { navigateTo } from "../destination";
import { distanceText, placeName } from "../names";
import { useNavigationStore } from "../store";
import { useStatusText } from "../useStatusText";

/** Makes the chosen place the destination. */
export function RouteButton({ place }: { place: MapPlace }) {
  const t = useT();
  return (
    <Button variant="outline" className="mt-2 h-auto min-h-9 w-full py-1.5 whitespace-normal" onClick={() => navigateTo(place)}>
      <RouteIcon /> {t("navigation.routeHere")}
    </Button>
  );
}

/** The destination, how far it is, and the way to end it. On the full map. */
export function RoutePanel() {
  const { t, number } = useI18n();
  const waypoint = useNavigationStore((s) => s.waypoint);
  const active = useNavigationStore((s) => s.status === "active");
  const remaining = useNavigationStore((s) => s.remaining);
  const transport = useNavigationStore((s) => s.transport);
  const gap = useNavigationStore((s) => s.route?.gap ?? 0);
  const clear = useNavigationStore((s) => s.clear);
  const status = useStatusText();
  if (!waypoint) return null;
  const Icon = transport === "car" ? CarFront : Footprints;
  return (
    <section aria-label={t("navigation.destination")} className="border-b border-white/10 border-l-2 border-l-[#ffc93c] bg-white/[0.04] px-4 py-3">
      <div className="flex items-start gap-3">
        <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#ffc93c]" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base leading-tight font-semibold">{placeName(t, waypoint.place)}</h3>
          <p role="status" className="mt-1 flex items-center gap-1.5 text-sm text-foreground/85">
            {active && <Icon role="img" aria-label={t(transport === "car" ? "navigation.byCar" : "navigation.onFoot")} className="size-4 shrink-0" />}
            {active ? distanceText(t, number, remaining) : status}
          </p>
          {active && gap > 12 && <p className="mt-1 text-xs text-muted">{t("navigation.nearest", { distance: distanceText(t, number, Math.round(gap / 5) * 5) })}</p>}
        </div>
        <Button variant="secondary" size="icon" onClick={clear} aria-label={t("navigation.clear")} title={t("navigation.clear")}>
          <X />
        </Button>
      </div>
    </section>
  );
}
