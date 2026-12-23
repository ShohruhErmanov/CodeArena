// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore } from "@/features/character/input/inputStore";
import { useInteractionStore } from "../interactions/interactionStore";
import { LocationPanel } from "./LocationPanel";

let host: HTMLDivElement;
let app: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  act(() => useInteractionStore.getState().close());
  vi.unstubAllGlobals();
});

function Where() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

describe.each([
  { id: "nodejs-building", name: "Node.js Building", path: "/practice/backend" },
  { id: "expressjs-building", name: "Express.js Building", path: "/practice/express" },
])("$name panel", ({ id, name, path }) => {
  it("leads into its practice, closing the panel so the avatar can walk again on return", async () => {
    act(() => useInteractionStore.getState().open(id));
    expect(inputStore.getState().enabled).toBe(false);
    await act(async () =>
      app.render(
        <MemoryRouter initialEntries={["/"]}>
          <Routes>
            <Route path="/" element={<LocationPanel />} />
            <Route path="/practice/:area" element={<Where />} />
          </Routes>
        </MemoryRouter>,
      ),
    );
    expect(host.querySelector('[role="dialog"]')?.textContent).toContain(name);
    const link = host.querySelector<HTMLAnchorElement>(`a[href="${path}"]`);
    expect(link?.textContent).toContain("Enter and practise");
    await act(async () => link!.click());
    expect(host.querySelector('[data-testid="path"]')?.textContent).toBe(path);
    expect(useInteractionStore.getState().openId).toBeNull();
    expect(inputStore.getState().enabled).toBe(true);
  });
});
