// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { DISTRICT_ORDER } from "@/features/world/config/districts";
import { useDistrictStore } from "@/features/world/store/districtStore";
import { useWorldStore } from "@/features/world/store/worldStore";
import { districtShort } from "@/i18n/world";
import { translate, useLocaleStore } from "@/i18n";
import { WorldInfoPanel } from "./WorldInfoPanel";

let app: Root;
let host: HTMLElement;
const toggle = () => host.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
const details = () => document.getElementById(toggle().getAttribute("aria-controls")!)!;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  useLocaleStore.setState({ locale: "en" });
  useWorldStore.setState(useWorldStore.getInitialState());
  useCameraStore.setState({ mode: "explore" });
  host = document.body.appendChild(document.createElement("div"));
  app = createRoot(host);
  act(() => app.render(<MemoryRouter><WorldInfoPanel /></MemoryRouter>));
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

it("starts as a title only, with its details out of reach, and opens and closes", () => {
  expect(toggle().getAttribute("aria-expanded")).toBe("false");
  expect(toggle().textContent).not.toBe("");
  expect(details().hasAttribute("inert")).toBe(true);
  act(() => toggle().click());
  expect(toggle().getAttribute("aria-expanded")).toBe("true");
  expect(details().hasAttribute("inert")).toBe(false);
  act(() => toggle().click());
  expect(details().hasAttribute("inert")).toBe(true);
});

it("travels to every district", () => {
  const requestTravel = vi.fn();
  act(() => useDistrictStore.setState({ requestTravel }));
  act(() => toggle().click());
  for (const id of DISTRICT_ORDER) {
    const button = [...details().querySelectorAll("button")].find((b) => b.textContent === districtShort(translate, id));
    act(() => button!.click());
    expect(requestTravel).toHaveBeenLastCalledWith(id);
  }
});

it("keeps the credits the model licences require", () => {
  expect([...details().querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(
    expect.arrayContaining(["https://poly.pizza/m/iO3aMS7KK8", "https://poly.pizza/m/sOUciDsoVV", "https://creativecommons.org/licenses/by/4.0/", "/credits"]),
  );
});
