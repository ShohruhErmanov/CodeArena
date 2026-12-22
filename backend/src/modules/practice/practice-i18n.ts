import { PRACTICE_RU } from "../../../prisma/seed-data/practice/i18n/ru.js";
import type { ChallengeText, CheckText, LessonText, PracticeTranslation } from "../../../prisma/seed-data/practice/i18n/types.js";
import { PRACTICE_UZ } from "../../../prisma/seed-data/practice/i18n/uz.js";
import type { Locale } from "../../common/i18n/locale.js";
import type { Check, PublicQuestion } from "./domain/checks.js";

/**
 * Presentation-only localization of practice content. The database and the validator
 * stay in English (the canonical content, graded exactly as before); responses swap in
 * the uz/ru text by lesson number, challenge code and check id. Anything without a
 * translation (content added later) is shown in English.
 */
type Translated = Exclude<Locale, "en">;

const CONTENT: Record<Translated, PracticeTranslation> = { uz: PRACTICE_UZ, ru: PRACTICE_RU };

/** The checks every challenge gets (domain/checks.ts STANDARD_CHECKS and JS_STANDARD_CHECKS). */
const STANDARD: Record<Translated, Record<string, CheckText>> = {
  uz: {
    "std-html-structure": {
      label: "Ochilgan har bir HTML element toʻgʻri tartibda yopilgan",
      hint: "Ochgan har bir elementingizni yoping, ichki elementlarni tashqilaridan oldin yoping.",
    },
    "std-css-syntax": {
      label: "CSS’da sintaksis xatolari yoʻq",
      hint: "Har bir { uchun mos } borligini va har bir eʼlon property: value; koʻrinishida ekanini tekshiring.",
    },
    "std-html-css-only": {
      label: "Faqat HTML va CSS: <script> yoʻq, on… hodisa atributlari yoʻq, javascript: havolalari yoʻq",
      hint: "Bu topshiriqlar HTML va CSS haqida. Skriptlarni, hodisa atributlarini va javascript: URL’larini olib tashlang.",
    },
    "std-js-runs": {
      label: "Kod sintaksis va ishga tushirish xatolarisiz ishlaydi",
      hint: "Konsolni oching, birinchi xatoni oʻqing va u koʻrsatgan qatorni tuzating.",
    },
  },
  ru: {
    "std-html-structure": {
      label: "Каждый открытый HTML-элемент закрыт в правильном порядке",
      hint: "Закрывайте каждый открытый элемент, а вложенные — раньше внешних.",
    },
    "std-css-syntax": {
      label: "В CSS нет синтаксических ошибок",
      hint: "Проверьте, что у каждой { есть парная }, а каждое объявление выглядит как property: value;",
    },
    "std-html-css-only": {
      label: "Только HTML и CSS: без <script>, без атрибутов on… и без ссылок javascript:",
      hint: "Эти задания про HTML и CSS. Уберите скрипты, атрибуты-обработчики событий и URL вида javascript:.",
    },
    "std-js-runs": {
      label: "Код выполняется без синтаксических ошибок и ошибок выполнения",
      hint: "Откройте консоль, прочитайте первую ошибку и исправьте строку, на которую она указывает.",
    },
  },
};

type Rule = { re: RegExp; uz: (...g: string[]) => string; ru: (...g: string[]) => string };

const COUNT: Record<Translated, (phrase: string) => string> = {
  uz: (p) =>
    p
      .replace(/^exactly (\d+)$/, "aynan $1 ta")
      .replace(/^between (\d+) and (\d+)$/, "$1 tadan $2 tagacha")
      .replace(/^at least (\d+)$/, "kamida $1 ta"),
  ru: (p) =>
    p
      .replace(/^exactly (\d+)$/, "ровно $1")
      .replace(/^between (\d+) and (\d+)$/, "от $1 до $2")
      .replace(/^at least (\d+)$/, "не менее $1"),
};
const COUNT_RE = "(exactly \\d+|between \\d+ and \\d+|at least \\d+)";

/**
 * The validator's specific failure explanations (domain/validator.ts, html-structure.ts,
 * css-parser.ts). A detail may join several of them, so each rule replaces every match.
 * Quoted fragments, tags and names are the learner's own code and stay as written.
 */
