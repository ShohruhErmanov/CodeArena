// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { EXTERNAL_PLACEMENTS, externalColliders } from "@/features/world/config/externalPlacements";
import CreditsPage from "@/pages/CreditsPage";
import { useLocaleStore } from "@/i18n";
import { EXTERNAL_ASSETS, EXTERNAL_ASSETS_BY_ID, externalAssetUrl, shippedExternalAssets, validateExternalAsset, type ExternalAsset } from "./externalAssets";
import birdCredits from "./birdCredits.json";
import dealershipCredits from "./dealershipCredits.json";
import openWorldCredits from "./openWorldCredits.json";

function asset(extra: Partial<ExternalAsset> = {}): ExternalAsset {
  return {
    id: "office-chair-af2f07",
    name: "Office chair",
    category: "furniture",
    path: "assets/3d/external/furniture/office-chair-af2f07.glb",
    source: {
      platform: "sketchfab",
      uid: "af2f07d06f6349158c1d24d87f5ceb95",
      url: "https://sketchfab.com/3d-models/office-chair-af2f07d06f6349158c1d24d87f5ceb95",
      title: "Office chair",
      author: { username: "maker", displayName: "A Maker", profileUrl: "https://sketchfab.com/maker" },
      license: { slug: "by", label: "CC Attribution", url: "http://creativecommons.org/licenses/by/4.0/", requirements: "Author must be credited." },
      retrievedAt: "2026-12-19T00:00:00.000Z",
    },
    attribution: '"Office chair" by A Maker (https://sketchfab.com/maker) on Sketchfab, licensed under Creative Commons Attribution.',
    modified: true,
    original: { file: "assets-src/external/sketchfab/af2f07d06f6349158c1d24d87f5ceb95/source.glb", bytes: 10_000_000, format: "glb", triangles: 28_768, textures: { count: 3, maxResolution: 2048 } },
    optimized: { bytes: 900_000, triangles: 10_000, materials: 2, primitives: 2, textures: [{ width: 1024, height: 1024, format: "image/webp" }], size: { width: 0.6, depth: 0.7, height: 1.1 }, decimated: null },
    status: "integrated",
    usedIn: ["external-placements:learning"],
    ...extra,
  };
}

