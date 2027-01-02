import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { HomeCode } from "@/features/career/api";
import type { ProductCode } from "@/features/economy/api";
import { Coins } from "@/features/economy/components/Coins";
import { productName, transactionText } from "@/features/economy/words";
import type { FurnitureCode } from "@/features/housing/api";
import { useI18n, useT, type TFunction } from "@/i18n";
import { describeApiError } from "@/lib/api/client";
import { purchasesPage, type OwnedThing, type Purchase } from "./api";

function thingName(t: TFunction, { kind, code, name }: OwnedThing): string {
  switch (kind) {
    case "HOME":
      return t(`housing.homes.${code as HomeCode}.name`);
    case "FURNITURE":
      return t(`housing.items.${code as FurnitureCode}`);
    case "PRODUCT":
      return productName(t, code as ProductCode);
    default:
      return name;
  }
}

/** What was paid, in the currency it was paid in. */
function Paid({ amount, currency }: { amount: number; currency: "COINS" | "XP" }) {
  const { t, number } = useI18n();
  return currency === "COINS" ? <Coins value={amount} className="font-semibold" /> : <span className="font-semibold tabular-nums">{t("ownership.xp", { value: number(amount) })}</span>;
}

/** Whether it is in use, where that can be said of it. A home one does not live in and furniture put away need no word. */
function State({ thing: { kind, active } }: { thing: OwnedThing }) {
  const t = useT();
  if (kind === "VEHICLE") return <Badge tone={active ? "success" : "neutral"}>{t(active ? "garage.garage.active" : "garage.garage.stored")}</Badge>;
  if (!active) return null;
  return <Badge tone="success">{t(kind === "HOME" ? "housing.current" : "housing.placed")}</Badge>;
}

export function ThingList({ things }: { things: readonly OwnedThing[] }) {
  const { t, date } = useI18n();
  return (
    <ul className="divide-y divide-line border-y border-line">
      {things.map((thing) => (
        <li key={thing.id} className="flex items-start justify-between gap-x-5 py-3">
          <div className="grid min-w-0 gap-1">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">{thingName(t, thing)} <State thing={thing} /></p>
            {thing.plate && <p className="text-sm text-muted"><span className="sr-only">{t("garage.garage.plate")}: </span><span className="font-mono">{thing.plate}</span></p>}
          </div>
          <div className="shrink-0 text-right text-sm">
            {thing.source === "GRANTED" ? <p className="font-semibold">{t("ownership.granted")}</p> : <p><Paid amount={thing.price} currency={thing.currency} /></p>}
            <p className="text-muted"><time dateTime={thing.acquiredAt}>{date(thing.acquiredAt)}</time></p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Payments in both currencies, page after page. */
export function PurchaseHistory() {
  const { t, dateTime } = useI18n();
  const [rows, setRows] = useState<Purchase[] | null>(null);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    purchasesPage(page).then(
      ({ items, meta }) => {
        if (!current) return;
        // Something bought in another tab moves the pages: what is already here is not shown twice.
        setRows((before) => [...(before ?? []), ...items.filter((x) => !before?.some((b) => b.id === x.id))]);
        setMore(meta.page * meta.pageSize < meta.total);
        setProblem(null);
      },
      (error: unknown) => current && setProblem(describeApiError(error)),
    );
    return () => {
      current = false;
    };
  }, [page, tries]);
  return (
    <div className="grid gap-4">
      {rows?.length === 0 && <p className="text-muted">{t("economy.wallet.noPurchases")}</p>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((p) => (
            <li key={p.id} className="flex items-start justify-between gap-x-5 py-2.5">
              <div className="min-w-0">
                <p>{transactionText(t, p)}</p>
                <p className="text-sm text-muted"><time dateTime={p.at}>{dateTime(p.at)}</time></p>
              </div>
              <p className="shrink-0 text-sm"><Paid amount={p.amount} currency={p.currency} /></p>
            </li>
          ))}
        </ul>
      )}
      {problem ? (
        <div role="alert" className="grid justify-items-start gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{problem}<Button size="sm" variant="secondary" onClick={() => setTries((n) => n + 1)}>{t("economy.retry")}</Button></div>
      ) : !rows ? <p role="status" className="text-sm text-muted">{t("common.loading")}</p>
        : more && <Button variant="secondary" className="justify-self-start" onClick={() => setPage(page + 1)}>{t("economy.wallet.more")}</Button>}
    </div>
  );
}
