import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Section } from "@/features/companies/parts";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { WorkJob } from "./api";
import { About } from "./parts";

/** Choosing the tickets of the next sprint. What waits for another ticket needs that one done or chosen too; the server checks the same. */
export function Plan({ job: { next, pool, people }, busy, onPlan }: { job: WorkJob; busy: boolean; onPlan: (tickets: string[]) => void }) {
  const t = useT();
  const [chosen, setChosen] = useState<readonly string[]>(next.suggested);
  const open = pool.filter((ticket) => ticket.state !== "COMPLETED");
  const missing = open.filter((ticket) => chosen.includes(ticket.code)).flatMap((ticket) => ticket.waitsFor.filter((w) => !chosen.includes(w.code)).map((w) => ({ title: ticket.title, needs: w.title })));
  const full = chosen.length === next.size;
  const toggle = (code: string) => setChosen((now) => (now.includes(code) ? now.filter((c) => c !== code) : [...now, code]));
  return (
    <Section title={t("work.plan.title", { number: next.number })}>
      <p className="max-w-[70ch]">{t("work.plan.lead", { count: next.size, name: people.mentor.name })}</p>
      <fieldset className="grid">
        <legend className="sr-only">{t("work.plan.legend")}</legend>
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface-solid">
          {open.map((ticket) => {
            const { code, title, begun, waitsFor } = ticket;
            const mine = chosen.includes(code);
            return (
              <li key={code}>
                <label className={cn("flex cursor-pointer gap-3.5 px-4 py-3.5 hover:bg-white/5 sm:px-5", mine && "bg-primary/10")}>
                  <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary" checked={mine} disabled={busy || (!mine && full)} onChange={() => toggle(code)} />
                  <span className="grid gap-0.5">
                    <span className="font-medium">{title}</span>
                    <span className="text-sm text-muted"><About ticket={ticket} /></span>
                    {waitsFor.length > 0 && <span className="text-sm text-violet-200">{t("work.waits", { title: waitsFor.map((w) => w.title).join(", ") })}</span>}
                    {begun && <span className="text-sm text-blue-200">{t("work.plan.begun")}</span>}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      {missing.map((m) => <p key={m.title + m.needs} role="status" className="text-sm">{t("work.plan.missing", m)}</p>)}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button disabled={busy || !full || missing.length > 0} onClick={() => onPlan([...chosen])}>{t("work.plan.start")}</Button>
        <p role="status" className="text-sm text-muted">{t("work.plan.chosen", { chosen: chosen.length, size: next.size })}{full && ` ${t("work.plan.full")}`}</p>
      </div>
    </Section>
  );
}
