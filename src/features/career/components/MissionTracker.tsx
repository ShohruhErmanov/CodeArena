import { Compass, List, Phone } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useJobsStore } from "@/features/economy/jobs";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useNavigationStore, type Waypoint } from "@/features/navigation/store";
import { useWorldStore } from "@/features/world/store/worldStore";
import { useT } from "@/i18n";
import type { Mission, StepCode } from "../api";
import { objectiveOf } from "../objective";
import { startAtHome } from "../startAtHome";
import { currentMission, missionNumber, useCareerStore } from "../store";
import { watchPlayer } from "../watchPlayer";
import { showTheWay } from "../way";
import { missionTitle } from "../words";
import { StepAction } from "./StepAction";

/** The GPS starts by itself when a step leads somewhere else, unless the player has chosen a place of their own or a shift is running. */
function useGuide(step: StepCode): void {
  const before = useRef(step);
  const ours = useRef<Waypoint | null>(null);
  useEffect(() => {
    const changed = before.current !== step;
    before.current = step;
    const target = objectiveOf(step);
    if (!changed || !target) return;
    const { waypoint } = useNavigationStore.getState();
    if ((waypoint && waypoint !== ours.current) || useJobsStore.getState().shift || useInteriorStore.getState().insideId) return;
    showTheWay(target);
    ours.current = useNavigationStore.getState().waypoint;
  }, [step]);
}

const ICON = "grid size-6 shrink-0 place-items-center rounded-md hover:bg-white/10 pointer-coarse:size-8 [&_svg]:size-3.5";

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} onMouseDown={(event) => event.preventDefault()} onKeyDown={(event) => event.code === "Space" && event.stopPropagation()} aria-label={label} title={label} className={ICON}>
      {children}
    </button>
  );
}

function Tracker({ mission, step }: { mission: Mission; step: StepCode }) {
  const t = useT();
  const open = useCareerStore((s) => s.open);
  const { number, count } = missionNumber(useCareerStore((s) => s.tutorial));
  const cityOpen = useWorldStore((s) => s.cityOpen);
  useGuide(step);
  useEffect(() => {
    if (cityOpen) startAtHome();
  }, [cityOpen]);
  useEffect(() => watchPlayer(), []);
  return (
    <section aria-label={t("career.tracker.label")} className="glass pointer-events-auto w-72 max-w-full rounded-xl px-3 py-2 text-xs">
      <div className="flex items-center gap-2">
        <Compass aria-hidden="true" className="size-4 shrink-0 text-violet-200" />
        <p className="min-w-0 flex-1 truncate font-semibold">{missionTitle(t, mission.code)}</p>
        <span className="tabular-nums" title={t("career.tracker.step", { step: mission.step + 1, steps: mission.steps.length })}>{mission.step + 1}/{mission.steps.length}</span>
        <IconButton label={t("career.tracker.brief")} onClick={() => open("briefing")}><Phone aria-hidden="true" /></IconButton>
        <IconButton label={t("career.tracker.all")} onClick={() => open("missions")}><List aria-hidden="true" /></IconButton>
      </div>
      <div aria-live="polite">
        <p className="mt-1 text-sm leading-snug font-semibold">{t(`career.steps.${step}`)}</p>
        <p className="mt-0.5 leading-snug text-foreground/80 [@media(max-height:32rem)]:hidden">{t(`career.hints.${step}`)}</p>
      </div>
      <div className="mt-1.5 flex items-center gap-2">
        <span onMouseDown={(event) => event.preventDefault()} onKeyDown={(event) => event.code === "Space" && event.stopPropagation()} className="contents"><StepAction step={step} size="sm" /></span>
        <span className="ml-auto text-muted tabular-nums">{t("career.tracker.mission", { number, count })}</span>
      </div>
    </section>
  );
}

/** What to do now, on the screen of the city. A running shift comes first. */
export default function MissionTracker() {
  const mission = useCareerStore((s) => currentMission(s.tutorial));
  const working = useJobsStore((s) => s.shift !== null);
  const step = mission?.steps[mission.step];
  return mission && step && !working ? <Tracker mission={mission} step={step} /> : null;
}
