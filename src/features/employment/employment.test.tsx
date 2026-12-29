// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CareerIdentity } from "@/features/career/api";
import { useCareerStore } from "@/features/career/store";
import { InteriorOverlay } from "@/features/company-interiors/components/InteriorOverlay";
import { useInteriorStore } from "@/features/company-interiors/store";
import { createSession, getSession, setSession } from "@/features/company-interiors/systems/interiorState";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useNavigationStore } from "@/features/navigation/store";
import { api, ApiRequestError } from "@/lib/api/client";
import JobPage from "@/pages/JobPage";
import type { DayStep, DayStepCode, Employment, Job, Offer, Speaker, Terms } from "./api";
import { OfferView } from "./OfferView";
import { Experience, MyJob } from "./parts";

const CODES: DayStepCode[] = ["enter-building", "meet-hr", "meet-lead", "meet-mentor", "meet-team", "company-rules", "tools", "documentation", "workflow", "first-task"];
const terms: Terms = {
  title: "Junior developer", department: "Engineering", duties: ["Build pages"], benefits: ["A mentor"], conditions: ["One job at a time"], kind: "JOB", level: "JUNIOR", format: "HYBRID", sprintTickets: 3, probationSprints: 2,
  people: { hr: { name: "Nora", title: "Recruiter" }, lead: { name: "Lena", title: "Team lead" }, mentor: { name: "Max", title: "Developer" }, colleagues: [{ name: "Tina", title: "Tester" }] },
  pay: 9500, ticketBonus: 700, company: { code: "firm", name: "Firmacha", buildingId: "company-hq" },
};
const offer = (over: Partial<Offer> = {}): Offer => ({
  ...terms, application: "a1", state: "OPEN", band: { min: 9500, max: 11_000 }, expiresAt: "2027-01-04T10:00:00Z", decidedAt: null, employer: null,
  negotiation: { step: 50, arguments: [{ code: "RESULT", shown: true }, { code: "SKILLS", shown: false }], asked: null, answered: null }, ...over,
});
const person = (name: string, staffId: string | null): Speaker => ({ code: name.toLowerCase(), name, title: "Colleague", staffId });
const TALK: Partial<Record<DayStepCode, DayStep["talk"]>> = {
  "meet-hr": [{ person: person("Nora", "recruiter"), text: "Good that you are here." }],
  "meet-mentor": [{ person: person("Max", null), text: "I ask questions." }],
  "meet-team": [{ person: person("Pia", "project-manager"), text: "I write tickets." }, { person: person("Tina", null), text: "I test." }],
};
const job = (now: DayStepCode | null, over: Partial<Job> = {}): Job => {
  const at = now ? CODES.indexOf(now) : CODES.length;
  return {
    ...terms, id: "c1", state: "PROBATION", startedAt: "2026-12-28T10:00:00Z", onboardedAt: null, mentor: null, team: [],
    firstDay: { now, questions: now === "tools" ? [{ code: "q", text: "Send the password?", type: "choose", options: ["Yes", "No"] }] : [], steps: CODES.map((code, i) => ({ code, state: i < at ? "DONE" : i === at ? "NOW" : "LATER", talk: (i <= at && TALK[code]) || [], sections: code === "tools" && i <= at ? [{ title: "Chat", items: ["Ask in the open"] }] : [], task: null })) }, ...over,
  };
};
const mentor = { ...person("Max", "developer-1"), topics: [{ code: "stuck", question: "I am stuck.", reply: "What did you try?" }], progress: { verified: 1, asked: 3, proven: 1 }, learn: [{ code: "git-workflow", tracks: [] }] };
const employment = (over: Partial<Employment> = {}): Employment => ({ job: null, past: [], ...over });

