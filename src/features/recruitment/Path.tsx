import { Check, X } from "lucide-react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Stage } from "./api";
import { skillOf } from "./words";

/** How a finished step went: counts per skill for a talk, requirements for code. Which question was wrong is not said. */
function Detail({ skills, parts }: Stage) {
  const t = useT();
  if (skills?.length) return <ul className="mt-1.5 grid gap-0.5 text-sm text-foreground/80">{skills.map((s) => <li key={s.skill}>{t("recruitment.done.skill", { skill: skillOf(t, s.skill), right: s.right, asked: s.asked })}</li>)}</ul>;
  if (!parts) return null;
  return (
    <ul className="mt-1.5 grid gap-1 text-sm text-foreground/80">
      {parts.flatMap((p, i) => p.requirements.map((r) => (
        <li key={`${i} ${r.label}`} className="flex gap-2">
          {r.passed ? <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-success" /> : <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-danger" />}
          <span><span className="sr-only">{t(r.passed ? "recruitment.task.met" : "recruitment.task.notMet")}: </span>{r.label}</span>
        </li>
      )))}
      {parts.some((p) => p.hint) && <li className="text-muted">{t("recruitment.done.hint")}</li>}
    </ul>
  );
}

/** The steps from the application to the decision, with the people who lead them and what each one gave. */
export function Path({ stages, going }: { stages: readonly Stage[]; going: boolean }) {
  const t = useT();
  const now = going ? stages.findIndex((s) => s.state !== "COMPLETED") : -1;
  return (
    <aside className="grid content-start gap-4">
      <h2 className="font-display text-lg font-semibold tracking-wide">{t("recruitment.path.title")}</h2>
      <ol className="grid">
        {stages.map((stage, i) => {
          const done = stage.state === "COMPLETED";
          return (
            <li key={stage.position} aria-current={i === now ? "step" : undefined} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
              <div className="flex flex-col items-center">
                <span aria-hidden="true" className={cn("flex size-7 items-center justify-center rounded-full border font-display text-sm font-semibold tabular-nums", done ? "border-success/50 bg-success/15 text-success" : i === now ? "border-primary bg-primary/30" : "border-line-strong text-muted")}>{done ? <Check className="size-4" /> : i + 1}</span>
                {i < stages.length - 1 && <span aria-hidden="true" className={cn("w-px flex-1", done ? "bg-success/40" : "bg-line-strong")} />}
              </div>
              <div className="pb-6">
                <p className={cn("font-medium", !done && i !== now && "text-foreground/75")}>{t(`companies.stage.${stage.kind}.name`)}</p>
                {stage.person && <p className="text-sm text-muted">{t("recruitment.path.with", stage.person)}</p>}
                {stage.score !== null && <p className="text-sm font-semibold tabular-nums">{t("recruitment.path.score", { score: stage.score })}</p>}
                {done && <Detail {...stage} />}
              </div>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
