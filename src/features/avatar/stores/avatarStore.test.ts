// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_DETAILS } from "../customization/wardrobe";

describe("saved look", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });
  afterEach(() => localStorage.clear());

  it("survives a reload", async () => {
    const first = (await import("./avatarStore")).useAvatarStore;
    first.getState().setDetails({ hair: "curls", glasses: "round", backpack: false });
    first.getState().setOutfit("violet");
    vi.resetModules();
    const reloaded = (await import("./avatarStore")).useAvatarStore;
    expect(reloaded).not.toBe(first);
    expect(reloaded.getState().details).toEqual({ ...DEFAULT_DETAILS, hair: "curls", glasses: "round", backpack: false });
    expect(reloaded.getState().appearance.outfit).toBe("violet");
  });

  it("reads what version 2 saved, which had no details", async () => {
    localStorage.setItem("codearena.avatar", JSON.stringify({ state: { appearance: { outfit: "terminal", skinTone: "tone4" } }, version: 1 }));
    const { useAvatarStore } = await import("./avatarStore");
    expect(useAvatarStore.getState().appearance).toEqual({ outfit: "terminal", skinTone: "tone4" });
    expect(useAvatarStore.getState().details).toEqual(DEFAULT_DETAILS);
  });

  it("keeps details out of what is sent to the server", async () => {
    const { useAvatarStore } = await import("./avatarStore");
    const before = useAvatarStore.getState().appearance;
    useAvatarStore.getState().setDetails({ hair: "bun" });
    expect(useAvatarStore.getState().appearance).toBe(before); // the server sync watches this object
    expect(Object.keys(before).sort()).toEqual(["outfit", "skinTone"]);
  });
});
