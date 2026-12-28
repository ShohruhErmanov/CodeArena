import { Coins as CoinsIcon } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

/** An amount of CA Coins, or a range with `from`: the icon says the currency to the eye, the words say it to a screen reader. */
export function Coins({ value, from, className }: { value: number; from?: number; className?: string }) {
  const { t, number } = useI18n();
  return (
    <span className={cn("inline-flex items-center gap-1 align-bottom whitespace-nowrap tabular-nums", className)}>
      <CoinsIcon aria-hidden="true" className="size-[1.05em] shrink-0 text-[#ffc93c]" />
      {from !== undefined && from !== value && `${number(from)}–`}
      {number(value)}
      <span className="sr-only"> {t("economy.currency")}</span>
    </span>
  );
}
