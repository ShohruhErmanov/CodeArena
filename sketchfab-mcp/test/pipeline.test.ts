import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SketchfabApi, SketchfabModel } from "../src/api.js";
import { SketchfabAuth, TokenStore, authorizeUrl } from "../src/auth.js";
import { loadConfig, type Config } from "../src/config.js";
import { approve } from "../src/approval.js";
import { downloadModel } from "../src/download.js";
import { HttpError, request } from "../src/http.js";
import { checkEligibility } from "../src/license.js";
import { assetId, attributionText, readRegistry } from "../src/registry.js";
import { BUDGETS, geometryScore, rank, relevance, scoreCandidate, sizeScore } from "../src/scoring.js";
import { options } from "../src/pipeline.js";
import { z } from "zod";

function model(extra: Partial<SketchfabModel> = {}): SketchfabModel {
  return {
    uid: "af2f07d06f6349158c1d24d87f5ceb95",
    name: "Office chair",
    viewerUrl: "https://sketchfab.com/3d-models/office-chair-af2f07d06f6349158c1d24d87f5ceb95",
    isDownloadable: true,
    price: null,
    faceCount: 2400,
    vertexCount: 1300,
    tags: [{ name: "chair" }, { name: "office" }],
    categories: [{ name: "Furniture & Home" }],
    user: { username: "maker", displayName: "A Maker", profileUrl: "https://sketchfab.com/maker" },
    license: { slug: "by", label: "CC Attribution", fullName: "Creative Commons Attribution", url: "http://creativecommons.org/licenses/by/4.0/", requirements: "Author must be credited." },
    archives: { glb: { type: "glb", size: 1_500_000, faceCount: 2400, vertexCount: 1300, textureCount: 3, textureMaxResolution: 1024 } },
    ...extra,
  };
}

describe("licence gate", () => {
  const allowed = ["cc0", "by"] as const;
  it("accepts a free, downloadable CC BY model and states what it asks", () => {
    const gate = checkEligibility(model(), allowed);
    expect(gate).toMatchObject({ eligible: true, licenseSlug: "by" });
    expect(gate.obligations.join(" ")).toContain("A Maker");
  });
  it.each([
    ["by-nc", "does not allow modified or commercial use"],
    ["by-nd", "does not allow modified or commercial use"],
    ["st", "does not allow modified or commercial use"],
    ["by-sa", "not on the allow-list"],
  ])("rejects licence %s", (slug, reason) => {
    expect(checkEligibility(model({ license: { slug, label: slug } }), allowed).reasons.join()).toContain(reason);
  });
  it("lets ShareAlike through only when allowed, with its obligation", () => {
    const gate = checkEligibility(model({ license: { slug: "by-sa", label: "CC BY-SA" } }), ["cc0", "by", "by-sa"]);
    expect(gate.eligible).toBe(true);
    expect(gate.obligations.join(" ")).toContain("CC BY-SA");
  });
  it("rejects paid, protected, non-downloadable, archive-less and unclear models", () => {
    expect(checkEligibility(model({ price: 9.99 }), allowed).eligible).toBe(false);
    expect(checkEligibility(model({ isProtected: true }), allowed).eligible).toBe(false);
    expect(checkEligibility(model({ isDownloadable: false }), allowed).eligible).toBe(false);
    expect(checkEligibility(model({ archives: {} }), allowed).eligible).toBe(false);
    expect(checkEligibility(model({ license: { label: "CC Attribution" } }), allowed).reasons.join()).toContain("unclear");
  });
});

