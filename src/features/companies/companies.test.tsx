// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InteriorOverlay } from "@/features/company-interiors/components/InteriorOverlay";
import { useInteriorStore } from "@/features/company-interiors/store";
import { createSession, setSession } from "@/features/company-interiors/systems/interiorState";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useSessionStore } from "@/features/session/sessionStore";
import type { Standing } from "@/features/recruitment/api";
import { useLocaleStore } from "@/i18n";
import { api, ApiRequestError } from "@/lib/api/client";
import CompaniesPage from "@/pages/CompaniesPage";
import CompanyPage from "@/pages/CompanyPage";
import VacanciesPage from "@/pages/VacanciesPage";
import VacancyPage from "@/pages/VacancyPage";
import type { Company, CompanySummary, Vacancy, VacancyDetail } from "./api";

const summary: CompanySummary = { code: "firm", name: "Firmacha", industry: "SAAS", buildingId: "company-hq", tagline: "Work for tests.", technologies: ["React"], openVacancies: 2 };
const vacancy = (code: string, role: Vacancy["role"], isOpen = true): Vacancy => ({
  code, title: `Title of ${code}`, summary: "Short.", role, kind: "JOB", level: "JUNIOR", format: "OFFICE", isOpen, pay: { min: 9000, max: 11_000, ticketBonus: 700 },
  company: { code: "firm", name: "Firmacha", industry: "SAAS", buildingId: "company-hq" },
  skills: [{ code: "javascript", name: "JavaScript", level: "BEGINNER", required: true }, { code: "nodejs", name: "Node.js", level: "BEGINNER", required: true }],
});
const vacancies = [vacancy("front", "FRONTEND"), vacancy("back", "BACKEND"), vacancy("old", "BACKEND", false)];
const company: Company = {
  ...summary, applicationsOpen: false, about: "About.", product: "Product.", culture: ["Calm."], aiRule: "Explain it.", hiringStages: ["SCREENING", "ASSESSMENT"],
  departments: [{ code: "people", name: "People", about: "Hiring." }], vacancies,
  people: [{ code: "nora", department: "people", staffId: "recruiter", name: "Nora", title: "Recruiter", says: "I read everything." }],
};
const detail: VacancyDetail = { ...vacancies[0]!, applicationsOpen: true, duties: ["Do it."], expectations: ["Ask."], department: "People", tagline: "Work.", aiRule: "Explain it.", hiringStages: ["SCREENING"] };

let host: HTMLDivElement;
let root: Root;
let answers: Record<string, unknown>;
const show = (path: string) => {
  const router = createMemoryRouter([
    { path: "/career/companies", element: <CompaniesPage /> }, { path: "/career/companies/:code", element: <CompanyPage /> },
    { path: "/career/vacancies", element: <VacanciesPage /> }, { path: "/career/vacancies/:code", element: <VacancyPage /> },
    { path: "/career/applications/:id", element: <p>application a1</p> }, { path: "/room", element: <InteriorOverlay touch={false} /> },
  ], { initialEntries: [path] });
  return act(async () => root.render(<RouterProvider router={router} />));
};

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  useSessionStore.setState({ status: "anonymous", user: null });
  answers = { "/companies": { companies: [summary] }, "/companies/firm": company, "/vacancies": { applicationsOpen: false, vacancies }, "/vacancies/front": detail };
  vi.spyOn(api, "get").mockImplementation(((path: string) => (path in answers ? Promise.resolve(answers[path]) : Promise.reject(new ApiRequestError(404, "NOT_FOUND", "Company not found")))) as typeof api.get);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  setSession(null);
  vi.restoreAllMocks();
});

