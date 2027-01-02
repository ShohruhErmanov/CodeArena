import { missionTitle } from "@/features/career/words";
import type { HomeCode } from "@/features/career/api";
import type { FurnitureCode } from "@/features/housing/api";
import type { TFunction } from "@/i18n";
import type { CoinTransaction, JobCode, ProductCode } from "./api";

export const productName = (t: TFunction, code: ProductCode) => t(`economy.products.${code}.name`);
export const jobName = (t: TFunction, code: JobCode) => t(`economy.jobs.${code}.name`);

/** What a transaction was for, in the interface language. Names of challenges, skills and cars stay as the server wrote them. */
export function transactionText(t: TFunction, { source, code, description }: Pick<CoinTransaction, "source" | "code" | "description">): string {
  switch (source) {
    case "PRODUCT":
      return productName(t, code as ProductCode);
    case "JOB":
      return jobName(t, code as JobCode);
    case "PRACTICE_LESSON":
      return t("economy.sources.PRACTICE_LESSON", { number: code });
    case "TUTORIAL":
      return t("economy.sources.TUTORIAL", { name: missionTitle(t, code) });
    case "PAYROLL":
      return t("economy.sources.PAYROLL", { name: description, number: code });
    case "HOME":
      return t(`housing.homes.${code as HomeCode}.name`);
    case "FURNITURE":
      return t(`housing.items.${code as FurnitureCode}`);
    case "REPAINT":
      return t("economy.sources.REPAINT");
    case "REGISTRATION":
      return t("economy.sources.REGISTRATION");
    case "VEHICLE":
    case "ITEM":
      return description;
    default:
      return t(`economy.sources.${source}`, { name: description });
  }
}
export const signed = (number: (value: number) => string, amount: number) => `${amount < 0 ? "−" : "+"}${number(Math.abs(amount))}`;