describe("scoring", () => {
  it("weighs relevance from the name first, then tags", () => {
    expect(relevance(model(), ["office chair"])).toBe(1);
    expect(relevance(model({ name: "Seat" }), ["office chair"])).toBe(0.5);
    expect(relevance(model({ name: "Lamp", tags: [] , categories: [] }), ["office chair"])).toBe(0);
    // Several phrases for one need: the best one counts, not all words together.
    expect(relevance(model(), ["office chair", "swivel chair", "desk chair"])).toBe(1);
  });
  it("prefers lean geometry and small downloads", () => {
    expect(geometryScore(2000, BUDGETS.prop)).toBe(1);
    expect(geometryScore(25_000, BUDGETS.prop)).toBe(0);
    expect(sizeScore(1_000_000, BUDGETS.prop)).toBe(1);
    expect(sizeScore(9_000_000, BUDGETS.prop)).toBe(0);
  });
  it("gives no score to a rejected model, and ranks the rest", () => {
    const good = scoreCandidate(model(), ["office chair"], BUDGETS.furniture, ["cc0", "by"]);
    const heavy = scoreCandidate(model({ uid: "b".repeat(32), archives: { glb: { type: "glb", size: 11_000_000, faceCount: 39_000, vertexCount: 1, textureCount: 12, textureMaxResolution: 4096 } } }), ["office chair"], BUDGETS.furniture, ["cc0", "by"]);
    const nc = scoreCandidate(model({ uid: "c".repeat(32), license: { slug: "by-nc", label: "NC" } }), ["office chair"], BUDGETS.furniture, ["cc0", "by"]);
    expect(good.score).toBeGreaterThan(heavy.score!);
    expect(nc.score).toBeNull();
    const { selected, rejected } = rank([heavy, nc, good]);
    expect(selected[0]!.uid).toBe(good.uid);
    expect(rejected.map((c) => c.uid)).toContain(nc.uid);
    expect(heavy.notes.join(" ")).toContain("need downscaling");
  });
});

describe("processing options", () => {
  const schema = z.object(options).strict();
  it("accepts a yaw and a lite ratio within range", () => {
    expect(schema.parse({ id: "car-abc123", yawDegrees: 90, liteRatio: 0.34 })).toMatchObject({ yawDegrees: 90, liteRatio: 0.34, textureSize: 1024 });
  });
  it("refuses turns past half a circle and lite copies that are no lighter", () => {
    expect(() => schema.parse({ id: "car-abc123", yawDegrees: 270 })).toThrow();
    expect(() => schema.parse({ id: "car-abc123", liteRatio: 1 })).toThrow();
    expect(() => schema.parse({ id: "car-abc123", liteRatio: 0.01 })).toThrow();
  });
});

describe("licence lookup", () => {
  it("fills a search result's licence slug from the official list by uid, never from the label", async () => {
    const { SketchfabApi } = await import("../src/api.js");
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith("/licenses")) return new Response(JSON.stringify({ results: [{ uri: "https://api.sketchfab.com/v3/licenses/L1", slug: "by", label: "CC Attribution", url: "http://creativecommons.org/licenses/by/4.0/" }] }));
      return new Response(JSON.stringify({ results: [model({ license: { uid: "L1", label: "CC Attribution" } }), model({ uid: "d".repeat(32), license: { uid: "L9", label: "CC Attribution" } })], next: null }));
    });
    const page = await new SketchfabApi({ fetchImpl }).search({ query: "chair" });
    expect(page.results[0]!.license?.slug).toBe("by");
    expect(page.results[1]!.license?.slug).toBeUndefined();
    expect(checkEligibility(page.results[1]!, ["by"]).reasons.join()).toContain("unclear");
  });
});

describe("http", () => {
  it("retries rate limits and network errors, honouring Retry-After", async () => {
    const sleep = vi.fn(async () => undefined);
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError("network"))
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "2" } }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const response = await request("https://api.sketchfab.com/v3/search", { fetchImpl, sleep });
    expect(response.status).toBe(200);
    expect(sleep).toHaveBeenLastCalledWith(2000);
  });
  it("gives up after its retries", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => new Response("", { status: 503 }));
    await expect(request("https://api.sketchfab.com/v3/x", { fetchImpl, sleep: async () => undefined, retries: 2 })).rejects.toBeInstanceOf(HttpError);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });
});

describe("authorization", () => {
  let dir: string;
  let config: Config;
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "sf-auth-"));
    config = { ...loadConfig({}), clientId: "client", clientSecret: "secret-value", apiToken: null, tokenFile: path.join(dir, "token.json") };
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it("builds the authorize link with a state and the local callback", () => {
    const url = new URL(authorizeUrl(config, "abc"));
    expect(url.origin + url.pathname).toBe("https://sketchfab.com/oauth2/authorize/");
    expect(url.searchParams.get("state")).toBe("abc");
    expect(url.searchParams.get("redirect_uri")).toBe("http://127.0.0.1:53682/callback");
  });

  it("is not authorized without a token, and says why without secrets", async () => {
    const auth = new SketchfabAuth(config);
    expect(await auth.authorization()).toBeNull();
    const status = JSON.stringify(await auth.status());
    expect(status).toContain("not authorized");
    expect(status).not.toContain("secret-value");
  });

  it("stores exchanged tokens and refreshes them before they expire", async () => {
    let now = 1_000_000;
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "A1", refresh_token: "R1", expires_in: 3600 }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "A2", expires_in: 3600 }), { status: 200 }));
    const auth = new SketchfabAuth(config, new TokenStore(config.tokenFile), { fetchImpl }, () => now);
    await auth.exchangeCode("code");
    expect(await auth.authorization()).toBe("Bearer A1");
    now += 3600_000;
    expect(await auth.authorization()).toBe("Bearer A2");
    const stored = JSON.parse(await readFile(config.tokenFile, "utf8"));
    expect(stored.refreshToken).toBe("R1");
    const body = String(fetchImpl.mock.calls[1]![1]!.body);
    expect(body).toContain("grant_type=refresh_token");
  });

  it("falls back to a personal API token", async () => {
    const auth = new SketchfabAuth({ ...config, apiToken: "tok" });
    expect(await auth.authorization()).toBe("Token tok");
    expect(JSON.stringify(await auth.status())).not.toContain("tok\"");
  });
});

