import { useEffect } from "react";
import { useDistrictStore } from "../store/districtStore";
import { useWorldStore } from "../store/worldStore";
import { usePerformance } from "./performanceStore";

const heap = () => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
const whole = (value: number) => Math.round(value).toLocaleString("en-US");

/** The numbers behind the picture, for developers (English like the other debug views). F9. */
export default function PerformancePanel() {
  const { on, sample, toggle } = usePerformance();
  const tier = useWorldStore((s) => s.resolvedTier);
  const setting = useWorldStore((s) => s.qualitySetting);
  const drop = useWorldStore((s) => s.auto.drop);
  const compiling = useWorldStore((s) => s.compiling);
  const ready = useWorldStore((s) => s.sceneReady);
  const district = useDistrictStore((s) => s.currentId);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "F9" || event.repeat) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  if (!on) return null;
  const used = heap();
  const rows: [string, string][] = sample
    ? [
        ["FPS now / 10 s", `${whole(sample.fps)} / ${whole(sample.averageFps)}`],
        ["Frame / longest", `${sample.frameTime.toFixed(1)} / ${sample.worstFrame.toFixed(0)} ms`],
        ["Draw calls", whole(sample.drawCalls)],
        ["Triangles", whole(sample.triangles)],
        ["Active meshes", whole(sample.meshes)],
        ["Programs", whole(sample.programs)],
        ["Geometries / textures", `${whole(sample.geometries)} / ${whole(sample.textures)}`],
        ["Drivable cars", whole(sample.parkedCars)],
        ["Traffic cars", `${whole(sample.trafficCars)} (${sample.trafficCost.toFixed(2)} ms)`],
        ["Traffic lights", whole(sample.trafficLights)],
        ["People", whole(sample.people)],
        ["Animation", sample.clip],
        ["JS heap", used ? `${whole(used / 1048576)} MB` : "not told by this browser"],
      ]
    : [["FPS", "measuring"]];
  rows.push(
    ["Graphics", `${tier}${setting === "auto" ? ` (auto${drop ? `, lowered ${drop}` : ""})` : " (chosen)"}`],
    ["District", district ?? "none"],
    ["Loading", !ready ? "scene" : compiling ? "shaders" : "done"],
  );
  return (
    <dl
      aria-label="Performance"
      className="pointer-events-none absolute top-4 left-4 z-30 grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 rounded-lg border border-line bg-background/90 px-3 py-2 font-mono text-xs tabular-nums"
    >
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{name}</dt>
          <dd className="text-right">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
