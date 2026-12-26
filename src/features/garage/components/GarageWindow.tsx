import { CarFront, Check, LoaderCircle, LogIn, MessageCircle, RotateCcw, Warehouse, X } from "lucide-react";
import { lazy, Suspense, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Button, buttonVariants } from "@/components/ui/button";
import { Coins } from "@/features/economy/components/Coins";
import { useEconomyStore } from "@/features/economy/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { OwnedCarCode } from "@/three/loaders/assetRegistry";
import type { Currency, OwnedVehicle, VehicleModel } from "../api";
import { useGarageStore, type GarageView } from "../store";

const CarPreview = lazy(() => import("./CarPreview"));
const SIGN_IN = `/signin?next=${encodeURIComponent("/")}`;

const useSignedIn = () => useSessionStore((s) => s.status === "authenticated");

function Preview({ model, paint = null }: { model: VehicleModel; paint?: string | null }) {
  const t = useT();
  return (
    <div className="relative h-[34dvh] min-h-44 shrink-0 overflow-hidden rounded-xl border border-line bg-[radial-gradient(ellipse_at_50%_75%,#24365e,#0d1427_70%)] md:h-auto md:min-h-64 md:flex-1">
      <ErrorBoundary fallback={<p role="alert" className="absolute inset-0 grid place-content-center p-4 text-center text-sm">{t("garage.shop.previewFailed")}</p>}>
        <Suspense fallback={<LoaderCircle aria-hidden="true" className="absolute top-1/2 left-1/2 size-6 -translate-1/2 text-muted motion-safe:animate-spin" />}>
          <CarPreview code={model.code} paint={paint} label={t("garage.shop.preview", { name: model.name })} />
        </Suspense>
      </ErrorBoundary>
    </div>
  );
}

function Balance() {
  const { t, number } = useI18n();
  const balance = useGarageStore((s) => s.garage?.xpBalance);
  const coins = useEconomyStore((s) => s.wallet?.balance);
  const chip = "rounded-full border px-3 py-1 text-sm font-semibold whitespace-nowrap tabular-nums";
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {coins !== undefined && <p className={cn(chip, "border-[#ffc93c]/45 bg-[#ffc93c]/10")}><Coins value={coins} /></p>}
      {balance !== undefined && <p className={cn(chip, "border-primary/40 bg-primary/15 max-sm:hidden")}>{t("garage.balance", { value: number(balance) })}</p>}
    </div>
  );
}

function ProblemNote() {
  const t = useT();
  const problem = useGarageStore((s) => s.problem);
  if (!problem) return null;
  return (
    <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">
      {"local" in problem ? t(`garage.problems.${problem.local}`) : problem.text}
    </p>
  );
}

/** Until the lists have come: a spinner, or the reason and another try. */
function Waiting() {
  const t = useT();
  const failed = useGarageStore((s) => s.problem !== null);
  const load = useGarageStore((s) => s.load);
  if (!failed) return <p role="status" className="flex items-center gap-2 p-6 text-sm text-muted"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> {t("garage.loading")}</p>;
  return (
    <div className="grid justify-items-start gap-3 p-6">
      <p className="max-w-[60ch] leading-relaxed">{t("garage.failed")}</p>
      <ProblemNote />
      <Button variant="secondary" onClick={() => void load()}><RotateCcw /> {t("garage.retry")}</Button>
    </div>
  );
}

const CHOICE = "flex w-full items-center gap-3 rounded-lg border border-line px-3 py-2.5 text-left text-sm hover:border-line-strong hover:bg-white/5";

