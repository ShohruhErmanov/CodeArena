import { memo, useMemo } from "react";
import { FrontendMapLayer } from "@/features/frontend-city/components/FrontendMap";
import { useT } from "@/i18n";
import { districtShort, placeText } from "@/i18n/world";
import { BACKEND_PAVING, BACKEND_PROPS, BACKEND_SCENERY, footprintOf } from "../config/backendDistrict";
import { BUILDINGS } from "../config/buildings";
import { DISTRICT_ORDER, DISTRICTS } from "../config/districts";
import { DISTRICT_COURTS, type Rect } from "../config/districtSettings";
import { accentColor } from "../config/mapStyle";
import { AVENUE, MARKET_SQUARE, POOLS, RING, STREET_ROADS, STREET_WALKS } from "../config/streets";
import { CITY_PROPS, cityBlocksFor } from "../config/worldLayout";

const ROAD = "#33405c";
const WALK = "#1a2338";

const TREES = [
  ...CITY_PROPS.filter((p) => p.piece === "Street_Tree" || p.piece === "Plaza_Tree"),
  ...BACKEND_PROPS.filter((p) => p.piece === "tree"),
];

function Area({ rect, ...paint }: { rect: Rect; fill: string; rx?: number }) {
  return <rect x={rect.minX} y={rect.minZ} width={rect.maxX - rect.minX} height={rect.maxZ - rect.minZ} {...paint} />;
}

/**
 * The city from above as SVG content, one unit per metre (x east, z south), drawn from the layout data of the 3D scene.
 * Shared by the 2D view and the full-screen map. `labels`: district names in the drawing itself.
 */
export const CityPlan = memo(function CityPlan({ labels = false, onLesson }: { labels?: boolean; onLesson: (lesson: number) => void }) {
  const t = useT();
  const blocks = useMemo(() => cityBlocksFor(64), []);
  return (
    <>
      {[0, 90].map((angle) => (
        <rect key={angle} x={-AVENUE.walk} y={-AVENUE.end} width={AVENUE.walk * 2} height={AVENUE.end * 2} fill={WALK} transform={`rotate(${angle})`} />
      ))}
      {[...DISTRICT_COURTS, ...BACKEND_PAVING, ...STREET_WALKS].map((r, index) => (
        <Area key={index} rect={r} rx={0.8} fill={WALK} />
      ))}
      {STREET_ROADS.map((r) => (
        <Area key={r.id} rect={r} fill={ROAD} />
      ))}
      {[0, 90].map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <rect x={-AVENUE.road} y={-AVENUE.end} width={AVENUE.road * 2} height={AVENUE.end * 2} fill={ROAD} />
          <line y1={-AVENUE.end} y2={AVENUE.end} stroke="var(--foreground)" strokeOpacity={0.3} strokeWidth={0.3} strokeDasharray="3 3" />
        </g>
      ))}
      <Area rect={MARKET_SQUARE} rx={0.8} fill={WALK} />
      {blocks.map((block, index) => (
        <rect
          key={index}
          x={block.x - block.width / 2}
          y={block.z - block.depth / 2}
          width={block.width}
          height={block.depth}
          rx={0.8}
          fill="#161f33"
          stroke={block.accent ? "var(--accent)" : "var(--primary)"}
          strokeOpacity={0.4}
          strokeWidth={0.4}
        />
      ))}
      {/* The Backend District's other towers are not registered buildings: drawn like city blocks, under the labels. */}
      {BACKEND_SCENERY.map((b) => {
        const [w, d] = footprintOf(b);
        return <rect key={`${b.x},${b.z}`} x={b.x - w / 2} y={b.z - d / 2} width={w} height={d} rx={0.8} fill="#161f33" stroke="var(--success)" strokeOpacity={0.4} strokeWidth={0.4} />;
      })}
      {DISTRICT_ORDER.map((id) => {
        const d = DISTRICTS[id];
        if (d.bounds.kind !== "rect") return null;
        return (
          <g key={id}>
            <rect
              x={d.bounds.minX}
              y={d.bounds.minZ}
              width={d.bounds.maxX - d.bounds.minX}
              height={d.bounds.maxZ - d.bounds.minZ}
              fill={d.status === "active" ? accentColor(d) : "none"}
              fillOpacity={0.05}
              stroke={accentColor(d)}
              strokeOpacity={0.55}
              strokeWidth={0.6}
              strokeDasharray={d.status === "placeholder" ? "3 3" : undefined}
            />
            {labels && (
              <text x={d.position[0]} y={d.bounds.minZ + 9} textAnchor="middle" fontSize={7} fill="var(--foreground)" opacity={0.85} stroke="#0b1020" strokeWidth={2} paintOrder="stroke">
                {districtShort(t, id)}
              </text>
            )}
          </g>
        );
      })}
      <FrontendMapLayer onSelect={onLesson} />
      <circle r={RING.walk} fill={WALK} />
      <circle r={RING.road} fill={ROAD} />
      <circle r={RING.deck} fill="#1b2438" stroke="var(--primary)" strokeOpacity={0.8} strokeWidth={0.6} />
      {POOLS.map((r) => (
        <Area key={r.minX} rect={r} fill="#2b7fb8" />
      ))}
      {TREES.map((p) => (
        <circle key={`${p.x},${p.z}`} cx={p.x} cy={p.z} r={1.2} fill="#2f7d5b" fillOpacity={0.75} />
      ))}
      {BUILDINGS.map((b) => {
        const paint = { fill: "#3a4a6e", stroke: accentColor(DISTRICTS[b.districtId]), strokeWidth: 0.8 };
        return b.round ? (
          <circle key={b.id} cx={b.center[0]} cy={b.center[1]} r={b.size[0] / 2} {...paint}>
            <title>{placeText(t, b.id, "name", b.name)}</title>
          </circle>
        ) : (
          <rect key={b.id} x={b.center[0] - b.size[0] / 2} y={b.center[1] - b.size[1] / 2} width={b.size[0]} height={b.size[1]} rx={1} {...paint}>
            <title>{placeText(t, b.id, "name", b.name)}</title>
          </rect>
        );
      })}
    </>
  );
});
