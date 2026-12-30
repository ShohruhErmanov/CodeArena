import { create } from "zustand";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { refreshWallet } from "@/features/economy/store";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { careerApi, type CareerIdentity, type Inbox, type Mission, type MissionCode, type StepCode, type StepResult, type Tutorial } from "./api";

export type CareerView = "guide" | "briefing" | "missions" | "path" | "messages";
export interface MissionNews {
  serial: number;
  mission: MissionCode;
}

interface CareerState {
  identity: CareerIdentity | null;
  tutorial: Tutorial | null;
  inbox: Inbox | null;
  problem: string | null;
  busy: boolean;
  /** Questions of the last attempt that were answered wrong; null before an attempt. */
  wrong: readonly string[] | null;
  news: MissionNews | null;
  view: CareerView | null;
  /** Missions the guide has called about since the page was opened. */
  called: readonly MissionCode[];
  load: () => Promise<void>;
  loadInbox: () => Promise<void>;
  moreMessages: () => Promise<void>;
  /** All of this belongs to the account: forget it when the account changes. */
  forget: () => void;
  open: (view: CareerView) => void;
  close: () => void;
  /** Something the tutorial waits for has happened. Anything it does not wait for is ignored. */
  note: (step: StepCode) => void;
  answer: (answers: string[]) => Promise<void>;
  skip: (mission: MissionCode) => Promise<void>;
  replay: (mission: MissionCode) => Promise<void>;
  skipAll: () => Promise<void>;
  read: (id: string) => Promise<void>;
  readAll: () => Promise<void>;
}

/** The mission to play now. */
export const currentMission = (tutorial: Tutorial | null): Mission | null => tutorial?.missions.find((m) => m.code === tutorial.current) ?? null;
/** Which mission of how many that is. */
export const missionNumber = (tutorial: Tutorial | null): { number: number; count: number } => ({ number: (tutorial?.missions.findIndex((m) => m.code === tutorial.current) ?? -1) + 1, count: tutorial?.missions.length ?? 0 });
/** What it waits for. */
export const currentStep = (tutorial: Tutorial | null): StepCode | null => {
  const mission = currentMission(tutorial);
  return mission?.steps[mission.step] ?? null;
};

/**
 * A mission of the first steps waits for the player, or it is not known yet whether one does. A server that does not answer
 * keeps nobody waiting, and neither do the later missions: finding a job takes days.
 */
export const tutorialRuns = ({ tutorial, problem }: Pick<CareerState, "tutorial" | "problem">): boolean => (tutorial ? currentMission(tutorial)?.phase === 1 : problem === null);

/** The guide has led the player to a campus and through a first challenge. */
export const hasLearnt = ({ tutorial }: Pick<CareerState, "tutorial">): boolean => tutorial?.missions.some((m) => m.code === "first-lesson" && m.state === "COMPLETED") ?? false;

/** After silence the server is told again this much later. */
const AGAIN_MS = 5000;

/** Answers for an account that has signed out since are dropped. */
let account = 0;
/** Whether opening a window paused the player: only then does closing it resume. */
let paused = false;
/** Steps of the current mission that have happened, though perhaps before their turn: opening the wallet before the profile counts too. */
const happened = new Set<StepCode>();
let sending = false;
let again: ReturnType<typeof setTimeout> | undefined;
/** After a refusal nothing is told until then: what the city sees four times a second must not become requests. */
let quietUntil = 0;