describe("external asset registry", () => {
  it("accepts a complete, credited, optimised entry", () => {
    expect(validateExternalAsset(asset())).toEqual([]);
  });

  it("rejects missing credit, refused licences, missing files and silent integrations", () => {
    expect(validateExternalAsset(asset({ attribution: "a chair" }))).toContain("the attribution does not credit the author");
    expect(validateExternalAsset(asset({ source: { ...asset().source, license: { slug: "by-nc", label: "NC", url: null, requirements: null } } })).join()).toContain("not accepted");
    expect(validateExternalAsset(asset({ path: null }))).toContain("an optimised asset needs its path under assets/3d/external/<category>/");
    expect(validateExternalAsset(asset({ usedIn: [] }))).toContain("an integrated asset must say where it is used");
  });

  it("accepts a licence outside the policy only through an exception for that exact licence", () => {
    const nc = { ...asset().source, license: { slug: "by-nc-sa", label: "CC BY-NC-SA", url: "http://creativecommons.org/licenses/by-nc-sa/4.0/", requirements: null } };
    const exception = { slug: "by-nc-sa", reason: "Owner accepted it", approvedBy: "project owner", approvedAt: "2026-12-20T18:45:00.000Z" };
    expect(validateExternalAsset(asset({ source: nc })).join()).toContain("not accepted");
    expect(validateExternalAsset(asset({ source: nc, licenseException: exception }))).toEqual([]);
    expect(validateExternalAsset(asset({ source: nc, licenseException: { ...exception, slug: "by-nc" } })).join()).toContain("not accepted");
    expect(validateExternalAsset(asset({ source: nc, licenseException: { ...exception, reason: "" } })).join()).toContain("not accepted");
    expect(validateExternalAsset(asset({ source: nc, licenseException: { ...exception, approvedAt: "soon" } })).join()).toContain("not accepted");
  });

  it("keeps a lite copy next to its model and serves it only when asked", () => {
    const lite = { path: "assets/3d/external/furniture/office-chair-af2f07-lite.glb", bytes: 300_000, triangles: 3_400, ratio: 0.34, textures: [] };
    expect(validateExternalAsset(asset({ lite }))).toEqual([]);
    expect(validateExternalAsset(asset({ lite: { ...lite, path: "assets/3d/external/props/x-lite.glb" } }))).toContain("a lite copy must sit next to the main file as <id>-lite.glb");
    expect(externalAssetUrl(asset({ lite }), "/", "lite")).toBe("/assets/3d/external/furniture/office-chair-af2f07-lite.glb");
    expect(externalAssetUrl(asset({ lite }), "/")).toBe("/assets/3d/external/furniture/office-chair-af2f07.glb");
    expect(externalAssetUrl(asset(), "/", "lite")).toBe("/assets/3d/external/furniture/office-chair-af2f07.glb");
  });

  it("holds only valid entries, and placements only use finished assets", () => {
    for (const a of EXTERNAL_ASSETS) expect(validateExternalAsset(a), a.id).toEqual([]);
    for (const p of EXTERNAL_PLACEMENTS) {
      const model = EXTERNAL_ASSETS_BY_ID.get(p.asset);
      expect(model, p.asset).toBeDefined();
      expect(model!.status, p.asset).toBe("integrated");
    }
  });

  it("collides with a placed model by its measured footprint", () => {
    const byId = new Map([[asset().id, asset()]]);
    const at = (yaw: number, solid?: boolean) => ({ asset: asset().id, district: "learning" as const, x: 10, z: 20, yaw, scale: 2, solid });
    const [square] = externalColliders([at(Math.PI / 2)], byId);
    // Turned a quarter: its 0.6 m width runs along z; scaled twice.
    expect(square).toMatchObject({ kind: "box", minX: 10 - 0.7, maxX: 10 + 0.7, minZ: 20 - 0.6, maxZ: 20 + 0.6, height: 2.2 });
    const [round] = externalColliders([at(0.4)], byId);
    expect(round).toMatchObject({ kind: "cylinder", radius: 0.7 });
    expect(externalColliders([at(0, false)], byId)).toEqual([]);
    expect(externalColliders([{ ...at(0), asset: "missing" }], byId)).toEqual([]);
  });

  it("credits only what the app ships", () => {
    expect(shippedExternalAssets([asset(), asset({ id: "unused-x", status: "optimized", usedIn: [] })]).map((a) => a.id)).toEqual(["office-chair-af2f07"]);
  });
});

describe("credits page", () => {
  it("links each model, its author and its licence, safely", () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    act(() => useLocaleStore.getState().setLocale("en"));
    const host = document.createElement("div");
    const root = createRoot(host);
    act(() => root.render(<CreditsPage assets={[asset()]} />));
    const links = [...host.querySelectorAll("a")];
    // The models of the open world follow the pipeline's own: each with its source and its licence.
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      asset().source.url, asset().source.author.profileUrl, asset().source.license.url,
      ...[...openWorldCredits, ...dealershipCredits, ...birdCredits].flatMap((c) => [c.source, c.licenceUrl]),
    ]);
    for (const { author } of [...openWorldCredits, ...dealershipCredits, ...birdCredits]) expect(host.textContent).toContain(author);
    for (const a of links) expect(a.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    expect(host.textContent).toContain("A Maker");
    expect(host.textContent).toContain("Optimised for real-time use");
    act(() => root.render(<CreditsPage assets={[]} />));
    expect(host.textContent).toContain("No third-party 3D models are used yet");
    act(() => root.unmount());
  });
});
