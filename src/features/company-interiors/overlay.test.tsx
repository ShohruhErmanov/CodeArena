// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { projectsApi } from "@/features/projects/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { InteriorOverlay } from "./components/InteriorOverlay";
import { InteriorRetry } from "./components/InteriorRetry";
import { useInteriorStore } from "./store";
import { createSession, getSession, setSession } from "./systems/interiorState";

let host: HTMLDivElement;
let root: Root;

const show = (node: React.ReactNode) => act(async () => root.render(<MemoryRouter>{node}</MemoryRouter>));
const open = (id: string) => act(async () => useInteractionStore.setState({ nearbyId: id, openId: id }));

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  setSession(createSession("company-hq"));
  useSessionStore.setState({ status: "anonymous", user: null });
  useInteriorStore.setState({ phase: "inside", companyId: "company-hq", load: "ready", attempt: 0, floorId: "lobby", roomId: "reception", lift: null, notice: null });
  useInteractionStore.setState({ nearbyId: null, openId: null });
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  setSession(null);
  vi.restoreAllMocks();
});

describe("interior interface", () => {
  it("says where the visitor is and what E or the hand button does", async () => {
    await show(<InteriorOverlay touch={false} />);
    expect(host.textContent).toContain("Reception");
    await act(async () => useInteractionStore.setState({ nearbyId: "company-hq:coffee" }));
    expect(host.querySelector("kbd")?.textContent).toBe("E");
    await show(<InteriorOverlay touch />);
    expect(host.querySelector("kbd")).toBeNull();
    expect(host.textContent).toContain("Tap the hand button");
  });

  it("offers the other floors in the lift and sends the cab there", async () => {
    await show(<InteriorOverlay touch={false} />);
    await open("company-hq:cab-lobby");
    const buttons = [...host.querySelectorAll<HTMLButtonElement>("[role=dialog] button[aria-label^='Go to floor']")];
    expect(buttons.map((b) => b.disabled)).toEqual([false, false, true]);
    await act(async () => buttons[0]!.click());
    expect(getSession()!.lift!.target.id).toBe("executive");
    expect(useInteractionStore.getState().openId).toBeNull();
  });

  it("asks visitors to sign in and shows developers their own numbers from the server", async () => {
    const summary = vi.spyOn(projectsApi, "summary").mockResolvedValue({ total: 7, drafts: 2, published: 4, archived: 1, pendingReview: 3, verified: 1, recentActivity: [] });
    await show(<InteriorOverlay touch={false} />);
    await open("company-hq:meeting-display");
    expect(summary).not.toHaveBeenCalled();
    expect(host.querySelector("a[href='/signin']")).not.toBeNull();
    await act(async () => useSessionStore.setState({ status: "authenticated" }));
    expect([...host.querySelectorAll("dd")].map((d) => d.textContent)).toEqual(["7", "4", "3", "1"]);
  });

  it("says so when the server does not answer", async () => {
    vi.spyOn(projectsApi, "summary").mockRejectedValue(new Error("offline"));
    useSessionStore.setState({ status: "authenticated" });
    await show(<InteriorOverlay touch={false} />);
    await open("company-hq:meeting-display");
    expect(host.textContent).toContain("The server does not answer right now");
  });

  it("marks staff as virtual and lists only planned features on the board", async () => {
    await show(<InteriorOverlay touch={false} />);
    await open("company-hq:talk-team-lead");
    expect(host.querySelector("h2")?.textContent).toBe("Team lead");
    expect(host.textContent).toContain("not a real person");
    await open("company-hq:team-board");
    expect(host.querySelectorAll("[role=dialog] li").length).toBe(3);
  });

  it("lets the desk clerk of any building speak for that building and open its own panel", async () => {
    setSession(createSession("nodejs-building"));
    useInteriorStore.setState({ companyId: "nodejs-building", floorId: "runtime-lobby", roomId: "reception" });
    await show(<InteriorOverlay touch={false} />);
    await open("nodejs-building:reception");
    expect(host.textContent).toContain("Learn Node.js from the runtime");
    expect(host.textContent).not.toContain("Job applications");
    await act(async () => [...host.querySelectorAll<HTMLButtonElement>("[role=dialog] button")].find((b) => b.textContent === "About this building")!.click());
    expect(useInteractionStore.getState().openId).toBe("nodejs-building");
    await open("nodejs-building:api-computer");
    expect([...host.querySelectorAll("[role=dialog] a")].map((a) => a.getAttribute("href"))).toEqual(["/practice/backend"]);
    await open("nodejs-building:event-loop");
    expect(host.textContent).toContain("event loop runs the queue");
  });

  it("closes with Escape", async () => {
    await show(<InteriorOverlay touch={false} />);
    await open("company-hq:reception");
    expect(document.activeElement).toBe(host.querySelector("[role=dialog]"));
    await act(async () => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(useInteractionStore.getState().openId).toBeNull();
  });

  it("offers to load failed rooms again", async () => {
    const onRetry = vi.fn();
    await show(<InteriorRetry id="company-hq" onRetry={onRetry} />);
    expect(host.textContent).toBe("");
    await act(async () => useInteriorStore.setState({ load: "error" }));
    await act(async () => host.querySelector("button")!.click());
    expect(onRetry).toHaveBeenCalled();
    expect(useInteriorStore.getState()).toMatchObject({ load: "loading", attempt: 1 });
  });
});
