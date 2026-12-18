import { useMemo } from "react";
import { createTranslator, formatDate, formatNumber, LOCALES, type Locale, type MessageKey, type Params } from "./core";
import { CATALOGS, type Messages } from "./messages";
import { getLocale, useLocaleStore } from "./store";

export { LOCALES, type Locale } from "./core";
export { getLocale, useLocaleStore } from "./store";

export type TKey = MessageKey<Messages>;
export type TFunction = (key: TKey, params?: Params) => string;

const translators = Object.fromEntries(LOCALES.map((locale) => [locale, createTranslator<Messages>(locale, CATALOGS[locale])])) as Record<Locale, TFunction>;

/** Translate outside React (API client, 3D config readers). Prefer `useT` in components. */
export const translate: TFunction = (key, params) => translators[getLocale()](key, params);

export interface I18n {
  locale: Locale;
  t: TFunction;
  number: (value: number) => string;
  date: (value: string | Date) => string;
  dateTime: (value: string | Date) => string;
}

/** The active language's translate and format functions; components re-render on a switch. */
export function useI18n(): I18n {
  const locale = useLocaleStore((s) => s.locale);
  return useMemo(
    () => ({
      locale,
      t: translators[locale],
      number: (value: number) => formatNumber(locale, value),
      date: (value: string | Date) => formatDate(locale, value, "date"),
      dateTime: (value: string | Date) => formatDate(locale, value, "dateTime"),
    }),
    [locale],
  );
}

export const useT = (): TFunction => useI18n().t;

/** Shown in the language picker in each language's own name. */
export const LANGUAGE_OPTIONS: ReadonlyArray<{ locale: Locale; flag: string; name: string }> = [
  { locale: "en", flag: "🇬🇧", name: "English" },
  { locale: "uz", flag: "🇺🇿", name: "Oʻzbekcha" },
  { locale: "ru", flag: "🇷🇺", name: "Русский" },
];
