import { Check, CircleAlert } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useT, type TKey } from "@/i18n";
import { cn } from "@/lib/utils";
import { currentMission, useCareerStore } from "../store";
import { Problem } from "./Status";

const STAGES = ["learn", "application", "assessment", "interview", "offer", "onboarding", "work", "promotion"] as const;

/** The way from learning to a promotion, and the three questions of the third mission. */
export function CareerPath() {
  const t = useT();
  const mission = useCareerStore((s) => currentMission(s.tutorial));
  const reading = mission?.code === "understand-career";
  const read = !reading || mission.step > 0;
  return (
    <div className="grid gap-5">
      <p className="max-w-[65ch] text-sm leading-relaxed text-foreground/85">{t("career.path.intro")}</p>
      <ol className="grid gap-0">
        {STAGES.map((stage, i) => (
          <li key={stage} className="grid grid-cols-[1.75rem_1fr] gap-x-3">
            <span aria-hidden="true" className="grid grid-rows-[1.75rem_1fr] justify-items-center">
              <span className="grid size-7 place-items-center rounded-full border border-primary/50 bg-primary/15 text-xs font-semibold tabular-nums">{i + 1}</span>
              {i < STAGES.length - 1 && <span className="w-px bg-primary/30" />}
            </span>
            <div className="pb-4">
              <h3 className="pt-0.5 font-semibold">{t(`career.path.stages.${stage}.title`)}</h3>
              <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-foreground/85">{t(`career.path.stages.${stage}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
      {reading && <ReadIt read={read} />}
      {reading && <Quiz open={read} />}
    </div>
  );
}

function ReadIt({ read }: { read: boolean }) {
  const t = useT();
  const note = useCareerStore((s) => s.note);
  if (read) return <p className="flex items-center gap-2 text-sm text-success"><Check aria-hidden="true" className="size-4" /> {t("career.path.readDone")}</p>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => note("read-path")}><Check /> {t("career.path.read")}</Button>
      <p className="text-sm text-muted">{t("career.path.quizLocked")}</p>
    </div>
  );
}

function Quiz({ open }: { open: boolean }) {
  const t = useT();
  const quiz = useCareerStore((s) => s.tutorial!.quiz);
  const wrong = useCareerStore((s) => s.wrong);
  const busy = useCareerStore((s) => s.busy);
  const answer = useCareerStore((s) => s.answer);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  if (!open) return null;
  const complete = quiz.every((q) => chosen[q.code]);
  return (
    <form
      className="grid gap-4 border-t border-line pt-5"
      onSubmit={(event) => {
        event.preventDefault();
        void answer(quiz.map((q) => chosen[q.code]!));
      }}
    >
      <div>
        <h3 className="font-display text-lg font-semibold tracking-wide">{t("career.path.quizTitle")}</h3>
        <p className="text-sm text-muted">{t("career.path.quizNote")}</p>
      </div>
      {quiz.map((q) => {
        const missed = wrong?.includes(q.code) ?? false;
        return (
          <fieldset key={q.code} className="grid gap-1.5">
            <legend className="mb-1.5 font-semibold">{t(`career.quiz.${q.code}.question`)}</legend>
            {missed && <p className="flex items-center gap-1.5 text-sm text-accent"><CircleAlert aria-hidden="true" className="size-4" /> {t("career.path.wrongMark")}</p>}
            {q.options.map((option) => (
              <label key={option} className={cn("flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm hover:border-line-strong", chosen[q.code] === option ? "border-primary/70 bg-primary/10" : "border-line")}>
                <input type="radio" name={q.code} value={option} checked={chosen[q.code] === option} onChange={() => setChosen((before) => ({ ...before, [q.code]: option }))} className="size-4 accent-primary" />
                {t(`career.quiz.${q.code}.options.${option}` as TKey)}
              </label>
            ))}
          </fieldset>
        );
      })}
      {wrong && wrong.length > 0 && <p role="alert" className="text-sm">{t("career.path.wrong")}</p>}
      <Problem />
      <Button type="submit" className="justify-self-start" disabled={!complete || busy}>{t("career.path.submit")}</Button>
    </form>
  );
}
