import { lazy, Suspense, useEffect, useState } from "react";
import { useSessionStore } from "@/features/session/sessionStore";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useJobsStore } from "../jobs";
import { refreshWallet, useEconomyStore } from "../store";
import { signed, transactionText } from "../words";

const WalletWindow = lazy(() => import("./WalletWindow"));
const NEWS_MS = 5000;

/** Wallet and shift follow the account; coming back to the page shows what changed meanwhile (a mentor's approval, another tab). */
function useAccountWallet(): void {
  const userId = useSessionStore((s) => (s.status === "authenticated" ? (s.user?.id ?? null) : null));
  useEffect(() => {
    if (!userId) return;
    void useEconomyStore.getState().refresh();
    void useJobsStore.getState().load();
    const onShow = () => document.visibilityState === "visible" && refreshWallet();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      useEconomyStore.getState().forget();
      useJobsStore.getState().forget();
    };
  }, [userId]);
}

/** "+320 CA Coins · Courier" for a few seconds. */
function CoinNews({ onWorld }: { onWorld: boolean }) {
  const { t, number } = useI18n();
  const news = useEconomyStore((s) => s.news);
  const [over, setOver] = useState(0);
  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setOver(news.serial), NEWS_MS);
    return () => clearTimeout(timer);
  }, [news]);
  const shown = news && news.serial !== over ? news : null;
  return (
    <div role="status" className={cn("pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4", onWorld ? "top-13 md:top-4" : "top-16")}>
      {shown && (
        <p key={shown.serial} className={cn("coin-news max-w-[min(30rem,100%)] rounded-xl border bg-surface-solid px-4 py-2 text-center text-sm shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)]", shown.amount < 0 ? "border-accent/50" : "border-success/50")}>
          <strong className={cn("tabular-nums", shown.amount < 0 ? "text-accent" : "text-success")}>
            {signed(number, shown.amount)} {t("economy.currency")}
          </strong>
          <span className="text-foreground/85"> · {shown.transactions.map((x) => transactionText(t, x)).join(", ")}</span>
        </p>
      )}
    </div>
  );
}

/** On every page: keeps the wallet up to date, tells what came and went, and holds the wallet window. */
export function EconomyLayer({ onWorld }: { onWorld: boolean }) {
  const view = useEconomyStore((s) => s.view);
  useAccountWallet();
  return (
    <>
      <CoinNews onWorld={onWorld} />
      {view && (
        <Suspense fallback={null}>
          <WalletWindow tab={view} />
        </Suspense>
      )}
    </>
  );
}