let host: HTMLDivElement;
let root: Root;
let answer: unknown;
const load = vi.fn(async () => undefined);
const settled = vi.fn();
const show = (path: string) => act(async () => root.render(<RouterProvider router={createMemoryRouter([
  { path: "/career/job", element: <JobPage /> }, { path: "/offer", element: <OfferView id="a1" onSettled={settled} /> }, { path: "/room", element: <InteriorOverlay touch={false} /> }, { path: "/home", element: <><MyJob /><Experience none={<i>nothing yet</i>} /></> }, { path: "*", element: <p>elsewhere</p> },
], { initialEntries: [path] })} />));
const text = () => host.textContent!;
const button = (label: string) => [...host.querySelectorAll("button")].find((b) => b.textContent!.trim().startsWith(label))!;
const click = (label: string) => act(async () => button(label).click());

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  localStorage.clear();
  load.mockClear();
  settled.mockClear();
  useCareerStore.setState({ load, identity: null });
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  vi.spyOn(api, "get").mockImplementation((async (path: string) => {
    if (path.startsWith("/compan") || path.startsWith("/vacanc")) throw new Error("not asked here");
    return answer;
  }) as typeof api.get);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  setSession(null);
  vi.restoreAllMocks();
});

describe("an offer", () => {
  it("shows all conditions and is accepted only after a question", async () => {
    answer = offer();
    await show("/offer");
    for (const said of ["9,500", "Office and home", "2 sprints", "No fixed hours", "Build pages", "A mentor", "One job at a time", "Nora", "Max", "Tina", "costs nothing"]) expect(text()).toContain(said);
    const post = vi.spyOn(api, "post").mockResolvedValue(offer({ state: "ACCEPTED" }));
    await click("Accept the offer");
    expect(post).not.toHaveBeenCalled();
    await click("Not yet");
    await click("Accept the offer");
    await click("Yes, accept");
    expect(post).toHaveBeenCalledWith("/applications/a1/offer/accept");
    expect(settled).toHaveBeenCalled();
    expect(load).toHaveBeenCalled();
  });

  it("can be asked for more once, and tells the answer", async () => {
    answer = offer();
    await show("/offer");
    expect(text()).toContain("Every skill of the vacancy verified, not shown yet");
    const slider = host.querySelector<HTMLInputElement>("input[type=range]")!;
    expect([slider.min, slider.max, slider.step]).toEqual(["9550", "11000", "50"]);
    const asked = (answered: number) => offer({ pay: answered, negotiation: { ...offer().negotiation!, asked: 9550, answered } });
    const post = vi.spyOn(api, "post").mockResolvedValue(asked(9550));
    await click("Ask for 9,550");
    expect(post).toHaveBeenCalledWith("/applications/a1/offer/negotiate", { pay: 9550 });
    expect(text()).toContain("They agreed.");
    expect(host.querySelector("input[type=range]")).toBeNull();
    answer = asked(9500);
    await act(async () => root.render(null));
    await show("/offer");
    expect(text()).toContain("They stay with 9,500");
  });

  it("is taken by moving, after a question, when one works somewhere else", async () => {
    answer = offer({ employer: "Otherworks" });
    await show("/offer");
    expect(text()).toContain("You work at Otherworks");
    expect(button("Accept the offer")).toBeUndefined();
    const post = vi.spyOn(api, "post").mockResolvedValue(offer({ state: "ACCEPTED" }));
    await click("Move to this company");
    expect(text()).toContain("Leave Otherworks and begin at Firmacha?");
    expect(post).not.toHaveBeenCalled();
    await click("Yes, move");
    expect(post).toHaveBeenCalledWith("/applications/a1/offer/transfer");
    expect(settled).toHaveBeenCalled();
  });

  it("can be declined, and tells when its time has run out", async () => {
    answer = offer({ employer: "Otherworks" });
    await show("/offer");
    const post = vi.spyOn(api, "post").mockRejectedValue(new ApiRequestError(409, "OFFER_CLOSED", "No longer open"));
    answer = offer({ state: "EXPIRED" });
    await click("Decline");
    await click("Yes, decline");
    expect(post).toHaveBeenCalledWith("/applications/a1/offer/decline");
    // The truth is read again after a conflict.
    expect(text()).toContain("its time ran out");
    expect(settled).toHaveBeenCalled();
  });
});