/** English names of what a visible case looked at (RunCase.show), where it is not code. */
const SHOWN: Record<Translated, Record<string, string>> = {
  uz: {
    "Line 1": "1-qator",
    "Line 2": "2-qator",
    "Line 3": "3-qator",
    "The output": "Natija",
    "The heading": "Sarlavha",
    "The list": "Roʻyxat",
    "The number of cards": "Kartalar soni",
    "The messages": "Xabarlar",
    "The slide": "Slayd",
    "The number of dots": "Nuqtalar soni",
    "printTable(5), line 1": "printTable(5), 1-qator",
    "printTable(5), number of lines": "printTable(5), qatorlar soni",
  },
  ru: {
    "Line 1": "Строка 1",
    "Line 2": "Строка 2",
    "Line 3": "Строка 3",
    "The output": "Вывод",
    "The heading": "Заголовок",
    "The list": "Список",
    "The number of cards": "Количество карточек",
    "The messages": "Сообщения",
    "The slide": "Слайд",
    "The number of dots": "Количество точек",
    "printTable(5), line 1": "printTable(5), строка 1",
    "printTable(5), number of lines": "printTable(5), количество строк",
  },
};

const DETAIL_RULES: readonly Rule[] = [
  { re: /^No answer given\.$/g, uz: () => "Javob berilmagan.", ru: () => "Ответ не дан." },
  { re: /Line (\d+): /g, uz: (n) => `${n}-qator: `, ru: (n) => `Строка ${n}: ` },
  { re: /A comment <!-- is never closed with -->/g, uz: () => "<!-- izohi --> bilan yopilmagan", ru: () => "Комментарий <!-- не закрыт с помощью -->" },
  { re: /The tag <(\/?[\w-]+) is missing its closing >/g, uz: (t) => `<${t} tegida yopuvchi > yetishmayapti`, ru: (t) => `У тега <${t} нет закрывающей >` },
  {
    re: /<([\w-]+)> is a void element: it has no closing tag <\/[\w-]+>/g,
    uz: (t) => `<${t}> boʻsh (void) element: unda </${t}> yopuvchi tegi boʻlmaydi`,
    ru: (t) => `<${t}> — пустой (void) элемент: у него нет закрывающего тега </${t}>`,
  },
  { re: /<\/([\w-]+)> has no matching <[\w-]+> opening tag/g, uz: (t) => `</${t}> uchun mos <${t}> ochuvchi tegi yoʻq`, ru: (t) => `Для </${t}> нет парного открывающего тега <${t}>` },
  {
    re: /<([\w-]+)> \(line (\d+)\) must be closed before <\/([\w-]+)>/g,
    uz: (a, n, b) => `<${a}> (${n}-qator) </${b}> dan oldin yopilishi kerak`,
    ru: (a, n, b) => `<${a}> (строка ${n}) нужно закрыть до </${b}>`,
  },
  {
    re: /<([\w-]+) \/> does not close a <[\w-]+>: write <[\w-]+><\/[\w-]+>/g,
    uz: (t) => `<${t} /> <${t}> ni yopmaydi: <${t}></${t}> deb yozing`,
    ru: (t) => `<${t} /> не закрывает <${t}>: пишите <${t}></${t}>`,
  },
  { re: /<([\w-]+)> opened on line (\d+) is never closed/g, uz: (t, n) => `${n}-qatorda ochilgan <${t}> yopilmagan`, ru: (t, n) => `<${t}>, открытый в строке ${n}, не закрыт` },
  { re: /<([\w-]+)> is never closed/g, uz: (t) => `<${t}> yopilmagan`, ru: (t) => `<${t}> не закрыт` },
  {
    re: /"([^"]*)" is not a declaration: write property: value;/g,
    uz: (t) => `"${t}" eʼlon emas: property: value; deb yozing`,
    ru: (t) => `"${t}" — не объявление: пишите property: value;`,
  },
  { re: /"([^"]*)" is not a valid property name/g, uz: (t) => `"${t}" — notoʻgʻri property nomi`, ru: (t) => `"${t}" — недопустимое имя свойства` },
  { re: /The property "([^"]*)" has no value/g, uz: (t) => `"${t}" property’sida qiymat yoʻq`, ru: (t) => `У свойства "${t}" нет значения` },
  { re: /"([^"]*)" is missing its \{ … \} block/g, uz: (t) => `"${t}" uchun { … } bloki yetishmayapti`, ru: (t) => `У "${t}" нет блока { … }` },
  { re: /"([^"]*)" is outside any rule/g, uz: (t) => `"${t}" hech qanday qoidaning ichida emas`, ru: (t) => `"${t}" находится вне правила` },
  { re: /An extra \} appears after "([^"]*)"/g, uz: (t) => `"${t}" dan keyin ortiqcha } bor`, ru: (t) => `Лишняя } после "${t}"` },
  { re: /An extra \} appears/g, uz: () => "Ortiqcha } bor", ru: () => "Лишняя }" },
  { re: /The block "([^"]*)" is never closed with \}/g, uz: (t) => `"${t}" bloki } bilan yopilmagan`, ru: (t) => `Блок "${t}" не закрыт символом }` },
  { re: /A \{ … \} block has no selector before it/g, uz: () => "{ … } blokidan oldin selektor yoʻq", ru: () => "Перед блоком { … } нет селектора" },
  { re: /A \/\* comment is never closed with \*\//g, uz: () => "/* izohi */ bilan yopilmagan", ru: () => "Комментарий /* не закрыт с помощью */" },
  {
    re: /Define an animation with @keyframes name \{ … \} and at least (\d+) steps \(e\.g\. from and to\)\./g,
    uz: (n) => `@keyframes name { … } bilan kamida ${n} bosqichli animatsiya yarating (masalan, from va to).`,
    ru: (n) => `Создайте анимацию через @keyframes name { … } минимум с ${n} шагами (например, from и to).`,
  },
  {
    re: /Your @keyframes is defined but no rule uses it: add animation: <name> <duration>; to an element's rule\./g,
    uz: () => "@keyframes yaratilgan, lekin uni hech bir qoida ishlatmaydi: element qoidasiga animation: <name> <duration>; qoʻshing.",
    ru: () => "@keyframes объявлен, но ни одно правило его не использует: добавьте animation: <name> <duration>; в правило элемента.",
  },
  {
    re: /Define at least (\d+) custom properties \(found (\d+)\)\./g,
    uz: (n, f) => `Kamida ${n} ta custom property yarating (topildi: ${f}).`,
    ru: (n, f) => `Объявите не менее ${n} пользовательских свойств (найдено: ${f}).`,
  },
  {
    re: /Use your custom properties with var\(--name\) in at least (\d+) declarations \(found (\d+)\)\./g,
    uz: (n, f) => `Custom property’laringizni kamida ${n} ta eʼlonda var(--name) orqali ishlating (topildi: ${f}).`,
    ru: (n, f) => `Используйте свои свойства через var(--name) хотя бы в ${n} объявлениях (найдено: ${f}).`,
  },
  {
    re: new RegExp(`Expected ${COUNT_RE} form controls, found (\\d+)\\.`, "g"),
    uz: (c, f) => `${COUNT.uz(c)} forma elementi kutilgan, topildi: ${f}.`,
    ru: (c, f) => `Ожидалось элементов формы: ${COUNT.ru(c)}, найдено: ${f}.`,
  },
  {
    re: /These controls have no label: (.+?)\. Give each an id and a <label for="that-id">\./g,
    uz: (n) => `Bu elementlarning label’i yoʻq: ${n}. Har biriga id va <label for="that-id"> bering.`,
    ru: (n) => `У этих элементов нет label: ${n}. Дайте каждому id и <label for="that-id">.`,
  },
  {
    re: new RegExp(`Expected ${COUNT_RE} in-page links like <a href="#section">, found (\\d+)\\.`, "g"),
    uz: (c, f) => `<a href="#section"> kabi sahifa ichidagi havolalardan ${COUNT.uz(c)} kutilgan, topildi: ${f}.`,
    ru: (c, f) => `Ожидалось внутренних ссылок вида <a href="#section">: ${COUNT.ru(c)}, найдено: ${f}.`,
  },
  {
    re: /No element has the id these links point to: (.+?)\.$/g,
    uz: (n) => `Bu havolalar koʻrsatgan id’ga ega element yoʻq: ${n}.`,
    ru: (n) => `Нет элементов с id, на которые указывают эти ссылки: ${n}.`,
  },
  { re: /Remove the <script> element\./g, uz: () => "<script> elementini olib tashlang.", ru: () => "Удалите элемент <script>." },
  { re: /Remove the (\S+) attribute from <([\w-]+)>\./g, uz: (a, t) => `<${t}> dan ${a} atributini olib tashlang.`, ru: (a, t) => `Удалите атрибут ${a} у <${t}>.` },
  { re: /Remove the javascript: URL from <([\w-]+)>\./g, uz: (t) => `<${t}> dan javascript: URL’ini olib tashlang.`, ru: (t) => `Удалите URL javascript: у <${t}>.` },
  {
    re: /These class names do not follow the naming rule: (.+?)\.$/g,
    uz: (n) => `Bu class nomlari nomlash qoidasiga mos emas: ${n}.`,
    ru: (n) => `Эти имена классов не соответствуют правилу именования: ${n}.`,
  },
  // JavaScript (javascript/js-grader.ts). The engine's own error text stays in English, as the browser console shows it.
  { re: /^Your code has a syntax error \(line (\d+)\): /g, uz: (n) => `Kodingizda sintaksis xatosi bor (${n}-qator): `, ru: (n) => `В коде синтаксическая ошибка (строка ${n}): ` },
  { re: /^Your code has a syntax error: /g, uz: () => "Kodingizda sintaksis xatosi bor: ", ru: () => "В коде синтаксическая ошибка: " },
  { re: /^Your code stopped with an error \(line (\d+)\): /g, uz: (n) => `Kodingiz xato bilan toʻxtadi (${n}-qator): `, ru: (n) => `Код остановился с ошибкой (строка ${n}): ` },
  { re: /^Your code stopped with an error: /g, uz: () => "Kodingiz xato bilan toʻxtadi: ", ru: () => "Код остановился с ошибкой: " },
  {
    re: /^Your code did not finish within the time and memory limits\. Look for a loop that never ends\.$/g,
    uz: () => "Kodingiz vaqt va xotira chegarasida tugamadi. Tugamaydigan siklni qidiring.",
    ru: () => "Код не уложился в лимиты времени и памяти. Поищите бесконечный цикл.",
  },
  {
    re: /^The code waits for a promise that never finishes\. Check that it is resolved or rejected\.$/g,
    uz: () => "Kod hech qachon tugamaydigan promise’ni kutmoqda. U resolve yoki reject qilinishini tekshiring.",
    ru: () => "Код ждёт промис, который никогда не завершается. Проверьте, что он выполняется или отклоняется.",
  },
  { re: /^The page has no element that matches (.+)$/g, uz: (s) => `Sahifada ${s} ga mos element yoʻq`, ru: (s) => `На странице нет элемента, подходящего под ${s}` },
  { re: /^Not checked: first make the code run without errors\.$/g, uz: () => "Tekshirilmadi: avval kod xatosiz ishlasin.", ru: () => "Не проверено: сначала добейтесь, чтобы код работал без ошибок." },
  {
    re: /^([\s\S]+) is missing\. It should be ([\s\S]+)\.$/g,
    uz: (line, expected) => `${SHOWN.uz[line] ?? line} yoʻq. U ${expected} boʻlishi kerak.`,
    ru: (line, expected) => `${SHOWN.ru[line] ?? line} отсутствует. Должно быть ${expected}.`,
  },
  {
    re: /^([\s\S]+) should give ([\s\S]+), but your code gave ([\s\S]*)\.$/g,
    uz: (call, expected, actual) => `${SHOWN.uz[call] ?? call}: kutilgan natija ${expected}, sizning kodingiz esa ${actual} berdi.`,
    ru: (call, expected, actual) => `${SHOWN.ru[call] ?? call}: ожидалось ${expected}, а ваш код дал ${actual}.`,
  },
  // React (react/react-harness.ts).
  {
    re: /App\.jsx has no component or function named (\S+)$/g,
    uz: (n) => `App.jsx’da ${n} nomli komponent yoki funksiya yoʻq`,
    ru: (n) => `В App.jsx нет компонента или функции с именем ${n}`,
  },
  { re: /Export your component: (export default .+)$/g, uz: (c) => `Komponentingizni eksport qiling: ${c}`, ru: (c) => `Экспортируйте компонент: ${c}` },
  {
    re: /Cannot import "([^"]*)" here: only react, react-dom and react-router are available/g,
    uz: (n) => `"${n}" ni bu yerda import qilib boʻlmaydi: faqat react, react-dom va react-router mavjud`,
    ru: (n) => `Импортировать "${n}" здесь нельзя: доступны только react, react-dom и react-router`,
  },
  { re: /Change these selectors: (.+?)\.$/g, uz: (n) => `Bu selektorlarni oʻzgartiring: ${n}.`, ru: (n) => `Измените эти селекторы: ${n}.` },
];