describe("registry and downloads", () => {
  let root: string;
  let config: Config;
  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), "sf-repo-"));
    await import("node:fs/promises").then((fs) => fs.mkdir(path.join(root, "src/three/loaders"), { recursive: true }));
    await writeFile(path.join(root, "src/three/loaders/external-assets.json"), JSON.stringify({ assets: [] }));
    config = { ...loadConfig({}), repoRoot: root, allowedLicenses: ["cc0", "by"] };
  });
  afterEach(() => rm(root, { recursive: true, force: true }));

  const fakeApi = (m: SketchfabModel, download = vi.fn(async (_url: string, dest: string) => { await writeFile(dest, "glb"); return 3; })) =>
    ({
      getModel: vi.fn(async () => m),
      requestDownload: vi.fn(async () => ({ glb: { url: "https://example.invalid/x.glb", size: 3, expires: 300 } })),
      downloadFile: download,
    }) as unknown as SketchfabApi & { requestDownload: ReturnType<typeof vi.fn>; downloadFile: typeof download };

  it("names assets from the model and credits the author with licence and link", () => {
    expect(assetId("Office Chair (PBR)!", "af2f07d06f6349158c1d24d87f5ceb95")).toBe("office-chair-pbr-af2f07");
    const credit = attributionText(model());
    expect(credit).toContain("A Maker");
    expect(credit).toContain("Creative Commons Attribution");
    expect(credit).toContain("https://sketchfab.com/3d-models/");
  });

  it("downloads an eligible model once and records source and licence", async () => {
    const api = fakeApi(model());
    await approve(root, model(), "furniture");
    const first = await downloadModel(api, config, model().uid, "furniture", new Date("2026-12-19T00:00:00Z"));
    expect(first.kind).toBe("downloaded");
    expect(existsSync(path.join(root, "assets-src/external/sketchfab", model().uid, "source.glb"))).toBe(true);
    expect(existsSync(path.join(root, "assets-src/external/sketchfab", model().uid, "sketchfab.json"))).toBe(true);
    const second = await downloadModel(api, config, model().uid, "furniture");
    expect(second.kind).toBe("already");
    expect(api.requestDownload).toHaveBeenCalledTimes(1);
    const [entry] = (await readRegistry(root)).assets;
    expect(entry).toMatchObject({ status: "downloaded", category: "furniture", source: { uid: model().uid, license: { slug: "by" }, author: { username: "maker" } } });
  });

  it("requires a local approval before requesting a signed link", async () => {
    const api = fakeApi(model());
    await expect(downloadModel(api, config, model().uid, "props")).rejects.toMatchObject({ code: "APPROVAL_REQUIRED" });
    expect(api.requestDownload).not.toHaveBeenCalled();
  });

  it("refuses a model the gate rejects, and downloads nothing", async () => {
    const api = fakeApi(model({ license: { slug: "by-nc", label: "NC" } }));
    const result = await downloadModel(api, config, model().uid, "props");
    expect(result.kind).toBe("refused");
    expect(api.requestDownload).not.toHaveBeenCalled();
    expect((await readRegistry(root)).assets).toEqual([]);
  });

  it("asks for a fresh link once when the first one has expired", async () => {
    const download = vi
      .fn(async (_url: string, dest: string) => {
        await writeFile(dest, "glb");
        return 3;
      })
      .mockRejectedValueOnce(new HttpError(403, "expired"));
    const api = fakeApi(model(), download);
    await approve(root, model(), "props");
    expect((await downloadModel(api, config, model().uid, "props")).kind).toBe("downloaded");
    expect(api.requestDownload).toHaveBeenCalledTimes(2);
  });
});
