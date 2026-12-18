/**
 * A small typed translation core: English is the source catalogue; Uzbek and Russian
 * must provide every key (enforced by `Translation<T>`), so a missing translation is a
 * type error, not a silent English fallback. Plurals use Intl.PluralRules; numbers and
 * dates use Intl formatters for the active locale.
 */
export const LOCALES = ["en", "uz", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** BCP 47 tags for Intl. Uzbek is written in Latin script on CodeArena. */
export const INTL_TAG: Record<Locale, string> = { en: "en-US", uz: "uz-Latn-UZ", ru: "ru-RU" };

export interface PluralForms {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export interface MessageTree {
  readonly [key: string]: string | PluralForms | MessageTree;
}

/** The shape every other locale must match: same keys, any wording. */
export type Translation<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends { other: string } ? PluralForms : Translation<T[K]>;
};

/** Dotted paths to every message ("practice.submit"). Plural entries are leaves. */
export type MessageKey<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string | { other: string } ? `${Prefix}${K}` : MessageKey<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type Params = Record<string, string | number>;

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** First supported language in the browser's preference list, else English. */
export function matchLocale(preferences: readonly string[]): Locale {
  for (const tag of preferences) {
    const base = tag.toLowerCase().split("-")[0];
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

function lookup(tree: MessageTree, key: string): string | PluralForms | undefined {
  let node: string | PluralForms | MessageTree | undefined = tree;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null) return undefined;
    node = (node as MessageTree)[part];
  }
  return node as string | PluralForms | undefined;
}

const pluralRules = new Map<Locale, Intl.PluralRules>();
const numberFormats = new Map<Locale, Intl.NumberFormat>();

/*
 * Many browsers ship ICU without Uzbek data and fall back to the root locale ("2026 M12 17",
 * "1,000"). Uzbek is therefore formatted here, following CLDR uz-Latn ("17-dek, 2026", "1 000").
 */
const UZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"] as const;
const uzNumber = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

function formatUzbekNumber(value: number): string {
  return uzNumber
    .format(value)
    .replace(/[,.]/g, (mark) => (mark === "," ? "\u00a0" : ","));
}

function formatUzbekDate(date: Date, style: "date" | "dateTime"): string {
  const day = `${date.getDate()}-${UZ_MONTHS[date.getMonth()]}, ${date.getFullYear()}`;
  if (style === "date") return day;
  const time = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return `${day}, ${time}`;
}

export function formatNumber(locale: Locale, value: number): string {
  if (locale === "uz") return formatUzbekNumber(value);
  let format = numberFormats.get(locale);
  if (!format) numberFormats.set(locale, (format = new Intl.NumberFormat(INTL_TAG[locale])));
  return format.format(value);
}

function pluralCategory(locale: Locale, count: number): Intl.LDMLPluralRule {
  let rules = pluralRules.get(locale);
  if (!rules) pluralRules.set(locale, (rules = new Intl.PluralRules(INTL_TAG[locale])));
  return rules.select(count);
}

function interpolate(locale: Locale, template: string, params?: Params): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === "number" ? formatNumber(locale, value) : value;
  });
}

/** Builds a translate function. Unknown keys return the key itself (visible in tests), never throw. */
export function createTranslator<T extends MessageTree>(locale: Locale, messages: MessageTree) {
  return function t(key: MessageKey<T>, params?: Params): string {
    const entry = lookup(messages, key);
    if (entry === undefined) return key;
    if (typeof entry === "string") return interpolate(locale, entry, params);
    const count = typeof params?.count === "number" ? params.count : 0;
    const form = (count === 0 && entry.zero) || entry[pluralCategory(locale, count)] || entry.other;
    return interpolate(locale, form, params);
  };
}

export function formatDate(locale: Locale, value: string | Date, style: "date" | "dateTime" = "date"): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (locale === "uz") return formatUzbekDate(date, style);
  const options: Intl.DateTimeFormatOptions = style === "date" ? { dateStyle: "medium" } : { dateStyle: "medium", timeStyle: "short" };
  return new Intl.DateTimeFormat(INTL_TAG[locale], options).format(date);
}
