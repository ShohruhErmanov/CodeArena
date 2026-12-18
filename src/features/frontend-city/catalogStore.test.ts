import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/api/client";
import type { Catalog } from "@/features/practice/api";
import { catalogFixture } from "./testing/catalogFixture";

const catalogMock = vi.fn<() => Promise<Catalog>>();
vi.mock("@/features/practice/api", () => ({ practiceApi: { catalog: () => catalogMock() } }));

const { useCatalogStore, RATE_LIMIT_PAUSE_MS } = await import("./catalogStore");

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe("catalog store", () => {
  beforeEach(() => {
    catalogMock.mockReset();
    useCatalogStore.getState().reset("idle");
    useCatalogStore.setState({ pausedUntil: 0 });
  });
  afterEach(() => vi.useRealTimers());

  it("loads the catalogue for a language", async () => {
    const catalog = catalogFixture();
    catalogMock.mockResolvedValue(catalog);
    await useCatalogStore.getState().load("uz");
    expect(useCatalogStore.getState()).toMatchObject({ status: "ready", catalog, locale: "uz", error: null });
  });

  it("reuses a running request for the same language", async () => {
    const pending = deferred<Catalog>();
    catalogMock.mockReturnValue(pending.promise);
    const a = useCatalogStore.getState().load("en");
    const b = useCatalogStore.getState().load("en");
    expect(useCatalogStore.getState().status).toBe("loading");
    pending.resolve(catalogFixture());
    await Promise.all([a, b]);
    expect(catalogMock).toHaveBeenCalledTimes(1);
  });

  it("skips a fresh catalogue unless forced", async () => {
    catalogMock.mockResolvedValue(catalogFixture());
    await useCatalogStore.getState().load("en");
    await useCatalogStore.getState().load("en");
    expect(catalogMock).toHaveBeenCalledTimes(1);
    await useCatalogStore.getState().load("en", { force: true });
    expect(catalogMock).toHaveBeenCalledTimes(2);
  });

  it("asks again when the language changes, and the newer request wins", async () => {
    const english = deferred<Catalog>();
    const uzbek = catalogFixture();
    catalogMock.mockReturnValueOnce(english.promise).mockResolvedValueOnce(uzbek);
    const first = useCatalogStore.getState().load("en");
    await useCatalogStore.getState().load("uz");
    english.resolve(catalogFixture({}, true));
    await first;
    expect(useCatalogStore.getState()).toMatchObject({ locale: "uz", catalog: uzbek });
  });

  it("treats 401 as signed out and forgets the catalogue", async () => {
    catalogMock.mockResolvedValueOnce(catalogFixture());
    await useCatalogStore.getState().load("en");
    catalogMock.mockRejectedValueOnce(new ApiRequestError(401, "UNAUTHENTICATED", "Sign in to continue"));
    await useCatalogStore.getState().load("en", { force: true });
    expect(useCatalogStore.getState()).toMatchObject({ status: "signed-out", catalog: null });
  });

  it("keeps the last catalogue when the API cannot be reached", async () => {
    const catalog = catalogFixture();
    catalogMock.mockResolvedValueOnce(catalog);
    await useCatalogStore.getState().load("en");
    catalogMock.mockRejectedValueOnce(new ApiRequestError(0, "NETWORK_ERROR", "offline"));
    await useCatalogStore.getState().load("en", { force: true });
    expect(useCatalogStore.getState()).toMatchObject({ status: "offline", catalog });
  });

  it("pauses after a rate limit, even for forced refreshes", async () => {
    catalogMock.mockRejectedValueOnce(new ApiRequestError(429, "RATE_LIMITED", "Too many requests"));
    await useCatalogStore.getState().load("en");
    expect(useCatalogStore.getState()).toMatchObject({ status: "error", error: { code: "RATE_LIMITED" } });
    await useCatalogStore.getState().load("en", { force: true });
    expect(catalogMock).toHaveBeenCalledTimes(1);
    catalogMock.mockResolvedValueOnce(catalogFixture());
    await useCatalogStore.getState().load("en", { now: Date.now() + RATE_LIMIT_PAUSE_MS + 1 });
    expect(useCatalogStore.getState().status).toBe("ready");
  });

  it("reports server errors without a pause", async () => {
    catalogMock.mockRejectedValueOnce(new ApiRequestError(500, "INTERNAL_ERROR", "boom"));
    await useCatalogStore.getState().load("en");
    expect(useCatalogStore.getState()).toMatchObject({ status: "error", pausedUntil: 0 });
  });
});
