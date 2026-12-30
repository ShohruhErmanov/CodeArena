import { Check, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Coins } from "@/features/economy/components/Coins";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { currentMission, missionNumber, useCareerStore } from "../store";
import { missionTitle } from "../words";
import { StepAction, useStepAction } from "./StepAction";
import type { Mission } from "../api";

function Call({ mission: { code, steps, step, reward, completedAt } }: { mission: Mission }) {
  const t = useT();
  const close = useCareerStore((s) => s.close);
  const { number, count } = missionNumber(useCareerStore((s) => s.tutorial));
  const now = steps[step]!;
  const helped = useStepAction(now) !== null;
  return (
    <>
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-primary/25 text-violet-200"><Phone className="size-4" /></span>
        <div className="min-w-0">
          <p className="text-xs text-muted">{t("career.tracker.mission", { number, count })}</p>
          <h3 className="font-display text-lg leading-tight font-semibold tracking-wide">{missionTitle(t, code)}</h3>
        </div>
        {reward > 0 && completedAt === null && <p className="ml-auto shrink-0 text-right text-xs text-muted">{t("career.tutorial.reward")}<br /><Coins value={reward} className="text-sm font-semibold text-foreground" /></p>}
      </div>
      <div className="mt-3 grid gap-2 rounded-xl rounded-tl-sm border border-line bg-surface-raised px-4 py-3 text-sm leading-relaxed">
        <p>{t(`career.brief.${code}.why`)}</p>
        <p>{t(`career.brief.${code}.how`)}</p>
      </div>
      <h4 className="mt-3 text-sm font-semibold">{t("career.brief.steps")}</h4>
      <ol className="mt-1 grid gap-1 text-sm">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-start gap-2", i < step && "text-muted")}>
            {i < step ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> : <span aria-hidden="true" className="w-4 shrink-0 text-center text-muted tabular-nums">{i + 1}</span>}
            <span>{t(`career.steps.${s}`)}</span>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        <StepAction step={now} onDone={close} />
        <Button variant={helped ? "ghost" : "default"} onClick={close}>{t("career.brief.go")}</Button>
      </div>
    </>
  );
}

/** The guide on the phone: what the mission is about, why it matters and how it is done. */
export function Briefing() {
  const t = useT();
  const mission = useCareerStore((s) => currentMission(s.tutorial));
  return mission ? <Call mission={mission} /> : <p className="text-sm">{t("career.guide.finished")}</p>;
}
