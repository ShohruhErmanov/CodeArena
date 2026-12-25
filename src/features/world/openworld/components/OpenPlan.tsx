import { memo } from "react";
import { footprintOf } from "../../config/backendDistrict";
import { openLayout, shoreLines } from "../layout";
import { COURTS, HILLS, PERIMETER, ROAD_SIZE, ROADS, ROUNDABOUTS, SQUARES, roundedLoop, type Point, type RoadClass } from "../plan";
import { sizeOf } from "../decor";
import { areaRects } from "../areas";
import { LOTS, lotPoint } from "../dealerships/lots";
import { dealershipSites } from "../dealerships/site";

const line = (points: readonly Point[], closed = false) => `M${points.map(([x, z]) => `${x.toFixed(1)} ${z.toFixed(1)}`).join("L")}${closed ? "Z" : ""}`;
const roads = (kinds: readonly RoadClass[], bridges = false) => ROADS.filter((r) => kinds.includes(r.kind) && Boolean(r.arch) === bridges).map((r) => line(r.points, r.closed)).join("");
/** Dots as one path: a line of no length with round ends. */
const dots = (spots: readonly { x: number; z: number }[]) => spots.map((p) => `M${p.x.toFixed(1)} ${p.z.toFixed(1)}h0`).join("");
const boxes = (list: readonly { x: number; z: number; w: number; d: number }[]) => list.map(({ x, z, w, d }) => `M${(x - w / 2).toFixed(1)} ${(z - d / 2).toFixed(1)}h${w.toFixed(1)}v${d.toFixed(1)}h${(-w).toFixed(1)}Z`).join("");

function drawPaths() {
  const { blocks, towers, props, plants, forest, seasonal } = openLayout();
  const [west, east, ...lakes] = shoreLines();
  return {
    land: line(roundedLoop(PERIMETER), true),
    river: line([...west!.points, ...[...east!.points].reverse()], true),
    lakes: lakes.map((l) => line(l.points, true)).join(""),
    main: roads(["main"]),
    street: roads(["street"]),
    path: roads(["path"]),
    bridges: roads(["path"], true),
    buildings: boxes([...blocks.map((b) => ({ x: b.x, z: b.z, w: b.width, d: b.depth })), ...towers.map((t) => ({ x: t.x, z: t.z, w: footprintOf(t)[0], d: footprintOf(t)[1] })), ...dealershipSites().map(({ building: b }) => ({ x: b.x, z: b.z, w: b.width, d: b.depth }))]),
    lots: LOTS.map((l) => line([[-l.hx, -l.hz], [l.hx, -l.hz], [l.hx, l.hz], [-l.hx, l.hz]].map(([u, v]) => lotPoint(l, u!, v!)), true)).join(""),
    trees: dots([...props.filter((p) => p.piece === "Street_Tree"), ...plants.filter((t) => t.piece !== "tree-pine"), ...seasonal.trees]),
    forest: dots([...forest, ...plants.filter((t) => t.piece === "tree-pine")]),
  };
}
let cached: ReturnType<typeof drawPaths> | null = null;

const GREEN = ["central-park", "mirror-lake"] as const;

/** The land around the old city from above, in the same units and from the same layout as the 3D world. Drawn under CityPlan. */
export const OpenPlan = memo(function OpenPlan() {
  const p = (cached ??= drawPaths());
  const round = { fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <g data-plan="open-world">
      <path d={p.land} fill="#121d2c" stroke="#24344a" strokeWidth={26} strokeLinejoin="round" />
      <path d={p.forest} {...round} stroke="#24513f" strokeWidth={5} />
      {GREEN.flatMap((id) => areaRects(id)).map((r) => (
        <rect key={r.minX} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} rx={8} fill="#17382f" />
      ))}
      {HILLS.map((h) => <circle key={h.x} cx={h.x} cy={h.z} r={h.radius * 0.6} fill="#1f4a3b" />)}
      <path d={p.river} fill="#1f5f8c" />
      <path d={p.lakes} fill="#2b7fb8" />
      <path d={p.path} {...round} stroke="#6b6657" strokeWidth={ROAD_SIZE.path.walk * 2} />
      <path d={p.street} {...round} strokeLinecap="butt" stroke="#1a2338" strokeWidth={ROAD_SIZE.street.walk * 2} />
      <path d={p.main} {...round} strokeLinecap="butt" stroke="#1a2338" strokeWidth={ROAD_SIZE.main.walk * 2} />
      {ROUNDABOUTS.map((r) => <circle key={r.id} cx={r.x} cy={r.z} r={r.walk} fill="#1a2338" />)}
      <path d={p.street} {...round} strokeLinecap="butt" stroke="#33405c" strokeWidth={ROAD_SIZE.street.road * 2} />
      <path d={p.main} {...round} strokeLinecap="butt" stroke="#3d4c6d" strokeWidth={ROAD_SIZE.main.road * 2} />
      {ROUNDABOUTS.map((r) => (
        <g key={r.id}>
          <circle cx={r.x} cy={r.z} r={r.road} fill="#3d4c6d" />
          <circle cx={r.x} cy={r.z} r={r.island} fill="#1f4a3b" />
        </g>
      ))}
      <path d={p.bridges} {...round} strokeLinecap="butt" stroke="#c39a6b" strokeWidth={ROAD_SIZE.path.walk * 2} />
      {SQUARES.map((s) => (
        <g key={s.id}>
          <circle cx={s.x} cy={s.z} r={s.radius} fill="#6b6657" />
          <circle cx={s.x} cy={s.z} r={3} fill={s.use === "fountain" ? "#2b7fb8" : "#d98a3d"} />
        </g>
      ))}
      {COURTS.map((c) => {
        const [w, , d] = sizeOf(c.piece);
        return <rect key={c.piece} x={c.x - w / 2} y={c.z - d / 2} width={w} height={d} fill="#2f6f9f" stroke="#9db7d8" strokeOpacity={0.7} strokeWidth={0.8} />;
      })}
      <path d={p.lots} fill="#33405c" />
      <path d={p.trees} {...round} stroke="#2f7d5b" strokeOpacity={0.8} strokeWidth={2.6} />
      <path d={p.buildings} fill="#1b2740" stroke="#5a6f9c" strokeOpacity={0.6} strokeWidth={0.5} />
    </g>
  );
});
