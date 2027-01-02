import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Section } from "@/features/companies/parts";
import { HOME_PATH } from "@/features/housing/paths";
import { useProperty } from "@/features/ownership/api";
import { ofGroup, type Group } from "@/features/ownership/groups";
import { PurchaseHistory, ThingList } from "@/features/ownership/parts";
import { useT } from "@/i18n";

/** Everything the player owns, whichever shop it came from, and everything they have paid for. */
export default function PropertyPage() {
  const t = useT();
  const { data, error, reload } = useProperty();
  const group = (id: Group, empty: ReactNode, more?: ReactNode) => {
    const things = ofGroup(data ?? [], id);
    return <Section title={t(`ownership.groups.${id}`)}>{things.length > 0 ? <ThingList things={things} /> : <p className="max-w-[55ch] text-muted">{empty}</p>}{more}</Section>;
  };
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-8 sm:px-6">
        <header className="grid gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("ownership.title")}</h1>
          <p className="max-w-[65ch] text-foreground/85">{t("ownership.intro")}</p>
        </header>
        {data ? (
          <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
            {group("homes", null, <Link to={HOME_PATH} className="justify-self-start text-blue-200 underline-offset-4 hover:underline">{t("housing.open")}</Link>)}
            {group("cars", t("ownership.noCars"), ofGroup(data, "cars").length > 0 && <p className="text-sm text-muted">{t("ownership.findCars")}</p>)}
            {group("furniture", t("ownership.noFurniture"))}
            {ofGroup(data, "things").length > 0 && group("things", null)}
          </div>
        ) : error ? (
          <div role="alert" className="grid max-w-md justify-items-start gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{error}<Button size="sm" variant="secondary" onClick={reload}>{t("economy.retry")}</Button></div>
        )
          : <p role="status" className="py-12 text-center text-sm text-muted">{t("common.loading")}</p>}
        <Section title={t("ownership.history")}>
          <PurchaseHistory />
        </Section>
      </div>
    </main>
  );
}
