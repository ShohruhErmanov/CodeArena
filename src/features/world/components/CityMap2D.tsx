import { useMemo, useState } from "react";
import { FrontendMapLayer, FrontendMapSection } from "@/features/frontend-city/components/FrontendMap";
import { LOCATION_ORDER, type LocationId } from "../config/locations";
import { useWorldStore, type RendererStatus } from "../store/worldStore";
import { BACKEND_BUILDINGS, footprintOf } from "../config/backendDistrict";
import { DISTRICT_COURTS } from "../config/districtSettings";
import { STREET_ROADS } from "../config/streets";
import { cityBlocksFor } from "../config/worldLayout";
import { BUILDINGS } from "../config/buildings";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { useT, type TFunction } from "@/i18n";
import { districtShort, placeText, stopText } from "@/i18n/world";

const VIEW = 146; // half-extent in metres shown by the map (the FRONTEND city reaches z = -142)
const MARKERS: Record<LocationId, { x: number; z: number }> = {
  overview: { x: 0, z: 62 },
  tower: { x: 0, z: 0 },
  plaza: { x: -17, z: 17 },
};

function reasonText(t: TFunction, status: RendererStatus, error: string | null): string | null {
  if (status === "unsupported") return t("world.map.unsupported");
  if (status === "error") return t("world.map.error", { error: error ?? t("world.map.unknownError") });
  return null;
}

/**
 * Non-3D experience: a top-down map built from the same layout data as the 3D
 * scene, with the same locations and info panel. Used when WebGL 2 is missing,
 * when the renderer fails, or when the user prefers it.
 */
export function CityMap2D() {
  const t = useT();
  const blocks = useMemo(() => cityBlocksFor(64), []);
  const active = useWorldStore((s) => s.activeLocation);
  const status = useWorldStore((s) => s.rendererStatus);
  const error = useWorldStore((s) => s.rendererError);
  const reason = reasonText(t, status, error);
  const [lesson, setLesson] = useState<number | null>(null);

  return (
    <div className="absolute inset-0 overflow-auto bg-background">
      <div className="mx-auto flex min-h-full max-w-5xl flex-col gap-4 px-4 pt-4 pb-40 md:pr-[23rem] md:pb-8">
        {reason ? (
          <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-sm">
            {reason}
          </p>
        ) : (
          <p className="text-sm text-muted">{t("world.map.intro")}</p>
        )}

        <svg
          viewBox={`${-VIEW} ${-VIEW} ${VIEW * 2} ${VIEW * 2}`}
          role="img"
          aria-label={t("world.map.label")}
          className="aspect-square w-full max-w-[640px] self-center rounded-xl border border-line bg-[radial-gradient(circle_at_center,#101a30,var(--background)_70%)]"
        >
          <defs>
            <pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="#1a2745" strokeWidth="0.4" />
            </pattern>
          </defs>
          <rect x={-VIEW} y={-VIEW} width={VIEW * 2} height={VIEW * 2} fill="url(#map-grid)" />
          {[0, 90].map((angle) => (
            <rect key={angle} x={-4} y={-VIEW} width={8} height={VIEW * 2} fill="#11151d" transform={`rotate(${angle})`} />
          ))}
          {DISTRICT_COURTS.map((r) => (
            <rect key={`${r.minX},${r.minZ}`} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} rx={0.8} fill="#1b2130" />
          ))}
          {STREET_ROADS.map((r) => (
            <rect key={r.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} fill="#11151d" />
          ))}
          {blocks.map((block, index) => (
            <rect
              key={index}
              x={block.x - block.width / 2}
              y={block.z - block.depth / 2}
              width={block.width}
              height={block.depth}
              rx={0.8}
              fill="#161c29"
              stroke={block.accent ? "var(--accent)" : "var(--primary)"}
              strokeOpacity={0.45}
              strokeWidth={0.5}
            />
          ))}
          {/* The Backend District's towers are not registered buildings: drawn like city blocks, under the labels. */}
          {BACKEND_BUILDINGS.slice(1).map((b) => {
            const [w, d] = footprintOf(b);
            return <rect key={`${b.x},${b.z}`} x={b.x - w / 2} y={b.z - d / 2} width={w} height={d} rx={0.8} fill="#161c29" stroke="var(--success)" strokeOpacity={0.45} strokeWidth={0.5} />;
          })}
          {DISTRICT_ORDER.map((id) => {
            const d = DISTRICTS[id];
            if (d.bounds.kind !== "rect") return null;
            const color = d.accent === "violet" ? "var(--accent)" : d.accent === "green" ? "var(--success)" : "var(--primary)";
            return (
              <g key={id}>
                <rect
                  x={d.bounds.minX}
                  y={d.bounds.minZ}
                  width={d.bounds.maxX - d.bounds.minX}
                  height={d.bounds.maxZ - d.bounds.minZ}
                  fill={d.status === "active" ? "rgb(61 139 255 / 0.06)" : "none"}
                  stroke={color}
                  strokeOpacity={0.55}
                  strokeWidth={0.6}
                  strokeDasharray={d.status === "placeholder" ? "3 3" : undefined}
                />
                <text x={d.position[0]} y={d.bounds.minZ + 9} textAnchor="middle" fontSize={7} fill="var(--foreground)" opacity={0.85} stroke="#0b1020" strokeWidth={2} paintOrder="stroke">
                  {districtShort(t, id)}
                </text>
              </g>
            );
          })}
          <FrontendMapLayer onSelect={setLesson} />
          <circle r={24} fill="#1b2130" stroke="var(--primary)" strokeOpacity={0.8} strokeWidth={0.6} />
          {BUILDINGS.map((b) =>
            b.round ? (
              <circle key={b.id} cx={b.center[0]} cy={b.center[1]} r={b.size[0] / 2} fill="#2a3140" stroke="var(--primary)" strokeWidth={0.8}>
                <title>{b.name}</title>
              </circle>
            ) : (
              <rect
                key={b.id}
                x={b.center[0] - b.size[0] / 2}
                y={b.center[1] - b.size[1] / 2}
                width={b.size[0]}
                height={b.size[1]}
                rx={1}
                fill="#2a3140"
                stroke="var(--primary)"
                strokeWidth={0.8}
              >
                <title>{placeText(t, b.id, "name", b.name)}</title>
              </rect>
            ),
          )}
          {LOCATION_ORDER.map((id) => {
            const marker = MARKERS[id];
            const isActive = id === active;
            return (
              <g key={id} transform={`translate(${marker.x} ${marker.z})`}>
                <circle r={isActive ? 4 : 2.6} fill={isActive ? "var(--primary)" : "var(--accent)"} />
                <text y={-6.5} textAnchor="middle" fontSize={7} fill="var(--foreground)" className="font-sans">
                  {stopText(t, id, "shortLabel")}
                </text>
              </g>
            );
          })}
        </svg>

        <FrontendMapSection openLesson={lesson} onOpenLesson={setLesson} />

      </div>
    </div>
  );
}
