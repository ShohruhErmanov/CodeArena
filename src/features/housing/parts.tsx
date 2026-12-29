import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Coins } from "@/features/economy/components/Coins";
import { useEconomyStore } from "@/features/economy/store";
import type { SlotCode } from "@/features/interiors/types";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { housingApi, type FurnitureOffer, type HomeOffer, type Housing } from "./api";
import { useHousingStore } from "./store";

/** The order of the shop: the desk first, then the room around it. */
const SLOT_ORDER: readonly SlotCode[] = ["computer", "monitor", "chair", "seat", "rug", "plant", "lamp", "wall", "kitchen", "display"];

/** Buys in two steps, because a purchase cannot be given back. Says what is missing when the wallet does not reach. */
function Buy({ price, name, onBuy }: { price: number; name: string; onBuy: () => Promise<boolean> }) {
  const { t, number } = useI18n();
  const balance = useEconomyStore((s) => s.wallet?.balance ?? null);
  const busy = useHousingStore((s) => s.busy);
  const [asking, setAsking] = useState(false);
  const missing = balance === null ? 0 : price - balance;
  if (missing > 0) return <p className="text-sm text-muted">{t("housing.missing", { amount: number(missing) })}</p>;
  if (!asking) return <Button size="sm" variant="secondary" aria-label={t("housing.buyThis", { name })} disabled={balance === null || busy} onClick={() => setAsking(true)}>{t("housing.buy")}</Button>;
  return (
    <div role="group" aria-label={t("housing.buyThis", { name })} className="flex flex-wrap items-center gap-2">
      <p className="w-full text-sm">{t("housing.sure", { amount: number(price) })}</p>
      <Button size="sm" autoFocus disabled={busy} onClick={() => void onBuy().finally(() => setAsking(false))}>{t("housing.confirm")}</Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsking(false)}>{t("common.cancel")}</Button>
    </div>
  );
}

/** Why the last purchase or change did not happen. */
export function Problem() {
  const problem = useHousingStore((s) => s.problem);
  return problem && <p role="alert" className="max-w-[65ch] rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{problem}</p>;
}

/** What a home costs, and the one thing to do with it now: buy it, move in, or nothing. */
export function HomeTerms({ home }: { home: HomeOffer }) {
  const t = useT();
  const busy = useHousingStore((s) => s.busy);
  const change = useHousingStore((s) => s.change);
  const { code, price, upkeep, owned, current } = home;
  return (
    <div className="grid content-start justify-items-start gap-3">
      <dl className="grid grid-cols-[auto_auto] gap-x-5 gap-y-1 text-sm">
        <dt className="text-muted">{t("housing.price")}</dt>
        <dd className="text-right font-semibold">{price ? <Coins value={price} /> : t("housing.free")}</dd>
        <dt className="text-muted">{t("housing.upkeep")}</dt>
        <dd className="text-right font-semibold">{upkeep ? <Coins value={upkeep} /> : t("housing.none")}</dd>
      </dl>
      {current ? <Badge tone="success">{t("housing.current")}</Badge>
        : owned ? <Button size="sm" disabled={busy} onClick={() => void change(() => housingApi.moveTo(code))}>{t("housing.move")}</Button>
          : <Buy price={price} name={t(`housing.homes.${code}.name`)} onBuy={() => change(() => housingApi.buyHome(code))} />}
    </div>
  );
}

export function EquipmentList({ home }: { home: HomeOffer }) {
  const t = useT();
  return <p className="max-w-[60ch] text-sm text-muted">{home.equipment.map((code) => t(`career.home.inventory.items.${code}`)).join(", ")}</p>;
}

export function HomeList({ homes }: Pick<Housing, "homes">) {
  const t = useT();
  return (
    <ul className="grid divide-y divide-line border-y border-line">
      {homes.map((home) => (
        <li key={home.code} className="grid gap-x-8 gap-y-4 py-5 sm:grid-cols-[1fr_15rem]">
          <div className="grid content-start gap-2">
            <h2 className="font-display text-lg font-semibold tracking-wide">{t(`housing.homes.${home.code}.name`)}</h2>
            <p className="max-w-[60ch] text-foreground/85">{t(`housing.homes.${home.code}.about`)}</p>
            <EquipmentList home={home} />
          </div>
          <HomeTerms home={home} />
        </li>
      ))}
    </ul>
  );
}

function Item({ item }: { item: FurnitureOffer }) {
  const t = useT();
  const busy = useHousingStore((s) => s.busy);
  const change = useHousingStore((s) => s.change);
  const { code, price, owned, inUse } = item;
  const name = t(`housing.items.${code}`);
  return (
    <li className={cn("flex items-center justify-between gap-x-4 gap-y-2 py-2.5", !owned && "flex-wrap")}>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{name} {inUse && <Badge tone="success">{t("housing.placed")}</Badge>}</span>
      {owned ? (
        <Button size="sm" variant="ghost" className="shrink-0" aria-label={`${t(inUse ? "housing.putAway" : "housing.place")}: ${name}`} disabled={busy} onClick={() => void change(() => housingApi.place(code, !inUse))}>{t(inUse ? "housing.putAway" : "housing.place")}</Button>
      ) : (
        <span className="flex flex-wrap items-center gap-x-5 gap-y-2"><Coins value={price} className="text-sm font-semibold" /><Buy price={price} name={name} onBuy={() => change(() => housingApi.buyFurniture(code))} /></span>
      )}
    </li>
  );
}

/** Everything one can put in a home, by the place it stands in: of two things for one place, the last chosen stands there. */
export function FurnitureShop({ furniture }: Pick<Housing, "furniture">) {
  const t = useT();
  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-2">
      {SLOT_ORDER.map((slot) => (
        <section key={slot}>
          <h3 className="border-b border-line pb-1.5 text-sm font-semibold">{t(`housing.slots.${slot}`)}</h3>
          <ul className="divide-y divide-line">{furniture.filter((f) => f.slot === slot).map((item) => <Item key={item.code} item={item} />)}</ul>
        </section>
      ))}
    </div>
  );
}

export function UpkeepRules({ upkeep }: Pick<Housing, "upkeep">) {
  const { t, number } = useI18n();
  return (
    <ul className="grid max-w-[70ch] list-disc gap-1.5 pl-5 text-foreground/85">
      <li>{upkeep.home ? t("housing.rule.now", { home: t(`housing.homes.${upkeep.home}.name`), amount: number(upkeep.amount) }) : t("housing.rule.nothing")}</li>
      <li>{t("housing.rule.dearest")}</li>
      <li>{t("housing.rule.limit", { percent: upkeep.maxPercent })}</li>
      <li>{t("housing.rule.never")}</li>
    </ul>
  );
}

