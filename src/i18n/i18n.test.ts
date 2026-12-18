// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { createTranslator, formatDate, formatNumber, matchLocale, type MessageTree, type PluralForms } from "./core";
import { getLocale, translate, type TKey } from "./index";
import { CATALOGS } from "./messages";
import { STATUS_LABEL, formProblems, EMPTY_FORM } from "@/features/projects/model";
import { useLocaleStore } from "./store";

type Leaf = string | PluralForms;

function leaves(tree: MessageTree, prefix = ""): Map<string, Leaf> {
  const out = new Map<string, Leaf>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix + key;
    if (typeof value === "string" || "other" in value) out.set(path, value as Leaf);
    else for (const [k, v] of leaves(value as MessageTree, path + ".")) out.set(k, v);
  }
  return out;
}

const forms = (leaf: Leaf) => (typeof leaf === "string" ? [leaf] : Object.values(leaf).filter((v): v is string => typeof v === "string"));
const params = (leaf: Leaf) => new Set(forms(leaf).flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!)));

describe("message catalogues", () => {
  const english = leaves(CATALOGS.en);

  it.each(["uz", "ru"] as const)("%s has every English message, none empty, with the same parameters", (locale) => {
    const translated = leaves(CATALOGS[locale]);
    for (const [key, source] of english) {
      const leaf = translated.get(key);
      expect(leaf, key).toBeDefined();
      for (const text of forms(leaf!)) expect(text.trim(), key).not.toBe("");
      expect([...params(leaf!)].sort(), key).toEqual([...params(source)].sort());
    }
    expect([...translated.keys()].filter((key) => !english.has(key))).toEqual([]);
  });

  it("uses the Uzbek modifier letters, not apostrophes, for oʻ, gʻ and the tutuq belgisi", () => {
    const wrong = [...leaves(CATALOGS.uz)].filter(([, leaf]) => forms(leaf).some((text) => /[oOgG]['‘’`]/.test(text)));
    expect(wrong.map(([key]) => key)).toEqual([]);
  });
});

describe("translator", () => {
  it("interpolates and picks plural forms per language", () => {
    const ru = createTranslator("ru", CATALOGS.ru);
    expect(ru("authoring.questions" as never, { count: 1 })).toBe("1 вопрос");
    expect(ru("authoring.questions" as never, { count: 3 })).toBe("3 вопроса");
    expect(ru("authoring.questions" as never, { count: 5 })).toBe("5 вопросов");
    const uz = createTranslator("uz", CATALOGS.uz);
    expect(uz("authoring.questions" as never, { count: 5 })).toBe("5 ta savol");
    const en = createTranslator("en", CATALOGS.en);
    expect(en("projects.pageOf" as never, { page: 2, pages: 7 })).toBe("Page 2 of 7");
    expect(en("no.such.key" as never)).toBe("no.such.key");
  });

  it("formats Uzbek numbers and dates the CLDR way even where the browser has no Uzbek data", () => {
    expect(formatNumber("uz", 1234567.5)).toBe("1\u00a0234\u00a0567,5");
    expect(formatNumber("uz", 60)).toBe("60");
    expect(formatDate("uz", new Date(2026, 11, 17, 9, 5))).toBe("17-dek, 2026");
    expect(formatDate("uz", new Date(2026, 0, 3, 9, 5), "dateTime")).toBe("3-yan, 2026, 09:05");
    expect(formatNumber("en", 1000)).toBe("1,000");
  });

  it("matches the browser language and falls back to English", () => {
    expect(matchLocale(["ru-RU", "en"])).toBe("ru");
    expect(matchLocale(["uz-Latn-UZ"])).toBe("uz");
    expect(matchLocale(["de-DE", "fr"])).toBe("en");
    expect(matchLocale([])).toBe("en");
  });
});

describe("language choice", () => {
  afterEach(() => useLocaleStore.getState().setLocale("en"));

  it("persists in this browser, sets the document language and switches labels at once", () => {
    useLocaleStore.getState().setLocale("uz");
    expect(localStorage.getItem("codearena.locale")).toBe("uz");
    expect(document.documentElement.lang).toBe("uz");
    expect(getLocale()).toBe("uz");
    expect(STATUS_LABEL.DRAFT).toBe("Qoralama");
    expect(formProblems(EMPTY_FORM).title).toBe("Sarlavha kamida 3 ta belgidan iborat boʻlishi kerak.");

    useLocaleStore.getState().setLocale("ru");
    expect(STATUS_LABEL.DRAFT).toBe("Черновик");
    expect(translate("common.loading" as TKey)).toBe("Загрузка…");
  });
});
