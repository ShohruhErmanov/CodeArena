import { Check, Circle, CircleArrowRight, LoaderCircle, X } from "lucide-react";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Answer, People, Submission, TicketState } from "./api";
import { pipeline, type StepState } from "./pipeline";

const ICON = { passed: Check, failed: X, waiting: Circle, now: CircleArrowRight };
const LOOK: Record<StepState, string> = { passed: "border-success/50 bg-success/15 text-success", failed: "border-danger/50 bg-danger/15 text-danger", waiting: "border-line-strong text-muted", now: "border-primary bg-primary/30" };

/** Five stations in a row; on a phone, one below the other. */
export function Pipeline({ submission, state, people, running }: { submission: Submission | undefined; state: TicketState | null; people: People; running: boolean }) {
  const { t, number } = useI18n();
  const steps = pipeline(running ? undefined : submission, state);
  return (
    <div className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4 sm:p-5">
      <ol className="grid gap-3 md:grid-cols-5 md:gap-0">
        {steps.map(({ code, state: at, done, of }, i) => {
          const spinning = running && code === "build";
          const Icon = spinning ? LoaderCircle : ICON[at];
          return (
            <li key={code} className="relative flex items-center gap-3 md:grid md:justify-items-center md:gap-2 md:text-center">
              {i > 0 && <span aria-hidden="true" className={cn("absolute top-4 right-1/2 hidden h-px w-full md:block", at === "passed" || at === "now" ? "bg-success/50" : "bg-line-strong")} />}
              <span aria-hidden="true" className="relative rounded-full bg-surface-solid"><span className={cn("flex size-8 items-center justify-center rounded-full border", spinning ? "border-primary" : LOOK[at])}><Icon className={cn("size-4", spinning && "animate-spin motion-reduce:animate-none")} /></span></span>
              <span className="text-sm">
                <span className="block font-medium">{t(`work.pipeline.${code}`)}</span>
                <span className="block text-muted">
                  {spinning ? t("work.pipeline.running") : of !== undefined ? t("work.pipeline.count", { done: done!, of }) : t(`work.pipeline.${at}`)}
                  {code === "review" && !running && `, ${people.reviewer.name}`}{code === "qa" && at !== "waiting" && `, ${people.qa.name}`}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-muted">{!running && submission && `${t("work.pipeline.took", { seconds: number(Math.max(0.1, Math.round(submission.durationMs / 100) / 10)) })} `}{t("work.pipeline.simulated")}</p>
    </div>
  );
}

/** What one colleague answers: what stops the code first, then what is not met, then what is fine, then remarks. */
function Said({ by, role, verdict, answer: { passed, remarks } }: { by: string; role: string; verdict: string; answer: Answer }) {
  const t = useT();
  const errors = remarks.filter((r) => r.kind === "error");
  const checks = remarks.filter((r) => r.kind === "check");
  const notes = remarks.filter((r) => r.kind === "note");
  const files = new Set(checks.map((c) => c.file)).size;
  const fine = checks.filter((c) => c.passed);
  return (
    <section className="grid gap-4 border-l-2 border-line-strong pl-4 sm:pl-5">
      <p><span className="font-semibold">{by}</span><span className="text-muted">, {role}</span><span className={cn("block font-medium", passed ? "text-success" : "text-violet-200")}>{verdict}</span></p>
      {errors.map((e) => (
        <div key={e.file} className="grid gap-1.5">
          <p>{t("work.review.stopped", { file: e.file })}</p>
          <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 font-mono text-[13px] break-words">{e.text}</p>
        </div>
      ))}
      {checks.filter((c) => !c.passed && c.text !== null).map((c) => (
        <div key={c.file + c.label} className="flex gap-2.5">
          <X aria-hidden="true" className="mt-1 size-4 shrink-0 text-danger" />
          <div className="max-w-[70ch]">
            <p className="font-medium"><span className="sr-only">{t("work.review.notMet")}: </span>{c.label}{files > 1 && <span className="font-normal text-muted"> ({c.file})</span>}</p>
            <p className="mt-0.5 leading-relaxed text-foreground/90">{c.text}</p>
          </div>
        </div>
      ))}
      {fine.length > 0 && (
        <ul className="grid gap-1.5 text-sm text-foreground/85">
          {fine.map((c) => <li key={c.file + c.label} className="flex gap-2.5"><Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /><span><span className="sr-only">{t("work.review.met")}: </span>{c.label}</span></li>)}
        </ul>
      )}
      {notes.length > 0 && (
        <div className="grid gap-1.5 text-sm">
          <p className="font-medium">{t("work.review.notes")}</p>
          <ul className="grid max-w-[70ch] gap-1.5 text-foreground/85">
            {notes.map((n) => <li key={`${n.file}${n.line}${n.text}`}>{n.file !== null && n.line !== null && <span className="text-muted">{t("work.review.line", { file: n.file, line: n.line })} </span>}{n.text}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}

export function Reviews({ submission: { review, qa }, people }: { submission: Submission; people: People }) {
  const t = useT();
  return (
    <div className="grid gap-6">
      <Said by={people.reviewer.name} role={people.reviewer.title} verdict={t(review.passed ? "work.review.approved" : "work.review.changes")} answer={review} />
      {qa && <Said by={people.qa.name} role={people.qa.title} verdict={t(qa.passed ? "work.review.qaPassed" : "work.review.qaFailed")} answer={qa} />}
    </div>
  );
}

export function Earlier({ submissions, people }: { submissions: readonly Submission[]; people: People }) {
  const { t, dateTime } = useI18n();
  if (submissions.length === 0) return null;
  return (
    <div className="grid gap-2">
      <h3 className="font-semibold">{t("work.review.earlier")}</h3>
      <div className="divide-y divide-line border-y border-line">
        {submissions.map((s) => (
          <details key={s.number} className="py-2.5">
            <summary className="cursor-pointer">
              <span className="font-medium">{t("work.review.number", { number: s.number })}</span> {s.title}
              <span className="block pl-4 text-sm text-muted">{dateTime(s.at)}. {t(s.review.passed ? (s.qa?.passed ? "work.review.qaPassed" : "work.review.qaFailed") : "work.review.changes")}</span>
            </summary>
            <div className="mt-4"><Reviews submission={s} people={people} /></div>
          </details>
        ))}
      </div>
    </div>
  );
}
