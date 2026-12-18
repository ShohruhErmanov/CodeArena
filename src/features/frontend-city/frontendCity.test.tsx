// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Catalog } from "@/features/practice/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { useLocaleStore } from "@/i18n";
import { ApiRequestError } from "@/lib/api/client";
import { catalogFixture, challenge, lesson } from "./testing/catalogFixture";

const catalogMock = vi.fn<() => Promise<Catalog>>();
const submitMock = vi.fn();
vi.mock("@/features/practice/api", () => ({ practiceApi: { catalog: () => catalogMock(), challenge: vi.fn(), submit: submitMock } }));

const { useCatalogStore } = await import("./catalogStore");
const { LessonPanel } = await import("./components/LessonPanel");
const { useFrontendCatalog } = await import("./useFrontendCatalog");
const { useSelectionStore } = await import("./selectionStore");

let host: HTMLElement;
let root: Root;
let location = "";
const report = (where: string) => {
  location = where;
};

function Where() {
  const { pathname, search } = useLocation();
  useEffect(() => report(`${pathname}${search}`), [pathname, search]);
  return null;
}

function render(node: React.ReactNode, path = "/") {
  act(() =>
    root.render(
      <MemoryRouter initialEntries={[path]}>
        <Where />
        <Routes>
          <Route path="/" element={node} />
          <Route path="*" element={<p>elsewhere</p>} />
        </Routes>
      </MemoryRouter>,
    ),
  );
}

const button = (name: string) =>
  [...host.querySelectorAll("button")].find((b) => (b.getAttribute("aria-label") ?? b.textContent ?? "").includes(name)) ?? expect.fail(`no button "${name}"`);
const click = (name: string) => act(() => button(name).click());

function ready(catalog: Catalog) {
  useCatalogStore.setState({ status: "ready", catalog, locale: "en", error: null, loadedAt: Date.now(), pausedUntil: 0 });
}