export function localizeDetail(locale: Locale, detail: string): string {
  if (locale === "en") return detail;
  return DETAIL_RULES.reduce((text, rule) => text.replace(rule.re, (_match, ...groups: unknown[]) => rule[locale](...groups.filter((g): g is string => typeof g === "string"))), detail);
}

const translation = (locale: Locale): PracticeTranslation | null => (locale === "en" ? null : CONTENT[locale]);

export function lessonText(locale: Locale, lesson: { number: number; title: string | null; summary: string; note: string | null }) {
  const text: LessonText | undefined = translation(locale)?.lessons[lesson.number];
  if (!text) return { title: lesson.title, summary: lesson.summary, note: lesson.note };
  return { title: lesson.title === null ? null : (text.title ?? lesson.title), summary: text.summary, note: lesson.note === null ? null : (text.note ?? lesson.note) };
}

type ChallengeFields = Pick<ChallengeText, "title" | "description" | "learningObjective" | "instructions">;

export function challengeText<T extends Partial<ChallengeFields>>(locale: Locale, code: string, fields: T): T {
  const text = translation(locale)?.challenges[code];
  if (!text) return fields;
  const out = { ...fields };
  for (const key of ["title", "description", "learningObjective", "instructions"] as const) {
    if (out[key] !== undefined) out[key] = text[key] as T[typeof key];
  }
  return out;
}

