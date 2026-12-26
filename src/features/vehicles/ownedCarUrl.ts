import { assetUrl, CITY_CAR_ASSETS, isCityCar, MODEL_ASSETS, type OwnedCarCode } from "@/three/loaders/assetRegistry";
import { EXTERNAL_ASSETS_BY_ID, externalAssetUrl } from "@/three/loaders/externalAssets";

/** The registry id of its model. */
export const ownedCarAsset = (code: OwnedCarCode): string => (isCityCar(code) ? CITY_CAR_ASSETS[code] : `car:${code}`);

/** The full model of a car a player can own. */
export function ownedCarUrl(code: OwnedCarCode): string {
  if (!isCityCar(code)) return assetUrl(MODEL_ASSETS[`car:${code}`]);
  const asset = EXTERNAL_ASSETS_BY_ID.get(CITY_CAR_ASSETS[code]);
  if (!asset?.path) throw new Error(`${code} has no model`);
  return externalAssetUrl(asset, undefined, "full");
}

/** What its label says where only the code is known: "Chevrolet Onix". */
export const ownedCarLabel = (code: OwnedCarCode): string =>
  isCityCar(code) ? code.split("-").map((word) => word[0]!.toUpperCase() + word.slice(1)).join(" ") : MODEL_ASSETS[`car:${code}`].label;
