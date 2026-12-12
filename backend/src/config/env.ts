/**
 * Validated runtime configuration. The process refuses to start with missing or
 * weak settings; values (secrets in particular) are never logged.
 */
export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  /** Session lifetime in seconds. */
  sessionTtlSeconds: number;
  corsOrigins: string[];
  /** Requests per minute per client for authentication endpoints. */
  authRateLimit: number;
  /** Express "trust proxy" setting, so client IPs are correct behind a reverse proxy. */
  trustProxy: boolean | number;
}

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

  const authRateLimit = Number(env.AUTH_RATE_LIMIT ?? 10);
  if (!Number.isInteger(authRateLimit) || authRateLimit < 1) throw new ConfigError("AUTH_RATE_LIMIT must be a positive integer");

  const trustProxyRaw = env.TRUST_PROXY ?? "false";
  const trustProxy = trustProxyRaw === "true" ? true : trustProxyRaw === "false" ? false : Number(trustProxyRaw);
  if (typeof trustProxy === "number" && !Number.isInteger(trustProxy)) throw new ConfigError("TRUST_PROXY must be true, false or a hop count");

  return {
    nodeEnv,
    port,
    databaseUrl,
    jwtSecret,
    sessionTtlSeconds: 12 * 60 * 60,
    corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
    authRateLimit,
    trustProxy,
  };
}

export const APP_CONFIG = Symbol("APP_CONFIG");
