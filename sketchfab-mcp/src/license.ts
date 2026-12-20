import type { SketchfabModel } from "./api.js";
import type { PermissibleLicense } from "./config.js";

export interface Eligibility {
  eligible: boolean;
  /** Why not, in plain words; empty when eligible. */
  reasons: string[];
  licenseSlug: string | null;
  /** What the licence asks of CodeArena (credit, share-alike), from Sketchfab's own wording. */
  obligations: string[];
}

/** NonCommercial and NoDerivatives licences, and store licences, never pass: CodeArena modifies and may be commercial. */
const NEVER = new Set(["by-nd", "by-nc", "by-nc-sa", "by-nc-nd", "st", "free-st", "ed"]);

/**
 * Mandatory gate before scoring: downloadable, free, not protected or age-restricted, a GLB or glTF archive,
 * and a licence on the allow-list. A model with a missing licence slug is rejected (unclear licensing).
 */
export function checkEligibility(model: SketchfabModel, allowed: readonly PermissibleLicense[]): Eligibility {
  const reasons: string[] = [];
  const slug = model.license?.slug ?? null;
  if (!model.isDownloadable) reasons.push("the author does not allow downloads");
  if (model.price) reasons.push("it is a paid model");
  if (model.isProtected) reasons.push("it is protected");
  if (model.isAgeRestricted) reasons.push("it is age-restricted");
  if (!model.archives?.glb && !model.archives?.gltf) reasons.push("no GLB or glTF archive is offered");
  if (!slug) reasons.push(`the licence is unclear (${model.license?.label ?? "none given"})`);
  else if (NEVER.has(slug)) reasons.push(`licence ${model.license?.label ?? slug} does not allow modified or commercial use`);
  else if (!(allowed as readonly string[]).includes(slug)) reasons.push(`licence ${model.license?.label ?? slug} is not on the allow-list (${allowed.join(", ")})`);
  const obligations: string[] = [];
  if (slug && slug !== "cc0") obligations.push(`Credit "${model.user.displayName}" (${model.user.profileUrl}) with the model's name, its Sketchfab link and the licence.`);
  if (slug === "by-sa") obligations.push("Optimised versions must be shared under CC BY-SA 4.0 as well.");
  if (slug === "by" || slug === "by-sa") obligations.push("State that the model was changed (optimised for real-time use).");
  return { eligible: reasons.length === 0, reasons, licenseSlug: slug, obligations };
}
