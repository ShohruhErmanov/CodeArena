// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/api/client";
import PracticeAreaPage from "@/pages/PracticeAreaPage";
import { practiceApi, type Catalog, type StudyMaterial } from "../api";
import { areaOfSlug, areaPath, challengePath } from "../area/areas";

const catalog: Catalog = {
  authorAccess: false,
  progress: { total: 1, completed: 0, available: 1, xpEarned: 0, xpAvailable: 10 },
  lessons: [
    {
      number: 74,
      track: "EXPRESS",
      title: "What Is Express.js?",
      summary: "s",
      status: "ACTIVE",
      note: null,
      hasContent: true,
      challenges: [{ code: "express-first-server", title: "Your first Express server", description: "d", difficulty: "BEGINNER", kind: "CODE", xpReward: 10, estimatedMinutes: 5, state: "AVAILABLE", completedAt: null, prerequisites: [] }],
    },
  ],
};
const materials: StudyMaterial[] = [
  { code: "express-teacher", kind: "TEACHER_GUIDE", title: "Teaching Express.js", intro: "For the teacher.", sections: [{ heading: "Order", items: ["Keep the order."] }] },
  {
    code: "express-checklist",
    kind: "STUDENT_CHECKLIST",
    title: "Student checklist",
    intro: "Tick a skill.",
    sections: [{ heading: "Basics", items: ["I can start a server.", "I can route."], checks: [{ code: "express-can-server", lesson: 74 }, { code: "express-can-routing", lesson: 75 }] }],
    marked: ["express-can-routing"],
  },
];

let host: HTMLDivElement;
let app: Root;
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.spyOn(practiceApi, "catalog").mockResolvedValue(catalog);
  vi.spyOn(practiceApi, "materials").mockResolvedValue(materials);
  host = document.createElement("div");
  document.body.append(host);
  app = createRoot(host);
  await act(async () =>
    app.render(
      <MemoryRouter initialEntries={["/practice/express"]}>
        <Routes>
          <Route path="/practice/:area" element={<PracticeAreaPage />} />
        </Routes>
      </MemoryRouter>,
    ),
  );
  await settle();
});
afterEach(() => {
  act(() => app.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 15));
  });
}
const boxes = () => Array.from(host.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

describe("Express.js building", () => {
  it("has its own area and challenge addresses", () => {
    expect(areaOfSlug("express")).toBe("EXPRESS");
    expect(areaPath("EXPRESS", 80)).toBe("/practice/express?lesson=80");
    expect(challengePath("express-first-server", "EXPRESS")).toBe("/practice/express/express-first-server");
  });

  it("links its challenge and loads its own materials", () => {
    expect(host.querySelector("h1")?.textContent).toContain("Express.js");
    expect(host.querySelector('a[href="/practice/express/express-first-server"]')).not.toBeNull();
    expect(practiceApi.materials).toHaveBeenCalledWith("EXPRESS");
    expect(host.textContent).toContain("Teaching Express.js");
  });

  it("shows saved ticks with the lesson's state, and saves a new one", async () => {
    const mark = vi.spyOn(practiceApi, "markChecklistItem").mockResolvedValue({ code: "express-can-server", done: true });
    expect(boxes().map((box) => box.checked)).toEqual([false, true]);
    expect(host.textContent).toContain("1 of 2 ticked");
    expect(host.querySelector('a[href="/practice/express?lesson=74"]')?.textContent).toBe("Lesson 74: Available");
    await act(async () => boxes()[0]!.click());
    await settle();
    expect(mark).toHaveBeenCalledWith("express-can-server", true);
    expect(boxes()[0]!.checked).toBe(true);
    expect(host.textContent).toContain("2 of 2 ticked");
  });

  it("keeps the old state and says so when saving fails", async () => {
    vi.spyOn(practiceApi, "markChecklistItem").mockRejectedValue(new ApiRequestError(500, "INTERNAL_ERROR", "Server error"));
    await act(async () => boxes()[1]!.click());
    await settle();
    expect(boxes()[1]!.checked).toBe(true);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain("The tick could not be saved.");
  });
});
