import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

export const LOCALES = ["en", "uz", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/**
 * The response language from an Accept-Language header ("uz", "ru-RU,ru;q=0.9", …),
 * honouring q-values. Anything unsupported or malformed falls back to English.
 */
export function resolveLocale(header: string | string[] | undefined): Locale {
  const raw = Array.isArray(header) ? header.join(",") : header;
  if (!raw) return DEFAULT_LOCALE;
  const ranked = raw
    .slice(0, 256)
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => /^\s*q=([0-9.]+)\s*$/.exec(p)?.[1]).find((v) => v !== undefined);
      return { base: tag.trim().toLowerCase().split("-")[0] ?? "", q: q === undefined ? 1 : Number(q), index };
    })
    .filter((entry) => entry.base && Number.isFinite(entry.q) && entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked.map((entry) => entry.base).find(isLocale) ?? DEFAULT_LOCALE;
}

export const localeOf = (request: Pick<Request, "headers">): Locale => resolveLocale(request.headers["accept-language"]);

/** The caller's response language, for services that localize content. */
export const RequestLocale = createParamDecorator((_data: unknown, ctx: ExecutionContext): Locale => localeOf(ctx.switchToHttp().getRequest<Request>()));
