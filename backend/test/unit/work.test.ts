import { describe, expect, it } from "vitest";
import { SPRINT_TICKETS } from "../../src/config/employment.js";
import { NOTE_RULES } from "../../src/config/work.js";
import { codeOnly } from "../../src/modules/practice/domain/js-source.js";
import { findTicket, PROJECTS, ticketsFor } from "../../src/modules/work/content/index.js";
import { NOTES } from "../../src/modules/work/content/notes.js";
import { notesOn, notesOnText } from "../../src/modules/work/domain/notes.js";
import { isPlan, remaining, sprintSize, suggested, waitsFor } from "../../src/modules/work/domain/plan.js";
import { remarksView, review, type Judged } from "../../src/modules/work/domain/review.js";
import { canMove, canSubmit, OPEN_STATES, stateAfter, TRANSITIONS, UNFINISHED_STATES } from "../../src/modules/work/domain/ticket.js";

const none = new Set<string>();

describe("the moves of a ticket", () => {
  it("lead to completed only through an approved pull request, and nowhere from there", () => {
    expect(Object.entries(TRANSITIONS).filter(([, to]) => to.includes("COMPLETED")).map(([from]) => from)).toEqual(["APPROVED"]);
    expect(TRANSITIONS.COMPLETED).toEqual([]);
    expect(canMove("ASSIGNED", "APPROVED")).toBe(false);
    expect(Object.keys(TRANSITIONS).filter((s) => canSubmit(s as never))).toEqual(["IN_PROGRESS", "CHANGES_REQUESTED", "QA_FAILED"]);
    expect(OPEN_STATES).toEqual(["ASSIGNED", "IN_PROGRESS", "CHANGES_REQUESTED", "QA_FAILED", "APPROVED"]);
    expect(UNFINISHED_STATES).toEqual(OPEN_STATES.slice(0, 4));
  });
  it("follow the reviews", () => {
    expect([stateAfter(false, false), stateAfter(true, false), stateAfter(true, true)]).toEqual(["CHANGES_REQUESTED", "QA_FAILED", "APPROVED"]);
  });
});

describe("a plan", () => {
  const pool = [{ code: "a", needs: [] }, { code: "b", needs: ["a"] }, { code: "c", needs: [] }, { code: "d", needs: ["b"] }];
  it("holds different open tickets with all they wait for", () => {
    expect(isPlan(["a", "b", "c"], pool, none, 3)).toBe(true);
    expect(isPlan(["b", "a", "d"], pool, none, 3)).toBe(true);
    for (const wrong of [["a", "b"], ["a", "a", "c"], ["b", "c", "d"], ["a", "c", "d"], ["a", "c", "x"], []]) expect(isPlan(wrong, pool, none, 3), wrong.join()).toBe(false);
    expect(isPlan(["c", "d", "a"], pool, new Set(["a", "b"]), 3)).toBe(false);
  });
  it("is smaller when little is left, and there is none when all is done", () => {
    const done = new Set(["a", "b"]);
    expect([sprintSize(pool, done, 3), isPlan(["c", "d"], pool, done, 3), isPlan(["d"], pool, done, 3)]).toEqual([2, true, false]);
    const all = new Set(["a", "b", "c", "d"]);
    expect([sprintSize(pool, all, 3), isPlan([], pool, all, 3), suggested(pool, all, 3)]).toEqual([0, false, []]);
  });
  it("is always possible as suggested, for every position until its pool is empty", () => {
    for (const company of Object.keys(PROJECTS)) for (const role of ["FRONTEND", "BACKEND", "FULLSTACK"] as const) {
      const tickets = ticketsFor(company, role, "MIDDLE");
      const done = new Set<string>();
      while (remaining(tickets, done).length > 0) {
        const plan = suggested(tickets, done, SPRINT_TICKETS);
        expect(isPlan(plan, tickets, done, SPRINT_TICKETS), `${company} ${role} ${plan.join()}`).toBe(true);
        for (const code of plan) {
          expect(waitsFor(findTicket(code)!, done)).toEqual([]);
          done.add(code);
        }
      }
    }
  });
});

