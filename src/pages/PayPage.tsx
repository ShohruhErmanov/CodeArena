import { useEffect } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { CompanyFrame, Section } from "@/features/companies/parts";
import { Coins } from "@/features/economy/components/Coins";
import { refreshWallet } from "@/features/economy/store";
import { JOB_PATH } from "@/features/employment/paths";
import { usePayroll } from "@/features/payroll/api";
import { PayRules, PayslipCard } from "@/features/payroll/parts";
import { WORK_PATH } from "@/features/work/paths";
import { useT } from "@/i18n";

/** What the work has brought: every payslip with its lines, and what still waits for its day. */
export default function PayPage() {
  const t = useT();
  const { data, error } = usePayroll();
  // Reading the payslips pays the ones that are due.
  const paid = data?.paid;
  useEffect(() => {
    if (paid) refreshWallet();
  }, [paid]);
  if (!data) return <CompanyFrame ready={false} error={error} />;
  const { payslips, rules, waiting } = data;
  return (
    <CompanyFrame ready>
      <header className="grid gap-4">
        <Link to={JOB_PATH} className="justify-self-start text-lg text-blue-200 underline-offset-4 hover:underline">{t("payroll.job")}</Link>
        <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("payroll.title")}</h1>
        {payslips.length > 0 && (
          <dl className="flex flex-wrap gap-x-12 gap-y-3">
            <div><dt className="text-sm text-muted">{t("payroll.sumPaid")}</dt><dd><Coins value={data.paid} className="font-display text-2xl font-semibold" /></dd></div>
            {waiting > 0 && <div><dt className="text-sm text-muted">{t("payroll.sumWaiting")}</dt><dd><Coins value={waiting} className="font-display text-2xl font-semibold" /></dd></div>}
          </dl>
        )}
      </header>
      {payslips.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-[65ch]">{t("payroll.none")}</p>
          <Link to={WORK_PATH} className={buttonVariants()}>{t("employment.job.board")}</Link>
        </div>
      ) : <div className="grid gap-4">{payslips.map((p) => <PayslipCard key={p.id} payslip={p} sprintTickets={rules.sprintTickets} />)}</div>}
      <Section title={t("payroll.rules")}><PayRules rules={rules} /></Section>
      <p className="max-w-[75ch] text-sm text-muted">{t("payroll.noMoney")}</p>
    </CompanyFrame>
  );
}