describe("the job page", () => {
  it("says how to get a job, and keeps the earlier ones", async () => {
    answer = employment({ past: [{ id: "p", company: { code: "firm", name: "Firmacha" }, title: "Intern", kind: "INTERNSHIP", startedAt: "2026-12-01T10:00:00Z", endedAt: "2026-12-20T10:00:00Z", endReason: "RESIGNED", onboarded: true }] });
    await show("/career/job");
    expect(text()).toContain("You have no job at the moment");
    expect(text()).toContain("You resigned");
    expect(text()).toContain("Learning simulation");
  });

  it("leads to the building, or begins without it", async () => {
    answer = employment({ job: job("enter-building") });
    await show("/career/job");
    expect(text()).toContain("Step 1 of 10");
    const post = vi.spyOn(api, "post").mockResolvedValue(employment({ job: job("meet-hr") }));
    await click("Begin from here");
    expect(post).toHaveBeenCalledWith("/employment/first-day", { step: "enter-building", answers: undefined });
    expect(text()).toContain("Nora");
    expect(text()).not.toContain("Good that you are here.");
    await click("Start the video call");
    expect(text()).toContain("Good that you are here.");
    post.mockResolvedValue(employment({ job: job("meet-lead") }));
    await click("Go on");
    expect(post).toHaveBeenLastCalledWith("/employment/first-day", { step: "meet-hr", answers: undefined });
    // The next step begins closed again.
    expect(button("Start the video call")).toBeDefined();
    await click("Show me the way");
    expect(useNavigationStore.getState().waypoint).toMatchObject({ place: { kind: "location", id: "company-hq" } });
    expect(text()).toBe("elsewhere");
  });

  it("asks after reading, says when it was wrong, and lets one read again", async () => {
    answer = employment({ job: job("tools") });
    await show("/career/job");
    expect(text()).toContain("Ask in the open");
    await click("I have read it");
    await act(async () => host.querySelectorAll<HTMLInputElement>("input[type=radio]")[0]!.click());
    const post = vi.spyOn(api, "post").mockResolvedValue(employment({ job: job("tools"), wrong: ["q"] }));
    await click("Check my answers");
    expect(post).toHaveBeenCalledWith("/employment/first-day", { step: "tools", answers: [{ code: "q", value: 0 }] });
    expect(host.querySelector("[role=alert]")!.textContent).toContain("Not right yet");
    await click("Read again");
    expect(text()).toContain("Ask in the open");
    await click("I have read it");
    await act(async () => host.querySelectorAll<HTMLInputElement>("input[type=radio]")[1]!.click());
    post.mockResolvedValue(employment({ job: job("documentation") }));
    await click("Check my answers");
    expect(localStorage).toHaveLength(0);
    expect(text()).not.toContain("Not right yet");
  });

  it("has the mentor and the contract after the first day, and lets one resign after a question", async () => {
    answer = employment({ job: job(null, { mentor, onboardedAt: "2026-12-28T12:00:00Z" }) });
    await show("/career/job");
    for (const said of ["Your work", "Open the board", "What did you try?", "Of 3 skills your position needs, 1 are verified", "Your contract"]) expect(text()).toContain(said);
    const post = vi.spyOn(api, "post").mockResolvedValue(employment());
    await click("Resign");
    expect(post).not.toHaveBeenCalled();
    await click("Yes, resign");
    expect(post).toHaveBeenCalledWith("/employment/resign");
    expect(text()).toContain("You have no job at the moment");
  });
});

describe("the computer at home", () => {
  it("shows the job and the experience, or how to get one", async () => {
    answer = employment();
    await show("/home");
    expect(text()).toContain("Apply for a vacancy.");
    expect(host.querySelector("i")).not.toBeNull();
    answer = employment({ job: job("tools") });
    await act(async () => root.render(null));
    await show("/home");
    expect(text()).toContain("Today: Get your tools");
    expect(text()).toContain("Junior developer, Firmacha");
    expect(host.querySelector("i")).toBeNull();
  });
});

