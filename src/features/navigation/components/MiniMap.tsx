import { Compass, Navigation2, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { playerSpot } from "@/features/character/playerSpot";
import { ownedSpots } from "@/features/garage/liveSpot";
import { useGarageStore } from "@/features/garage/store";
import { ownedId } from "@/features/vehicles/ownedId";
import { useVehicleStore } from "@/features/vehicles/store";
import { loadMap, useMapWindow } from "@/features/world/map/mapWindow";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { live } from "../live";
import { ACCENT_COLORS, POIS } from "../pois";
import { useNavigationStore } from "../store";
import { drawMiniMap, type MiniMapFrame, type MiniMapPoi } from "./drawMiniMap";
import { planImage, type PlanImage } from "./planImage";

/** Pixels per metre on foot; in a car it shows more the faster it goes. */
const WALK_SCALE = 1.35;
const CAR_SCALE = 1.05;
const FAST = { kmh: 90, scale: 0.62 } as const;
const ZOOMS = [1, 1.7, 0.6] as const;
/** Milliseconds between two pictures: half the screen's rate is enough for a small map. */
const INTERVAL = 30;

/** Lucide's drawings as pictures for the canvas. They are rendered hidden once, then read. */
function usePoiIcons() {
  const holder = useRef<HTMLDivElement>(null);
  const pictures = useRef<MiniMapPoi[]>(POIS.map((p) => ({ x: p.x, z: p.z, color: ACCENT_COLORS[p.accent], icon: null })));
  useEffect(() => {
    const drawings = [...(holder.current?.querySelectorAll("svg") ?? [])];
    drawings.forEach((svg, i) => {
      const image = new Image();
      image.onload = () => {
        const poi = pictures.current[i];
        if (poi) pictures.current[i] = { ...poi, icon: image };
      };
      image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    });
  }, []);
  const icons = (
    <div ref={holder} hidden>
      {POIS.map(({ id, Icon }) => <Icon key={id} color="#ffffff" size={22} strokeWidth={2.4} />)}
    </div>
  );
  return { pictures, icons };
}

const nearer = (from: number, to: number, share: number) => from + (to - from) * share;
function turnTo(from: number, to: number, share: number): number {
  const d = ((((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
  return from + d * share;
}

function MapButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      // The city keeps the focus, and Space is for jumping.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-lg border border-white/15 bg-background/75 text-foreground hover:border-white/45 [&_svg]:size-4"
    >
      {children}
    </button>
  );
}

/** The small map in the corner; a click on it opens the full one. React renders its frame only; the picture is drawn from live values. */
export function MiniMap() {
  const t = useT();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(0);
  const orientation = useNavigationStore((s) => s.orientation);
  const setPrefs = useNavigationStore((s) => s.setPrefs);
  const { pictures, icons } = usePoiIcons();
  const touch = useIsTouchDevice();
  const north = t("navigation.north");

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    let plan: PlanImage | null = null;
    let stopped = false;
    let request = 0;
    let last = -Infinity;
    let drawn = "";
    let shown: { yaw: number; scale: number } | null = null;
    const load = () => planImage(touch ? 1.6 : 2.5).then((image) => !stopped && (plan = image), () => undefined);
    // Painting the plan takes a moment: when the city has nothing better to do.
    const idle = typeof requestIdleCallback === "function" ? requestIdleCallback(() => void load(), { timeout: 3000 }) : setTimeout(() => void load(), 300);

    const frame = (now: number) => {
      request = requestAnimationFrame(frame);
      if (now - last < INTERVAL) return;
      const dt = Math.min(0.2, (now - last) / 1000);
      last = now;
      const at = playerSpot();
      if (!at) return;
      const { clientWidth: width, clientHeight: height } = element;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
      if (w === 0 || h === 0) return;
      const { phase, speedKmh, vehicleId } = useVehicleStore.getState();
      const wide = phase === "seated" ? nearer(CAR_SCALE, FAST.scale, Math.min(1, speedKmh / FAST.kmh)) : WALK_SCALE;
      const scale = wide * ZOOMS[zoom]! * (touch ? 0.75 : 1);
      shown = shown ? { yaw: turnTo(shown.yaw, at.yaw, 1 - Math.exp(-dt * 7)), scale: nearer(shown.scale, scale, 1 - Math.exp(-dt * 2.5)) } : { yaw: at.yaw, scale };
      const { route, waypoint } = useNavigationStore.getState();
      // All of the player's cars but the one they sit in, which is where the arrow is.
      const cars = ownedSpots(useGarageStore.getState().garage).filter((c) => ownedId(c.vehicle.model.code) !== vehicleId);
      // Standing still, nothing has to be drawn again.
      const state = [at.x.toFixed(2), at.z.toFixed(2), shown.yaw.toFixed(3), shown.scale.toFixed(3), w, h, plan !== null, route?.length, waypoint?.chosenAt, live.along.toFixed(1), ...cars.map((c) => `${c.x.toFixed(1)} ${c.z.toFixed(1)}`), pictures.current.filter((p) => p.icon).length].join();
      if (state === drawn) return;
      drawn = state;
      if (element.width !== w || element.height !== h) [element.width, element.height] = [w, h];
      const picture: MiniMapFrame = {
        width, height, ratio, x: at.x, z: at.z, yaw: shown.yaw, scale: shown.scale, headingUp: orientation === "heading", north,
        plan, route, passed: live.along, target: waypoint && { x: waypoint.x, z: waypoint.z, education: waypoint.place.kind === "education" }, pois: pictures.current, cars,
      };
      drawMiniMap(ctx, picture);
    };
    request = requestAnimationFrame(frame);
    return () => {
      stopped = true;
      cancelAnimationFrame(request);
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(idle as number);
      else clearTimeout(idle);
    };
  }, [zoom, orientation, north, touch, pictures]);

  const heading = orientation === "heading";
  return (
    <div className={cn("pointer-events-auto relative overflow-hidden rounded-xl border border-white/25 bg-background shadow-[0_16px_40px_-14px_rgb(2_6_18/0.95)]", touch ? "h-28 w-32" : "h-44 w-60")}>
      <canvas ref={canvas} role="img" aria-label={t("navigation.miniMap")} className="block size-full" />
      <button
        type="button"
        onClick={() => useMapWindow.getState().open()}
        onPointerEnter={() => void loadMap()}
        // The city keeps the focus, and Space is for jumping.
        onMouseDown={(event) => event.preventDefault()}
        onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
        aria-haspopup="dialog"
        aria-label={t("world.map.open")}
        title={t("world.map.open")}
        className="absolute inset-0 cursor-pointer rounded-xl transition-colors hover:bg-white/5 focus-visible:-outline-offset-2"
      />
      <div className={cn("absolute flex gap-1", touch ? "right-1 bottom-1" : "right-1.5 bottom-1.5")}>
        <MapButton label={t(heading ? "navigation.toNorth" : "navigation.toHeading")} onClick={() => setPrefs({ orientation: heading ? "north" : "heading" })}>
          {heading ? <Compass aria-hidden="true" /> : <Navigation2 aria-hidden="true" />}
        </MapButton>
        {/* No room for it on a phone, where the full map is one tap away. */}
        {!touch && (
          <MapButton label={t("navigation.zoom")} onClick={() => setZoom((z) => (z + 1) % ZOOMS.length)}>
            <ZoomIn aria-hidden="true" />
          </MapButton>
        )}
      </div>
      {icons}
    </div>
  );
}
