import { Compass, List, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import type { StepCode } from "../api";
import { currentStep, missionNumber, useCareerStore } from "../store";
import { StepAction } from "./StepAction";

/** The mission on every page outside the city, so that nobody has to go back to learn what comes next. Hidden until the next step on request. */
export default function MissionBar() {
  const t = useT();
  const tutorial = useCareerStore((s) => s.tutorial);
  const open = useCareerStore((s) => s.open);
  const [hidden, setHidden] = useState<StepCode | null>(null);
  const step = currentStep(tutorial);
  if (!step || step === hidden) return null;
  return (
    <section aria-label={t("career.tracker.label")} className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-primary/10 px-3 py-2 text-sm sm:px-5">
      <Compass aria-hidden="true" className="size-4 shrink-0 text-violet-200 max-sm:hidden" />
      <p aria-live="polite" className="min-w-0 flex-1 basis-60">
        <span className="font-semibold">{t(`career.steps.${step}`)}</span>{" "}
        <span className="text-foreground/80">{t(`career.hints.${step}`)}</span>
      </p>
      <span className="text-xs whitespace-nowrap text-muted tabular-nums">{t("career.tracker.mission", missionNumber(tutorial))}</span>
      <span className="flex items-center gap-1">
        <StepAction step={step} size="sm" />
        <Button variant="ghost" size="icon" onClick={() => open("missions")} aria-label={t("career.tracker.all")} title={t("career.tracker.all")}><List /></Button>
        <Button variant="ghost" size="icon" onClick={() => setHidden(step)} aria-label={t("career.tracker.hide")} title={t("career.tracker.hide")}><X /></Button>
      </span>
    </section>
  );
}
