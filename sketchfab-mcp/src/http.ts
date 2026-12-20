/**
 * fetch with a timeout, bounded retries on network errors, 429 and 5xx (honouring Retry-After),
 * and errors that never contain credentials.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export interface RequestOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string | URLSearchParams;
  timeoutMs?: number;
  retries?: number;
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

import { AsyncLocalStorage } from "node:async_hooks";
import { requireSafe } from "./workspace.js";

export const currentRequest = new AsyncLocalStorage<AbortSignal>();
export function mediaUrl(value: string) {
  const url = new URL(value);
  requireSafe(url.protocol === "https:" && !url.username && !url.password && !url.port &&
    /(^|\.)sketchfab\.(com|org)$/.test(url.hostname), "UNSAFE_MEDIA", "Unsupported media location.");
  return url.href;
}

export async function bounded(response: Response, limit: number) {
  requireSafe(response.body && Number(response.headers.get("content-length")) <= limit, "TOO_LARGE", "Missing or oversized response.");
  let length = 0;
  const chunks: Uint8Array[] = [];
  for await (const chunk of response.body) {
    length += chunk.length;
    requireSafe(length <= limit, "TOO_LARGE", "Response exceeds size limit.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export const USER_AGENT = "codearena-asset-pipeline/0.1";
const sleepReal = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function retryDelay(response: Response | null, attempt: number): number {
  const header = response?.headers.get("retry-after");
  const seconds = header ? Number(header) : NaN;
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1000, 60_000);
  return Math.min(500 * 2 ** attempt, 8_000);
}

export async function request(url: string, options: RequestOptions = {}): Promise<Response> {
  const { method = "GET", headers = {}, body, timeoutMs = 20_000, retries = 3, fetchImpl = fetch, sleep = sleepReal } = options;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const parent = currentRequest.getStore();
    parent?.throwIfAborted();
    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = parent ? AbortSignal.any([timeout, parent]) : timeout;
    let response: Response | null = null;
    try {
      response = await fetchImpl(url, { method, headers: { "user-agent": USER_AGENT, ...headers }, body, signal, redirect: "error" });
    } catch (error) {
      lastError = error;
      parent?.throwIfAborted();
    }
    if (response && response.status !== 429 && response.status < 500) return response;
    if (response) lastError = new HttpError(response.status, `${method} ${new URL(url).pathname} answered ${response.status}`);
    if (attempt < retries) {
      const delay = retryDelay(response, attempt);
      if (parent && sleep === sleepReal) await import("node:timers/promises").then(m => m.setTimeout(delay, undefined, { signal: parent }));
      else await sleep(delay);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function requestJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await request(url, options);
  const text = (await bounded(response, 8_388_608)).toString("utf8");
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text.slice(0, 200);
  }
  if (!response.ok) {
    throw new HttpError(response.status, "Remote API rejected request.");
  }
  return parsed as T;
}