export const useCareerStore = create<CareerState>()((set, get) => {
  const accept = (tutorial: StepResult | Tutorial) => {
    const before = get().tutorial;
    if (before?.current !== tutorial.current) happened.clear();
    const { missions, current, quiz, ready } = tutorial;
    const finished = missions.find((m) => m.state === "COMPLETED" && before?.missions.some((b) => b.code === m.code && (b.state === "IN_PROGRESS" || b.state === "AVAILABLE")));
    set({ tutorial: { missions, current, quiz, ready }, problem: null, ...(finished && { news: { serial: (get().news?.serial ?? 0) + 1, mission: finished.code }, wrong: null }) });
    if ("paid" in tutorial && tutorial.paid) {
      refreshWallet();
      void get().loadInbox();
    }
    claim();
  };

  /** What the records show needs no other sign: a CV written on its page, an application sent. */
  const claim = () => {
    const step = get().tutorial?.ready ? currentStep(get().tutorial) : null;
    if (!step || Date.now() < quietUntil) return;
    happened.add(step);
    void flush();
  };

  /** Tells the server, one after another, every step that has happened and whose turn it is. */
  const flush = async () => {
    if (sending) return;
    sending = true;
    clearTimeout(again);
    const asked = account;
    try {
      for (let step = currentStep(get().tutorial); step && happened.has(step); step = currentStep(get().tutorial)) {
        const result = await careerApi.step(get().tutorial!.current!, step);
        if (asked !== account) return;
        accept(result);
        if (currentStep(get().tutorial) === step) return; // not counted: leave it, rather than asking for ever
      }
    } catch (error) {
      if (asked !== account) return;
      const refused = error instanceof ApiRequestError && error.status >= 400 && error.status < 500 && error.status !== 429;
      if (refused) {
        quietUntil = Date.now() + AGAIN_MS;
        // Another tab or device is further on.
        happened.clear();
        await get().load();
      } else again = setTimeout(() => void flush(), AGAIN_MS);
    } finally {
      sending = false;
    }
  };

  const change = async (request: () => Promise<StepResult | Tutorial>): Promise<StepResult | Tutorial | null> => {
    if (get().busy) return null;
    const asked = account;
    set({ busy: true, problem: null });
    try {
      const tutorial = await request();
      if (asked !== account) return null;
      accept(tutorial);
      return tutorial;
    } catch (error) {
      if (asked === account) set({ problem: describeApiError(error) });
      return null;
    } finally {
      set({ busy: false });
    }
  };

  return {
    identity: null,
    tutorial: null,
    inbox: null,
    problem: null,
    busy: false,
    wrong: null,
    news: null,
    view: null,
    called: [],
    load: async () => {
      const asked = account;
      try {
        // One after the other: for an older account the first of them opens the career.
        const identity = await careerApi.identity();
        const [tutorial, inbox] = await Promise.all([careerApi.tutorial(), careerApi.messages(1)]);
        if (asked !== account) return;
        set({ identity, tutorial, inbox, problem: null });
        claim();
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    loadInbox: async () => {
      const asked = account;
      try {
        const inbox = await careerApi.messages(1);
        if (asked === account) set({ inbox });
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    moreMessages: async () => {
      const [asked, known] = [account, get().inbox?.items ?? []];
      try {
        const next = await careerApi.messages(Math.floor(known.length / 20) + 1);
        // A message that came meanwhile moves the pages: never list one twice.
        if (asked === account) set({ inbox: { ...next, items: [...known, ...next.items.filter((m) => !known.some((k) => k.id === m.id))] } });
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    forget: () => {
      account += 1;
      happened.clear();
      quietUntil = 0;
      clearTimeout(again);
      set({ identity: null, tutorial: null, inbox: null, problem: null, news: null, wrong: null, called: [] });
    },
    open: (view) => {
      if (!get().view && inputStore.getState().enabled) {
        paused = true;
        setInputEnabled(false);
      }
      const current = get().tutorial?.current;
      set({ view, problem: null, ...(view === "briefing" && current && { called: [...get().called, current] }) });
    },
    close: () => {
      const { view, called, tutorial } = get();
      const read = view === "briefing" ? tutorial?.current : null;
      // The mission may have changed while the guide was speaking: the card has shown the new one, so there is no second call.
      set({ view: null, wrong: null, ...(read && !called.includes(read) && { called: [...called, read] }) });
      if (paused) setInputEnabled(true);
      paused = false;
    },
    note: (step) => {
      const mission = currentMission(get().tutorial);
      if (!mission || happened.has(step) || mission.steps.indexOf(step) < mission.step || Date.now() < quietUntil) return;
      happened.add(step);
      void flush();
    },
    answer: async (answers) => {
      const result = await change(() => careerApi.step("understand-career", "quiz", answers));
      if (result) set({ wrong: "wrong" in result && result.wrong ? result.wrong : null });
    },
    skip: async (mission) => void (await change(() => careerApi.skip(mission))),
    replay: async (mission) => {
      happened.clear();
      await change(() => careerApi.replay(mission));
    },
    skipAll: async () => void (await change(careerApi.skipAll)),
    read: async (id) => {
      const inbox = get().inbox;
      if (!inbox?.items.some((m) => m.id === id && !m.readAt)) return;
      try {
        const { unread } = await careerApi.read(id);
        const now = new Date().toISOString();
        set((s) => (s.inbox ? { inbox: { ...s.inbox, unread, items: s.inbox.items.map((m) => (m.id === id ? { ...m, readAt: now } : m)) } } : {}));
      } catch (error) {
        set({ problem: describeApiError(error) });
      }
    },
    readAll: async () => {
      try {
        const { unread } = await careerApi.readAll();
        const now = new Date().toISOString();
        set((s) => (s.inbox ? { inbox: { ...s.inbox, unread, items: s.inbox.items.map((m) => ({ ...m, readAt: m.readAt ?? now })) } } : {}));
      } catch (error) {
        set({ problem: describeApiError(error) });
      }
    },
  };
});