describe("the company pages", () => {
  it.each(["/career/companies", "/career/companies/firm", "/career/vacancies", "/career/vacancies/front"])("%s says that everything is invented", async (path) => {
    await show(path);
    expect(host.textContent).toContain("Learning simulation");
    expect(host.textContent).toContain("Firmacha");
  });

  it("filter vacancies by role and mark the closed ones", async () => {
    await show("/career/vacancies");
    await act(async () => [...host.querySelectorAll("button")].find((b) => b.textContent === "Backend")!.click());
    expect([...host.querySelectorAll("a[href^='/career/vacancies/']")].map((a) => a.getAttribute("href"))).toEqual(["/career/vacancies/back", "/career/vacancies/old"]);
    expect(host.textContent).toContain("Closed");
  });

  it("ask visitors to sign in, and offer nothing while applications are closed", async () => {
    await show("/career/vacancies/front");
    expect(host.querySelector("aside a")!.getAttribute("href")).toBe("/signin?next=%2Fcareer%2Fvacancies%2Ffront");
    answers["/vacancies/front"] = { ...detail, applicationsOpen: false };
    await act(async () => root.render(null));
    await show("/career/vacancies/front");
    expect(host.textContent).toContain("take no applications at the moment");
    expect(host.querySelectorAll("button")).toHaveLength(0);
  });

  it("show the evidence of each skill and the one next step", async () => {
    const standing: Standing = {
      open: true, worksHere: false, application: null, canApplyAt: null, missing: [],
      eligibility: { eligible: true, needed: 1, covered: 1, skills: [{ code: "javascript", name: "JavaScript", level: "BEGINNER", required: true, tracks: ["JAVASCRIPT"], proof: "PRACTICE" }, { code: "nodejs", name: "Node.js", level: "BEGINNER", required: true, tracks: ["BACKEND"], proof: null }], level: { asked: "JUNIOR", reached: "JUNIOR", met: true } },
    };
    useSessionStore.setState({ status: "authenticated" });
    answers["/applications/standing/front"] = { ...standing, worksHere: true };
    await show("/career/vacancies/front");
    expect(host.textContent).toContain("You already work at this company.");
    expect(host.querySelector("a[href='/career/job']")).not.toBeNull();
    await act(async () => root.render(null));
    answers["/applications/standing/front"] = standing;
    await show("/career/vacancies/front");
    expect(host.textContent).toContain("Shown in practice");
    expect(host.querySelector("a[href='/practice/backend']")).not.toBeNull();
    const post = vi.spyOn(api, "post").mockResolvedValue({ id: "a1" });
    await act(async () => host.querySelector<HTMLButtonElement>("aside button")!.click());
    expect(post).toHaveBeenCalledWith("/applications", { vacancyCode: "front" });
    expect(host.textContent).toBe("application a1");
  });

  it("lead to the application that runs, and say when a refused one may be repeated", async () => {
    useSessionStore.setState({ status: "authenticated" });
    const base = { open: true, missing: [], eligibility: { eligible: true, needed: 1, covered: 1, skills: [], level: { asked: "JUNIOR", reached: "JUNIOR", met: true } } };
    answers["/applications/standing/front"] = { ...base, application: { id: "a1", state: "ASSESSMENT_REQUIRED" }, canApplyAt: null };
    await show("/career/vacancies/front");
    expect(host.querySelector("aside a")!.getAttribute("href")).toBe("/career/applications/a1");
    answers["/applications/standing/front"] = { ...base, application: { id: "a1", state: "REJECTED" }, canApplyAt: "2026-12-28T10:00:00Z" };
    await act(async () => root.render(null));
    await show("/career/vacancies/front");
    expect(host.textContent).toContain("You can apply again from");
    expect(host.querySelectorAll("aside button")).toHaveLength(0);
  });

  it("say why there is nothing to see, with a way back", async () => {
    await show("/career/companies/nobody");
    expect(host.querySelector("[role=alert]")).not.toBeNull();
    expect(host.querySelector("a[href='/career/companies']")).not.toBeNull();
  });

  it("ask again when the language changes", async () => {
    await show("/career/companies");
    const before = vi.mocked(api.get).mock.calls.length;
    await act(async () => useLocaleStore.setState({ locale: "uz" }));
    expect(vi.mocked(api.get).mock.calls.length).toBe(before + 1);
    expect(host.textContent).toContain("Oʻquv simulyatsiyasi");
    await act(async () => useLocaleStore.setState({ locale: "en" }));
  });
});

describe("the company in its building", () => {
  beforeEach(() => {
    setSession(createSession("company-hq"));
    useInteriorStore.setState({ phase: "inside", companyId: "company-hq", load: "ready", attempt: 0, floorId: "lobby", roomId: "lounge", lift: null, notice: null });
  });

  it("gives the recruiter a name and the open vacancies", async () => {
    await show("/room");
    await act(async () => useInteractionStore.setState({ nearbyId: "company-hq:talk-recruiter", openId: "company-hq:talk-recruiter" }));
    expect(host.querySelector("h2")?.textContent).toBe("Nora");
    expect(host.textContent).toContain("not a real person");
    expect([...host.querySelectorAll("a[href^='/career/vacancies/']")].map((a) => a.getAttribute("href"))).toEqual(["/career/vacancies/front", "/career/vacancies/back"]);
  });

  it("is introduced at the reception", async () => {
    await show("/room");
    await act(async () => useInteractionStore.setState({ nearbyId: "company-hq:reception", openId: "company-hq:reception" }));
    expect(host.querySelector("a[href='/career/companies/firm']")).not.toBeNull();
    expect(host.textContent).toContain("Learning simulation");
  });
});
