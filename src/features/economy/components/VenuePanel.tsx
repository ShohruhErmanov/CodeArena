import { Car, Check, Footprints, LoaderCircle, LogIn, PaintBucket, RotateCcw } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ownedSpots, type OwnedSpot } from "@/features/garage/liveSpot";
import { useGarageStore } from "@/features/garage/store";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { useSessionStore } from "@/features/session/sessionStore";
import { PAINTS, type Paint } from "@/features/vehicles/paints";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { JobOffer, ProductCode, Shift, Task, VenueId } from "../api";
import { useJobsStore } from "../jobs";
import { useEconomyStore } from "../store";
import { clock, useNow } from "../useNow";
import { VENUES } from "../venues";
import { jobName, productName } from "../words";
import { Coins } from "./Coins";

const CARD = "rounded-xl border border-line bg-surface-raised p-3.5";

function Problem({ text }: { text: string | null }) {
  return text && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{text}</p>;
}
function Loading() {
  const t = useT();
  return <p role="status" className="flex items-center gap-2 text-sm text-muted"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> {t("economy.loading")}</p>;
}

// ── Jobs ────────────────────────────────────────────────────────────────────────────────────────

function Offer({ offer, taken, full }: { offer: JobOffer; taken: boolean; full: boolean }) {
  const { t, number } = useI18n();
  const { busy, start, serverAhead } = useJobsStore();
  const now = useNow() + serverAhead;
  const pause = offer.availableAt ? Date.parse(offer.availableAt) - now : 0;
  const { from, to } = offer.pay;
  const begin = async () => {
    await start(offer.code);
    // Out on the street the tracker takes over; desk work stays in this window.
    if (offer.kind === "ROUTE" && useJobsStore.getState().shift?.status === "ACTIVE") useInteractionStore.getState().close();
  };
  return (
    <li className={CARD}>
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="font-semibold">{jobName(t, offer.code)}</h4>
        <Badge tone={offer.difficulty === "EASY" ? "success" : "warning"}>{t(`economy.jobs.difficulty.${offer.difficulty}`)}</Badge>
        {offer.by && (
          <span className="flex items-center gap-1 text-xs text-muted">
            {offer.by === "CAR" ? <Car aria-hidden="true" className="size-3.5" /> : <Footprints aria-hidden="true" className="size-3.5" />} {t(`economy.jobs.by.${offer.by}`)}
          </span>
        )}
        <Coins value={to} className="ml-auto font-semibold" />
      </div>
      <p className="mt-1.5 text-sm text-foreground/85">{t(`economy.jobs.${offer.code}.about`, { count: number(offer.steps) })}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={busy || taken || full || offer.left === 0 || pause > 0} onClick={() => void begin()}>{pause > 0 ? t("economy.jobs.pause", { time: clock(pause) }) : t("economy.jobs.start")}</Button>
        <span className="text-xs text-muted tabular-nums">{t("economy.jobs.pay", { from: number(from), to: number(to) })} · {offer.left === 0 ? t("economy.jobs.none") : t("economy.jobs.left", { count: number(offer.left) })}</span>
      </div>
    </li>
  );
}

