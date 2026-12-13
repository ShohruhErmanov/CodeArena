import { randomUUID } from "node:crypto";
import type { Assessment, AssessmentQuestion, Prisma } from "../../generated/prisma/client.js";
import { ApiError } from "../../common/http/api-error.js";
import { validatePractical, validateQuestion, type PracticalContent } from "../skills/domain/content.js";
import type { DraftDto } from "./dto/authoring.dto.js";

import { canonical } from "./runner/harness.js";

export const detailInclude = {
  questions: { orderBy: { sortOrder: "asc" } },
  skill: { select: { code: true, name: true, isActive: true, category: { select: { isActive: true } } } },
  targetRank: { select: { code: true, title: true } },
} satisfies Prisma.AssessmentInclude;

export type Detail = Prisma.AssessmentGetPayload<{ include: typeof detailInclude }>;

export function conflict(): never {
  throw new ApiError(409, "CONCURRENT_UPDATE", "This version changed or is no longer editable. Reload the assessment.");
}

export function checkRevision(row: Assessment, revision: number, action: "save" | "publish" | "archive" | "revise") {
  if (row.revision !== revision) conflict();
  const allowed = action === "revise" ? row.status !== "DRAFT"
    : action === "archive" ? row.status === "PUBLISHED" : row.status === "DRAFT";
  if (!allowed) conflict();
}

export function newVersion(previous?: Assessment) {
  const code = randomUUID();
  return { code, series: previous?.series ?? code, version: (previous?.version ?? 0) + 1 };
}

export function draftFields(dto: DraftDto) {
  if ((dto.kind === "PRACTICAL_CODE") !== !!dto.practical || (dto.practical && dto.questions.length)) {
    throw new ApiError(400, "VALIDATION_FAILED", "Use questions for choice assessments and test cases for practical assessments.");
  }
  if (dto.practical?.tests.some((test) => test.expected === undefined)) {
    throw new ApiError(400, "VALIDATION_FAILED", "Each case needs an expected JSON value.");
  }
  return {
    title: dto.title, instructions: dto.instructions, kind: dto.kind,
    timeLimitSeconds: dto.timeLimitSeconds, passingScore: dto.passingScore,
    maxAttemptsPerDay: dto.maxAttemptsPerDay,
  };
}

export function publicQuestion(q: AssessmentQuestion) {
  const options = (q.options as Array<{ id: string; text: string }>).map(({ id, text }) => ({ id, text }));
  return { id: q.id, prompt: q.prompt, options, multiple: q.multiple, points: q.points };
}

export function publicPractical(p: PracticalContent | null) {
  return p ? {
    language: p.language, functionName: p.functionName, starterCode: p.starterCode,
    signature: p.signature, description: p.description, maxSourceLength: p.maxSourceLength ?? 20000,
    examples: p.tests.filter((t) => !t.hidden).map(({ input, expected }) => ({ input, expected })),
    hiddenTestCount: p.tests.filter((t) => t.hidden).length,
  } : null;
}

export function publicationErrors(row: Detail): string[] {
  const errors: string[] = [];
  if (!row.title.trim()) errors.push("Enter an assessment title.");
  if (!row.instructions.trim()) errors.push("Add instructions.");
  if (row.skill && (!row.skill.isActive || !row.skill.category.isActive)) errors.push("The skill and category must be active.");
  if (row.kind === "MULTIPLE_CHOICE") {
    if (!row.questions.length) errors.push("Add at least one question.");
    const prompts = new Set<string>();
    row.questions.forEach((q, index) => {
      const label = "Question " + (index + 1) + ": ";
      const prompt = q.prompt.trim().toLowerCase();
      if (!prompt || prompts.has(prompt)) errors.push(label + "Enter a unique prompt.");
      prompts.add(prompt);
      const choices = publicQuestion(q);
      const texts = choices.options.map((o) => o.text.trim().toLowerCase());
      if (texts.includes("") || new Set(texts).size !== texts.length) errors.push(label + "Use distinct, nonempty options.");
      const keys = q.correctOptionIds as string[];
      if (new Set(keys).size !== keys.length) errors.push(label + "Remove duplicate keys.");
      try { validateQuestion({ ...choices, correctOptionIds: keys }); }
      catch (e) { errors.push(label + (e as Error).message); }
    });
  } else {
    const p = row.practical as unknown as PracticalContent;
    try { validatePractical(p); } catch (e) { errors.push((e as Error).message); }
    if (!row.timeLimitSeconds) errors.push("Set a practical time limit.");
    if (!p.description?.trim() || !p.signature?.trim().startsWith(p.functionName + "(") || !p.signature.trim().endsWith(")")) {
      errors.push("Provide a problem description and a signature matching the function name.");
    }
    if (!p.starterCode.trim() || p.starterCode.length > (p.maxSourceLength ?? 20000)) errors.push("Provide starter code within the source limit.");
    const inputs = new Set<string>();
    let outputBytes = 0;
    for (const test of p.tests) {
      const key = canonical(test.input);
      if (inputs.has(key)) errors.push("Test inputs must be unique.");
      inputs.add(key);
      const output = canonical(test.expected);
      outputBytes += Buffer.byteLength(JSON.stringify(output));
      if (test.expected === undefined || output.length > 10000) errors.push("Provide a bounded expected value.");
    }
    if (outputBytes > 60000) errors.push("Expected test results exceed the runner output budget.");
    if (Buffer.byteLength(JSON.stringify(p)) > 60000) errors.push("Reduce the practical content to 60 KB.");
  }
  return errors;
}
