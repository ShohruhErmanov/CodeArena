/**
 * Rank requirement kinds and their parameters. Parameters live in the database
 * (rank_requirements.params, JSON) so administrators can tune them; this module
 * is the only place that knows their shape and validates them on read and write.
 * Pure TypeScript: no Nest, no Prisma.
 */

export const REQUIREMENT_KINDS = [
  "MIN_XP",
  "MIN_REP",
  "VERIFIED_SKILLS",
  "VERIFIED_PROJECTS",
  "MIN_AVERAGE_CODE_QUALITY",
  "TECHNICAL_ASSESSMENT",
  "ACTIVE_WEEKS",
  "MENTOR_APPROVAL",
] as const;

export type RequirementKind = (typeof REQUIREMENT_KINDS)[number];

export interface RequirementParamsByKind {
  MIN_XP: { value: number };
  MIN_REP: { value: number };
  /** At least `count` verified skills at `minLevel` or higher: 1 Beginner, 2 Intermediate, 3 Advanced, 4 Expert. */
  VERIFIED_SKILLS: { count: number; minLevel: number };
  /** Approved marketplace projects (Slice 4). */
  VERIFIED_PROJECTS: { count: number };
  /** Average review score (0–100) across approved projects. */
  MIN_AVERAGE_CODE_QUALITY: { score: number };
  /** A passed technical assessment for the target rank (Slice 2). */
  TECHNICAL_ASSESSMENT: { required: boolean };
  /** Distinct weeks with verified activity. */
  ACTIVE_WEEKS: { weeks: number };
  /** An authorised mentor must approve the promotion (Slice 2). */
  MENTOR_APPROVAL: { required: boolean };
}

export type RequirementParams<K extends RequirementKind = RequirementKind> = RequirementParamsByKind[K];

export interface RankRequirementConfig<K extends RequirementKind = RequirementKind> {
  kind: K;
  params: RequirementParams<K>;
  description: string;
}

export class RequirementParamsError extends Error {
  constructor(
    readonly kind: string,
    message: string,
  ) {
    super(message);
    this.name = "RequirementParamsError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function int(raw: Record<string, unknown>, key: string, kind: string, min: number, max: number): number {
  const value = raw[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new RequirementParamsError(kind, `${kind}.${key} must be an integer between ${min} and ${max}`);
  }
  return value;
}

function bool(raw: Record<string, unknown>, key: string, kind: string): boolean {
  const value = raw[key];
  if (typeof value !== "boolean") throw new RequirementParamsError(kind, `${kind}.${key} must be a boolean`);
  return value;
}

function exactKeys(raw: Record<string, unknown>, kind: string, keys: readonly string[]): void {
  const extra = Object.keys(raw).filter((key) => !keys.includes(key));
  if (extra.length > 0) throw new RequirementParamsError(kind, `${kind} has unknown parameter(s): ${extra.join(", ")}`);
}

export function isRequirementKind(value: string): value is RequirementKind {
  return (REQUIREMENT_KINDS as readonly string[]).includes(value);
}

/** Validates untrusted JSON (database or admin input) into typed parameters. */
export function parseRequirementParams<K extends RequirementKind>(kind: K, raw: unknown): RequirementParams<K> {
  if (!isRecord(raw)) throw new RequirementParamsError(kind, `${kind} parameters must be an object`);
  const MAX = 10_000_000;
  let parsed: RequirementParams;
  switch (kind) {
    case "MIN_XP":
    case "MIN_REP":
      exactKeys(raw, kind, ["value"]);
      parsed = { value: int(raw, "value", kind, 0, MAX) };
      break;
    case "VERIFIED_SKILLS":
      exactKeys(raw, kind, ["count", "minLevel"]);
      parsed = { count: int(raw, "count", kind, 0, 100), minLevel: int(raw, "minLevel", kind, 1, 4) };
      break;
    case "VERIFIED_PROJECTS":
      exactKeys(raw, kind, ["count"]);
      parsed = { count: int(raw, "count", kind, 0, 1000) };
      break;
    case "MIN_AVERAGE_CODE_QUALITY":
      exactKeys(raw, kind, ["score"]);
      parsed = { score: int(raw, "score", kind, 0, 100) };
      break;
    case "TECHNICAL_ASSESSMENT":
    case "MENTOR_APPROVAL":
      exactKeys(raw, kind, ["required"]);
      parsed = { required: bool(raw, "required", kind) };
      break;
    case "ACTIVE_WEEKS":
      exactKeys(raw, kind, ["weeks"]);
      parsed = { weeks: int(raw, "weeks", kind, 0, 520) };
      break;
    default:
      throw new RequirementParamsError(String(kind), `Unknown requirement kind ${String(kind)}`);
  }
  return parsed as RequirementParams<K>;
}