function TaskView({ task }: { task: Task }) {
  const { t, number } = useI18n();
  const cell = "px-2 py-1 text-right tabular-nums";
  if (task.kind === "CHANGE") {
    return (
      <>
        <p className="text-sm">{t("economy.desk.changeAsk")}</p>
        <table className="mt-2 w-full text-sm">
          <thead className="text-xs text-muted"><tr><th scope="col" className="px-2 text-left font-normal">{t("economy.desk.item")}</th><th scope="col" className={cn(cell, "font-normal")}>{t("economy.desk.price")}</th><th scope="col" className={cn(cell, "font-normal")}>{t("economy.desk.quantity")}</th></tr></thead>
          <tbody>
            {task.items.map((i) => <tr key={i.code} className="border-t border-line"><td className="px-2 py-1">{t(`economy.desk.goods.${i.code}`)}</td><td className={cell}>{number(i.price)}</td><td className={cell}>× {number(i.quantity)}</td></tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-sm font-semibold">{t("economy.desk.paid", { value: number(task.paid) })}</p>
      </>
    );
  }
  return (
    <>
      <p className="text-sm">{t("economy.desk.invoiceAsk")}</p>
      <table className="mt-2 w-full text-sm">
        <thead className="text-xs text-muted"><tr><th scope="col" className="px-2 text-left font-normal">№</th><th scope="col" className={cn(cell, "font-normal")}>{t("economy.desk.quantity")}</th><th scope="col" className={cn(cell, "font-normal")}>{t("economy.desk.price")}</th><th scope="col" className={cn(cell, "font-normal")}>{t("economy.desk.total")}</th></tr></thead>
        <tbody>
          {task.lines.map((l, i) => <tr key={i} className="border-t border-line"><td className="px-2 py-1">{i + 1}</td><td className={cell}>{number(l.quantity)}</td><td className={cell}>{number(l.price)}</td><td className={cell}>{number(l.total)}</td></tr>)}
        </tbody>
      </table>
    </>
  );
}

function DeskWork({ shift }: { shift: Shift }) {
  const { t, number } = useI18n();
  const { busy, wrong, serverAhead, answer, quit, load } = useJobsStore();
  const [value, setValue] = useState("");
  const inputId = useId();
  const left = Date.parse(shift.expiresAt) - (useNow() + serverAhead);
  const over = left <= 0;
  useEffect(() => {
    if (over) void load();
  }, [over, load]);
  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!/^\d{1,7}$/.test(value)) return;
    void answer(Number(value));
    setValue("");
  };
  return (
    <div className={CARD}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <h4 className="font-semibold">{jobName(t, shift.jobCode)}</h4>
        <span className="text-muted tabular-nums">{t("economy.desk.task", { step: number(shift.step + 1), steps: number(shift.steps) })}</span>
        <span className="text-muted tabular-nums">{clock(left)}</span>
        <Coins value={shift.reward} className="ml-auto font-semibold" />
      </div>
      {shift.task && <TaskView task={shift.task} />}
      <form onSubmit={send} className="mt-3 flex flex-wrap items-end gap-2">
        <div className="grid gap-1">
          <label htmlFor={inputId} className="text-xs text-muted">{t(shift.task?.kind === "CHANGE" ? "economy.desk.changeLabel" : "economy.desk.invoiceLabel")}</label>
          <input id={inputId} key={shift.step} autoFocus inputMode="numeric" autoComplete="off" maxLength={7} value={value} onChange={(event) => setValue(event.target.value.replace(/\D/g, ""))} className="h-10 w-32 rounded-md border border-line-strong bg-background px-3 text-base tabular-nums" />
        </div>
        <Button type="submit" className="h-10" disabled={busy || value === ""}>{t("economy.desk.answer")}</Button>
        <Button variant="ghost" className="h-10" disabled={busy} onClick={() => void quit()}>{t("economy.jobs.quit")}</Button>
      </form>
      <p aria-live="polite" className="mt-2 min-h-5 text-sm">
        {wrong && <span className="font-semibold text-accent">{t("economy.desk.wrong")} </span>}
        {shift.maxMistakes !== null && <span className="text-muted">{t("economy.desk.mistakes", { count: number(shift.mistakes), most: number(shift.maxMistakes) })}</span>}
      </p>
    </div>
  );
}

/** What the day still allows: one limit for all side jobs of the city. */
function Today({ here }: { here: readonly JobOffer[] }) {
  const { t, number } = useI18n();
  const today = useJobsStore((s) => s.today);
  if (!today) return null;
  const { earned, limit } = today;
  const left = limit - earned;
  return (
    <p className="text-sm text-muted">
      {left <= 0 ? t("economy.jobs.full") : t("economy.jobs.today", { limit: number(limit), earned: number(earned) })}
      {left > 0 && here.some((o) => o.pay.to > left) && <span className="text-foreground"> {t("economy.jobs.last", { left: number(left) })}</span>}
    </p>
  );
}

