import { createHash, randomUUID } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import type { SketchfabModel } from "./api.js";
import type { Category } from "./registry.js";
import { CACHE, directory, inside, requireSafe } from "./workspace.js";

function terms(model: SketchfabModel, category: Category) {
  const fields = [model.uid, category, model.user.username, model.name, model.license?.slug,
    model.license?.url, model.license?.requirements, model.archives?.glb?.size, model.price ?? null];
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}

// Only the local interactive CLI can mint a receipt. No MCP tool exposes this operation.
export async function approve(root: string, model: SketchfabModel, category: Category) {
  const dir = CACHE + "/approvals";
  await directory(root, dir);
  const receipt = await inside(root, dir + "/" + terms(model, category) + ".json");
  const prior = await readFile(receipt, "utf8").catch((e) => {
    if (e.code !== "ENOENT") throw e;
    return null;
  });
  if (prior && Date.now() - JSON.parse(prior).approvedAt >= 900_000) {
    await rename(receipt, await inside(root, dir + "/" + randomUUID() + ".expired"));
  }
  await writeFile(receipt, JSON.stringify({ approvedAt: Date.now() }), { flag: "wx", mode: 0o600 });
}

export async function consume(root: string, model: SketchfabModel, category: Category) {
  const dir = CACHE + "/approvals";
  const from = await inside(root, dir + "/" + terms(model, category) + ".json");
  const used = await inside(root, dir + "/" + randomUUID() + ".used");
  const claimed = await rename(from, used).then(() => true, () => false);
  requireSafe(claimed, "APPROVAL_REQUIRED", "The operator must approve this UID, category and current terms locally.");
  const age = Date.now() - JSON.parse(await readFile(used, "utf8")).approvedAt;
  requireSafe(age >= 0 && age < 900_000, "APPROVAL_EXPIRED", "Approval expired. Review and approve again.");
}
