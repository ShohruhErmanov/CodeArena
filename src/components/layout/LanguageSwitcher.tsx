import { Languages } from "lucide-react";
import { useId } from "react";
import { isLocale } from "@/i18n/core";
import { LANGUAGE_OPTIONS, useI18n, useLocaleStore } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Interface language picker. A native select: keyboard and screen-reader friendly on
 * every device. Switching re-renders in place; the route and page state are kept.
 */
export function LanguageSwitcher({ className, showLabel = false }: { className?: string; showLabel?: boolean }) {
  const { locale, t } = useI18n();
  const current = LANGUAGE_OPTIONS.find((option) => option.locale === locale);
  // In the header on a phone only the flag and code show; the real select lies on top of
  // them (transparent), so taps, keyboard and screen readers still use the native control.
  const compact = !showLabel;
  const setLocale = useLocaleStore((s) => s.setLocale);
  const id = useId();
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <label htmlFor={id} className={showLabel ? "text-sm text-muted" : "sr-only"}>
        {t("common.language.choose")}
      </label>
      {!showLabel && <Languages aria-hidden="true" className="hidden size-4 text-muted sm:block" />}
      <div className={cn("relative", compact && "rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary")}>
        {compact && (
          <span aria-hidden="true" className="flex h-8 items-center gap-1 whitespace-nowrap rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground sm:hidden">
            {current?.flag} {locale.toUpperCase()}
          </span>
        )}
        <select
          id={id}
          value={locale}
          onChange={(event) => {
            if (isLocale(event.target.value)) setLocale(event.target.value);
          }}
          className={cn(
            "h-8 rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground hover:border-line-strong",
            compact && "absolute inset-0 w-full opacity-0 focus-visible:outline-none sm:static sm:w-auto sm:opacity-100 sm:focus-visible:outline-2",
          )}
        >
          {LANGUAGE_OPTIONS.map((option) => (
            <option key={option.locale} value={option.locale} lang={option.locale}>
              {option.flag} {option.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
