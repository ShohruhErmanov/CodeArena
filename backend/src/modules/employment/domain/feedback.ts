import type { NoteRule } from "../../../config/work.js";
import { isClean } from "./review.js";

/** What the records say about one accepted ticket. */
export interface TicketRecord {
  submissions: number;
  hints: number;
  /** Times QA sent it back. */
  qaFailed: number;
  /** Remarks of the reviewer about the way it was written, over all its pull requests. */
  notes: readonly NoteRule[];
}

export type Strength = "CLEAN" | "QA_CLEAN" | "DESCRIBED" | "ASKED";
export type Advice = "ROUNDS" | "ODD_CASES" | "ASK" | { note: NoteRule };
export interface Feedback { strengths: Strength[]; advice: Advice[] }

const ABOUT_WORDS: readonly NoteRule[] = ["PR_TITLE", "PR_DESCRIPTION"];

/** What a lead can truly say after looking through somebody's tickets: at most two strengths, and at most two things to work on. */
export function feedbackOf(tickets: readonly TicketRecord[]): Feedback {
  if (tickets.length === 0) return { strengths: [], advice: [] };
  const most = tickets.length / 2;
  const clean = tickets.filter(isClean).length;
  const sentBack = tickets.filter((t) => t.qaFailed > 0).length;
  const notes = tickets.flatMap((t) => [...new Set(t.notes)]);
  const wordless = notes.filter((n) => ABOUT_WORDS.includes(n)).length;
  const strengths: Strength[] = [
    ...(clean === tickets.length ? (["CLEAN"] as const) : []),
    ...(sentBack === 0 ? (["QA_CLEAN"] as const) : []),
    ...(wordless === 0 ? (["DESCRIBED"] as const) : []),
    ...(tickets.some((t) => t.hints > 0) ? (["ASKED"] as const) : []),
  ];
  const often = [...new Set(notes)].map((note) => ({ note, times: notes.filter((n) => n === note).length })).sort((a, b) => b.times - a.times)[0];
  const advice: Advice[] = [
    ...(sentBack >= most ? (["ODD_CASES"] as const) : []),
    ...(clean <= most ? (["ROUNDS"] as const) : []),
    // Many rounds and never a question: that is where a question would have helped.
    ...(tickets.some((t) => !isClean(t) && t.hints === 0) ? (["ASK"] as const) : []),
    ...(often ? [{ note: often.note }] : []),
  ];
  return { strengths: strengths.slice(0, 2), advice: advice.slice(0, 2) };
}
