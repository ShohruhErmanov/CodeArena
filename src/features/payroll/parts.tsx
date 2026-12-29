import { Badge } from "@/components/ui/badge";
import { Coins } from "@/features/economy/components/Coins";
import { signed } from "@/features/economy/words";
import { useI18n, useT } from "@/i18n";
import type { PayItem, Payroll, PayState, Payslip } from "./api";

/** Paid, or from when. */
export function PayDay({ pay: { payableAt, paidAt } }: { pay: PayState }) {
  const { t, dateTime } = useI18n();
  return <>{paidAt ? t("payroll.paidAt", { date: dateTime(paidAt) }) : t("payroll.payableAt", { date: dateTime(payableAt) })}</>;
}

function Line({ item, sprintTickets }: { item: PayItem; sprintTickets: number }) {
  const { t, number } = useI18n();
  const text = item.kind === "BASE" ? t("payroll.item.base", { accepted: item.accepted, tickets: sprintTickets })
    : item.kind === "TICKET" ? t("payroll.item.ticket", { title: item.title })
      : item.kind === "PERFORMANCE" ? t("payroll.item.performance", { percent: item.percent })
        : t("payroll.item.upkeep", { home: t(`housing.homes.${item.home}.name`) });
  return <tr className="align-baseline"><th scope="row" className="py-1.5 pr-4 text-left font-normal">{text}</th><td className="py-1.5 text-right tabular-nums">{item.amount < 0 ? signed(number, item.amount) : number(item.amount)}</td></tr>;
}

export function PayslipCard({ payslip, sprintTickets }: { payslip: Payslip; sprintTickets: number }) {
  const { t } = useI18n();
  const { company, title, sprint, amount, paidAt, items } = payslip;
  return (
    <article className="rounded-xl border border-line bg-surface-solid px-4 py-4 sm:px-6 sm:py-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div>
          <h2 className="flex flex-wrap items-center gap-x-3 font-display text-lg font-semibold tracking-wide">{t("payroll.of", { sprint, company: company.name })} {!paidAt && <Badge tone="warning">{t("payroll.waiting")}</Badge>}</h2>
          <p className="text-sm text-muted">{title}</p>
        </div>
        <p className="text-sm text-muted"><PayDay pay={payslip} /></p>
      </header>
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">{t("payroll.of", { sprint, company: company.name })}</caption>
        <tbody>{items.map((item) => <Line key={item.kind === "TICKET" ? item.ticket : item.kind} item={item} sprintTickets={sprintTickets} />)}</tbody>
        <tfoot><tr className="border-t border-line-strong font-semibold"><th scope="row" className="pt-2.5 text-left">{t("payroll.total")}</th><td className="pt-2.5 text-right text-base"><Coins value={amount} /></td></tr></tfoot>
      </table>
    </article>
  );
}

export function PayRules({ rules }: Pick<Payroll, "rules">) {
  const t = useT();
  return (
    <ul className="grid max-w-[70ch] list-disc gap-1.5 pl-5 text-foreground/85">
      <li>{t("payroll.rule.share", { tickets: rules.sprintTickets })}</li>
      <li>{t("payroll.rule.performance", { percent: rules.performancePercent, count: rules.roundsOfChanges })}</li>
      <li>{t("payroll.rule.days", { hours: rules.hoursBetween })}</li>
      <li>{t("payroll.rule.once")}</li>
      <li>{t("payroll.rule.upkeep", { percent: rules.upkeepMaxPercent })}</li>
    </ul>
  );
}
