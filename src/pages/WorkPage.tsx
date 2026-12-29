import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { CompanyFrame, Section } from "@/features/companies/parts";
import { JOB_PATH } from "@/features/employment/paths";
import { useBoard, workApi, type Board, type WorkJob } from "@/features/work/api";
import { Alert, Simulated } from "@/features/work/parts";
import { Plan } from "@/features/work/Plan";
import { Sprint } from "@/features/work/Sprint";
import { useAct } from "@/features/work/useAct";
import { useI18n, useT } from "@/i18n";

function Probation({ job: { state, probation: { completed, needed } } }: { job: WorkJob }) {
  const t = useT();
  if (state === "ACTIVE") return <p>{t("work.probation.over", { completed })}</p>;
  return (
    <div className="grid max-w-md gap-1.5">
      <p>{t("work.probation.count", { completed: Math.min(completed, needed), needed })}</p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-success" style={{ width: `${Math.min(100, (completed / needed) * 100)}%` }} /></div>
      <p className="text-sm text-muted">{t("work.probation.rule")}</p>
    </div>
  );
}

function Past({ past }: Pick<WorkJob, "past">) {
  const { t, date } = useI18n();
  if (past.length === 0) return null;
  return (
    <Section title={t("work.past")}>
      <ul className="divide-y divide-line border-y border-line">
        {past.map((s) => <li key={s.number} className="flex flex-wrap justify-between gap-x-6 py-3"><span className="font-medium">{t("work.sprint", { number: s.number })}</span><span className="text-sm text-muted">{t("work.pastRow", { completed: s.completed, planned: s.planned, date: date(s.closedAt) })}</span></li>)}
      </ul>
    </Section>
  );
}

/** The daily work: the open sprint, or the plan of the next one. */
export default function WorkPage() {
  const t = useT();
  const { data, error, accept, reload } = useBoard();
  const { busy, problem, act } = useAct<Board>(accept, reload);
  if (!data) return <CompanyFrame ready={false} error={error} />;
  const { job } = data;
  if (!job || !job.onboarded) {
    return (
      <CompanyFrame ready>
        <header className="grid justify-items-start gap-4">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t(job ? "work.firstDay" : "employment.job.none")}</h1>
          <p className="max-w-[65ch] text-foreground/85">{t(job ? "work.firstDayNext" : "employment.job.noneNext")}</p>
          <Link to={job ? JOB_PATH : "/career/vacancies"} className={buttonVariants()}>{t(job ? "employment.job.open" : "recruitment.list.vacancies")}</Link>
        </header>
      </CompanyFrame>
    );
  }
  const { company, project, sprint, next, past } = job;
  return (
    <CompanyFrame ready wide>
      <header className="grid gap-3">
        <Link to={JOB_PATH} className="justify-self-start text-lg text-blue-200 underline-offset-4 hover:underline">{company.name}, {job.title}</Link>
        <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{project.name}</h1>
        <p className="max-w-[70ch] text-foreground/85">{project.about}</p>
        <Probation job={job} />
      </header>
      <Alert>{problem}</Alert>
      {sprint ? <Sprint sprint={sprint} busy={busy} onClose={() => void act(workApi.close)} />
        : next.size > 0 ? <Plan key={next.number} job={job} busy={busy} onPlan={(tickets) => void act(() => workApi.plan(tickets))} />
          : <Section title={t("work.allDone")}><p className="max-w-[70ch]">{t("work.allDoneNext")}</p></Section>}
      <Past past={past} />
      <div className="grid gap-1"><Simulated /><p className="max-w-[75ch] text-sm text-muted">{t("work.unpaid")}</p></div>
    </CompanyFrame>
  );
}