const lockedCss = challenge("css-tooltip", "LOCKED", {
  title: "Pure CSS tooltip",
  prerequisites: [
    { code: "css-form-states", title: "Form states", completed: false },
    { code: "css-counters", title: "Counters", completed: true },
  ],
});

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  catalogMock.mockReset();
  submitMock.mockReset();
  useCatalogStore.getState().reset("idle");
  useSelectionStore.setState({ challengeCode: null });
  act(() => useLocaleStore.getState().setLocale("en"));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("lesson panel", () => {
  it("lists a lesson's challenges with their server states and opens one on the Practice page", () => {
    ready(catalogFixture({ 24: lesson(24, [challenge("js-first-output", "COMPLETED", { title: "Say hello" }), challenge("js-about-me", "AVAILABLE", { title: "About me" })], { title: "Introduction to JavaScript" }) }));
    const onClose = vi.fn();
    render(<LessonPanel lessonNumber={24} titleId="t" onClose={onClose} closeLabel="Back" />);
    expect(host.textContent).toContain("Introduction to JavaScript");
    expect(host.textContent).toContain("Say hello");
    expect(host.textContent).toContain("Completed");
    click("About me");
    expect(host.textContent).toContain("Open challenge");
    click("Open challenge");
    expect(location).toBe("/practice/frontend/js-about-me");
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps a student out of a locked challenge and names only the missing prerequisites", () => {
    ready(catalogFixture({ 19: lesson(19, [lockedCss]) }));
    render(<LessonPanel lessonNumber={19} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    click("Pure CSS tooltip");
    expect(host.textContent).toContain("Finish these challenges first");
    expect(host.textContent).toContain("Form states");
    expect(host.textContent).not.toContain("Counters");
    expect(() => button("Open challenge")).toThrow();
    expect(location).toBe("/");
  });

  it("lets administrators open a locked challenge", () => {
    ready(catalogFixture({ 19: lesson(19, [lockedCss]) }, true));
    render(<LessonPanel lessonNumber={19} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    click("Pure CSS tooltip");
    expect(host.textContent).toContain("Administrator");
    click("Open challenge");
    expect(location).toBe("/practice/frontend/css-tooltip");
  });

  it("opens on the challenge a beacon click selected", () => {
    ready(catalogFixture({ 19: lesson(19, [lockedCss]) }));
    useSelectionStore.setState({ challengeCode: "css-tooltip" });
    render(<LessonPanel lessonNumber={19} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    expect(host.textContent).toContain("All challenges");
  });

  it("asks signed-out visitors to sign in and comes back to the city", () => {
    useCatalogStore.getState().reset("signed-out");
    render(<LessonPanel lessonNumber={1} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    expect(host.textContent).toContain("Sign in to see this lesson");
    click("Sign in");
    expect(location).toBe("/signin?next=%2F");
  });

  it("stays usable without the API", () => {
    useCatalogStore.getState().reset("offline");
    render(<LessonPanel lessonNumber={1} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    expect(host.textContent).toContain("Can't reach the CodeArena server");
    expect(host.textContent).toContain("Lesson 1");
  });

  it("closes a plot whose lesson the curriculum no longer has", () => {
    const catalog = catalogFixture();
    catalog.lessons = catalog.lessons.filter((l) => l.number !== 9);
    ready(catalog);
    render(<LessonPanel lessonNumber={9} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    expect(host.textContent).toContain("not in the current curriculum");
  });

  it("follows the interface language", () => {
    ready(catalogFixture());
    render(<LessonPanel lessonNumber={6} titleId="t" onClose={vi.fn()} closeLabel="Back" />);
    act(() => useLocaleStore.getState().setLocale("uz"));
    expect(host.textContent).toContain("Topshiriqlar");
    act(() => useLocaleStore.getState().setLocale("ru"));
    expect(host.textContent).toContain("Задания");
  });
});

function Catalogue() {
  useFrontendCatalog();
  return null;
}

describe("catalogue loading", () => {
  it("asks nothing for signed-out visitors", () => {
    act(() => useSessionStore.setState({ status: "anonymous", user: null }));
    render(<Catalogue />);
    expect(catalogMock).not.toHaveBeenCalled();
    expect(useCatalogStore.getState().status).toBe("signed-out");
  });

  it("loads on entering the city and again when the language changes", async () => {
    catalogMock.mockResolvedValue(catalogFixture());
    act(() => useSessionStore.setState({ status: "authenticated" }));
    await act(async () => render(<Catalogue />));
    expect(catalogMock).toHaveBeenCalledTimes(1);
    await act(async () => useLocaleStore.getState().setLocale("ru"));
    expect(catalogMock).toHaveBeenCalledTimes(2);
    expect(useCatalogStore.getState().locale).toBe("ru");
  });

  it("refreshes when the city is entered again, as after a challenge", async () => {
    catalogMock.mockResolvedValue(catalogFixture());
    act(() => useSessionStore.setState({ status: "authenticated" }));
    await act(async () => render(<Catalogue />));
    await act(async () => render(<p>challenge page</p>));
    await act(async () => render(<Catalogue />));
    expect(catalogMock).toHaveBeenCalledTimes(2);
  });

  it("refreshes on focus only when the catalogue is old", async () => {
    catalogMock.mockResolvedValue(catalogFixture());
    act(() => useSessionStore.setState({ status: "authenticated" }));
    await act(async () => render(<Catalogue />));
    await act(async () => window.dispatchEvent(new Event("focus")));
    expect(catalogMock).toHaveBeenCalledTimes(1);
    useCatalogStore.setState({ loadedAt: Date.now() - 60_000 });
    await act(async () => window.dispatchEvent(new Event("focus")));
    expect(catalogMock).toHaveBeenCalledTimes(2);
  });

  it("forgets progress when the session has expired", async () => {
    catalogMock.mockRejectedValue(new ApiRequestError(401, "UNAUTHENTICATED", "Sign in to continue"));
    act(() => useSessionStore.setState({ status: "authenticated" }));
    await act(async () => render(<Catalogue />));
    expect(useCatalogStore.getState()).toMatchObject({ status: "signed-out", catalog: null });
    expect(submitMock).not.toHaveBeenCalled();
  });
});
