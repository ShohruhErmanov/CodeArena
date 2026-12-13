/**
 * Pure validation helpers for projects (Slice 3.1). No I/O: nothing here fetches,
 * resolves or opens a URL. The server stores links as text and never visits them.
 */

export const PROJECT_LIMITS = {
  titleMin: 3,
  titleMax: 100,
  shortDescriptionMin: 10,
  shortDescriptionMax: 200,
  descriptionMin: 30,
  descriptionMax: 5000,
  urlMax: 500,
  technologiesMin: 1,
  technologiesMax: 12,
  skillsMin: 1,
  skillsMax: 8,
  /** Projects one developer may own, archived ones included. */
  projectsPerOwner: 100,
  /** Submissions one project may have, so history stays bounded. */
  submissionsPerProject: 50,
  searchMax: 100,
} as const;

/** Common spellings that map onto a catalogue code. */
const TECHNOLOGY_ALIASES: Readonly<Record<string, string>> = {
  js: "javascript",
  ts: "typescript",
  golang: "go",
  net: "dotnet",
  postgres: "postgresql",
  k8s: "kubernetes",
  reactjs: "react",
  vuejs: "vue",
  node: "nodejs",
  tailwind: "tailwindcss",
  rubyonrails: "rails",
  googlecloud: "gcp",
};

/**
 * Normalises a technology name or code to its catalogue key: "Node.js" → "nodejs",
 * "C#" → "csharp", "C++" → "cpp", "TS" → "typescript". Developers can only choose
 * existing catalogue rows, so this never creates a tag; it just matches spellings.
 */
export function normalizeTechnologyCode(input: string): string {
  const compact = input
    .trim()
    .toLowerCase()
    .replace(/#/g, "sharp")
    .replace(/\+\+/g, "pp")
    .replace(/[\s._\-/]+/g, "");
  return TECHNOLOGY_ALIASES[compact] ?? compact;
}

/** Unique values in first-seen order. */
export function uniqueInOrder(values: readonly string[]): string[] {
  return [...new Set(values)];
}

// C0 control characters except tab and newline, DEL, and C1 controls. NUL also breaks PostgreSQL text.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/;

/** True when the text has control characters other than tab and newline. */
export function hasControlCharacters(value: string): boolean {
  return CONTROL_CHARACTERS.test(value);
}

/** Trims and turns Windows line endings into \n. Non-strings pass through for the validators to reject. */
export function cleanText(value: unknown): unknown {
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : value;
}

export type UrlProblem = "length" | "format" | "protocol" | "credentials" | "host" | "whitespace";

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

/**
 * Checks a developer-supplied external link. Accepted: absolute https:// URLs to a
 * public-looking host name. Rejected: javascript:, data:, file:, http: and every
 * other scheme; embedded user:password; IP addresses, localhost and single-label
 * hosts; whitespace; anything over 500 characters. Returns null when the link is fine.
 */
export function checkExternalUrl(value: string): UrlProblem | null {
  if (value.length > PROJECT_LIMITS.urlMax) return "length";
  if (/\s/.test(value) || hasControlCharacters(value)) return "whitespace";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "format";
  }
  if (url.protocol !== "https:") return "protocol";
  if (url.username !== "" || url.password !== "") return "credentials";
  const host = url.hostname.toLowerCase();
  if (host.startsWith("[") || IPV4.test(host) || !host.includes(".") || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) {
    return "host";
  }
  const labels = host.split(".");
  if (labels.some((label) => label.length === 0) || !/^[a-z]{2,63}$|^xn--[a-z0-9-]{1,59}$/.test(labels.at(-1)!)) return "host";
  return null;
}

export const URL_PROBLEM_MESSAGES: Record<UrlProblem, string> = {
  length: `must be at most ${PROJECT_LIMITS.urlMax} characters`,
  format: "must be a full link such as https://github.com/you/project",
  protocol: "must start with https://",
  credentials: "must not contain a user name or password",
  host: "must point to a public website, not an IP address or local host",
  whitespace: "must not contain spaces or control characters",
};
