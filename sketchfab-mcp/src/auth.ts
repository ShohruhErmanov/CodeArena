import { randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { hasLocalClient, resolveClient } from "./local-client.js";
import type { Config } from "./config.js";
import { requestJson, type RequestOptions } from "./http.js";

/** Sketchfab OAuth 2.0 (authorization code grant), https://sketchfab.com/developers/oauth */
export const AUTHORIZE_URL = "https://sketchfab.com/oauth2/authorize/";
export const TOKEN_URL = "https://sketchfab.com/oauth2/token/";

export interface StoredToken {
  accessToken: string;
  refreshToken: string | null;
  /** Epoch milliseconds. */
  expiresAt: number;
  scope: string | null;
}

interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
}

export type AuthStatus =
  | { kind: "oauth"; expiresAt: number; refreshable: boolean }
  | { kind: "api-token" }
  | { kind: "none"; reason: string };

export const redirectUri = (config: Config) => `http://127.0.0.1:${config.redirectPort}/callback`;

export function authorizeUrl(config: Config, state: string): string {
  if (!config.clientId) throw new Error("SKETCHFAB_CLIENT_ID is not set (see sketchfab-mcp/.env.example)");
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", redirectUri(config));
  url.searchParams.set("state", state);
  return url.toString();
}

export const newState = () => randomBytes(24).toString("hex");

function fromResponse(response: TokenResponse, previous: StoredToken | null, now: number): StoredToken {
  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token ?? previous?.refreshToken ?? null,
    expiresAt: now + (response.expires_in ?? 3600) * 1000,
    scope: response.scope ?? previous?.scope ?? null,
  };
}

export class TokenStore {
  constructor(private readonly file: string) {}

  async read(): Promise<StoredToken | null> {
    try {
      const parsed = JSON.parse(await readFile(this.file, "utf8")) as StoredToken;
      return typeof parsed.accessToken === "string" ? parsed : null;
    } catch {
      return null;
    }
  }

  /** Owner-only file outside the repository. */
  async write(token: StoredToken): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true });
    await writeFile(this.file, JSON.stringify(token), { encoding: "utf8", mode: 0o600 });
    await chmod(this.file, 0o600).catch(() => undefined); // Windows keeps its own ACLs.
  }

  clear(): Promise<void> {
    return rm(this.file, { force: true });
  }
}

export class SketchfabAuth {
  constructor(
    private readonly config: Config,
    private readonly store = new TokenStore(config.tokenFile),
    private readonly http: Pick<RequestOptions, "fetchImpl" | "sleep"> = {},
    private readonly now: () => number = Date.now,
  ) {}

  private async tokenRequest(form: Record<string, string>): Promise<TokenResponse> {
    const { clientId, clientSecret } = resolveClient(this.config);
    if (!clientId || !clientSecret) throw new Error("SKETCHFAB_CLIENT_ID and SKETCHFAB_CLIENT_SECRET are needed for OAuth");
    return requestJson<TokenResponse>(TOKEN_URL, {
      ...this.http,
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...form, client_id: clientId, client_secret: clientSecret }),
      retries: 1,
    });
  }

  /** Completes the authorization code grant and stores the tokens. */
  async exchangeCode(code: string): Promise<StoredToken> {
    const token = fromResponse(await this.tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri(this.config) }), null, this.now());
    await this.store.write(token);
    return token;
  }

  private async refresh(previous: StoredToken): Promise<StoredToken | null> {
    if (!previous.refreshToken) return null;
    try {
      const token = fromResponse(await this.tokenRequest({ grant_type: "refresh_token", refresh_token: previous.refreshToken }), previous, this.now());
      await this.store.write(token);
      return token;
    } catch {
      return null;
    }
  }

  /** The Authorization header value, refreshing an OAuth token a minute before it expires; null when not authorized. */
  async authorization(): Promise<string | null> {
    const stored = await this.store.read();
    if (stored) {
      if (stored.expiresAt - 60_000 > this.now()) return `Bearer ${stored.accessToken}`;
      const refreshed = await this.refresh(stored);
      if (refreshed) return `Bearer ${refreshed.accessToken}`;
    }
    return this.config.apiToken ? `Token ${this.config.apiToken}` : null;
  }

  /** What is configured, without any secret. */
  async status(): Promise<AuthStatus> {
    const stored = await this.store.read();
    if (stored && (stored.expiresAt > this.now() || stored.refreshToken)) return { kind: "oauth", expiresAt: stored.expiresAt, refreshable: Boolean(stored.refreshToken) };
    if (this.config.apiToken) return { kind: "api-token" };
    if (!(this.config.clientId && this.config.clientSecret) && !hasLocalClient(this.config)) {
      return { kind: "none", reason: "No OAuth application. On Windows run npm --prefix sketchfab-mcp run auth -- setup." };
    }
    return { kind: "none", reason: "OAuth is configured but not authorized yet: run `npm --prefix sketchfab-mcp run auth`." };
  }

  logout(): Promise<void> {
    return this.store.clear();
  }
}
