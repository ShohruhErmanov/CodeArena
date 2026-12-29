import type { Locale } from "../../../common/i18n/locale.js";
import type { NoteRule } from "../../../config/work.js";
import { inLocale } from "../../companies/text.js";
import type { CheckOutcome } from "../../practice/domain/validator.js";
import { localizeDetail } from "../../practice/practice-i18n.js";
import { QA, REVIEW } from "../content/index.js";
import { NOTES } from "../content/notes.js";
import type { Ticket, WorkFile } from "../content/types.js";
import { notesOn, notesOnText } from "./notes.js";

/** What stands in `ticket_reviews.remarks`: codes and English messages of the sandbox. Words are found when it is read. */
export type Remark =
  | { kind: "check"; file: string; id: string; passed: boolean }
  | { kind: "error"; file: string; message: string }
  | { kind: "note"; rule: NoteRule; file: string | null; line: number | null };

export interface Judged { file: WorkFile; code: string; outcomes: readonly CheckOutcome[] }

const checks = (judged: readonly Judged[], prefix: string): Remark[] =>
  judged.flatMap(({ file, outcomes }) => outcomes.filter((o) => o.id.startsWith(prefix)).map((o) => ({ kind: "check" as const, file: file.file, id: o.id.slice(prefix.length), passed: o.passed })));
const allPassed = (remarks: readonly Remark[]) => remarks.every((r) => r.kind === "note" || (r.kind === "check" && r.passed));

/** The reviewer accepts code that runs and meets every criterion; remarks about its style come along. QA begins only then. */
export function review(judged: readonly Judged[], title: string, description: string): { code: { passed: boolean; remarks: Remark[] }; qa: { passed: boolean; remarks: Remark[] } | null } {
  const errors: Remark[] = judged.flatMap(({ file, outcomes }) =>
    outcomes.filter((o) => !o.passed && !o.id.startsWith(REVIEW) && !o.id.startsWith(QA)).map((o) => ({ kind: "error" as const, file: file.file, message: o.message ?? "" })));
  const notes: Remark[] = [
    ...judged.flatMap(({ file, code }) => notesOn(code, file.starter).map((note) => ({ kind: "note" as const, file: file.file, ...note }))),
    ...notesOnText(title, description).map((note) => ({ kind: "note" as const, file: null, ...note })),
  ];
  const remarks = [...errors, ...checks(judged, REVIEW), ...notes];
  const passed = allPassed(remarks);
  const qa = checks(judged, QA);
  return { code: { passed, remarks }, qa: passed ? { passed: allPassed(qa), remarks: qa } : null };
}

export type RemarkView =
  | { kind: "check"; file: string; label: string; passed: boolean; text: string | null }
  | { kind: "error"; file: string; text: string }
  | { kind: "note"; file: string | null; line: number | null; text: string };

/** The remarks in the reader's language. What a check says is told only if it failed; a check that is gone from the content is left out. */
export function remarksView(ticket: Ticket, kind: "CODE" | "QA", remarks: readonly Remark[], locale: Locale): RemarkView[] {
  const broken = new Set(remarks.flatMap((r) => (r.kind === "error" ? [r.file] : [])));
  return remarks.flatMap((remark): RemarkView[] => {
    if (remark.kind === "error") return [{ kind: "error", file: remark.file, text: localizeDetail(locale, remark.message) }];
    if (remark.kind === "note") return [{ kind: "note", file: remark.file, line: remark.line, text: inLocale(NOTES[remark.rule], locale) }];
    const file = ticket.files.find((f) => f.file === remark.file);
    const check = file && (kind === "CODE" ? file.review : file.qa).find((c) => c.id === remark.id);
    // Of code that does not even run, only the error is worth saying.
    return check ? [{ kind: "check", file: remark.file, label: inLocale(check.label, locale), passed: remark.passed, text: remark.passed || broken.has(remark.file) ? null : inLocale(check.comment, locale) }] : [];
  });
}
