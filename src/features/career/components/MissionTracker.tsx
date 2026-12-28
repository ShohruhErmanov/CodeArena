import { BookOpen, Compass, FileText, List, MapPin } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { useJobsStore } from "@/features/economy/jobs";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useNavigationStore } from "@/features/navigation/store";
import { useT } from "@/i18n";
import type { Mission, StepCode } from "../api";
import { objectiveOf, pageOf } from "../objective";
import { currentMission, useCareerStore } from "../store";
import { watchPlayer } from "../watchPlayer";
import { showTheWay } from "../way";
import { missionTitle } from "../words";

/** The GPS starts by itself when a step leads somewhere else, unless it is already leading or a shift is running. */
function useGuide(step: StepCode): void {
  const before = useRef(step);
  useEffect(() => {
    const changed = before.current !== step;
    before.current = step;
    const target = objectiveOf(step);
    if (!changed || !target?.id) return;
    if (useNavigationStore.getState().waypoint || useJobsStore.getState().shift || useInteriorStore.getState().insideId === target.id) return;
    showTheWay(target);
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
  const insideId = useInteriorStore((s) => s.insideId);
  useGuide(step);
  useEffect(() => watchPlayer(), []);
  const target = objectiveOf(step);
  const page = pageOf(step);
  const reading = step === "read-path" || step === "quiz";
  return (
    <section aria-label={t("career.tracker.label")} className="glass pointer-events-auto w-64 max-w-full rounded-xl px-2.5 py-1.5 text-xs">
      <div className="flex items-center gap-2">
        <Compass aria-hidden="true" className="size-4 shrink-0 text-violet-200" />
        <p className="min-w-0 flex-1 truncate font-semibold">{missionTitle(t, mission.code)}</p>
        <span className="tabular-nums" title={t("career.tracker.step", { step: mission.step + 1, steps: mission.steps.length })}>{mission.step + 1}/{mission.steps.length}</span>
        {target && target.id !== insideId && <IconButton label={t("career.tracker.way")} onClick={() => showTheWay(target)}><MapPin aria-hidden="true" /></IconButton>}
        {page && <Link to={page} aria-label={t("career.tracker.page")} title={t("career.tracker.page")} className={ICON}><FileText aria-hidden="true" /></Link>}
        {reading && <IconButton label={t("career.tutorial.tabs.path")} onClick={() => open("path")}><BookOpen aria-hidden="true" /></IconButton>}
        <IconButton label={t("career.tracker.all")} onClick={() => open("missions")}><List aria-hidden="true" /></IconButton>
      </div>
      <p aria-live="polite" className="mt-0.5 text-foreground/85">{t(`career.steps.${step}`)}</p>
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
