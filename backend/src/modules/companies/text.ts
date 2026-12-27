import type { Locale } from "../../common/i18n/locale.js";

/** A text of the company records, as it is stored: in every language of the interface. */
export type Text = Record<Locale, string>;

type Localized<T> = T extends Text ? string : T extends readonly (infer U)[] ? Localized<U>[] : T extends object ? { [K in keyof T]: Localized<T[K]> } : T;

const isText = (value: object): value is Text => "en" in value && typeof value.en === "string";

/** The same structure with every text in one language; English where a translation is missing. */
export function inLocale<T>(value: T, locale: Locale): Localized<T> {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v !== "object" || v === null) return v;
    if (isText(v)) return v[locale] || v.en;
    return Object.fromEntries(Object.entries(v).map(([key, inner]) => [key, walk(inner)]));
  };
  return walk(value) as Localized<T>;
}