/** Somebody of the staff: a welcome, and what one can ask of them. */
function Talk({ view }: { view: Extract<GarageView, { kind: "talk" }> }) {
  const { t, number } = useI18n();
  const catalog = useGarageStore((s) => s.catalog);
  const [open, close] = [useGarageStore((s) => s.open), useGarageStore((s) => s.close)];
  const [asking, setAsking] = useState(false);
  const [about, setAbout] = useState<VehicleModel | null>(null);
  const brand = t(`garage.brands.${view.brand}`);
  const shop = (model: OwnedCarCode | null) => open({ kind: "shop", brand: view.brand, model });
  const says = about
    ? `${t(`garage.models.${about.code}`)} ${t("garage.talk.price", { price: number(about.priceCoins), xp: number(about.priceXp) })}`
    : asking ? t("garage.talk.which") : t(`garage.talk.welcome.${view.role}`, { brand });
  return (
    <div className="overflow-y-auto p-4 sm:p-5">
      <p aria-live="polite" className="rounded-xl rounded-tl-sm border border-line bg-surface-raised px-4 py-3 text-base leading-relaxed">{says}</p>
      <ul className="mt-4 grid gap-2">
        {asking && !about && catalog?.filter((m) => m.brand === view.brand).map((m) => (
          <li key={m.code}><button type="button" className={CHOICE} onClick={() => setAbout(m)}><CarFront aria-hidden="true" className="size-4 text-primary" /> {m.name}</button></li>
        ))}
        {about && <li><button type="button" className={CHOICE} onClick={() => shop(about.code)}><CarFront aria-hidden="true" className="size-4 text-primary" /> {t("garage.talk.show")}</button></li>}
        {!asking && (
          <>
            <li><button type="button" className={CHOICE} onClick={() => shop(null)}><CarFront aria-hidden="true" className="size-4 text-primary" /> {view.role === "manager" ? t("garage.talk.buy") : t("garage.talk.view")}</button></li>
            <li><button type="button" className={CHOICE} onClick={() => setAsking(true)}><MessageCircle aria-hidden="true" className="size-4 text-primary" /> {t("garage.talk.ask")}</button></li>
            <li><button type="button" className={CHOICE} onClick={() => open({ kind: "garage", vehicleId: null })}><Warehouse aria-hidden="true" className="size-4 text-primary" /> {t("garage.talk.garage")}</button></li>
          </>
        )}
        {asking && !catalog && <Waiting />}
      </ul>
      <Button variant="ghost" className="mt-3" onClick={() => (about ? setAbout(null) : asking ? setAsking(false) : close())}>
        {asking ? t("garage.talk.back") : t("garage.talk.bye")}
      </Button>
    </div>
  );
}

/** Price, and everything between wanting the car and owning it. */
function Purchase({ model, owned }: { model: VehicleModel; owned: OwnedVehicle | undefined }) {
  const { t, number } = useI18n();
  const signedIn = useSignedIn();
  const { garage, busy, bought, buy, spawn, open } = useGarageStore();
  const coins = useEconomyStore((s) => s.wallet?.balance);
  const walletProblem = useEconomyStore((s) => s.problem);
  const load = useGarageStore((s) => s.load);
  const failed = useGarageStore((s) => s.problem !== null);
  const [confirming, setConfirming] = useState<Currency | null>(null);

  if (owned) {
    return (
      <div className="grid gap-3">
        {bought === owned.id && (
          <p role="status" className="flex items-start gap-2 rounded-lg border border-success/50 bg-success/10 px-3 py-2 text-sm">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" /> {t("garage.shop.done", { name: model.name, plate: owned.plate })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void spawn(owned)}><CarFront /> {t("garage.garage.spawn")}</Button>
          <Button variant="secondary" onClick={() => open({ kind: "garage", vehicleId: owned.id })}><Warehouse /> {t("garage.shop.toGarage")}</Button>
        </div>
      </div>
    );
  }
  if (!signedIn) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link to={SIGN_IN} className={buttonVariants()}><LogIn /> {t("garage.shop.signIn")}</Link>
        <p className="text-sm text-muted">{t("garage.shop.signInNote")}</p>
      </div>
    );
  }
  const again = <Button variant="secondary" onClick={() => void load()}><RotateCcw /> {t("garage.retry")}</Button>;
  // The reason is told just above.
  if (!garage) return failed ? <div>{again}</div> : <p role="status" className="text-sm text-muted">{t("garage.loading")}</p>;
  const offers = {
    COINS: { price: model.priceCoins, left: (coins ?? 0) - model.priceCoins },
    XP: { price: model.priceXp, left: garage.xpBalance - model.priceXp },
  };
  const chosen = confirming && offers[confirming];
  if (chosen && chosen.left >= 0) {
    return (
      <div role="group" aria-label={t("garage.shop.confirmTitle", { name: model.name })} className="rounded-xl border border-primary/50 bg-primary/10 p-4">
        <p className="font-semibold">{t("garage.shop.confirmTitle", { name: model.name })}</p>
        <p className="mt-1 text-sm text-foreground/85">{t(`garage.shop.confirm.${confirming}`, { price: number(chosen.price), left: number(chosen.left) })}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button autoFocus disabled={busy} onClick={() => void buy(model.code, confirming)}>{busy ? t("garage.shop.buying") : t("garage.shop.confirmYes")}</Button>
          <Button variant="secondary" disabled={busy} onClick={() => setConfirming(null)}>{t("garage.shop.cancel")}</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="grid justify-items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {(["COINS", "XP"] as const).map((currency) => (
          <Button key={currency} variant={currency === "COINS" ? "default" : "secondary"} disabled={offers[currency].left < 0} onClick={() => setConfirming(currency)}>
            {t(`garage.shop.buy.${currency}`, { price: number(offers[currency].price) })}
          </Button>
        ))}
      </div>
      {coins === undefined && walletProblem && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <p>{t("garage.shop.noWallet")} {walletProblem}</p>
          {again}
        </div>
      )}
      {coins !== undefined && offers.COINS.left < 0 && <p className="text-sm text-accent">{t("garage.shop.missing", { missing: number(-offers.COINS.left), xp: number(Math.max(0, -offers.XP.left)) })}</p>}
    </div>
  );
}

