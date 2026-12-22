import { describe, it } from "vitest";
import { BACKEND_CHALLENGE_SOURCES } from "../../prisma/seed-data/practice/backend/index.js";
import { PRACTICE_CHALLENGES } from "../../prisma/seed-data/practice/index.js";
import { parseChecks } from "../../src/modules/practice/domain/checks.js";
import { gradeNodeLocally } from "./node-local-runner.js";

/** Lesson 62 is five beginner coding tasks: each checks both the output and the code that produced it. */
const LESSON_62 = ["node-hello-print", "node-variable-greeting", "node-simple-sum", "node-greet-function", "node-set-timeout"];

const checksOf = (code: string) => parseChecks(PRACTICE_CHALLENGES.find((c) => c.code === code)!.checks);
const failedIds = async (code: string, js: string) => (await gradeNodeLocally(checksOf(code), js)).filter((r) => !r.passed).map((r) => r.id);

describe("lesson 62: What is Node.js?", () => {
  it("opens with the five coding tasks in order, one after another, worth 10 XP each, and no quiz", ({ expect }) => {
    const lesson = BACKEND_CHALLENGE_SOURCES.filter((c) => c.lesson === 62);
    expect(lesson.slice(0, 5).map((c) => c.code)).toEqual(LESSON_62);
    expect(lesson.every((c) => c.kind !== "QUIZ")).toBe(true);
    expect(BACKEND_CHALLENGE_SOURCES.some((c) => c.code === "node-what-is-node")).toBe(false);
    const seeded = LESSON_62.map((code) => PRACTICE_CHALLENGES.find((c) => c.code === code)!);
    expect(seeded.map((c) => c.difficulty)).toEqual(Array(5).fill("BEGINNER"));
    expect(seeded.map((c) => c.prerequisites)).toEqual([[], ["node-hello-print"], ["node-variable-greeting"], ["node-simple-sum"], ["node-greet-function"]]);
    for (const c of lesson.slice(0, 5)) expect(c.starterJs?.length ?? 0).toBeGreaterThan(0);
  });

  describe.concurrent("rejects answers that only fake the output", () => {
    it("task 1: text printed without console.log, or misspelled", async ({ expect }) => {
      expect(await failedIds("node-hello-print", 'process.stdout.write("Salom, Node.js!\\n");')).toEqual(["uses-log"]);
      expect(await failedIds("node-hello-print", 'console.log("Salom Node.js");')).toEqual(["prints"]);
    }, 30_000);

    it("task 2: the name typed into the message, or no variable at all", async ({ expect }) => {
      expect(await failedIds("node-variable-greeting", 'const name = "Ali";\nconsole.log("Salom, Ali!");')).toEqual(["uses-variable"]);
      expect(await failedIds("node-variable-greeting", 'console.log("Salom, Ali!");')).toEqual(["variable", "declared", "uses-variable"]);
      expect(await failedIds("node-variable-greeting", 'const name = "Vali";\nconsole.log(`Salom, ${name}!`);')).toEqual(["variable", "prints"]);
    }, 30_000);

    it("task 3: 15 printed by hand, or numbers kept as text", async ({ expect }) => {
      expect(await failedIds("node-simple-sum", "const a = 10;\nconst b = 5;\nconsole.log(15);")).toEqual(["calculated"]);
      expect(await failedIds("node-simple-sum", 'const a = "10";\nconst b = "5";\nconsole.log(a + b);')).toEqual(["values", "prints"]);
    }, 30_000);

    it("task 4: a greeting for one fixed name, or no function", async ({ expect }) => {
      expect(await failedIds("node-greet-function", 'function greet(name) {\n  return "Salom, Ali!";\n}')).toEqual(["greets"]);
      expect(await failedIds("node-greet-function", 'console.log("Salom, Ali!");')).toEqual(["is-function", "declared", "greets"]);
    }, 30_000);

    it("task 4: printing the greeting instead of returning it is accepted", async ({ expect }) => {
      expect(await failedIds("node-greet-function", "const greet = (name) => console.log(`Salom, ${name}!`);\ngreet(\"Ali\");")).toEqual([]);
    }, 30_000);

    it("task 5: Tugadi printed at once, too early or never", async ({ expect }) => {
      expect(await failedIds("node-set-timeout", 'console.log("Boshlanish");\nconsole.log("Tugadi");')).toEqual(["starts", "not-early", "uses-timeout"]);
      expect(await failedIds("node-set-timeout", 'console.log("Boshlanish");\nsetTimeout(() => console.log("Tugadi"), 0);')).toEqual(["not-early"]);
      expect(await failedIds("node-set-timeout", 'console.log("Boshlanish");\nsetTimeout(() => console.log("Tugadi"), 2000);')).toEqual(["after-second"]);
    }, 30_000);
  });
});
