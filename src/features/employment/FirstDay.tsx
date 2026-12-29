import { Check, MapPin, Video } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { showTheWay } from "@/features/career/way";
import { Points, Section } from "@/features/companies/parts";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import type { AnswerValue } from "@/features/recruitment/api";
import { keep } from "@/features/recruitment/keep";
import { Talk } from "@/features/recruitment/Talk";
import { useT } from "@/i18n";
import { placeText } from "@/i18n/world";
import { cn } from "@/lib/utils";
import type { DayStep, DayStepCode, Job } from "./api";
import { Lines } from "./parts";

/** What a step shows, for the present one and for looking back. */
function StepText({ step: { talk, sections, task } }: { step: DayStep }) {
  const t = useT();
  return (
    <div className="grid gap-6">
      {task && (
        <div className="grid gap-3 rounded-xl border border-line bg-surface-solid p-5">
          <h3 className="font-display text-xl font-semibold tracking-wide">{task.title}</h3>
          <p className="max-w-[65ch]">{task.why}</p>
          <p className="font-medium">{t("employment.day.taskDone")}</p>
          <Points items={task.done} />
          <p className="text-sm text-muted">{t("employment.day.taskNote")}</p>
        </div>
      )}
      {talk.length > 0 && <Lines talk={talk} />}
      {sections.map((s) => <div key={s.title} className="grid gap-2"><h3 className="font-semibold">{s.title}</h3><Points items={s.items} /></div>)}
    </div>
  );
}

/** The step whose turn it is. Places and people can be visited in the city or met from here. */
function Now({ job, step, busy, wrong, onDone }: { job: Job; step: DayStep; busy: boolean; wrong: boolean; onDone: (answers?: { code: string; value: AnswerValue }[]) => void }) {
  const t = useT();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { company, firstDay } = job;
  const place = LOCATIONS_BY_ID.get(company.buildingId);
  const way = place && (
    <Button variant="secondary" onClick={() => { showTheWay({ id: place.id, x: place.point[0], z: place.point[1] }); void navigate("/"); }}><MapPin /> {t("employment.job.way")}</Button>
  );
  if (step.code === "enter-building") {
    return (
      <div className="grid gap-4">
        <p className="max-w-[65ch]">{t("employment.day.enterText", { company: company.name, building: placeText(t, company.buildingId, "name", company.buildingId) })}</p>
        <div className="flex flex-wrap gap-2">{way}<Button disabled={busy} onClick={() => onDone()}>{t("employment.day.enterHere")}</Button></div>
      </div>
    );
  }
  if (step.code.startsWith("meet-") && !open) {
    const people = [...new Map(step.talk.map(({ person }) => [person.code, person])).values()];
    return (
      <div className="grid gap-4">
        <ul className="grid gap-1">{people.map((p) => <li key={p.code}><span className="font-medium">{p.name}</span>, {p.title}</li>)}</ul>
        <p className="max-w-[65ch]">{t("employment.day.meetText")}</p>
        <div className="flex flex-wrap gap-2">{way}<Button onClick={() => setOpen(true)}><Video /> {t("employment.day.call")}</Button></div>
      </div>
    );
  }
  if (firstDay.questions.length > 0 && open) {
    const keepAs = `${job.id}.${step.code}`;
    return (
      <div className="grid gap-5">
        <Button variant="ghost" className="-ml-4 justify-self-start" onClick={() => setOpen(false)}>{t("employment.day.readAgain")}</Button>
        {wrong && <p role="alert" className="max-w-[65ch] rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{t("employment.day.wrong")}</p>}
        <Talk keepAs={keepAs} person={job.people.mentor.name} questions={firstDay.questions} busy={busy} finish={t("employment.day.sendAnswers")} onFinish={onDone} />
      </div>
    );
  }
  return (
    <div className="grid justify-items-start gap-6">
      <StepText step={step} />
      {firstDay.questions.length > 0
        ? <Button onClick={() => setOpen(true)}>{t("employment.day.toQuestions")}</Button>
        : <Button disabled={busy} onClick={() => onDone()}>{t(step.code === "first-task" ? "employment.day.taskSeen" : "employment.day.met")}</Button>}
    </div>
  );
}

/** Ten steps, the present one open. What is done can be read again. */
export function FirstDay({ job, busy, wrong, onStep }: {
  job: Job;
  busy: boolean;
  /** Questions answered wrong at the last attempt. */
  wrong: readonly string[];
  onStep: (step: DayStepCode, answers?: { code: string; value: AnswerValue }[]) => Promise<boolean>;
}) {
  const t = useT();
  const { steps, now } = job.firstDay;
  const at = steps.findIndex((s) => s.code === now);
  const [again, setAgain] = useState(0);
  return (
    <Section title={now ? t("employment.day.title") : `${t("employment.day.title")}: ${t("employment.day.done").toLowerCase()}`}>
      {now && <p className="text-sm text-muted">{t("employment.day.progress", { number: at + 1, of: steps.length })}</p>}
      <ol className="grid">
        {steps.map((step, i) => {
          const done = step.state === "DONE";
          const label = t(`employment.day.steps.${step.code}`);
          const readable = step.talk.length + step.sections.length > 0;
          return (
            <li key={step.code} aria-current={step.code === now ? "step" : undefined} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3">
              <div className="flex flex-col items-center">
                <span aria-hidden="true" className={cn("flex size-7 items-center justify-center rounded-full border font-display text-sm font-semibold tabular-nums", done ? "border-success/50 bg-success/15 text-success" : step.code === now ? "border-primary bg-primary/30" : "border-line-strong text-muted")}>{done ? <Check className="size-4" /> : i + 1}</span>
                {i < steps.length - 1 && <span aria-hidden="true" className={cn("w-px flex-1", done ? "bg-success/40" : "bg-line-strong")} />}
              </div>
              <div className="min-w-0 pb-5">
                {step.code === now ? (
                  <>
                    <h3 className="mb-4 font-display text-2xl leading-7 font-semibold tracking-wide">{label}</h3>
                    <Now key={step.code} job={job} step={step} busy={busy} wrong={wrong.length > 0 && again > 0} onDone={(answers) => void onStep(step.code, answers).then((passed) => {
                      setAgain((n) => (passed ? 0 : n + 1));
                      if (passed) keep(`${job.id}.${step.code}`, undefined);
                    })} />
                  </>
                ) : done && readable ? (
                  <details><summary className="cursor-pointer font-medium"><span className="sr-only">{t("employment.day.done")}: </span>{label}</summary><div className="mt-3"><StepText step={step} /></div></details>
                ) : <p className={cn("font-medium", !done && "text-foreground/75")}>{label}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
