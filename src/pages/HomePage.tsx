import { Link } from "react-router";
import { Section } from "@/features/companies/parts";
import { Coins } from "@/features/economy/components/Coins";
import { useEconomyStore } from "@/features/economy/store";
import { FurnitureShop, HomeList, Problem, UpkeepRules } from "@/features/housing/parts";
import { useHousingStore } from "@/features/housing/store";
import { PROPERTY_PATH } from "@/features/ownership/paths";
import { PAY_PATH } from "@/features/payroll/paths";
import { useT } from "@/i18n";

/** The four homes, what can stand in them, and what a home costs later. */
export default function HomePage() {
  const t = useT();
  const housing = useHousingStore((s) => s.housing);
  const failed = useHousingStore((s) => s.problem !== null);
  const balance = useEconomyStore((s) => s.wallet?.balance);
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-8 sm:px-6">
        <header className="grid gap-4">
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("housing.title")}</h1>
          <p className="max-w-[65ch] text-foreground/85">{t("housing.intro")}</p>
          {balance !== undefined && <p className="text-sm text-muted">{t("housing.balance")} <Coins value={balance} className="ml-1 text-base font-semibold text-foreground" /></p>}
          <Link to={PROPERTY_PATH} className="justify-self-start text-blue-200 underline-offset-4 hover:underline">{t("ownership.open")}</Link>
          <Problem />
        </header>
        {housing ? (
          <>
            <HomeList homes={housing.homes} />
            <Section title={t("housing.furniture")}>
              <p className="max-w-[65ch] text-foreground/85">{t("housing.furnitureNote")}</p>
              <FurnitureShop furniture={housing.furniture} />
            </Section>
            <Section title={t("housing.rules")}>
              <UpkeepRules upkeep={housing.upkeep} />
              <Link to={PAY_PATH} className="justify-self-start text-blue-200 underline-offset-4 hover:underline">{t("payroll.open")}</Link>
            </Section>
          </>
        ) : !failed && <p role="status" className="py-12 text-center text-sm text-muted">{t("housing.loading")}</p>}
      </div>
    </main>
  );
}
