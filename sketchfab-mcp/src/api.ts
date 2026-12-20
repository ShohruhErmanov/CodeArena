import { writeFile } from "node:fs/promises";
import { requireSafe } from "./workspace.js";
import { bounded, mediaUrl, HttpError, request, requestJson, type RequestOptions } from "./http.js";

/** Official Sketchfab Data API v3 (https://docs.sketchfab.com/data-api/v3/). */
export const API = "https://api.sketchfab.com/v3";

export interface Archive {
  type: string;
  size: number | null;
  faceCount: number | null;
  vertexCount: number | null;
  textureCount: number | null;
  textureMaxResolution: number | null;
}

export interface SketchfabUser {
  uid?: string;
  username: string;
  displayName: string;
  profileUrl: string;
}

export interface SketchfabLicense {
  uid?: string;
  /** The licence list identifies licences by uri (…/v3/licenses/<uid>), not by uid. */
  uri?: string;
  slug?: string;
  label: string;
  fullName?: string;
  requirements?: string;
  url?: string;
}

/** The fields CodeArena reads from a search result or a model. */
export interface SketchfabModel {
  uid: string;
  name: string;
  description?: string;
  viewerUrl: string;
  isDownloadable: boolean;
  isProtected?: boolean;
  isAgeRestricted?: boolean;
  price?: number | null;
  faceCount: number;
  vertexCount: number;
  animationCount?: number;
  materialCount?: number | null;
  textureCount?: number | null;
  pbrType?: string | null;
  likeCount?: number;
  viewCount?: number;
  tags: Array<{ name: string }>;
  categories: Array<{ name: string; slug?: string }>;
  user: SketchfabUser;
  license: SketchfabLicense | null;
  archives?: Partial<Record<"glb" | "gltf" | "usdz" | "source", Archive>>;
  thumbnails?: { images: Array<{ url: string; width: number; height: number }> };
}

export interface SearchPage {
  results: SketchfabModel[];
  next: string | null;
}

export interface DownloadLinks {
  glb?: { url: string; size: number; expires: number };
  gltf?: { url: string; size: number; expires: number };
  usdz?: { url: string; size: number; expires: number };
}

export interface SearchParams {
  query: string;
  /** Licence slugs to ask the server for (one request per slug is not needed: it accepts a single slug). */
  license?: string;
  maxFaceCount?: number;
  categories?: string;
  count?: number;
  sortBy?: "-likeCount" | "-viewCount" | "-publishedAt" | "relevance";
  cursor?: string;
}

/** Thin client; every method returns the API's own data, never invented values. */
export class SketchfabApi {
  private licenses: Promise<Map<string, SketchfabLicense>> | null = null;

  constructor(
    private readonly http: Pick<RequestOptions, "fetchImpl" | "sleep"> = {},
    private readonly authorize: () => Promise<string | null> = async () => null,
  ) {}

  /** The official licence list, loaded once. Search results name a licence only by uid and label. */
  private licenseMap(): Promise<Map<string, SketchfabLicense>> {
    this.licenses ??= requestJson<{ results: SketchfabLicense[] }>(`${API}/licenses`, this.http)
      .then((page) => {
        const key = (l: SketchfabLicense) => l.uid ?? l.uri?.split("/").filter(Boolean).pop() ?? null;
        return new Map((page.results ?? []).flatMap((l) => (key(l) ? [[key(l)!, l] as const] : [])));
      })
      .catch((error: unknown) => {
        this.licenses = null; // try again next time
        throw error;
      });
    return this.licenses;
  }

  /** Completes a model's licence (slug, requirements, url) from the official list, by uid only: never guessed from a label. */
  async withLicense(model: SketchfabModel): Promise<SketchfabModel> {
    const license = model.license;
    if (!license || license.slug || !license.uid) return model;
    const known = (await this.licenseMap()).get(license.uid);
    return known ? { ...model, license: { ...known, ...license, slug: known.slug } } : model;
  }

