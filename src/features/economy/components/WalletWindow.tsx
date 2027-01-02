import { ArrowDownLeft, ArrowUpRight, Coins as CoinsIcon, LoaderCircle, MapPin, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { navigateTo } from "@/features/navigation/destination";
import { PROPERTY_PATH } from "@/features/ownership/paths";
import { useI18n, useT } from "@/i18n";
import { placeText } from "@/i18n/world";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { economyApi, type CoinTransaction } from "../api";
import { useEconomyStore, type WalletTab } from "../store";
import { LOTS } from "@/features/world/openworld/dealerships/lots";
import { clock, useNow } from "../useNow";
import { VENUE_IDS } from "../venues";
import { productName, signed, transactionText } from "../words";

const TABS: readonly WalletTab[] = ["overview", "income", "purchases", "places"];

function Rows({ transactions }: { transactions: readonly CoinTransaction[] }) {
  const { t, number, dateTime } = useI18n();
  return (
    <ul className="grid gap-1.5">
      {transactions.map((x) => {
        const Icon = x.amount < 0 ? ArrowUpRight : ArrowDownLeft;
        return (
          <li key={x.id} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", x.amount < 0 ? "bg-accent/15 text-accent" : "bg-success/15 text-success")}><Icon aria-hidden="true" className="size-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{transactionText(t, x)}</p>
              <p className="text-xs text-muted">{t(`economy.types.${x.type}`)} · <time dateTime={x.createdAt}>{dateTime(x.createdAt)}</time></p>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <p className={cn("text-sm font-semibold", x.amount < 0 ? "text-accent" : "text-success")}>{signed(number, x.amount)}</p>
              <p className="text-xs text-muted" title={t("economy.wallet.after")}><span className="sr-only">{t("economy.wallet.after")}: </span>{number(x.balanceAfter)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Effects() {
  const t = useT();
  const effects = useEconomyStore((s) => s.wallet!.effects);
  const ahead = useEconomyStore((s) => s.serverAhead);
  const now = useNow() + ahead;
  const left = effects.filter((e) => e.activeUntil === null || Date.parse(e.activeUntil) > now);
  if (left.length === 0) return null;
  return (
    <ul aria-label={t("economy.wallet.effects")} className="flex flex-wrap gap-2 text-sm">
      {left.map((e) => (
        <li key={`${e.productCode}:${e.activeUntil}`} className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 tabular-nums">
          {productName(t, e.productCode)} · {t("economy.shop.faster", { percent: e.speedPercent })}{e.activeUntil !== null && ` · ${clock(Date.parse(e.activeUntil) - now)}`}
        </li>
      ))}
    </ul>
  );
}

function Overview() {
  const { t, number } = useI18n();
  const wallet = useEconomyStore((s) => s.wallet)!;
  return (
    <div className="grid gap-4">
      <div className="rounded-xl border border-[#ffc93c]/35 bg-[linear-gradient(120deg,rgb(255_201_60/0.16),transparent_65%)] p-4 sm:p-5">
        <p className="text-sm text-muted">{t("economy.wallet.balance")}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2.5 font-display text-4xl font-semibold tracking-wide tabular-nums">
          <CoinsIcon aria-hidden="true" className="size-8 text-[#ffc93c]" /> {number(wallet.balance)} <span className="text-base font-normal text-muted">{t("economy.currency")}</span>
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          {([["opening", wallet.openingBalance], ["earned", wallet.totalEarned], ["spent", wallet.totalSpent]] as const).map(([key, value]) => (
            <div key={key}>
              <dt className="text-xs text-muted">{t(`economy.wallet.${key}`)}</dt>
              <dd className={cn("font-semibold tabular-nums", key === "earned" && "text-success", key === "spent" && "text-accent")}>{number(value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Effects />
      <section aria-labelledby="recent-transactions" className="grid gap-2">
        <h3 id="recent-transactions" className="text-sm font-semibold">{t("economy.wallet.recent")}</h3>
        <Rows transactions={wallet.recent} />
      </section>
    </div>
  );
}

/** Income or payments, page after page. Mounted anew when a transaction is added (key), so the pages never shift. */
function History({ direction }: { direction: "IN" | "OUT" }) {
  const t = useT();
  const [items, setItems] = useState<CoinTransaction[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    economyApi.transactions(direction, page).then(
      (result) => {
        if (!current) return;
        setItems((before) => (page === 1 ? result.items : [...(before ?? []), ...result.items]));
        setTotal(result.meta.total);
        setProblem(null);
      },
      (error: unknown) => current && setProblem(describeApiError(error)),
    );
    return () => {
      current = false;
    };
  }, [direction, page]);
  if (problem) return <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{problem}</p>;
  if (!items) return <Loading />;
  if (items.length === 0) return <p className="py-6 text-center text-sm text-muted">{t(direction === "OUT" ? "economy.wallet.noPurchases" : "economy.wallet.noIncome")}</p>;
  return (
    <div className="grid gap-3">
      <Rows transactions={items} />
      {items.length < total && <Button variant="secondary" className="justify-self-center" onClick={() => setPage(Math.floor(items.length / 20) + 1)}>{t("economy.wallet.more")}</Button>}
    </div>
  );
}

function Loading() {
  const t = useT();
  return <p role="status" className="flex items-center justify-center gap-2 p-6 text-sm text-muted"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> {t("economy.loading")}</p>;
}

/** Where coins are earned and spent, each with its way in the GPS. */
function Places() {
  const t = useT();
  const navigate = useNavigate();
  const close = useEconomyStore((s) => s.close);
  const go = (id: string) => {
    const place = LOCATIONS_BY_ID.get(id)!;
    navigateTo({ kind: "location", id, x: place.point[0], z: place.point[1] });
    close();
    void navigate("/");
  };
  return (
    <div className="grid gap-3">
      <p className="text-sm text-foreground/85">{t("economy.wallet.placesNote")}</p>
      <ul className="grid gap-2">
        {[...VENUE_IDS, ...LOTS.map((lot) => lot.id)].map((id) => {
          const place = LOCATIONS_BY_ID.get(id);
          if (!place) return null;
          return (
            <li key={id} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{placeText(t, id, "name", place.name)}</p>
                <p className="text-sm text-muted">{placeText(t, id, "summary", place.summary)}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => go(id)}><MapPin /> {t("economy.wallet.go")}</Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Balance, history and places. In the city the player stands still while it is open (economy store). */
export default function WalletWindow({ tab }: { tab: WalletTab }) {
  const t = useT();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const [open, close, refresh] = [useEconomyStore((s) => s.open), useEconomyStore((s) => s.close), useEconomyStore((s) => s.refresh)];
  const newest = useEconomyStore((s) => s.wallet?.recent[0]?.id);
  const problem = useEconomyStore((s) => s.problem);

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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/70 backdrop-blur-sm sm:p-6" onClick={(event) => event.target === event.currentTarget && close()}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={onKeyDown} className="flex h-dvh w-full max-w-2xl flex-col overflow-hidden border border-line bg-surface-solid shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none sm:h-[min(42rem,100%)] sm:rounded-2xl">
        <header className="flex shrink-0 items-center gap-3 px-4 pt-3 sm:px-5">
          <h2 id={titleId} className="min-w-0 flex-1 truncate font-display text-xl font-semibold tracking-wide">{t("economy.wallet.title")}</h2>
          <Button variant="outline" size="icon" onClick={close} aria-label={t("common.close")} title={`${t("common.close")} (Esc)`}><X /></Button>
        </header>
        <nav aria-label={t("economy.wallet.sections")} className="flex shrink-0 gap-1 overflow-x-auto [scrollbar-width:none] border-b border-line px-3 pt-2 sm:px-4">
          {TABS.map((id) => (
            <button key={id} type="button" aria-current={id === tab ? "page" : undefined} onClick={() => open(id)} className={cn("border-b-2 px-2.5 py-2 text-sm whitespace-nowrap", id === tab ? "border-[#ffc93c] font-semibold" : "border-transparent text-muted hover:text-foreground")}>
              {t(`economy.wallet.tabs.${id}`)}
            </button>
          ))}
        </nav>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "places" ? <Places /> : newest === undefined ? (
            problem ? <div role="alert" className="grid justify-items-start gap-3 text-sm">{problem}<Button variant="secondary" onClick={() => void refresh()}><RotateCcw /> {t("economy.retry")}</Button></div> : <Loading />
          ) : tab === "overview" ? <Overview /> : (
            <div className="grid gap-4">
              {tab === "purchases" && <Link to={PROPERTY_PATH} onClick={close} className="justify-self-start text-sm text-blue-200 underline-offset-4 hover:underline">{t("ownership.open")}</Link>}
              <History key={`${tab}:${newest}`} direction={tab === "income" ? "IN" : "OUT"} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
