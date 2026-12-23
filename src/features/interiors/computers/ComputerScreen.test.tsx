// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inputStore } from "@/features/character/input/inputStore";
import { COMPUTERS } from "./computers";
import { ComputerScreen } from "./ComputerScreen";
import { useComputerStore } from "./computerStore";

vi.mock("./picture", () => ({ computerPicture: () => document.createElement("canvas"), releasePicture: () => undefined }));
vi.mock("@/pages/PracticeAreaPage", () => ({ default: () => null }));

let host: HTMLDivElement;
let app: Root;
let router: ReturnType<typeof createMemoryRouter>;
let visited: string[];
const computer = () => useComputerStore.getState();
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 20)));

describe("ComputerScreen", () => {
  beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    document.body.append(host);
    router = createMemoryRouter([
      { path: "/", element: <ComputerScreen /> },
      { path: "/practice/:area", element: <p>practice</p> },
    ]);
    visited = [];
    router.subscribe(({ location }) => visited.push(location.pathname));
    app = createRoot(host);
    await act(async () => app.render(<RouterProvider router={router} />));
  });
  afterEach(() => {
    act(() => app.unmount());
    host.remove();
    computer().reset();
    vi.unstubAllGlobals();
  });

  it.each([
    ["nodejs-building", "/practice/backend"],
    ["expressjs-building", "/practice/express"],
  ] as const)("starts the practice of %s once, from each of its computers, when the camera has arrived", async (building, path) => {
    for (const { id } of COMPUTERS[building]) {
      visited = [];
      act(() => computer().use(id));
      await settle();
      expect(visited).toEqual([]); // still on the way
      act(() => computer().arrive());
      await settle();
      expect(visited).toEqual([path]);
      expect([computer().phase, inputStore.getState().enabled]).toEqual(["idle", true]);
      await act(() => router.navigate(-1));
      expect(router.state.location.pathname).toBe("/");
    }
  });

  it("starts nothing when the player stands up on the way", async () => {
    act(() => computer().use(COMPUTERS["nodejs-building"][0]!.id));
    act(() => computer().leave());
    act(() => computer().arrive());
    await settle();
    expect([visited, computer().phase]).toEqual([[], "idle"]);
  });

  it("starts nothing when the player stands up just after arriving", async () => {
    act(() => computer().use(COMPUTERS["expressjs-building"][0]!.id));
    act(() => {
      computer().arrive();
    });
    act(() => computer().leave());
    await settle();
    expect([visited, computer().phase]).toEqual([[], "leaving"]);
  });
});