function JobBoard({ venue }: { venue: VenueId }) {
  const t = useT();
  const headingId = useId();
  const { offers, today, shift, problem, load, dismiss } = useJobsStore();
  useEffect(() => void load(), [load]);
  const here = offers?.filter((o) => o.venue === venue);
  if (offers && here?.length === 0) return null;
  const own = shift && here?.some((o) => o.code === shift.jobCode) ? shift : null;
  const working = shift?.status === "ACTIVE";
  return (
    <section aria-labelledby={headingId} className="grid gap-2.5">
      <h3 id={headingId} className="text-sm font-semibold">{t("economy.jobs.title")}</h3>
      <Problem text={problem} />
      {!offers && (problem ? <Button variant="secondary" className="justify-self-start" onClick={() => void load()}><RotateCcw /> {t("economy.retry")}</Button> : <Loading />)}
      {own && own.status !== "ACTIVE" && (
        <div role="status" className={cn("flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm", own.status === "COMPLETED" ? "border-success/50 bg-success/10" : "border-danger/50 bg-danger/10")}>
          <span className="flex-1">{t(own.status === "COMPLETED" ? "economy.jobs.done" : "economy.jobs.failed", { name: jobName(t, own.jobCode) })}</span>
          {own.paid !== null && <Coins value={own.paid} className="font-semibold" />}
          <Button size="sm" variant="ghost" onClick={dismiss}>{t("economy.jobs.ok")}</Button>
        </div>
      )}
      {own?.status === "ACTIVE" && own.task ? <DeskWork shift={own} /> : (
        <>
          {working && <p className="text-sm text-muted">{t("economy.jobs.busy", { name: jobName(t, shift.jobCode) })}</p>}
          {here && <Today here={here} />}
          <ul className="grid gap-2.5">{here?.map((offer) => <Offer key={offer.code} offer={offer} taken={working} full={!!today && today.earned >= today.limit} />)}</ul>
        </>
      )}
    </section>
  );
}

// ── Shop and auto service ───────────────────────────────────────────────────────────────────────

function Missing({ price }: { price: number }) {
  const { t, number } = useI18n();
  const balance = useEconomyStore((s) => s.wallet?.balance ?? 0);
  return balance < price && <p className="text-xs text-accent">{t("economy.shop.missing", { missing: number(price - balance) })}</p>;
}

