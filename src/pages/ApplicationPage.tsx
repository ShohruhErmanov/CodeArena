import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { CompanyFrame } from "@/features/companies/parts";
import { companyPath, vacancyPath } from "@/features/companies/paths";
import { recruitmentApi, useApplication, type Application, type Stage } from "@/features/recruitment/api";
import { Draft } from "@/features/recruitment/Draft";
import { keep } from "@/features/recruitment/keep";
import { Facts, StateBadge, Written } from "@/features/recruitment/parts";
import { Path } from "@/features/recruitment/Path";
import { applicationPath, APPLICATIONS_PATH } from "@/features/recruitment/paths";
import { Result } from "@/features/recruitment/Result";
import { Talk } from "@/features/recruitment/Talk";
import { TaskWork } from "@/features/recruitment/TaskWork";
import { useT } from "@/i18n";
import { ApiRequestError, describeApiError } from "@/lib/api/client";

/** Who waits, for what, and the rules, before a step begins. */
function Begin({ stage, busy, onStart }: { stage: Stage; busy: boolean; onStart: () => void }) {
  const t = useT();
  const { kind, person, isTask } = stage;
  return (
    <section className="grid justify-items-start gap-4">
      <h2 className="font-display text-2xl font-semibold tracking-wide">{t(`companies.stage.${kind}.name`)}</h2>
      <p className="max-w-[65ch] text-lg leading-snug">{t(`recruitment.begin.${kind}`, { name: person?.name ?? t("recruitment.begin.someone") })}</p>
      <p className="max-w-[65ch] text-foreground/85">{t(isTask ? "recruitment.begin.taskRule" : "recruitment.begin.talkRule")}</p>
      <Button disabled={busy} onClick={onStart}>{t(`recruitment.begin.start.${kind}`)}</Button>
    </section>
  );
}

function Withdraw({ state, busy, onWithdraw }: { state: Application["state"]; busy: boolean; onWithdraw: () => void }) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const draft = state === "DRAFT";
  if (!asking) return <Button variant="ghost" className="-ml-4 justify-self-start" onClick={() => setAsking(true)}>{t(draft ? "recruitment.withdraw.drop" : "recruitment.withdraw.ask")}</Button>;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p className="basis-full">{t(draft ? "recruitment.withdraw.sureDraft" : state === "OFFER_PENDING" ? "recruitment.withdraw.sureOffer" : "recruitment.withdraw.sure")}</p>
      <Button size="sm" disabled={busy} onClick={() => { setAsking(false); onWithdraw(); }}>{t(draft ? "recruitment.withdraw.yesDraft" : "recruitment.withdraw.yes")}</Button>
      <Button size="sm" variant="ghost" onClick={() => setAsking(false)}>{t("recruitment.withdraw.no")}</Button>
    </div>
  );
}

function ApplicationView({ id }: { id: string }) {
  const t = useT();
  const navigate = useNavigate();
  const { data: a, error, accept, reload } = useApplication(id);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  if (!a) return <CompanyFrame ready={false} error={error} />;

  const act = async <T extends Application>(request: () => Promise<T>): Promise<T | null> => {
    if (busy) return null;
    setBusy(true);
    setProblem(null);
    setCodeError(null);
    try {
      const next = await request();
      accept(next);
      return next;
    } catch (e) {
      setProblem(describeApiError(e));
      // Another tab was faster: show where the application really stands.
      if (e instanceof ApiRequestError && e.status === 409) reload();
      return null;
    } finally {
      setBusy(false);
    }
  };
  const again = async () => {
    setBusy(true);
    try {
      void navigate(applicationPath((await recruitmentApi.open(a.vacancy.code)).id));
    } catch (e) {
      setProblem(describeApiError(e));
    } finally {
      setBusy(false);
    }
  };

  const { current, stages, state } = a;
  const stage = stages.find((s) => s.state !== "COMPLETED");
  const person = stage?.person?.name ?? t("recruitment.begin.someone");
  const keepAs = `${id}.${stage?.position}${current?.type === "task" ? `.${current.part}` : ""}`;
  /** Sent work needs no copy here any more. */
  const settle = async (request: () => Promise<Application>) => {
    if (await act(request)) keep(keepAs, undefined);
  };
  return (
    <CompanyFrame ready wide={current?.type === "task"}>
      <header className="grid gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to={companyPath(a.company.code)} className="text-lg text-blue-200 underline-offset-4 hover:underline">{a.company.name}</Link>
          <Link to={APPLICATIONS_PATH} className="text-sm underline underline-offset-4">{t("recruitment.mine")}</Link>
        </div>
        <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl font-semibold tracking-wide sm:text-4xl">
          <Link to={vacancyPath(a.vacancy.code)} className="underline-offset-4 hover:underline">{a.vacancy.title}</Link>
          <StateBadge state={state} />
        </h1>
      </header>
      {problem && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{problem}</p>}
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-10">
          {state === "DRAFT" ? (
            <Draft
              application={a} busy={busy}
              onLetter={async (letter) => (await act(() => recruitmentApi.saveLetter(id, letter))) !== null}
              onSend={(letter) => void act(async () => {
                if (letter !== null) await recruitmentApi.saveLetter(id, letter);
                return recruitmentApi.submit(id);
              })}
            />
          ) : current?.type === "questions" ? (
            <Talk key={keepAs} keepAs={keepAs} person={person} questions={current.questions} busy={busy} onFinish={(answers) => void settle(() => recruitmentApi.answer(id, answers))} />
          ) : current ? (
            <TaskWork
              key={keepAs} keepAs={keepAs} person={person} task={current} busy={busy} codeError={codeError}
              onHand={(code) => void act(() => recruitmentApi.hand(id, current.part, code)).then((next) => next && setCodeError(next.codeError))}
              onHint={() => void act(() => recruitmentApi.hint(id, current.part))}
              onNext={() => void settle(() => recruitmentApi.next(id, current.part))}
            />
          ) : a.canStart && stage ? (
            <Begin stage={stage} busy={busy} onStart={() => void act(() => recruitmentApi.start(id))} />
          ) : (
            <Result application={a} busy={busy} onAgain={() => void again()} />
          )}
          {a.resume && (
            <details className="rounded-xl border border-line px-4 py-3">
              <summary className="cursor-pointer font-medium">{t("recruitment.sentCv")}</summary>
              <div className="mt-4 grid gap-4"><Facts facts={a.resume.facts} /><Written content={a.resume.content} />{a.letter && <p className="max-w-[70ch] border-t border-line pt-4 whitespace-pre-line">{a.letter}</p>}</div>
            </details>
          )}
          {a.canWithdraw && <Withdraw key={state} state={state} busy={busy} onWithdraw={() => void act(() => recruitmentApi.withdraw(id))} />}
        </div>
        <Path stages={stages} going={!a.outcome && state !== "WITHDRAWN"} />
      </div>
    </CompanyFrame>
  );
}

/** One job application, from the draft to the decision. */
export default function ApplicationPage() {
  const { id = "" } = useParams();
  return <ApplicationView key={id} id={id} />;
}