function Shop({ view }: { view: Extract<GarageView, { kind: "shop" }> }) {
  const { t, number } = useI18n();
  const catalog = useGarageStore((s) => s.catalog);
  const garage = useGarageStore((s) => s.garage);
  const open = useGarageStore((s) => s.open);
  if (!catalog) return <Waiting />;
  const models = catalog.filter((m) => m.brand === view.brand);
  const model = models.find((m) => m.code === view.model) ?? models[0];
  if (!model) return <p className="p-6 leading-relaxed">{t("garage.shop.empty")}</p>;
  const ownedOf = (code: string) => garage?.vehicles.find((v) => v.model.code === code);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5 md:flex-row">
      <nav aria-label={t("garage.shop.list")} className="order-last shrink-0 md:order-none md:w-60 md:overflow-y-auto">
        <ul className="grid gap-2">
          {models.map((m) => (
            <li key={m.code}>
              <button
                type="button"
                aria-current={m === model ? "true" : undefined}
                onClick={() => open({ ...view, model: m.code })}
                className={cn("w-full rounded-lg border px-3 py-2.5 text-left hover:bg-white/5", m === model ? "border-primary bg-primary/15" : "border-line")}
              >
                <span className="block text-xs text-muted">{t(`garage.categories.${m.category}`)}</span>
                <span className="block font-semibold">{m.name}</span>
                <span className={cn("mt-0.5 block text-sm tabular-nums", ownedOf(m.code) ? "text-success" : "text-foreground/80")}>
                  {ownedOf(m.code) ? t("garage.shop.owned") : <><Coins value={m.priceCoins} /> · {t("garage.shop.price", { value: number(m.priceXp) })}</>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <section aria-label={model.name} className="flex min-w-0 shrink-0 flex-col gap-4 md:flex-1 md:shrink">
        <Preview model={model} />
        <div>
          <p className="text-sm text-muted">{t(`garage.brands.${model.brand}`)} · {t(`garage.categories.${model.category}`)}</p>
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="font-display text-2xl leading-tight font-semibold tracking-wide">{model.name}</h3>
            <p className="font-display text-xl font-semibold tabular-nums"><Coins value={model.priceCoins} /> <span className="text-base font-normal text-muted">{t("garage.shop.or", { value: number(model.priceXp) })}</span></p>
          </div>
          <p className="mt-1.5 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{t(`garage.models.${model.code}`)}</p>
        </div>
        <ProblemNote />
        <Purchase key={model.code} model={model} owned={ownedOf(model.code)} />
      </section>
    </div>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{name}</dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  );
}

function MyGarage({ vehicleId }: { vehicleId: string | null }) {
  const { t, number, date } = useI18n();
  const signedIn = useSignedIn();
  const { garage, busy, open, spawn, park } = useGarageStore();
  if (!signedIn) {
    return (
      <div className="grid justify-items-start gap-3 p-6">
        <p>{t("garage.garage.signIn")}</p>
        <Link to={SIGN_IN} className={buttonVariants()}><LogIn /> {t("common.nav.signIn")}</Link>
      </div>
    );
  }
  if (!garage) return <Waiting />;
  const { vehicles } = garage;
  const vehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];
  if (!vehicle) return <p className="max-w-[60ch] p-6 leading-relaxed">{t("garage.garage.empty")}</p>;
  const statusOf = (v: OwnedVehicle) => (v.status === "ACTIVE" ? t("garage.garage.active") : t("garage.garage.stored"));
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5 md:flex-row">
      <ul className="order-last grid shrink-0 content-start gap-2 md:order-none md:w-60 md:overflow-y-auto">
        {vehicles.map((v) => (
          <li key={v.id}>
            <button
              type="button"
              aria-current={v === vehicle ? "true" : undefined}
              onClick={() => open({ kind: "garage", vehicleId: v.id })}
              className={cn("w-full rounded-lg border px-3 py-2.5 text-left hover:bg-white/5", v === vehicle ? "border-primary bg-primary/15" : "border-line")}
            >
              <span className="block text-xs text-muted">{t(`garage.brands.${v.model.brand}`)}</span>
              <span className="block font-semibold">{v.model.name}</span>
              <span className={cn("mt-0.5 block text-sm", v.status === "ACTIVE" ? "text-success" : "text-muted")}>{statusOf(v)}</span>
            </button>
          </li>
        ))}
      </ul>
      <section aria-label={vehicle.model.name} className="flex min-w-0 shrink-0 flex-col gap-4 md:flex-1 md:shrink">
        <Preview model={vehicle.model} paint={vehicle.paint} />
        <div>
          <p className="text-sm text-muted">{t(`garage.brands.${vehicle.model.brand}`)}</p>
          <h3 className="font-display text-2xl leading-tight font-semibold tracking-wide">{vehicle.model.name}</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Fact name={t("garage.garage.plate")}><span className="font-mono">{vehicle.plate}</span></Fact>
            <Fact name={t("garage.garage.status")}>{statusOf(vehicle)}</Fact>
            <Fact name={t("garage.garage.bought")}>{date(vehicle.purchasedAt)}</Fact>
            <Fact name={t("garage.garage.paid")}>{vehicle.paidWith === "COINS" ? <Coins value={vehicle.purchasePrice} /> : t("garage.shop.price", { value: number(vehicle.purchasePrice) })}</Fact>
          </dl>
        </div>
        <ProblemNote />
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => void spawn(vehicle)}><CarFront /> {vehicle.status === "ACTIVE" ? t("garage.garage.again") : t("garage.garage.spawn")}</Button>
          {vehicle.status === "ACTIVE" && <Button variant="secondary" disabled={busy} onClick={() => void park(vehicle)}><Warehouse /> {t("garage.garage.park")}</Button>}
        </div>
        <p className="text-sm text-muted">{t("garage.garage.kept")}</p>
      </section>
    </div>
  );
}

