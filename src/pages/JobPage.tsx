import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { CompanyFrame, Section } from "@/features/companies/parts";
import { companyPath } from "@/features/companies/paths";
import { refreshWallet } from "@/features/economy/store";
import { employmentApi, useEmployment, type Employment } from "@/features/employment/api";
import { FirstDay } from "@/features/employment/FirstDay";
import { GROWTH_PATH } from "@/features/employment/paths";
import { ContractBadge, Lines, MentorNotes, TermsList } from "@/features/employment/parts";
import { PAY_PATH } from "@/features/payroll/paths";
import { APPLICATIONS_PATH } from "@/features/recruitment/paths";
import { WORK_PATH } from "@/features/work/paths";
import { useI18n } from "@/i18n";
import { ApiRequestError, describeApiError } from "@/lib/api/client";

function Past({ past }: Pick<Employment, "past">) {
  const { t, date } = useI18n();
  if (past.length === 0) return null;
  return (
    <Section title={t("employment.job.past")}>
      <ul className="divide-y divide-line border-y border-line">
        {past.map((p) => (
          <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
            <span><span className="font-medium">{p.title}</span>, <Link to={companyPath(p.company.code)} className="underline-offset-4 hover:underline">{p.company.name}</Link></span>
            <span className="text-sm text-muted">{t("employment.job.pastRow", { from: date(p.startedAt), to: date(p.endedAt) })}<span className="block sm:text-right">{t(`employment.job.ended.${p.endReason}`)}</span></span>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Resign({ company, busy, onResign }: { company: string; busy: boolean; onResign: () => void }) {
  const { t } = useI18n();
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button variant="ghost" className="-ml-4 justify-self-start" onClick={() => setAsking(true)}>{t("employment.job.resign")}</Button>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="basis-full">{t("employment.job.resignSure", { company })}</p>
      <Button size="sm" disabled={busy} onClick={onResign}>{t("employment.job.resignYes")}</Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>{t("employment.job.resignNo")}</Button>
    </div>
  );
}

/** The player's job: the first day while it lasts, the mentor, the contract, and the way out. */
export default function JobPage() {
  const { t, date } = useI18n();
  const { data, error, accept, reload } = useEmployment();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  if (!data) return <CompanyFrame ready={false} error={error} />;
  /** True when it was counted. */
  const act = async (request: () => Promise<Employment>): Promise<boolean> => {
    setBusy(true);
    setProblem(null);
    try {
      const next = await request();
      accept(next);
      return !next.wrong;
    } catch (e) {
      setProblem(describeApiError(e));
      // Another tab, or the building in the city, was faster.
      if (e instanceof ApiRequestError && e.status === 409) reload();
      return false;
    } finally {
      setBusy(false);
    }
  };
  const { job, past, wrong = [] } = data;
  const alert = problem && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{problem}</p>;
  if (!job) {
    return (
      <CompanyFrame ready>
        <header className="grid justify-items-start gap-4">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("employment.job.none")}</h1>
          <p className="max-w-[65ch] text-foreground/85">{t("employment.job.noneNext")}</p>
          <div className="flex flex-wrap gap-2">
            <Link to="/career/vacancies" className={buttonVariants()}>{t("recruitment.list.vacancies")}</Link>
            <Link to={APPLICATIONS_PATH} className={buttonVariants({ variant: "secondary" })}>{t("recruitment.mine")}</Link>
            {past.length > 0 && <><Link to={PAY_PATH} className={buttonVariants({ variant: "secondary" })}>{t("payroll.open")}</Link><Link to={GROWTH_PATH} className={buttonVariants({ variant: "secondary" })}>{t("growth.open")}</Link></>}
          </div>
        </header>
        {alert}
        <Past past={past} />
      </CompanyFrame>
    );
  }
  const day = <FirstDay job={job} busy={busy} wrong={wrong} onStep={(step, answers) => act(() => employmentApi.step(step, answers))} />;
  return (
    <CompanyFrame ready>
      <header className="grid gap-1">
        <Link to={companyPath(job.company.code)} className="text-lg text-blue-200 underline-offset-4 hover:underline">{job.company.name}</Link>
        <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl font-semibold tracking-wide sm:text-4xl">{job.title} <ContractBadge state={job.state} /></h1>
        <p className="text-foreground/85">{t("employment.job.since", { date: date(job.startedAt) })}</p>
      </header>
      {alert}
      {job.firstDay.now ? day : <Section title={t("employment.job.next")}><p className="max-w-[65ch]">{t("employment.job.nextText")}</p><div className="flex flex-wrap gap-2"><Link to={WORK_PATH} className={buttonVariants()}>{t("employment.job.board")}</Link><Link to={PAY_PATH} className={buttonVariants({ variant: "secondary" })}>{t("payroll.open")}</Link><Link to={GROWTH_PATH} className={buttonVariants({ variant: "secondary" })}>{t("growth.open")}</Link></div></Section>}
      {!job.firstDay.now && job.team.length > 0 && <Section title={t("growth.team")}><Lines talk={job.team.map((person) => ({ person, text: person.says }))} /></Section>}
      {job.mentor && <Section title={t("employment.mentor.title")}><MentorNotes mentor={job.mentor} /></Section>}
      {!job.firstDay.now && day}
      <details className="rounded-xl border border-line px-4 py-3">
        <summary className="cursor-pointer font-medium">{t("employment.job.terms")}</summary>
        <div className="mt-5"><TermsList terms={job} start={date(job.startedAt)} /></div>
      </details>
      <Past past={past} />
      <Resign company={job.company.name} busy={busy} onResign={() => void act(employmentApi.resign).then((done) => done && refreshWallet())} />
    </CompanyFrame>
  );
}
