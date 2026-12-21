// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWorldStore } from "@/features/world/store/worldStore";
import { DEFAULT_APPEARANCE } from "../customization/appearance";
import { DEFAULT_DETAILS, GLASSES, HAIR_COLORS, HAIR_STYLES, TOPS } from "../customization/wardrobe";
import { useAvatarStore } from "../stores/avatarStore";
import { AvatarCustomizer, AvatarWardrobe } from "./AvatarCustomizer";

// jsdom has no WebGL; the preview is checked in the browser.
vi.mock("./AvatarPreview", () => ({ AvatarPreview: ({ view }: { view: string }) => <p>preview {view}</p> }));

let host: HTMLElement;
let root: Root;
const button = (name: string) =>
  [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent) === name) ?? expect.fail(`no button named ${name}`);
const press = (name: string) => act(() => button(name).click());
const pressed = (name: string) => button(name).getAttribute("aria-pressed");

describe("AvatarCustomizer with the player character", () => {
  it("shows the preview and no wardrobe, since the textured character has no options", () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    root = createRoot(host);
    act(() => root.render(<AvatarCustomizer />));
    expect(host.textContent).toContain("preview body");
    expect(host.textContent).toContain("no outfit or colour options");
    expect(host.querySelectorAll("[aria-pressed]")).toHaveLength(0);
    act(() => root.unmount());
  });
});

describe("AvatarWardrobe (v3 avatar)", () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    root = createRoot(host);
    act(() => root.render(<AvatarWardrobe />));
  });
  afterEach(() => {
    act(() => root.unmount());
    useAvatarStore.setState({ appearance: DEFAULT_APPEARANCE, details: DEFAULT_DETAILS });
    useWorldStore.setState({ assets: {} });
  });

  it("offers every choice in the wardrobe and marks the current one", () => {
    for (const { label } of [...HAIR_STYLES, ...HAIR_COLORS, ...TOPS, ...GLASSES]) expect(button(label)).toBeTruthy();
    expect(pressed("Textured crop")).toBe("true");
    expect(pressed("Bob")).toBe("false");
  });

  it("applies a choice at once and turns the preview to it", () => {
    press("Bob");
    expect(host.textContent).toContain("preview face");
    press("Jacket");
    expect(host.textContent).toContain("preview body");
    press("Backpack");
    expect(host.textContent).toContain("preview back");
    expect(useAvatarStore.getState().details).toEqual({ ...DEFAULT_DETAILS, hair: "bob", top: "jacket", backpack: false });
    expect(pressed("Backpack")).toBe("false");
    expect(useAvatarStore.getState().appearance).toEqual(DEFAULT_APPEARANCE);
  });

  it("says so when the wardrobe file could not be loaded", () => {
    expect(host.querySelector("[role=status]")).toBeNull();
    act(() => useWorldStore.setState({ assets: { avatarWardrobe: { status: "error", message: "not found" } } }));
    expect(host.querySelector("[role=status]")?.textContent).toContain("standard look is shown");
  });
});
