// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminLoginRoute, AdminRoute } from "@/app/routes";
import { TopNav } from "@/components/layout/TopNav";
import { developerApi, type SessionUser, type UserRole } from "@/features/developer/api";
import { practiceApi, type Catalog } from "@/features/practice/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { ApiRequestError } from "@/lib/api/client";
import { adminApi } from "./api";

const user = (role: UserRole): SessionUser => ({ id: "u", email: "a@example.com", role, createdAt: "2026-12-20T10:00:00Z", profile: null });
const session = (role: UserRole | null) => useSessionStore.setState(role ? { status: "authenticated", user: user(role) } : { status: "anonymous", user: null });

const lesson: Catalog["lessons"][number] = {
  number: 42,
  track: "REACT",
  title: "React and Vite",
  summary: null,
  status: "ACTIVE",
  note: null,
  challenges: [{ code: "react-root-render", title: "Start the app", description: "d", difficulty: "BEGINNER", xpReward: 10, estimatedMinutes: 5, state: "LOCKED", completedAt: null, prerequisites: [] }],
};

let host: HTMLDivElement;
let app: Root;
let overview: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
  overview = vi.spyOn(adminApi, "overview").mockResolvedValue({
    users: { total: 1234, admins: 2, suspended: 0 },
    practice: [{ track: "REACT", lessons: 20, challenges: 49, submissions: 7, completions: 3 }],
  });
  vi.spyOn(practiceApi, "catalog").mockResolvedValue({ authorAccess: true, progress: { total: 1, completed: 0, available: 0, xpEarned: 0, xpAvailable: 10 }, lessons: [lesson] });
  vi.spyOn(adminApi, "audit").mockImplementation(async (page) => ({
    items: [{ id: String(page), action: `EVENT_${page}`, entityType: "User", entityId: "x", createdAt: "2026-12-20T10:00:00Z" }],
    meta: { page, pageSize: 10, total: 11 },
  }));
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useSessionStore.setState({ status: "unknown", user: null });
});

async function open(path: string) {
  await act(async () =>
    app.render(
      <MemoryRouter initialEntries={[path]}>
        <TopNav />
        <Routes>
          <Route path="/admin" element={<AdminRoute />} />
          <Route path="/admin/login" element={<AdminLoginRoute />} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}
/** Waits for a lazily loaded page. React renders when an act() ends, so every poll needs its own. */
const shows = (text: string) =>
  vi.waitFor(
    async () => {
      await act(async () => {});
      expect(host.textContent).toContain(text);
    },
    { timeout: 4_000 },
  );
const navLink = () => [...host.querySelectorAll("header a")].find((a) => a.getAttribute("href") === "/admin");
async function type(id: string, value: string) {
  const input = host.querySelector<HTMLInputElement>(`#${id}`)!;
  await act(async () => void (input.value = value));
}

describe("admin dashboard", () => {
  it("sends visitors to the admin sign-in, which has no registration", async () => {
    session(null);
    await open("/admin");
    await shows("Admin sign-in");
    expect(host.querySelector('[role="tablist"]')).toBeNull();
    expect(overview).not.toHaveBeenCalled();
  });

  it.each(["STUDENT", "MENTOR", "COMPANY_OWNER"] as const)("keeps %s out without asking the API", async (role) => {
    session(role);
    await open("/admin");
    await shows("This page is for administrators");
    expect(overview).not.toHaveBeenCalled();
    expect(navLink()).toBeUndefined();
  });

  it.each(["ADMIN", "SUPER_ADMIN"] as const)("shows %s the totals and links every challenge, locked ones too", async (role) => {
    session(role);
    await open("/admin");
    await shows("1,234");
    expect(host.querySelector('a[href="/practice/frontend/react-root-render"]')!.textContent).toBe("Start the app");
    expect(navLink()).toBeDefined();
  });

  it("pages through the audit log", async () => {
    session("ADMIN");
    await open("/admin");
    await shows("EVENT_1");
    const button = [...host.querySelectorAll("button")].find((b) => b.textContent === "Older")!;
    await act(async () => button.click());
    await shows("EVENT_2");
    expect(host.textContent).toContain("Page 2 of 2");
    expect(button.disabled).toBe(true);
  });

  it("shows a server refusal", async () => {
    overview.mockRejectedValue(new ApiRequestError(403, "FORBIDDEN", "You do not have permission for this action"));
    session("ADMIN");
    await open("/admin");
    await shows("You do not have permission for this action");
  });
});

describe("admin sign-in", () => {
  it("uses the normal login and opens the dashboard", async () => {
    const login = vi.spyOn(developerApi, "login").mockResolvedValue(user("ADMIN"));
    session(null);
    await open("/admin/login");
    await shows("Admin sign-in");
    await type("email", "a@example.com");
    await type("password", "a long passphrase");
    await act(async () => host.querySelector("form")!.requestSubmit());
    await shows("Admin dashboard");
    expect(login).toHaveBeenCalledWith({ email: "a@example.com", password: "a long passphrase" });
  });

  it("shows a wrong password and stays", async () => {
    vi.spyOn(developerApi, "login").mockRejectedValue(new ApiRequestError(401, "INVALID_CREDENTIALS", "Email or password is incorrect"));
    session(null);
    await open("/admin/login");
    await shows("Admin sign-in");
    await act(async () => host.querySelector("form")!.requestSubmit());
    await shows("Email or password is incorrect");
  });

  it("takes a signed-in administrator straight to the dashboard", async () => {
    session("ADMIN");
    await open("/admin/login");
    await shows("Admin dashboard");
  });
});