describe("in the company's building", () => {
  const inside = (employed = true) => {
    setSession(createSession("company-hq"));
    useCareerStore.setState({ identity: { status: employed ? "EMPLOYED" : "UNEMPLOYED" } as CareerIdentity });
    useInteriorStore.setState({ phase: "inside", companyId: "company-hq", load: "ready", attempt: 0, floorId: "lobby", roomId: "reception", lift: null, notice: null });
    useInteractionStore.setState({ nearbyId: null, openId: null });
  };
  const talkTo = (id: string) => act(async () => useInteractionStore.setState({ nearbyId: id, openId: id }));

  it("counts coming in once, then says whom to meet and where", async () => {
    inside();
    answer = employment({ job: job("enter-building") });
    const post = vi.spyOn(api, "post").mockResolvedValue(employment({ job: job("meet-hr") }));
    await show("/room");
    expect(post).toHaveBeenCalledTimes(1);
    expect(text()).toContain("Go and meet Nora, floor 1.");
    await talkTo("company-hq:talk-developer");
    expect(text()).not.toContain("Good that you are here.");
    await talkTo("company-hq:talk-recruiter");
    expect(text()).toContain("Good that you are here.");
    // The panel's title says who this is.
    expect(text()).not.toContain("Nora, Colleague");
    post.mockResolvedValue(employment({ job: job("meet-lead") }));
    await click("Go on");
    expect(post).toHaveBeenLastCalledWith("/employment/first-day", { step: "meet-hr", answers: undefined });
    expect(useInteractionStore.getState().openId).toBeNull();
  });

  it("brings in a colleague who has no place in the building, and calls one who is not there at all", async () => {
    inside();
    answer = employment({ job: job("meet-team") });
    await show("/room");
    await talkTo("company-hq:talk-project-manager");
    expect(text()).toContain("Tina joins the talk.");
    expect(text()).toContain("I test.");
    answer = employment({ job: job("meet-mentor") });
    await act(async () => root.render(null));
    useInteractionStore.setState({ nearbyId: null, openId: null });
    await show("/room");
    expect(text()).toContain("Max is not in the building today.");
    expect(host.querySelector("a[href='/career/job']")).not.toBeNull();
  });

  it("has a word from everybody of one's own team afterwards, but not on the first day", async () => {
    const team = [{ ...person("Lena", "team-lead"), relation: "lead" as const, says: "Choose what comes next." }, { ...person("Pia", "project-manager"), relation: "colleague" as const, says: "Write to me." }];
    inside();
    answer = employment({ job: job(null, { mentor, team }) });
    await show("/room");
    await talkTo("company-hq:talk-team-lead");
    expect(text()).toContain("Choose what comes next.");
    expect(text()).not.toContain("Write to me.");
    await act(async () => root.render(null));
    inside();
    answer = employment({ job: job("tools", { team }) });
    await show("/room");
    await talkTo("company-hq:talk-team-lead");
    expect(text()).not.toContain("Choose what comes next.");
  });

  it("says what a meeting on the floor is about", async () => {
    inside();
    answer = employment();
    await show("/room");
    expect(text()).not.toContain("“");
    await act(async () => useInteriorStore.setState({ meetings: ["lobby"] }));
    expect(text()).toContain("“");
    await act(async () => useInteriorStore.setState({ meetings: ["workspace"] }));
    expect(text()).not.toContain("“");
  });

  it("lets the mentor answer afterwards, and asks nothing for a visitor or in another company's rooms", async () => {
    inside();
    answer = employment({ job: job(null, { mentor }) });
    await show("/room");
    await talkTo("company-hq:talk-developer");
    expect(text()).toContain("What did you try?");
    // At any computer of the building the board can be opened.
    const computer = getSession()!.plan.layout.interactions.find((o) => o.kind === "computer")!;
    await talkTo(`company-hq:${computer.id}`);
    expect(host.querySelector("a[href='/work']")).not.toBeNull();
    await act(async () => root.render(null));
    inside();
    answer = employment({ job: job("enter-building", { company: { ...terms.company, buildingId: "innovation-hub" } }) });
    const post = vi.spyOn(api, "post");
    await show("/room");
    expect(post).not.toHaveBeenCalled();
    await act(async () => root.render(null));
    inside(false);
    vi.mocked(api.get).mockClear();
    await show("/room");
    expect(api.get).not.toHaveBeenCalledWith("/employment");
  });
});
