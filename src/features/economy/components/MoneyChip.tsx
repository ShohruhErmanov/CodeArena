import { Coins as CoinsIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useEconomyStore } from "../store";

const COUNT_MS = 700;
const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Runs from the last value to the new one. Renders only while it runs. */
function useCounted(value: number): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const began = performance.now();
    const length = calm() ? 0 : COUNT_MS;
    let frame = requestAnimationFrame(function step(now) {
      const part = length === 0 ? 1 : Math.min(1, Math.max(0, now - began) / length);
      from.current = Math.round(start + (value - start) * (1 - (1 - part) ** 3));
      setShown(from.current);
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

function Amount({ balance }: { balance: number }) {
  const { number } = useI18n();
  const shown = useCounted(balance);
  const rising = balance > shown;
  return <span aria-hidden="true" className={cn("transition-colors duration-500", shown !== balance && (rising ? "text-success" : "text-accent"))}>{number(shown)}</span>;
}

/** The player's money, always the server's number. Opens the wallet. Nothing for visitors, who have none. */
export function MoneyChip({ className }: { className?: string }) {
  const { t, number } = useI18n();
  const balance = useEconomyStore((s) => s.wallet?.balance);
  const opened = useEconomyStore((s) => s.view !== null);
  const open = useEconomyStore((s) => s.open);
  if (balance === undefined) return null;
  const label = t("economy.chip", { value: number(balance) });
  return (
    <button
      type="button"
      onClick={() => open()}
      // As with the map button: the city keeps the focus and its keys.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={(event) => event.code === "Space" && event.stopPropagation()}
      aria-haspopup="dialog"
      aria-expanded={opened}
      aria-label={label}
      title={label}
      className={cn("pointer-events-auto flex items-center gap-1.5 rounded-full border border-[#ffc93c]/45 bg-background/80 px-3 py-1 text-sm font-semibold whitespace-nowrap tabular-nums backdrop-blur-md transition-colors hover:border-[#ffc93c] hover:bg-background pointer-coarse:py-1.5", className)}
    >
      <CoinsIcon aria-hidden="true" className="size-4 text-[#ffc93c]" />
      <Amount balance={balance} />
    </button>
  );
}