/** The one window of dealerships and garage. The player stands still while it is open (garage store). */
export default function GarageWindow({ view }: { view: GarageView }) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const close = useGarageStore((s) => s.close);
  const talking = view.kind === "talk";

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [close]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    // The game listens on window; only Escape is for it as well.
    if (event.key !== "Escape") event.stopPropagation();
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)")];
    const edge = event.shiftKey ? stops[0] : stops.at(-1);
    if (document.activeElement !== edge && !(event.shiftKey && document.activeElement === event.currentTarget)) return;
    event.preventDefault();
    (event.shiftKey ? stops.at(-1) : stops[0])?.focus();
  };

  return (
    <div className={cn("fixed inset-0 z-40 flex justify-center p-0 sm:p-6", talking ? "items-end sm:pb-10" : "items-center bg-background/70 backdrop-blur-sm")} onClick={(event) => event.target === event.currentTarget && close()}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full flex-col overflow-hidden border border-line bg-surface-solid shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none",
          talking ? "max-h-[80dvh] max-w-xl rounded-t-2xl sm:rounded-2xl" : "h-dvh max-w-5xl sm:h-[min(46rem,100%)] sm:rounded-2xl",
        )}
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
          <h2 id={titleId} className="min-w-0 flex-1 truncate font-display text-lg font-semibold tracking-wide sm:text-xl">
            {view.kind === "garage" ? t("garage.garage.title") : view.kind === "shop" ? t("garage.shop.title", { brand: t(`garage.brands.${view.brand}`) }) : t(`garage.roles.${view.role}`)}
          </h2>
          {!talking && <Balance />}
          <Button variant="outline" size="icon" onClick={close} aria-label={t("common.close")} title={`${t("common.close")} (Esc)`}><X /></Button>
        </header>
        {view.kind === "talk" ? <Talk key={view.staffId} view={view} /> : view.kind === "shop" ? <Shop view={view} /> : <MyGarage vehicleId={view.vehicleId} />}
      </div>
    </div>
  );
}

