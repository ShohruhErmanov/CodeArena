import { CarFront, GraduationCap, LocateFixed, MapPin, Minus, Navigation2, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/button";
import type { PlayerSpot } from "@/features/character/playerSpot";
import { AREA_LOCATIONS, LOCATIONS } from "@/features/locations/registry/locations";
import { placeName } from "@/features/navigation/names";
import { EDUCATION_COLOR, ROUTE_COLOR, type Waypoint } from "@/features/navigation/store";
import type { Route } from "@/features/navigation/route/route";
import { pointAt } from "@/features/navigation/graph/graph";
import { useT } from "@/i18n";
import { areaName, districtShort, placeText } from "@/i18n/world";
import { capturePointer } from "@/lib/pointer";
import { cn } from "@/lib/utils";
import { CityPlan } from "../components/CityPlan";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { accentColor } from "../config/mapStyle";
import { arrowDegrees, cityScale, clampView, panBy, placeLabels, project, zoomAt, type MapSize, type MapView } from "./mapView";
import { AREA_ORDER, areaLabelAt } from "../openworld/areas";
import { OpenPlan } from "../openworld/components/OpenPlan";
import { AREA_ICONS, PLACE_ICONS, type MapPlace } from "./places";

const DRAG_START = 4;
const FLY_MS = 260;
const PLACES = [...LOCATIONS, ...AREA_LOCATIONS];

interface MapCanvasProps {
  selected: MapPlace | null;
  onSelect: (place: MapPlace) => void;
  onLesson: (lesson: number) => void;
  player: PlayerSpot | null;
  /** The player's own cars in the city; nobody else sees them. */
  cars: readonly MapCar[];
  /** A click on the plan itself, beside every marker. */
  onPoint: (x: number, z: number) => void;
  waypoint: Waypoint | null;
  route: Route | null;
  /** Metres of the route already behind the player. */
  passed: number;
}
export interface MapCar extends PlayerSpot {
  id: string;
  name: string;
}

const line = (points: readonly (readonly [number, number])[]) => points.map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`).join(" ");

/** The way to the destination in the plan's own units; what is behind the player is dimmed. */
function RouteLine({ route, passed }: { route: Route; passed: number }) {
  const here = pointAt(route.points, route.along, passed);
  const split = route.along.findIndex((s) => s > passed);
  const cut = split < 0 ? route.points.length : split;
  const style = { fill: "none", strokeLinejoin: "round", strokeLinecap: "round", vectorEffect: "non-scaling-stroke" } as const;
  const rest = line([here, ...route.points.slice(cut)]);
  return (
    <g data-plan="route">
      <polyline points={line([...route.points.slice(0, cut), here])} {...style} stroke="#8a93a8" strokeOpacity={0.6} strokeWidth={4} />
      <polyline points={rest} {...style} stroke="#0b1020" strokeWidth={8} />
      <polyline points={rest} {...style} stroke={ROUTE_COLOR} strokeWidth={5} />
    </g>
  );
}

/** The city plan with pan, zoom, markers and the player's arrow. */
export function MapCanvas({ selected, onSelect, onLesson, player, cars, onPoint, waypoint, route, passed }: MapCanvasProps) {
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<MapSize>({ width: 0, height: 0 });
  const [view, setView] = useState<MapView>({ x: 0, z: 0, scale: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragging = useRef(false);
  const flight = useRef(0);
  // Opens on the part of the world the player is in.
  const [start] = useState(() => ({ x: player?.x ?? 0, z: player?.z ?? 0 }));

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const next = { width: element.clientWidth, height: element.clientHeight };
      setSize(next);
      // In the old city it opens on all of that city.
      const inCity = Math.max(Math.abs(start.x), Math.abs(start.z)) < 150;
      setView((v) => clampView(v.scale > 0 ? v : { ...(inCity ? { x: 0, z: 0 } : start), scale: cityScale(next) }, next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [start]);

  const change = useCallback((next: (v: MapView) => MapView) => {
    cancelAnimationFrame(flight.current);
    setView(next);
  }, []);

  const flyTo = useCallback(
    (x: number, z: number, zoom = 2) => {
      cancelAnimationFrame(flight.current);
      const start = performance.now();
      const duration = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : FLY_MS;
      let from: MapView | null = null;
      const step = () => {
        const k = duration === 0 ? 1 : Math.min(1, (performance.now() - start) / duration);
        const ease = 1 - (1 - k) ** 3;
        setView((v) => {
          from ??= v;
          const scale = Math.max(from.scale, cityScale(size) * zoom);
          return clampView({ x: from.x + (x - from.x) * ease, z: from.z + (z - from.z) * ease, scale: from.scale + (scale - from.scale) * ease }, size);
        });
        if (k < 1) flight.current = requestAnimationFrame(step);
      };
      step();
    },
    [size],
  );
  useEffect(() => () => cancelAnimationFrame(flight.current), []);

  // Chosen on the map or in the list: bring it to the middle.
  useEffect(() => {
    if (selected && size.width > 0) flyTo(selected.x, selected.z, selected.kind === "area" ? 0.8 : 2);
  }, [selected, size.width, flyTo]);

  // Not React's onWheel: that listener is passive and could not stop the browser's own pinch zoom.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      change((v) => zoomAt(v, size, Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0015)), event.clientX - rect.left, event.clientY - rect.top));
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [change, size]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if (pointers.current.size === 0) dragging.current = false;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };
    // Captured only once it is a drag, so a plain click still reaches the marker or lesson under it.
    if (!dragging.current && Math.hypot(now.x - last.x, now.y - last.y) < DRAG_START) return;
    dragging.current = true;
    capturePointer(event.currentTarget, event.pointerId);
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId, now);
    if (!other) return change((v) => panBy(v, size, now.x - last.x, now.y - last.y));
    const rect = event.currentTarget.getBoundingClientRect();
    const spread = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(last.x - other.x, last.y - other.y));
    change((v) => zoomAt(v, size, spread, (now.x + other.x) / 2 - rect.left, (now.y + other.y) / 2 - rect.top));
  };
  const onPointerEnd = (event: ReactPointerEvent) => void pointers.current.delete(event.pointerId);

  const onClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    // The click that ends a drag, and clicks on markers, buttons and lessons, are not for the plan.
    if (dragging.current || (event.target as Element).closest("button, [role='button'], [data-lesson]")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    onPoint(view.x + (event.clientX - rect.left - size.width / 2) / view.scale, view.z + (event.clientY - rect.top - size.height / 2) / view.scale);
  };

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    const pan = { ArrowLeft: [70, 0], ArrowRight: [-70, 0], ArrowUp: [0, 70], ArrowDown: [0, -70] }[event.key];
    if (pan) change((v) => panBy(v, size, pan[0]!, pan[1]!));
    else if (event.key === "+" || event.key === "=") change((v) => zoomAt(v, size, 1.4));
    else if (event.key === "-") change((v) => zoomAt(v, size, 1 / 1.4));
    else return;
    event.preventDefault();
  };

  const at = (x: number, z: number) => {
    const { left, top } = project(view, size, x, z);
    return { transform: `translate(${left}px, ${top}px)` };
  };
  const isCar = (id: string) => selected?.kind === "vehicle" && selected.id === id;
  // Seen from far, the old city is small: its places shrink and its district names make room.
  const distant = view.scale < cityScale(size) * 0.62;
  const [w, h] = [size.width / (view.scale || 1), size.height / (view.scale || 1)];
  const labels = placeLabels(
    PLACES.map((l) => ({ id: l.id, text: placeText(t, l.id, "name", l.name), ...project(view, size, l.point[0], l.point[1]) })).sort(
      (a, b) => Number(b.id === selected?.id) - Number(a.id === selected?.id),
    ),
    [
      ...DISTRICT_ORDER.map((id) => DISTRICTS[id]).flatMap((d) => (d.bounds.kind === "rect" ? [{ x: d.position[0], z: d.bounds.minZ }] : [])),
      ...(player ? [player] : []),
    ].map((p) => project(view, size, p.x, p.z)),
  );
  const glass = "border-white/15 bg-background/70 hover:border-white/35 hover:bg-background";

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-label={t("world.map.label")}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="relative min-h-0 min-w-0 flex-1 cursor-grab touch-none overflow-hidden bg-[radial-gradient(circle_at_center,#101a30,var(--background)_75%)] select-none focus-visible:-outline-offset-2 active:cursor-grabbing"
    >
      {size.width > 0 && (
        <>
          <svg viewBox={`${view.x - w / 2} ${view.z - h / 2} ${w} ${h}`} aria-hidden="true"
            // Outlines keep their width on the screen while the plan grows.
            className="absolute inset-0 size-full [&_:is(rect,circle)[stroke]]:[stroke-width:1.5px] [&_:is(rect,circle)[stroke]]:[vector-effect:non-scaling-stroke]"
          >
            <defs>
              <pattern id="world-map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M20 0H0V20" fill="none" stroke="#1a2745" strokeWidth="0.3" />
              </pattern>
            </defs>
            <rect x={-600} y={-600} width={1200} height={1200} fill="url(#world-map-grid)" />
            <OpenPlan />
            <CityPlan onLesson={onLesson} />
            {route && <RouteLine route={route} passed={passed} />}
          </svg>

          {AREA_ORDER.map((id) => {
            const [x, z] = areaLabelAt(id);
            const active = selected?.kind === "area" && selected.id === id;
            const Icon = AREA_ICONS[id];
            return (
              <button key={id} type="button" onClick={() => onSelect({ kind: "area", id, x, z })} aria-pressed={active} className="absolute top-0 left-0 cursor-pointer" style={at(x, z)}>
                <span
                  className={cn(
                    "block max-w-28 -translate-1/2 rounded bg-background/60 px-1.5 py-0.5 text-center font-display text-[11px] leading-tight font-semibold tracking-wide hover:text-foreground sm:max-w-none sm:text-sm sm:whitespace-nowrap",
                    active ? "text-foreground ring-1 ring-white/40" : "text-foreground/85",
                  )}
                >
                  <Icon aria-hidden="true" className="mr-1 inline size-3.5 align-[-0.15em] text-success" />
                  {areaName(t, id)}
                </span>
              </button>
            );
          })}

          {!distant && DISTRICT_ORDER.map((id) => {
            const { bounds, position } = DISTRICTS[id];
            if (bounds.kind !== "rect") return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelect({ kind: "district", id, x: position[0], z: position[1] })}
                aria-pressed={selected?.kind === "district" && selected.id === id}
                className="absolute top-0 left-0 cursor-pointer"
                style={at(position[0], bounds.minZ)}
              >
                <span
                  className={cn(
                    "block -translate-x-1/2 px-1 pt-1 font-display text-[11px] font-semibold tracking-wide whitespace-nowrap [text-shadow:0_0_4px_#070b16,0_1px_3px_#070b16] hover:text-foreground sm:text-sm",
                    selected?.kind === "district" && selected.id === id ? "text-foreground" : "text-foreground/80",
                  )}
                >
                  {districtShort(t, id)}
                </span>
              </button>
            );
          })}

          {PLACES.map((location) => {
            const Icon = PLACE_ICONS[location.panel];
            const [x, z] = location.point;
            const active = selected?.kind === "location" && selected.id === location.id;
            const name = placeText(t, location.id, "name", location.name);
            return (
              <button
                key={location.id}
                type="button"
                onClick={() => onSelect({ kind: "location", id: location.id, x, z })}
                aria-label={name}
                aria-pressed={active}
                className={cn("group absolute top-0 left-0 cursor-pointer hover:z-10 focus-visible:z-10", active && "z-10")}
                style={at(x, z)}
              >
                <span className={cn("flex -translate-x-1/2 -translate-y-1/2 flex-col items-center", distant && !active && "scale-50")}>
                  <span
                    className={cn(
                      "grid size-7 rotate-45 place-items-center rounded-md border-2 bg-background shadow-[0_4px_14px_rgb(2_6_18/0.9)] transition-transform group-hover:scale-115",
                      active && "scale-125 bg-surface-raised ring-4 ring-white/20",
                    )}
                    style={{ borderColor: location.areaId ? "var(--success)" : accentColor(DISTRICTS[location.districtId]) }}
                  >
                    <Icon aria-hidden="true" className="size-3.5 -rotate-45" />
                  </span>
                  <span
                    className={cn(
                      "absolute rounded bg-background/85 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
                      labels.get(location.id) === "above" ? "bottom-full mb-2" : "top-full mt-2",
                      active || (!distant && labels.has(location.id)) ? "block" : "hidden group-hover:block group-focus-visible:block",
                    )}
                  >
                    {name}
                  </span>
                </span>
              </button>
            );
          })}

          {cars.map((car) => (
            <button
              key={car.id}
              type="button"
              onClick={() => onSelect({ kind: "vehicle", id: car.id, x: car.x, z: car.z })}
              aria-label={t("garage.map.mine", { name: car.name })}
              aria-pressed={isCar(car.id)}
              className={cn("group absolute top-0 left-0 cursor-pointer hover:z-[17]", isCar(car.id) ? "z-[16]" : "z-[15]")}
              style={at(car.x, car.z)}
            >
              <span className={cn("absolute grid size-8 -translate-1/2 place-items-center rounded-full border-2 border-background bg-accent text-background shadow-[0_4px_14px_rgb(2_6_18/0.9)] transition-transform group-hover:scale-115", isCar(car.id) ? "ring-4 ring-white/20" : distant && "scale-75")}>
                <CarFront aria-hidden="true" className="size-4.5" />
              </span>
              <span className={cn("absolute top-5 -translate-x-1/2 rounded bg-background/90 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap", isCar(car.id) ? "block" : "hidden group-hover:block group-focus-visible:block")}>{car.name}</span>
            </button>
          ))}

          {waypoint?.place.kind === "education" && (
            <div role="img" aria-label={`${t("navigation.destination")}: ${placeName(t, waypoint.place)}`} className="pointer-events-none absolute top-0 left-0 z-20" style={at(waypoint.x, waypoint.z)}>
              <span className="absolute size-14 -translate-1/2 rounded-full opacity-35 motion-safe:animate-ping" style={{ background: EDUCATION_COLOR }} />
              <span className="absolute grid size-10 -translate-1/2 place-items-center rounded-full border-2 border-white text-[#0b1020] shadow-[0_4px_14px_#070b16]" style={{ background: EDUCATION_COLOR }}>
                <GraduationCap aria-hidden="true" className="size-6" strokeWidth={2.2} />
              </span>
              <span className="absolute top-6 -translate-x-1/2 rounded-md border border-white/25 bg-background/90 px-2 py-0.5 text-xs font-semibold whitespace-nowrap">{placeName(t, waypoint.place)}</span>
            </div>
          )}
          {waypoint && waypoint.place.kind !== "education" && (
            <div role="img" aria-label={t("navigation.destination")} className="pointer-events-none absolute top-0 left-0 z-20" style={at(waypoint.x, waypoint.z)}>
              <MapPin aria-hidden="true" className="absolute size-9 -translate-x-1/2 -translate-y-[92%] stroke-[#0b1020] stroke-[1.5] drop-shadow-[0_3px_5px_#070b16]" style={{ fill: ROUTE_COLOR }} />
            </div>
          )}

          {player && (
            <div role="img" aria-label={t("world.map.you")} className="pointer-events-none absolute top-0 left-0 z-20" style={at(player.x, player.z)}>
              <span className="absolute size-10 -translate-1/2 rounded-full bg-primary/30 motion-safe:animate-ping" />
              <Navigation2
                aria-hidden="true"
                className="absolute size-6 -translate-1/2 fill-primary text-white drop-shadow-[0_2px_4px_#070b16]"
                style={{ rotate: `${arrowDegrees(player.yaw)}deg` }}
              />
            </div>
          )}
        </>
      )}

      <div className="absolute right-3 bottom-3 z-30 flex flex-col gap-1.5" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
        {player && (
          <Button variant="secondary" size="icon" className={glass} onClick={() => flyTo(player.x, player.z)} aria-label={t("world.map.findMe")} title={t("world.map.findMe")}>
            <LocateFixed />
          </Button>
        )}
        <Button variant="secondary" size="icon" className={glass} onClick={() => change((v) => zoomAt(v, size, 1.5))} aria-label={t("world.map.zoomIn")}>
          <Plus />
        </Button>
        <Button variant="secondary" size="icon" className={glass} onClick={() => change((v) => zoomAt(v, size, 1 / 1.5))} aria-label={t("world.map.zoomOut")}>
          <Minus />
        </Button>
      </div>
    </div>
  );
}
