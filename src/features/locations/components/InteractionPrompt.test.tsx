// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useComputerStore } from "@/features/interiors/computers/computerStore";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useInteractionStore } from "../interactions/interactionStore";
import { InteractionPrompt } from "./InteractionPrompt";

let host: HTMLDivElement;
let app: Root;
const show = () => act(() => app.render(<InteractionPrompt touch={false} />));
const button = (name: string) => [...host.querySelectorAll("button")].find((b) => b.textContent?.includes(name));
const pressF = () => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF", key: "f" })));

describe("InteractionPrompt at a building with an office", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    document.body.append(host);
    app = createRoot(host);
    useInteriorStore.setState({ insideId: null, phase: "idle", targetId: null, failed: false });
    useInteractionStore.getState().close();
    useInteractionStore.getState().setNearby("expressjs-building");
  });
  afterEach(() => {
    act(() => app.unmount());
    host.remove();
    useInteriorStore.getState().reset();
    useInteractionStore.getState().close();
    vi.unstubAllGlobals();
  });

  it("enters the office with the first button", () => {
    show();
    act(() => button("Enter")!.click());
    expect(useInteriorStore.getState()).toMatchObject({ phase: "closing", targetId: "expressjs-building" });
    expect(useInteractionStore.getState().openId).toBeNull();
  });

  it.each(["expressjs-building", "developer-tower", "nodejs-building:computer-0"])("offers one action at %s, and F does nothing", (id) => {
    act(() => useInteractionStore.getState().setNearby(id));
    show();
    expect(host.querySelectorAll("button")).toHaveLength(1);
    pressF();
    expect(useInteractionStore.getState().openId).toBeNull();
    expect(useInteriorStore.getState().phase).toBe("idle");
  });

  it("shows only the action at a computer, and sits down with it", () => {
    act(() => useInteractionStore.getState().setNearby("nodejs-building:computer-0"));
    show();
    expect(host.textContent).toBe("EUse computer");
    act(() => button("Use computer")!.click());
    expect(useComputerStore.getState()).toMatchObject({ phase: "entering", computerId: "nodejs-building:computer-0" });
    expect(useInteractionStore.getState().openId).toBeNull();
  });
});
