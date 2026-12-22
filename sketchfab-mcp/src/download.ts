import { consume } from "./approval.js";
import { existsSync } from "node:fs";
import { directory, inside, requireSafe } from "./workspace.js";
import { stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { HttpError } from "./http.js";
import type { SketchfabApi, SketchfabModel } from "./api.js";
import type { Config } from "./config.js";
import { checkEligibility } from "./license.js";
import { assetId, attributionText, findByUid, readRegistry, writeRegistry, type Category, type ExternalAssetEntry } from "./registry.js";

export const ORIGINALS_DIR = "assets-src/external/sketchfab";

export type DownloadResult =
  | { kind: "downloaded"; entry: ExternalAssetEntry }
  | { kind: "already"; entry: ExternalAssetEntry }
  | { kind: "refused"; reasons: string[] };

/**
 * Downloads one model's GLB into assets-src/external/sketchfab/<uid>/ and records it in the registry.
 * The licence gate runs again on fresh model data right before downloading; a model already in the
 * registry is never downloaded twice. Expired links are asked for once more.
 */
export async function downloadModel(api: SketchfabApi, config: Config, uid: string, category: Category, now = new Date()): Promise<DownloadResult> {
  const registry = await readRegistry(config.repoRoot);
  const existing = findByUid(registry, uid);
  if (existing) return { kind: "already", entry: existing };

  const model: SketchfabModel = await api.getModel(uid);
  const gate = checkEligibility(model, config.allowedLicenses);
  if (!gate.eligible) return { kind: "refused", reasons: gate.reasons };

  requireSafe(/^[a-f0-9]{32}$/.test(uid) && model.uid === uid, "UID_MISMATCH", "Unexpected model identifier.");
  requireSafe(!registry.assets.some(a => a.id === assetId(model.name, uid)), "ID_COLLISION", "Asset ID already used.");
  requireSafe(model.archives?.glb && (model.archives.glb.size ?? 0) <= 64 * 1024 * 1024, "BAD_ARCHIVE", "A GLB under 64 MiB is required.");
  const folder = ORIGINALS_DIR + "/" + uid;
  const file = await inside(config.repoRoot, folder + "/source.glb");
  const metadata = await inside(config.repoRoot, folder + "/sketchfab.json");
  requireSafe(!existsSync(file) && !existsSync(metadata), "EXISTS", "Unregistered original exists. Review it locally.");
  requireSafe(/^https:\/\/sketchfab\.com\/[^?#]+$/.test(model.viewerUrl) &&
    /^https:\/\/sketchfab\.com\/[^?#]+$/.test(model.user.profileUrl) &&
    (!model.license?.url || /^https?:\/\/(www\.)?creativecommons\.org\/[^?#]+$/.test(model.license.url)),
    "CREDIT", "Unexpected attribution link.");
  await consume(config.repoRoot, model, category);
  await directory(config.repoRoot, folder);
  {
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      const links = await api.requestDownload(uid);
      if (!links.glb) return { kind: "refused", reasons: ["Sketchfab offers no GLB download for this model"] };
      try {
        await api.downloadFile(links.glb.url, file);
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
        if (!(error instanceof HttpError && error.message === "expired")) throw error;
      }
    }
    if (lastError) throw lastError;
  }

  // What Sketchfab said about the model when it was taken, kept next to the original.
  await writeFile(
    metadata,
    JSON.stringify(
      {
        uid: model.uid,
        name: model.name,
        viewerUrl: model.viewerUrl,
        user: { username: model.user.username, displayName: model.user.displayName, profileUrl: model.user.profileUrl },
        license: { slug: model.license?.slug, label: model.license?.label, url: model.license?.url },
        faceCount: model.faceCount,
        vertexCount: model.vertexCount,
        archiveBytes: model.archives.glb.size,
        tags: model.tags.map((t) => t.name),
        categories: model.categories.map((c) => c.name),
        retrievedAt: now.toISOString(),
      },
      null,
      2,
    ) + "\n",
    { flag: "wx" },
  );

  const glb = model.archives?.glb;
  const entry: ExternalAssetEntry = {
    id: assetId(model.name, model.uid),
    name: model.name,
    category,
    path: null,
    source: {
      platform: "sketchfab",
      uid: model.uid,
      url: model.viewerUrl,
      title: model.name,
      author: { username: model.user.username, displayName: model.user.displayName, profileUrl: model.user.profileUrl },
      license: { slug: gate.licenseSlug!, label: model.license?.label ?? gate.licenseSlug!, url: model.license?.url ?? null, requirements: model.license?.requirements ?? null },
      retrievedAt: now.toISOString(),
    },
    attribution: attributionText(model),
    modified: false,
    original: {
      file: path.relative(config.repoRoot, file).split(path.sep).join("/"),
      bytes: (await stat(file)).size,
      format: "glb",
      triangles: glb?.faceCount ?? model.faceCount ?? null,
      textures: { count: glb?.textureCount ?? null, maxResolution: glb?.textureMaxResolution ?? null },
    },
    optimized: null,
    status: "downloaded",
    usedIn: [],
  };
  registry.assets.push(entry);
  await writeRegistry(config.repoRoot, registry);
  return { kind: "downloaded", entry };
}
