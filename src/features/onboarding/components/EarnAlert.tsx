import { ChevronRight, Coins, X } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useOnboardingStore } from "../store";

/** As with the map button: the city keeps the focus and its keys. */
const cityKeys = {
  onMouseDown: (event: MouseEvent) => event.preventDefault(),
  onKeyDown: (event: KeyboardEvent) => event.code === "Space" && event.stopPropagation(),
};

/** The notice for new players in the top left corner: pressing it opens the guide. It stays until it is pressed or closed. */
export function EarnAlert({ open }: { open: boolean }) {
  const t = useT();
  const openGuide = useOnboardingStore((s) => s.openGuide);
  const dismiss = useOnboardingStore((s) => s.dismiss);
  return (
    <div
      role="status"
      inert={!open}
      className={cn(
        "pointer-events-auto flex w-full max-w-80 items-stretch overflow-hidden rounded-2xl border border-[#ffc93c]/50 bg-[linear-gradient(150deg,rgb(16_28_52/0.94),rgb(7_11_22/0.96)_60%)] shadow-[0_18px_50px_-16px_rgb(2_6_18/0.95)] backdrop-blur-xl transition-[opacity,translate] duration-300 ease-out starting:-translate-x-8 starting:opacity-0",
        open ? "translate-x-0 opacity-100" : "-translate-x-8 opacity-0",
      )}
    >
      <button type="button" onClick={openGuide} {...cityKeys} aria-haspopup="dialog" className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 p-3 text-left hover:bg-white/5">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ffc93c] text-[#0b1020]"><Coins className="size-6" /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg leading-tight font-semibold tracking-wide">{t("onboarding.alert.title")}</span>
          <span className="mt-0.5 block text-sm leading-snug text-foreground/85">{t("onboarding.alert.text")}</span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-[#ffc93c]" />
      </button>
      <button type="button" onClick={dismiss} {...cityKeys} aria-label={t("common.close")} title={t("common.close")} className="grid w-11 shrink-0 cursor-pointer place-items-center border-l border-white/10 text-muted hover:bg-white/10 hover:text-foreground">
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}
