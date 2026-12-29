import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { CompanyFrame } from "@/features/companies/parts";
import { History, Levels, NextStep, Reputation } from "@/features/employment/Growth";
import { growthApi, useGrowth, type Growth } from "@/features/employment/growthApi";
import { JOB_PATH } from "@/features/employment/paths";
import { Alert } from "@/features/work/parts";
import { useAct } from "@/features/work/useAct";
import { useT } from "@/i18n";

/** How one gets ahead: the levels, what the next one asks for, the review, and what has come of the earlier ones. */
export default function GrowthPage() {
  const t = useT();
  const { data, error, accept, reload } = useGrowth();
  const { busy, problem, act } = useAct<Growth>(accept, reload);
  if (!data) return <CompanyFrame ready={false} error={error} />;
  const { job, level, closedLevels, history, rep } = data;
  // Until another review is possible, the latest one stands where it was asked for.
  const last = job && !job.canAsk && history[0]?.feedback ? history[0] : null;
  return (
    <CompanyFrame ready>
      <header className="grid justify-items-start gap-3">
        {job && <Link to={JOB_PATH} className="text-lg text-blue-200 underline-offset-4 hover:underline">{t("growth.job", { title: job.title, company: job.company.name })}</Link>}
        <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("growth.title")}</h1>
        {!job && <><p className="max-w-[65ch] text-foreground/85">{t("growth.none")}</p><Link to="/career/vacancies" className={buttonVariants()}>{t("recruitment.list.vacancies")}</Link></>}
      </header>
      <Alert>{problem}</Alert>
      {job && <NextStep job={job} last={last} busy={busy} onAsk={() => void act(growthApi.ask)} />}
      <History history={last ? history.slice(1) : history} />
      <Levels level={level} closedLevels={closedLevels} />
      <Reputation rep={rep} />
    </CompanyFrame>
  );
}
