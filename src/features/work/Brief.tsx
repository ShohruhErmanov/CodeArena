import { Check, Circle, MessageCircleQuestion, X } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Ticket } from "./api";
import { ticketPath } from "./paths";

const heading = "font-semibold";

/** The ticket itself: why, when it is done, what it waits for, and the mentor. */
export function Brief({ ticket: { why, criteria, needs, hints, people, submissions, files }, canAsk, busy, onHint }: { ticket: Ticket; canAsk: boolean; busy: boolean; onHint: () => void }) {
  const t = useT();
  const last = submissions[0]?.review.remarks;
  const result = (file: string, label: string) => last?.find((r) => r.kind === "check" && r.file === file && r.label === label);
  return (
    <div className="grid content-start gap-7">
      <p className="max-w-[65ch] text-lg leading-snug">{why}</p>
      <div className="grid gap-3">
        <h2 className={heading}>{t("work.ticket.doneWhen")}</h2>
        {criteria.map(({ file, criteria: list }) => (
          <div key={file} className="grid gap-2">
            {criteria.length > 1 && <h3 className="text-sm text-muted">{file}</h3>}
            <ul className="grid gap-2 text-sm">
              {list.map(({ id, label }) => {
                const found = result(file, label);
                const passed = found?.kind === "check" ? found.passed : undefined;
                const Icon = passed === undefined ? Circle : passed ? Check : X;
                return (
                  <li key={id} className="flex gap-2.5">
                    <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", passed === undefined ? "text-muted" : passed ? "text-success" : "text-danger")} />
                    <span>{passed !== undefined && <span className="sr-only">{t(passed ? "work.review.met" : "work.review.notMet")}: </span>}{label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <p className="text-sm text-muted">{t("work.ticket.oddCases", { name: people.qa.name })}</p>
      </div>
      {needs.length > 0 && (
        <div className="grid gap-2">
          <h2 className={heading}>{t("work.ticket.needs")}</h2>
          <ul className="grid gap-1 text-sm">{needs.map((n) => <li key={n.code}><Link to={ticketPath(n.code)} className="underline underline-offset-4">{n.title}</Link> <span className="text-muted">{t(n.done ? "work.ticket.needDone" : "work.ticket.needOpen")}</span></li>)}</ul>
        </div>
      )}
      {(canAsk || hints.given.length > 0) && files.length > 0 && (
        <div className="grid justify-items-start gap-3">
          <h2 className={heading}>{t("work.ticket.mentor", { name: people.mentor.name })}</h2>
          {hints.given.length > 0 && <ol className="grid gap-2 text-sm">{hints.given.map((hint) => <li key={hint} className="max-w-[60ch] rounded-lg border border-line bg-surface-raised px-4 py-3 leading-relaxed">{hint}</li>)}</ol>}
          {canAsk && (hints.left > 0
            ? <><Button variant="secondary" size="sm" disabled={busy} onClick={onHint}><MessageCircleQuestion /> {t("work.ticket.hint")}</Button><p className="text-sm text-muted">{t("work.ticket.hintsLeft", { count: hints.left })}</p></>
            : <p className="text-sm text-muted">{t("work.ticket.noHints")}</p>)}
        </div>
      )}
    </div>
  );
}
