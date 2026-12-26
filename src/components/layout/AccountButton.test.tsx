// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/features/developer/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { AccountButton } from "./AccountButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLElement;
const refresh = vi.fn(() => Promise.resolve());

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  useSessionStore.setState({ status: "unknown", user: null, refresh });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  refresh.mockClear();
  vi.useRealTimers();
});

const show = (state: Partial<ReturnType<typeof useSessionStore.getState>>) => {
  act(() => useSessionStore.setState(state));
  act(() => root.render(<MemoryRouter><AccountButton /></MemoryRouter>));
  return host.querySelector("a")!;
};

describe("AccountButton", () => {
  it("leads visitors to registration and the signed-in to their profile", () => {
    expect(show({ status: "anonymous" }).getAttribute("href")).toBe("/signin?mode=register&next=%2F");
    const user = { profile: { displayName: "Ada" } } as SessionUser;
    const link = show({ status: "authenticated", user });
    expect(link.getAttribute("href")).toBe("/developer");
    expect(link.getAttribute("aria-label")).toContain("Ada");
  });

  it("stays while the server does not answer, and asks it again until it does", () => {
    vi.useFakeTimers();
    expect(show({ status: "offline" }).getAttribute("href")).toBe("/signin?next=%2F");
    act(() => void vi.advanceTimersByTime(31_000));
    expect(refresh).toHaveBeenCalledTimes(1);
    show({ status: "anonymous" });
    act(() => void vi.advanceTimersByTime(90_000));
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
