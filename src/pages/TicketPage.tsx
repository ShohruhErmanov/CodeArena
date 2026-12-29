import { GitMerge } from "lucide-react";
import { useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { CompanyFrame } from "@/features/companies/parts";
import { refreshWallet } from "@/features/economy/store";
import { keep } from "@/features/recruitment/keep";
import { useSessionStore } from "@/features/session/sessionStore";
import { useTicket, workApi, type PullRequest, type Ticket } from "@/features/work/api";
import { Brief } from "@/features/work/Brief";
import { Earlier, Pipeline, Reviews } from "@/features/work/Checks";
import { About, Alert, Simulated, TicketBadge } from "@/features/work/parts";
import { WORK_PATH } from "@/features/work/paths";
import { useAct } from "@/features/work/useAct";
import { Workspace } from "@/features/work/Workspace";
import { useT } from "@/i18n";

const card = "grid justify-items-start gap-3 rounded-xl border border-line bg-surface-solid p-4 sm:p-5";

/** What can be done with the ticket when no code is written: begin, plan it, merge it, or go on to the next one. */
function Next({ ticket: { state, inSprint, needs, people, latest, criteria }, busy, onStart, onMerge }: { ticket: Ticket; busy: boolean; onStart: () => void; onMerge: () => void }) {
  const t = useT();
  const board = (label: "work.ticket.toBoard" | "work.ticket.toPlan") => <Link to={WORK_PATH} className={buttonVariants({ variant: state === "COMPLETED" ? "default" : "secondary" })}>{t(label)}</Link>;
  if (state === "COMPLETED") {
    return (
      <>
        <div className={card} role="status"><p className="max-w-[65ch]">{t("work.ticket.completed")}</p>{board("work.ticket.toBoard")}</div>
        {latest?.map(({ file, code }) => <details key={file} className="min-w-0"><summary className="cursor-pointer font-medium">{t("work.ticket.yourCode", { file })}</summary><pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-[#0a0f1c] p-4 text-[13px] leading-relaxed" tabIndex={0}>{code}</pre></details>)}
      </>
    );
  }
  if (!inSprint) return <div className={card}><p className="max-w-[65ch]">{t("work.ticket.notPlanned")}</p>{board("work.ticket.toPlan")}</div>;
  if (state === "APPROVED") return <div className={card}><p className="max-w-[65ch]">{t("work.ticket.approved", { reviewer: people.reviewer.name, qa: people.qa.name })}</p><Button disabled={busy} onClick={onMerge}><GitMerge /> {t("work.ticket.merge")}</Button></div>;
  const waits = needs.filter((n) => !n.done);
  if (waits.length > 0) return <div className={card}><p className="max-w-[65ch]">{t("work.ticket.waits", { title: waits.map((n) => n.title).join(", ") })}</p>{board("work.ticket.toBoard")}</div>;
  return <div className={card}><p className="max-w-[65ch]">{t("work.ticket.beginText", { count: criteria.length })}</p><Button disabled={busy} onClick={onStart}>{t("work.ticket.begin")}</Button></div>;
}

const WORKING = ["IN_PROGRESS", "CHANGES_REQUESTED", "QA_FAILED"];

function TicketView({ code, userId }: { code: string; userId: string }) {
  const t = useT();
  const { data: ticket, error, accept, reload } = useTicket(code);
  const { busy, problem, act } = useAct<Ticket>(accept, reload);
  const [checking, setChecking] = useState(false);
  const result = useRef<HTMLElement>(null);
  if (!ticket) return <CompanyFrame ready={false} error={error} />;
  const { state, inSprint, people, submissions } = ticket;
  const working = inSprint && state !== null && WORKING.includes(state);
  const keepAs = `work.${userId}.${code}`;
  /** The answer stands above the code: go there, so that nobody has to look for it. */
  const show = () => result.current?.focus();
  const merge = async () => {
    if (!(await act(() => workApi.merge(code)))) return;
    keep(keepAs, undefined);
    // The last ticket closes the sprint, and a closed sprint is paid.
    refreshWallet();
  };
  const submit = async (request: PullRequest) => {
    show();
    setChecking(true);
    await act(() => workApi.submit(code, request));
    setChecking(false);
    show();
  };
  return (
    <CompanyFrame ready wide>
      <header className="grid gap-2">
        <Link to={WORK_PATH} className="justify-self-start text-lg text-blue-200 underline-offset-4 hover:underline">{ticket.company.name}, {ticket.project}</Link>
        <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl font-semibold tracking-wide sm:text-4xl">{ticket.title} {state && <TicketBadge state={state} />}</h1>
        <p className="text-sm text-muted"><About ticket={ticket} /></p>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-10">
        <Brief ticket={ticket} canAsk={working} busy={busy} onHint={() => void act(() => workApi.hint(code))} />
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
          <Alert>{problem}</Alert>
          {state !== null && ticket.files.length > 0 && (
            <section ref={result} tabIndex={-1} aria-label={t("work.review.title")} aria-busy={checking} className="grid gap-6 outline-none">
              <Pipeline submission={submissions[0]} state={state} people={people} running={checking} />
              {submissions[0] && !checking && <Reviews submission={submissions[0]} people={people} />}
            </section>
          )}
          {working
            ? <Workspace ticket={ticket} keepAs={keepAs} busy={busy} onSubmit={(request) => void submit(request)} />
            : <Next ticket={ticket} busy={busy} onStart={() => void act(() => workApi.start(code))} onMerge={() => void merge()} />}
          <Earlier submissions={submissions.slice(1)} people={people} />
          <Simulated />
        </div>
      </div>
    </CompanyFrame>
  );
}

export default function TicketPage() {
  const { code = "" } = useParams();
  const userId = useSessionStore((s) => s.user?.id ?? "");
  return <TicketView key={code + userId} code={code} userId={userId} />;
}
