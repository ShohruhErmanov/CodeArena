/**
 * Fetch wrapper for the CodeArena API (/api, proxied by Vite in development).
 * - Session: httpOnly cookie sent automatically (same origin); never readable from JS.
 * - CSRF: unsafe methods send X-CodeArena-Request: 1 (the server rejects them otherwise).
 * - Responses: unwraps { data, meta }; errors become ApiRequestError with the server's code.
 */
import { getLocale, translate } from "@/i18n";

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export interface Page<T> {
  items: T[];
  meta: { page: number; pageSize: number; total: number };
}

const SAFE_METHODS = new Set(["GET", "HEAD"]);

async function call<T>(method: string, path: string, body?: unknown, { keepalive = false }: { keepalive?: boolean } = {}): Promise<{ data: T; meta?: Page<unknown>["meta"] }> {
  // The server answers errors and translated content in this language.
  const headers: Record<string, string> = { accept: "application/json", "accept-language": getLocale() };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (!SAFE_METHODS.has(method)) headers["x-codearena-request"] = "1";

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: "same-origin",
      keepalive,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiRequestError(0, "NETWORK_ERROR", translate("common.networkError"));
  }

  const text = await response.text();
  let parsed: { data?: T; meta?: Page<unknown>["meta"]; error?: ApiErrorBody };
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiRequestError(response.status, "BAD_RESPONSE", translate("common.badResponse"));
  }
  if (!response.ok || parsed.error) {
    const error = parsed.error ?? { code: "HTTP_ERROR", message: translate("common.requestFailed", { status: response.status }) };
    throw new ApiRequestError(response.status, error.code, error.message, error.details);
  }
  return { data: parsed.data as T, meta: parsed.meta };
}

export const api = {
  get: async <T>(path: string) => (await call<T>("GET", path)).data,
  page: async <T>(path: string): Promise<Page<T>> => {
    const { data, meta } = await call<T[]>("GET", path);
    return { items: data, meta: meta ?? { page: 1, pageSize: data.length, total: data.length } };
  },
  post: async <T>(path: string, body?: unknown) => (await call<T>("POST", path, body)).data,
  patch: async <T>(path: string, body?: unknown) => (await call<T>("PATCH", path, body)).data,
  put: async <T>(path: string, body?: unknown, options?: { keepalive?: boolean }) => (await call<T>("PUT", path, body, options)).data,
};

/** User-facing text for an error: validation details when present, otherwise the server message. */
export function describeApiError(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.code === "VALIDATION_FAILED" && Array.isArray(error.details) && error.details.length > 0) {
      return error.details.map(String).join(". ");
    }
    return error.message;
  }
  return translate("common.unknownError");
}