function checkText(locale: Locale, code: string, id: string): CheckText | undefined {
  if (locale === "en") return undefined;
  return CONTENT[locale].challenges[code]?.checks[id] ?? STANDARD[locale][id];
}

export function requirementsText(locale: Locale, code: string, requirements: Array<{ id: string; label: string }>) {
  return requirements.map((r) => ({ id: r.id, label: checkText(locale, code, r.id)?.label ?? r.label }));
}

interface StoredOutcome {
  id: string;
  label: string;
  passed: boolean;
  message?: string;
}

const isOutcome = (value: unknown): value is StoredOutcome =>
  typeof value === "object" && value !== null && typeof (value as StoredOutcome).id === "string" && typeof (value as StoredOutcome).label === "string";

/**
 * Check results (fresh or stored in a submission's JSON). A failure message that is the
 * author's hint becomes the translated hint; a specific validator explanation is
 * translated sentence by sentence.
 */
export function outcomesText<T>(locale: Locale, code: string, checks: readonly Check[], results: T): T {
  if (locale === "en" || !Array.isArray(results)) return results;
  const hints = new Map(checks.map((c) => [c.id, c.hint]));
  return results.map((result: unknown) => {
    if (!isOutcome(result)) return result;
    const text = checkText(locale, code, result.id);
    const englishHint = hints.get(result.id);
    let message = result.message;
    if (message !== undefined) message = message === englishHint && text ? text.hint : localizeDetail(locale, message);
    return { ...result, label: text?.label ?? result.label, ...(message === undefined ? {} : { message }) };
  }) as T;
}

/** Quiz questions with the prompt and options in the caller's language (option order never changes). */
export function questionsText(locale: Locale, code: string, questions: PublicQuestion[]): PublicQuestion[] {
  if (locale === "en") return questions;
  return questions.map((question) => {
    const text = checkText(locale, code, question.id);
    if (!text) return question;
    const prompt = text.label;
    if (question.kind === "choice") {
      const options = text.options?.length === question.options.length ? [...text.options] : question.options;
      return { ...question, prompt, options };
    }
    return { ...question, prompt };
  });
}

/**
 * Picks one language from content stored as { en, uz, ru } (lesson study text, materials):
 * the caller's, else English; null when the stored value has neither.
 */
export function localizedContent(stored: unknown, locale: Locale): Record<string, unknown> | null {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored)) return null;
  const byLocale = stored as Record<string, unknown>;
  for (const key of [locale, "en"]) {
    const value = byLocale[key];
    if (typeof value === "object" && value !== null && !Array.isArray(value)) return value as Record<string, unknown>;
  }
  return null;
}