describe("what a reviewer remarks", () => {
  const rules = (code: string, starter = "") => notesOn(code, starter).map((n) => `${n.rule}:${n.line}`);
  it("points to the line, past comments, strings and templates of several lines", () => {
    const code = 'const a = `one\ntwo ${1}\nthree`; /* var x\n== */\nconst b = "var y == 1";\nif (a == b) {}\nvar c = 1;';
    expect(codeOnly(code, true).split("\n")).toHaveLength(code.split("\n").length);
    expect(rules(code)).toEqual(["LOOSE_EQUALITY:6", "VAR:7"]);
    expect(rules("'a\\\nb';\ndebugger;")).toEqual(["DEBUGGER:3"]);
  });
  it("knows what is fine", () => {
    for (const fine of ["a === b", "a !== b", "a == null", "a != null", "a <= b", "(a) => b", 'list.innerHTML = "";', "if (el.innerHTML === x) {}", "console.error(e)", "const variable = 1", "try { a(); } catch { /* the draft is only a help */ }", "try { a(); } catch (e) { b(e); }"]) expect(rules(fine), fine).toEqual([]);
  });
  it("names what is not", () => {
    const wrong: [string, string][] = [["a != b", "LOOSE_EQUALITY"], ["console.log(a)", "CONSOLE_LOG"], ["li.innerHTML = name", "INNER_HTML"], ["li.innerHTML += `<b>${name}</b>`", "INNER_HTML"], ["try { a(); } catch (e) {}", "EMPTY_CATCH"], ["try { a(); }\ncatch {\n}", "EMPTY_CATCH"], ["a(); // TODO later", "TODO"]];
    for (const [code, rule] of wrong) expect(notesOn(code, "").map((n) => n.rule), code).toEqual([rule]);
  });
  it("speaks once for each rule, and not of what was there before", () => {
    expect(rules("var a;\nvar b;\nvar c;", "  var a;")).toEqual(["VAR:2"]);
  });
  it("asks for a title and a reason", () => {
    expect(notesOnText("Fix", "").map((n) => n.rule)).toEqual(["PR_TITLE", "PR_DESCRIPTION"]);
    expect(notesOnText("Keep the fields after an error", "Keep the fields after an error").map((n) => n.rule)).toEqual(["PR_DESCRIPTION"]);
    expect(notesOnText("Xatodan keyin maydonlar qoladi", "Sana xato boʻlsa, forma tozalanib ketardi.")).toEqual([]);
    expect(Object.keys(NOTES).sort()).toEqual([...NOTE_RULES].sort());
  });
});

describe("the reviews", () => {
  const ticket = findTicket("tangachi-receipt-date")!;
  const [server, page] = ticket.files;
  const outcomes = (file: typeof server, failed: string[] = []) => [...file!.review.map((c) => `review-${c.id}`), ...file!.qa.map((c) => `qa-${c.id}`), "std-js-runs"].map((id) => ({ id, label: id, passed: !failed.includes(id), ...(failed.includes(id) ? { message: "a is not defined (line 3)" } : {}) }));
  const judged = (a: string[], b: string[]): Judged[] => [{ file: server!, code: server!.starter, outcomes: outcomes(server, a) }, { file: page!, code: page!.starter, outcomes: outcomes(page, b) }];

  it("ask for changes with a comment for each criterion that is not met, and QA waits", () => {
    const { code, qa } = review(judged(["review-old"], []), "Fix", "");
    expect([code.passed, qa]).toEqual([false, null]);
    const view = remarksView(ticket, "CODE", code.remarks, "ru");
    const checks = view.filter((r) => r.kind === "check");
    expect(checks).toHaveLength(4);
    expect(checks.filter((r) => !r.passed)).toEqual([expect.objectContaining({ file: server!.file, text: server!.review[1]!.comment.ru })]);
    expect(checks.filter((r) => r.passed).every((r) => r.text === null)).toBe(true);
    // Remarks about title and description come along and block nothing.
    expect(view.filter((r) => r.kind === "note")).toHaveLength(2);
    expect(review(judged([], []), "Fix", "").code.passed).toBe(true);
  });
  it("tell only the error of code that does not run", () => {
    const all = outcomes(page).map((o) => o.id);
    const { code, qa } = review(judged([], all), "Show the date", "The receipt had no date at all.");
    expect([code.passed, qa]).toEqual([false, null]);
    const view = remarksView(ticket, "CODE", code.remarks, "en");
    expect(view.filter((r) => r.kind === "error")).toEqual([{ kind: "error", file: page!.file, text: "a is not defined (line 3)" }]);
    expect(view.filter((r) => r.kind === "check" && r.text !== null)).toEqual([]);
  });
  it("let QA find the odd case in a pull request the reviewer accepted", () => {
    const { code, qa } = review(judged([], ["qa-late"]), "Show the date", "The receipt had no date at all.");
    expect([code.passed, qa!.passed]).toEqual([true, false]);
    expect(remarksView(ticket, "QA", qa!.remarks, "uz").map((r) => r.text)).toEqual([null, page!.qa[0]!.comment.uz]);
    expect(remarksView(ticket, "QA", [{ kind: "check", file: "gone.js", id: "gone", passed: false }], "uz")).toEqual([]);
  });
});
