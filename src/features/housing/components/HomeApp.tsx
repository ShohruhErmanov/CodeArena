import { useT } from "@/i18n";
import { FurnitureShop, HomeList, Problem } from "../parts";
import { useHousingStore } from "../store";

/** The program of the home computer: what is bought here stands in the room behind it at once. */
export default function HomeApp() {
  const t = useT();
  const housing = useHousingStore((s) => s.housing);
  const failed = useHousingStore((s) => s.problem !== null);
  return (
    <div className="grid gap-6">
      <Problem />
      {housing ? (
        <>
          <section className="grid gap-3"><h3 className="font-display text-xl font-semibold tracking-wide">{t("housing.furniture")}</h3><p className="text-sm text-muted">{t("housing.furnitureNote")}</p><FurnitureShop furniture={housing.furniture} /></section>
          <section className="grid gap-3"><h3 className="font-display text-xl font-semibold tracking-wide">{t("housing.title")}</h3><HomeList homes={housing.homes} /></section>
        </>
      ) : !failed && <p role="status" className="text-sm text-muted">{t("housing.loading")}</p>}
    </div>
  );
}
