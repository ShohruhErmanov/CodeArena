// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumeDriving, resetInput } from "@/features/character/input/inputStore";
import { useVehicleStore } from "../store";
import { VehicleOverlay } from "./VehicleOverlay";

const initial = useVehicleStore.getState();
let host: HTMLElement;
let app: Root;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  useVehicleStore.setState(initial, true);
  resetInput();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const show = (touch: boolean) => act(async () => app.render(<MemoryRouter><VehicleOverlay touch={touch} /></MemoryRouter>));
const set = (patch: Partial<typeof initial>) => act(async () => useVehicleStore.setState(patch));
const seated = { phase: "seated", nearby: null, vehicleId: "gentra", vehicleName: "Gentra", speedKmh: 42, gear: "D" } as const;
const speed = () => host.querySelector('section[aria-label="Driving Gentra"]');
const button = (name: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);

describe("vehicle HUD", () => {
  it("shows nothing on foot, the way in only at a door, and the speed only at the wheel", async () => {
    await show(false);
    expect(speed()).toBeNull();
    expect(host.textContent).toBe("");
    await set({ nearby: { id: "gentra", name: "Gentra" } });
    expect(host.textContent).toBe("GentraEGet in");
    await set(seated);
    expect(speed()!.textContent).toBe("42km/h");
    expect(host.textContent).not.toContain("Get in");
    await set({ phase: "exiting" });
    expect(speed()).toBeNull();
    await set({ phase: "onFoot" });
    expect(host.textContent).toBe("");
  });

  it("names the keys for a few seconds after getting in, each time", async () => {
    await show(false);
    for (let i = 0; i < 2; i += 1) {
      await set(seated);
      expect(host.textContent).toContain("Get out");
      await act(async () => vi.advanceTimersByTime(6100));
      expect(host.textContent).toBe("42km/h");
      await set({ phase: "onFoot" });
    }
  });

  it("adds reverse and handbrake only while they apply", async () => {
    await show(false);
    await set({ ...seated, gear: "R", handbrake: true });
    expect(speed()!.querySelector('[aria-label="Reverse gear"]')).not.toBeNull();
    expect(speed()!.querySelector('[aria-label="Handbrake"]')).not.toBeNull();
    await set({ gear: "D", handbrake: false });
    expect(speed()!.querySelector("[role=img]")).toBeNull();
  });

  it("keeps every touch control, and they still drive the car", async () => {
    await show(true);
    await set(seated);
    for (const name of ["Accelerate", "Brake or reverse", "Steer left", "Steer right", "Handbrake", "Change camera", "Reset car", "Get out"]) expect(button(name), name).not.toBeNull();
    const down = (name: string) => act(async () => button(name)!.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, cancelable: true })));
    await down("Accelerate");
    await down("Get out");
    const drive = consumeDriving();
    expect(drive.throttle).toBeGreaterThan(0);
    expect(drive.interactPressed).toBe(true);
    // The hint is about keys, which a phone does not have.
    expect(host.textContent).toBe("42km/h");
  });
});
