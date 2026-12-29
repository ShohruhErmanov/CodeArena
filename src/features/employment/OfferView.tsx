import { Check, CircleDashed } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { refreshWallet } from "@/features/economy/store";
import { useI18n } from "@/i18n";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { employmentApi, useOffer, type Offer } from "./api";
import { TermsList } from "./parts";
import { JOB_PATH } from "./paths";

/** The one time to ask for more: what speaks for it, a figure, and afterwards the answer. */
function Ask({ offer: { negotiation, band, pay }, busy, onAsk }: { offer: Offer; busy: boolean; onAsk: (pay: number) => void }) {
  const { t, number } = useI18n();
  const id = useId();
  const [figure, setFigure] = useState(band.min);
  if (!negotiation) return null;
  const { step, asked, answered } = negotiation;
  if (asked !== null && answered !== null) {
    const answer = answered >= asked ? "granted" : answered > band.min ? "part" : "refused";
    return <p className="max-w-[65ch] rounded-lg border border-line px-4 py-3">{t(`employment.offer.ask.${answer}`, { asked: number(asked), answered: number(answered) })}</p>;
  }
  const chosen = Math.max(figure, band.min + step);
  return (
    <details className="rounded-lg border border-line px-4 py-3">
      <summary className="cursor-pointer font-medium">{t("employment.offer.ask.title")}</summary>
      <div className="mt-3 grid justify-items-start gap-4">
        <p className="max-w-[65ch] text-sm text-foreground/85">{t("employment.offer.ask.lead")}</p>
        <ul className="grid gap-1.5 text-sm">
          {negotiation.arguments.map(({ code, shown }) => (
            <li key={code} className="flex gap-2">
              {shown ? <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> : <CircleDashed aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted" />}
              <span>{t(`employment.offer.ask.arguments.${code}`)}<span className="text-muted">, {t(shown ? "employment.offer.ask.shown" : "employment.offer.ask.notShown")}</span></span>
            </li>
          ))}
        </ul>
        <div className="grid w-full max-w-md gap-1.5">
          <label htmlFor={id} className="flex justify-between gap-4 text-sm"><span>{t("employment.offer.ask.amount")}</span><span className="font-semibold tabular-nums">{number(chosen)}</span></label>
          <input id={id} type="range" min={pay + step} max={band.max} step={step} value={chosen} onChange={(e) => setFigure(Number(e.target.value))} aria-valuetext={number(chosen)} className="w-full accent-primary" />
        </div>
        <Button variant="secondary" disabled={busy} onClick={() => onAsk(chosen)}>{t("employment.offer.ask.send", { amount: number(chosen) })}</Button>
      </div>
    </details>
  );
}

/** The offer at the end of an application, and the player's answer to it. */
export function OfferView({ id, onSettled }: { id: string; onSettled: () => void }) {
  const { t, dateTime } = useI18n();
  const { data: offer, error, accept: take, reload } = useOffer(id);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<"accept" | "transfer" | "decline" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const settled = offer !== undefined && offer.state !== "OPEN";
  useEffect(() => {
    // Answered here or in another tab, or its time ran out meanwhile: the application has moved on.
    if (settled) onSettled();
  }, [settled, onSettled]);
  if (!offer) return <p role={error ? "alert" : "status"} className="text-sm text-muted">{error ?? t("recruitment.loading")}</p>;
  const act = async (request: () => Promise<Offer>, moving = false) => {
    setBusy(true);
    setProblem(null);
    try {
      take(await request());
      // Moving closes the open sprint of the old job, and a closed sprint is paid.
      if (moving) refreshWallet();
    } catch (e) {
      setProblem(describeApiError(e));
      if (e instanceof ApiRequestError && e.status === 409) reload();
    } finally {
      setBusy(false);
      setAsking(null);
    }
  };
  if (settled) return <p>{t(offer.state === "ACCEPTED" ? "employment.offer.accepted" : "employment.offer.declined")}</p>;
  return (
    <section className="grid gap-7 rounded-xl border border-line bg-surface-solid p-5 sm:p-6" aria-label={t("employment.offer.title")}>
      <TermsList terms={offer} start={t("employment.offer.startText")} />
      <Ask offer={offer} busy={busy} onAsk={(pay) => void act(() => employmentApi.negotiate(id, pay))} />
      <div className="grid gap-3 border-t border-line pt-5">
        <p className="text-sm">{t("employment.offer.until", { date: dateTime(offer.expiresAt) })}</p>
        {problem && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{problem}</p>}
        {offer.employer && <p className="text-sm">{t("employment.offer.employed", { company: offer.employer })} <Link to={JOB_PATH} className="underline underline-offset-4">{t("employment.offer.myJob")}</Link></p>}
        {asking ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="basis-full">{t(`employment.offer.${asking}Sure`, { company: offer.company.name, employer: offer.employer ?? "" })}</p>
            <Button disabled={busy} onClick={() => void act(() => employmentApi[asking](id), asking === "transfer")}>{t(`employment.offer.${asking}Yes`)}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => setAsking(null)}>{t("employment.offer.back")}</Button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {offer.employer === null
              ? <Button disabled={busy} onClick={() => setAsking("accept")}>{t("employment.offer.accept")}</Button>
              : <Button disabled={busy} onClick={() => setAsking("transfer")}>{t("employment.offer.transfer")}</Button>}
            <Button variant="secondary" disabled={busy} onClick={() => setAsking("decline")}>{t("employment.offer.decline")}</Button>
          </div>
        )}
      </div>
    </section>
  );
}

export const JobLink = () => {
  const { t } = useI18n();
  return <Link to={JOB_PATH} className={buttonVariants()}>{t("employment.job.open")}</Link>;
};
