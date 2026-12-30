import { DEFAULT_STARTING_BALANCE } from "./economy.js";

/**
 * Validated runtime configuration. The process refuses to start with missing or
 * weak settings; values (secrets in particular) are never logged.
 */
export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  /** Interface the HTTP server binds to. Loopback unless a deployment needs otherwise. */
  host: string;
  /** Serve the OpenAPI UI and JSON. Off by default in production. */
  apiDocs: boolean;
  databaseUrl: string;
  jwtSecret: string;
  /** Session lifetime in seconds. */
  sessionTtlSeconds: number;
  corsOrigins: string[];
  /** Requests per minute per client for authentication endpoints. */
  authRateLimit: number;
  /** Express "trust proxy" setting, so client IPs are correct behind a reverse proxy. */
  trustProxy: boolean | number;
  /** Where players' code runs: "docker" on this machine (never in production), "lambda" in AWS, "disabled" nowhere. */
  codeRunner: "docker" | "lambda" | "disabled";
  /** Sandbox image, pinned by digest. */
  codeRunnerImage: string;
  /** The AWS Lambda function of the "lambda" runner; null for the others. */
  judgeFunction: { region: string; name: string } | null;
  /** CA Coins every account is opened with, once. */
  startingBalance: number;
}

/** Official Node.js Alpine image, pinned by digest so the sandbox cannot change underneath us. */
/** Pinned by digest (node 22.24.0, alpine): a moved tag cannot change what judges submissions. */
export const DEFAULT_RUNNER_IMAGE = "node:22-alpine@sha256:2dcba0c1231f6aeb65339ab6c76a46f4c1e5f697de5a48243abdcbf50edbc498";

export class ConfigError extends Error {}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = (env.NODE_ENV ?? "development") as AppConfig["nodeEnv"];
  if (!["development", "test", "production"].includes(nodeEnv)) throw new ConfigError("NODE_ENV must be development, test or production");

  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl || !/^postgres(ql)?:\/\//.test(databaseUrl)) throw new ConfigError("DATABASE_URL must be a postgresql:// URL");

  const jwtSecret = env.JWT_SECRET ?? "";
  if (jwtSecret.length < 32) throw new ConfigError("JWT_SECRET must be at least 32 characters");

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) throw new ConfigError("PORT must be a valid TCP port");

  const host = env.HOST ?? "127.0.0.1";
  // An IPv4/IPv6 literal or a plain host name; no schemes, paths or ports.
  if (!/^(\d{1,3}(\.\d{1,3}){3}|[0-9a-fA-F:]+|[a-zA-Z0-9]([a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?)$/.test(host)) {
    throw new ConfigError("HOST must be an IP address or host name");
  }

  const apiDocsRaw = env.API_DOCS ?? (nodeEnv === "production" ? "false" : "true");
  if (apiDocsRaw !== "true" && apiDocsRaw !== "false") throw new ConfigError("API_DOCS must be true or false");

  const authRateLimit = Number(env.AUTH_RATE_LIMIT ?? 10);
  if (!Number.isInteger(authRateLimit) || authRateLimit < 1) throw new ConfigError("AUTH_RATE_LIMIT must be a positive integer");

  const trustProxyRaw = env.TRUST_PROXY ?? "false";
  const trustProxy = trustProxyRaw === "true" ? true : trustProxyRaw === "false" ? false : Number(trustProxyRaw);
  if (typeof trustProxy === "number" && !Number.isInteger(trustProxy)) throw new ConfigError("TRUST_PROXY must be true, false or a hop count");

  const codeRunner = (env.CODE_RUNNER ?? (nodeEnv === "production" ? "disabled" : "docker")) as AppConfig["codeRunner"];
  if (!["docker", "lambda", "disabled"].includes(codeRunner)) throw new ConfigError("CODE_RUNNER must be docker, lambda or disabled");
  let judgeFunction: AppConfig["judgeFunction"] = null;
  if (codeRunner === "lambda") {
    const region = env.AWS_REGION ?? "";
    const name = env.JUDGE_FUNCTION ?? "";
    if (!/^[a-z]{2}(-[a-z]+)+-\d$/.test(region)) throw new ConfigError("CODE_RUNNER=lambda needs AWS_REGION, for example eu-central-1");
    if (!/^[\w:-]{1,170}$/.test(name)) throw new ConfigError("CODE_RUNNER=lambda needs JUDGE_FUNCTION, the name of the function");
    judgeFunction = { region, name };
  }
  const codeRunnerImage = env.CODE_RUNNER_IMAGE ?? DEFAULT_RUNNER_IMAGE;
  if (!/^[a-z0-9./_-]+(:[\w.-]+)?(@sha256:[a-f0-9]{64})?$/.test(codeRunnerImage)) throw new ConfigError("CODE_RUNNER_IMAGE is not a valid image reference");

  const startingBalance = Number(env.STARTING_BALANCE ?? DEFAULT_STARTING_BALANCE);
  if (!Number.isInteger(startingBalance) || startingBalance < 0 || startingBalance > 1_000_000) throw new ConfigError("STARTING_BALANCE must be a whole number from 0 to 1000000");

  return {
    nodeEnv,
    port,
    host,
    apiDocs: apiDocsRaw === "true",
    databaseUrl,
    jwtSecret,
    sessionTtlSeconds: 12 * 60 * 60,
    corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
    authRateLimit,
    trustProxy,
    // Containers share the kernel of the machine they run on, so strangers' code never runs in them in production.
    codeRunner: nodeEnv === "production" && codeRunner === "docker" ? "disabled" : codeRunner,
    codeRunnerImage,
    judgeFunction,
    startingBalance,
  };
}

export const APP_CONFIG = Symbol("APP_CONFIG");