function Shop({ codes }: { codes: readonly ProductCode[] }) {
  const { t, number } = useI18n();
  const headingId = useId();
  const { catalog, wallet, serverAhead, busy, problem, buy, loadCatalog, refresh } = useEconomyStore();
  const [bought, setBought] = useState<ProductCode | null>(null);
  const now = useNow() + serverAhead;
  useEffect(() => void loadCatalog(), [loadCatalog]);
  const retry = () => {
    void loadCatalog();
    void refresh();
  };
  return (
    <section aria-labelledby={headingId} className="grid gap-2.5">
      <h3 id={headingId} className="text-sm font-semibold">{t("economy.shop.title")}</h3>
      <Problem text={problem} />
      {(!catalog || !wallet) && (problem ? <Button variant="secondary" className="justify-self-start" onClick={retry}><RotateCcw /> {t("economy.retry")}</Button> : <Loading />)}
      <ul className="grid gap-2.5">
        {wallet && catalog?.products.filter((p) => codes.includes(p.code)).map((p) => {
          const mine = wallet.effects.filter((e) => e.productCode === p.code);
          const owned = mine.some((e) => e.activeUntil === null);
          const until = Math.max(0, ...mine.map((e) => (e.activeUntil ? Date.parse(e.activeUntil) : 0)));
          return (
            <li key={p.code} className={cn(CARD, "flex flex-wrap items-center gap-3")}>
              <div className="min-w-40 flex-1">
                <h4 className="font-semibold">{productName(t, p.code)}</h4>
                <p className="text-sm text-foreground/85">{t("economy.shop.faster", { percent: p.speedPercent })} · {p.minutes === null ? t("economy.shop.forever") : t("economy.shop.minutes", { value: number(p.minutes) })}</p>
                {until > now && <p role="status" className="text-xs text-success tabular-nums">{t("economy.shop.active", { time: clock(until - now) })}</p>}
                {!owned && <Missing price={p.price} />}
              </div>
              {owned ? (
                <span className="flex items-center gap-1.5 text-sm font-semibold text-success"><Check aria-hidden="true" className="size-4" /> {t("economy.shop.owned")}</span>
              ) : (
                <Button size="sm" disabled={busy || wallet.balance < p.price} onClick={() => void buy(p.code).then((done) => setBought(done ? p.code : null))} aria-label={t("economy.shop.buyName", { name: productName(t, p.code), price: number(p.price) })}>
                  {t("economy.shop.buy")} <Coins value={p.price} className="[&_svg]:text-current" />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {bought && !problem && <p role="status" className="rounded-lg border border-success/50 bg-success/10 px-3 py-2 text-sm">{t("economy.shop.done", { name: productName(t, bought) })}</p>}
    </section>
  );
}

function RepaintShop() {
  const { t, number } = useI18n();
  const headingId = useId();
  const catalog = useEconomyStore((s) => s.catalog);
  const balance = useEconomyStore((s) => s.wallet?.balance ?? 0);
  const unread = useEconomyStore((s) => s.problem);
  const loadCatalog = useEconomyStore((s) => s.loadCatalog);
  const { garage, busy, problem, painted, repaint } = useGarageStore();
  const [picked, setPicked] = useState<Paint | null>(null);
  useEffect(() => void loadCatalog(), [loadCatalog]);
  useEffect(() => useGarageStore.setState({ painted: null, problem: null }), []);
  const at = LOCATIONS_BY_ID.get("auto-service")!.point;
  if (!catalog || !garage) return unread ? <Problem text={unread} /> : <Loading />;
  const { price, colors, radius } = catalog.repaint;
  // Of the player's cars the one that stands nearest to the service.
  const away = (c: OwnedSpot) => Math.hypot(c.x - at[0], c.z - at[1]);
  const spot = ownedSpots(garage).sort((a, b) => away(a) - away(b))[0];
  const car = spot?.vehicle;
  const here = spot !== undefined && away(spot) <= radius;
  const now = car?.paint ?? "factory";
  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h3 id={headingId} className="flex items-center gap-2 text-sm font-semibold"><PaintBucket aria-hidden="true" className="size-4 text-primary" /> {t("economy.paint.title")} <Coins value={price} className="ml-auto" /></h3>
      {!car ? <p className="text-sm text-foreground/85">{t(garage.vehicles.length === 0 ? "economy.paint.noCar" : "economy.paint.stored")}</p> : (
        <>
          <p className="text-sm text-foreground/85">{here ? t("economy.paint.pick", { name: car.model.name }) : t("economy.paint.bring", { name: car.model.name })}</p>
          <div role="group" aria-label={t("economy.paint.colours")} className="flex flex-wrap gap-2">
            {(Object.keys(PAINTS) as Paint[]).filter((c) => colors.includes(c)).map((c) => (
              <button key={c} type="button" aria-pressed={picked === c} disabled={c === now} onClick={() => setPicked(c)} className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm disabled:opacity-50", picked === c ? "border-primary bg-primary/20" : "border-line hover:border-line-strong")}>
                <span aria-hidden="true" className="size-4 rounded-full border border-white/40" style={{ background: PAINTS[c] ?? "conic-gradient(#999,#eee,#555,#999)" }} />
                {t(`economy.paint.names.${c}`)}{c === now && ` · ${t("economy.paint.now")}`}
              </button>
            ))}
          </div>
          {problem && <Problem text={"local" in problem ? t(`garage.problems.${problem.local}`) : problem.text} />}
          {painted === car.id && <p role="status" className="rounded-lg border border-success/50 bg-success/10 px-3 py-2 text-sm">{t("economy.paint.done", { name: car.model.name })}</p>}
          <div>
            <Button disabled={busy || !here || !picked || picked === now || balance < price} onClick={() => picked && void repaint(car, picked)}>{t("economy.paint.do", { price: number(price) })}</Button>
            <Missing price={price} />
          </div>
        </>
      )}
    </section>
  );
}

/** What one can do at a place of the economy: work, buy, have the car painted. Shown inside the location's panel. */
export default function VenuePanel({ venue }: { venue: VenueId }) {
  const t = useT();
  const status = useSessionStore((s) => s.status);
  const balance = useEconomyStore((s) => s.wallet?.balance);
  const { products, repaint } = VENUES[venue];
  if (status !== "authenticated") {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link to={`/signin?next=${encodeURIComponent("/")}`} className={buttonVariants()}><LogIn /> {t("common.nav.signIn")}</Link>
        <p className="text-sm text-muted">{t(status === "offline" ? "common.nav.offlineTitle" : "economy.signInNote")}</p>
      </div>
    );
  }
  return (
    <div className="mt-5 grid gap-6">
      {balance !== undefined && <p className="text-sm text-muted">{t("economy.wallet.balance")}: <Coins value={balance} className="font-semibold text-foreground" /></p>}
      <JobBoard venue={venue} />
      {products.length > 0 && <Shop codes={products} />}
      {repaint && <RepaintShop />}
    </div>
  );
}
