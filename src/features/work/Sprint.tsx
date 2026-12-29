import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Section } from "@/features/companies/parts";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { BoardTicket, TicketState, WorkJob } from "./api";
import { About, TicketBadge } from "./parts";
import { ticketPath } from "./paths";

const COLUMNS = { todo: ["ASSIGNED"], doing: ["IN_PROGRESS", "CHANGES_REQUESTED", "QA_FAILED"], ready: ["APPROVED"], done: ["COMPLETED"] } as const satisfies Record<string, readonly TicketState[]>;
type Column = keyof typeof COLUMNS;

function Card({ ticket }: { ticket: BoardTicket }) {
  const t = useT();
  const { code, title, state, waitsFor } = ticket;
  const waits = waitsFor.length > 0;
  return (
    <li>
      <Link to={ticketPath(code)} className={cn("grid gap-2 rounded-lg border bg-surface-raised px-3.5 py-3 hover:border-accent/70", state === "COMPLETED" ? "border-line text-foreground/80" : "border-line-strong")}>
        <span className="font-medium">{title}</span>
        {(state === "CHANGES_REQUESTED" || state === "QA_FAILED") && <span><TicketBadge state={state} /></span>}
        <span className="text-sm text-muted">{waits ? t("work.waits", { title: waitsFor.map((w) => w.title).join(", ") }) : <About ticket={ticket} />}</span>
      </Link>
    </li>
  );
}

function Close({ busy, unfinished, onClose }: { busy: boolean; unfinished: number; onClose: () => void }) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button variant="ghost" className="-ml-4 justify-self-start" onClick={() => setAsking(true)}>{t("work.close.ask")}</Button>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="basis-full">{t("work.close.sure", { count: unfinished })}</p>
      <Button size="sm" disabled={busy} onClick={onClose}>{t("work.close.yes")}</Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>{t("work.close.no")}</Button>
    </div>
  );
}

/** The board of the open sprint. A column without tickets stays out of the way on a phone. */
export function Sprint({ sprint: { number, startedAt, tickets }, busy, onClose }: { sprint: NonNullable<WorkJob["sprint"]>; busy: boolean; onClose: () => void }) {
  const { t, date } = useI18n();
  const states = tickets.map((ticket) => ticket.state);
  return (
    <Section title={t("work.sprint", { number })}>
      <p className="text-sm text-muted">{t("work.since", { date: date(startedAt) })}</p>
      <div className="grid gap-4 lg:grid-cols-4">
        {(Object.keys(COLUMNS) as Column[]).map((column) => {
          const here = tickets.filter((ticket) => (COLUMNS[column] as readonly (TicketState | null)[]).includes(ticket.state));
          return (
            <section key={column} aria-label={t(`work.column.${column}`)} className={cn("content-start gap-3 rounded-xl border border-line bg-surface-solid p-3", here.length === 0 ? "hidden lg:grid" : "grid")}>
              <h3 className="flex justify-between px-1 text-sm font-semibold">{t(`work.column.${column}`)} <span className="font-normal text-muted tabular-nums">{here.length}</span></h3>
              <ul className="grid gap-3">{here.map((ticket) => <Card key={ticket.code} ticket={ticket} />)}</ul>
            </section>
          );
        })}
      </div>
      {states.includes("APPROVED") ? <p className="text-sm text-muted">{t("work.close.mergeFirst")}</p> : <Close busy={busy} unfinished={states.filter((s) => s !== "COMPLETED").length} onClose={onClose} />}
    </Section>
  );
}
