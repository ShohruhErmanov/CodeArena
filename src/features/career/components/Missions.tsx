import { Check, ChevronRight, Lock, Play, RotateCcw, SkipForward } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Coins } from "@/features/economy/components/Coins";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Mission } from "../api";
import { pageOf } from "../objective";
import { useCareerStore } from "../store";
import { missionTitle } from "../words";
import { Problem, Waiting } from "./Status";

const ICONS = { CLOSED: Lock, LOCKED: ChevronRight, AVAILABLE: Play, IN_PROGRESS: Play, COMPLETED: Check, SKIPPED: SkipForward } as const;

function MissionCard({ mission: { code, steps, step, state, reward, completedAt, phase } }: { mission: Mission }) {
  const t = useT();
  const { skip, replay } = useCareerStore.getState();
  const busy = useCareerStore((s) => s.busy);
  const now = state === "AVAILABLE" || state === "IN_PROGRESS";
  const page = now && steps[step] ? pageOf(steps[step]) : null;
  const Icon = ICONS[state];
  return (
    <li className={cn("rounded-xl border p-3.5", now ? "border-primary/60 bg-primary/10" : "border-line", (state === "CLOSED" || state === "LOCKED") && "text-foreground/75")}>
      <div className="flex items-start gap-3">
        <span className={cn("mt-0.5 grid size-7 shrink-0 place-items-center rounded-full", state === "COMPLETED" ? "bg-success/20 text-success" : now ? "bg-primary/30" : "bg-white/5 text-muted")}><Icon aria-hidden="true" className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h3 className="font-semibold">{missionTitle(t, code)}</h3>
            <span className="text-xs text-muted">{t(`career.tutorial.states.${state}`)}</span>
            {reward > 0 && completedAt === null && <span className="ml-auto text-xs"><span className="text-muted">{t("career.tutorial.reward")}: </span><Coins value={reward} className="font-semibold" /></span>}
          </div>
          <p className="mt-0.5 text-sm text-foreground/80">{t(`career.missions.${code}.about`)}</p>
          {now && (
            <ol className="mt-3 grid gap-1.5 text-sm">
              {steps.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-start gap-2", i < step ? "text-muted" : i === step ? "font-semibold" : "text-foreground/75")}>
                  {i < step ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> : <span aria-hidden="true" className={cn("m-1 mt-1.5 size-2 shrink-0 rounded-full", i === step ? "bg-primary" : "bg-white/25")} />}
                  <span>{t(`career.steps.${s}`)}</span>
                </li>
              ))}
            </ol>
          )}
          {page && <Link to={page} className={cn(buttonVariants({ size: "sm" }), "mt-3 mr-4")}>{t("career.tracker.page")}</Link>}
          {now && <Button size="sm" variant="ghost" className="mt-2 -ml-3" disabled={busy} onClick={() => void skip(code)}><SkipForward /> {t("career.tutorial.skip")}</Button>}
          {/* What the records prove would be finished again at once. */}
          {(state === "SKIPPED" || (state === "COMPLETED" && phase === 1)) && <Button size="sm" variant="ghost" className="mt-1 -ml-3" disabled={busy} onClick={() => void replay(code)}><RotateCcw /> {t("career.tutorial.replay")}</Button>}
        </div>
      </div>
    </li>
  );
}

/** The ten missions: what is done, what is now, and what the city cannot offer yet. */
export function Missions() {
  const t = useT();
  const tutorial = useCareerStore((s) => s.tutorial);
  const busy = useCareerStore((s) => s.busy);
  const skipAll = useCareerStore((s) => s.skipAll);
  const [asking, setAsking] = useState(false);
  if (!tutorial) return <Waiting />;
  const open = tutorial.missions.filter((m) => m.state !== "CLOSED");
  const later = tutorial.missions.filter((m) => m.state === "CLOSED");
  return (
    <div className="grid gap-3">
      <Problem />
      {!tutorial.current && <p className="text-sm">{t("career.tutorial.finished")}</p>}
      <ol className="grid gap-2">{open.map((m) => <MissionCard key={m.code} mission={m} />)}</ol>
      {later.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted">{t("career.tutorial.laterNote")}</p>
          <ol className="grid gap-2">{later.map((m) => <MissionCard key={m.code} mission={m} />)}</ol>
        </>
      )}
      {tutorial.current && (asking ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm">
          <p className="basis-full">{t("career.tutorial.skipSure")}</p>
          <Button size="sm" disabled={busy} onClick={() => { setAsking(false); void skipAll(); }}>{t("career.tutorial.skipYes")}</Button>
          <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>{t("career.tutorial.skipNo")}</Button>
        </div>
      ) : (
        <Button variant="ghost" className="justify-self-start" onClick={() => setAsking(true)}><SkipForward /> {t("career.tutorial.skipAll")}</Button>
      ))}
    </div>
  );
}