  async search(params: SearchParams): Promise<SearchPage> {
    const url = new URL(`${API}/search`);
    url.searchParams.set("type", "models");
    url.searchParams.set("q", params.query);
    // Only models whose authors allow downloading; the licence is checked again per model.
    url.searchParams.set("downloadable", "true");
    url.searchParams.set("count", String(Math.min(Math.max(params.count ?? 24, 1), 24)));
    if (params.license) url.searchParams.set("license", params.license);
    if (params.maxFaceCount) url.searchParams.set("max_face_count", String(params.maxFaceCount));
    if (params.categories) url.searchParams.set("categories", params.categories);
    if (params.sortBy && params.sortBy !== "relevance") url.searchParams.set("sort_by", params.sortBy);
    if (params.cursor) url.searchParams.set("cursor", params.cursor);
    const page = await requestJson<{ results: SketchfabModel[]; next: string | null }>(url.toString(), this.http);
    return { results: await Promise.all((page.results ?? []).map((m) => this.withLicense(m))), next: page.next ?? null };
  }

  async getModel(uid: string): Promise<SketchfabModel> {
    const detail = await this.withLicense(await requestJson<SketchfabModel>(`${API}/models/${encodeURIComponent(uid)}`, this.http));
    requireSafe(detail.uid === uid, "UID_MISMATCH", "Unexpected Sketchfab model.");
    if (!detail.isDownloadable || detail.archives || !detail.name) return detail;
    // Public v3 details can omit archives. Only supplement costs for the same UID and terms.
    // The detail response remains authoritative for download permission.
    const { results } = await this.search({query:detail.name.slice(0,120)});
    const hit = results.find(m => m.uid === uid && m.user.username === detail.user.username &&
      m.license?.slug === detail.license?.slug && m.isDownloadable && !m.price && !m.isProtected && !m.isAgeRestricted);
    return hit?.archives ? {...detail,archives:hit.archives} : detail;
  }

  getLicense(uidOrUri: string): Promise<SketchfabLicense> {
    const uid = uidOrUri.split("/").filter(Boolean).pop() ?? uidOrUri;
    return requestJson<SketchfabLicense>(`${API}/licenses/${encodeURIComponent(uid)}`, this.http);
  }

  /** Author by exact username: `/users?username=` is not a filter, so search users and then read the match by uid. */
  async getUser(username: string): Promise<SketchfabUser & Record<string, unknown>> {
    const url = new URL(`${API}/search`);
    url.searchParams.set("type", "users");
    url.searchParams.set("q", username);
    url.searchParams.set("count", "24");
    const page = await requestJson<{ results?: Array<SketchfabUser & { uid: string }> }>(url.toString(), this.http);
    const match = (page.results ?? []).find((u) => u.username === username);
    if (!match) throw new HttpError(404, `No Sketchfab user named ${username}`);
    return requestJson(`${API}/users/${encodeURIComponent(match.uid)}`, this.http);
  }

  /**
   * Asks for temporary download links. Needs an authorization header (OAuth or API token).
   * The links expire within minutes: download right after asking.
   */
  async requestDownload(uid: string): Promise<DownloadLinks> {
    const authorization = await this.authorize();
    if (!authorization) throw new HttpError(401, "Sketchfab is not authorized: run `npm --prefix sketchfab-mcp run auth` (see sketchfab-mcp/README.md)");
    return requestJson<DownloadLinks>(`${API}/models/${encodeURIComponent(uid)}/download`, { ...this.http, headers: { authorization } });
  }

  /** Bounds and checks a signed download before exclusive creation. Throws `expired` when the link has run out. */
  async downloadFile(url: string, destination: string): Promise<number> {
    const response = await request(mediaUrl(url), { ...this.http, timeoutMs: 120_000, retries: 2 });
    if (response.status === 403 || response.status === 410) throw new HttpError(response.status, "expired");
    if (!response.ok || !response.body) throw new HttpError(response.status, `download answered ${response.status}`);
    const body = await bounded(response, 64 * 1024 * 1024);
    requireSafe(body.length >= 20 && body.toString("ascii", 0, 4) === "glTF" && body.readUInt32LE(4) === 2 &&
      body.readUInt32LE(8) === body.length, "BAD_GLB", "Download is not a GLB 2 file.");
    await writeFile(destination, body, { flag: "wx" });
    return body.length;
  }
}
