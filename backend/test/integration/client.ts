import { randomUUID } from "node:crypto";

export interface ApiResponse<T = unknown> {
  status: number;
  body: { data?: T; meta?: unknown; error?: { code: string; message: string; details?: unknown } };
  setCookie: string | null;
}

/** Minimal HTTP client with a cookie jar and the CSRF header, like the real frontend. */
export class ApiClient {
  private cookie: string | null = null;

  constructor(private readonly baseUrl: string) {}

  get sessionCookie(): string | null {
    return this.cookie;
  }

  useCookie(cookie: string | null): this {
    this.cookie = cookie;
    return this;
  }

  /** Sends Accept-Language on every later request, as the web client does. */
  language: string | null = null;

  async request<T = unknown>(method: string, path: string, body?: unknown, options: { csrf?: boolean } = {}): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers["content-type"] = "application/json";
    if (options.csrf !== false && method !== "GET") headers["x-codearena-request"] = "1";
    if (this.cookie) headers.cookie = this.cookie;
    if (this.language) headers["accept-language"] = this.language;
    const response = await fetch(`${this.baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
      const pair = setCookie.split(";")[0]!;
      this.cookie = pair.endsWith("=") ? null : pair;
    }
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : {}, setCookie };
  }

  get<T = unknown>(path: string) {
    return this.request<T>("GET", path);
  }
  post<T = unknown>(path: string, body?: unknown, options?: { csrf?: boolean }) {
    return this.request<T>("POST", path, body, options);
  }
  patch<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("PATCH", path, body);
  }
  put<T = unknown>(path: string, body?: unknown) {
    return this.request<T>("PUT", path, body);
  }
}

export function uniqueUser(prefix = "dev") {
  const id = randomUUID().slice(0, 8);
  return { email: `${prefix}-${id}@test.codearena.local`, password: "correct horse battery", displayName: `${prefix} ${id}` };
}

export async function registeredClient(baseUrl: string, prefix?: string) {
  const client = new ApiClient(baseUrl);
  const user = uniqueUser(prefix);
  const response = await client.post<{ id: string }>("/auth/register", user);
  if (response.status !== 201) throw new Error(`register failed: ${JSON.stringify(response.body)}`);
  return { client, user, userId: response.body.data!.id };
}
