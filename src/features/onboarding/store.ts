import { create } from "zustand";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { useNavigationStore } from "@/features/navigation/store";
import { ApiRequestError } from "@/lib/api/client";
import { onboardingApi, type Direction, type OnboardingEvent, type Progress } from "./api";

interface OnboardingState {
  /** As the server knows it; null for visitors, older accounts and while it has not answered. */
  progress: Progress | null;
  view: "alert" | "guide" | null;
  /** Where the player is bound for, with the route on or off, until they are there. */
  target: Direction | null;
  /** The player has just got there. */
  arrived: Direction | null;
  /** Reads the progress of this account; another account's is forgotten. */
  load: (userId: string | null) => Promise<void>;
  /** Shows the notice to a player who has not been to a campus nor said no, once per visit. */
  notify: () => void;
  openGuide: () => void;
  /** "Not now", or closed: the city goes on. */
  dismiss: () => void;
  /** Closes what is open without an answer of the player (another page). */
  hide: () => void;
  report: (event: OnboardingEvent) => void;
}

const RETRY_MS = 15_000;
/** The introduction is still open for the player, and no route is on. */
const UNFINISHED: ReadonlySet<Progress["status"]> = new Set(["NOT_STARTED", "INTRO_SHOWN", "DETAILS_VIEWED", "DESTINATION_SELECTED"]);
/** Answers for an account that has signed out since are dropped. */
let account = 0;
let owner: string | null = null;
/** Whether the guide paused the player: only then does closing it resume. */
let paused = false;
/** Steps the server has not confirmed, in order. A step that is lost with the page leaves the earlier one, which is safe. */
let queue: OnboardingEvent[] = [];
let sending = false;
/** The player has already answered during this visit: the notice does not come again before the next one. */
let answered = false;
let retry: ReturnType<typeof setTimeout> | undefined;

/** No answer, a server in trouble or too many requests: worth asking again. Any other "no" is final. */
const passing = (error: unknown) => !(error instanceof ApiRequestError) || error.status === 0 || error.status === 429 || error.status >= 500;

function later(run: () => void): void {
  clearTimeout(retry);
  retry = setTimeout(run, RETRY_MS);
}

export const useOnboardingStore = create<OnboardingState>()((set, get) => {
  const flush = async (): Promise<void> => {
    if (sending) return;
    sending = true;
    const asked = account;
    try {
      while (asked === account && queue.length > 0) {
        const progress = await onboardingApi.record(queue[0]!);
        if (asked !== account) break;
        queue.shift();
        set({ progress });
      }
    } catch (error) {
      if (asked === account) {
        if (passing(error)) later(() => void flush());
        else queue = [];
      }
    } finally {
      sending = false;
    }
    if (asked !== account && queue.length > 0) void flush();
  };
  const release = () => {
    if (paused) setInputEnabled(true);
    paused = false;
  };
  return {
    progress: null,
    view: null,
    target: null,
    arrived: null,
    load: async (userId) => {
      if (owner !== userId) {
        owner = userId;
        account += 1;
        queue = [];
        answered = false;
        clearTimeout(retry);
        get().hide();
        set({ progress: null, target: null, arrived: null });
        // The route was the other player's as well.
        const { waypoint, clear } = useNavigationStore.getState();
        if (waypoint?.place.kind === "education") clear();
      }
      // Steps under way know more than the server.
      if (!userId || queue.length > 0) return;
      const asked = account;
      try {
        const progress = await onboardingApi.progress();
        if (asked === account && queue.length === 0) set({ progress });
      } catch (error) {
        if (asked === account && passing(error)) later(() => void get().load(userId));
      }
    },
    notify: () => {
      const { progress, view, report } = get();
      if (answered || view || !progress || !UNFINISHED.has(progress.status)) return;
      set({ view: "alert" });
      if (progress.status === "NOT_STARTED") report({ event: "INTRO_SHOWN" });
    },
    openGuide: () => {
      if (inputStore.getState().enabled) {
        paused = true;
        setInputEnabled(false);
      }
      set({ view: "guide" });
      get().report({ event: "DETAILS_VIEWED" });
    },
    dismiss: () => {
      get().hide();
      get().report({ event: "DISMISSED" });
    },
    hide: () => {
      set({ view: null });
      release();
    },
    report: (event) => {
      if (event.event !== "INTRO_SHOWN") answered = true;
      // Nothing to keep for visitors and older accounts, nor once it is completed.
      const { progress } = get();
      if (!progress || progress.status === "COMPLETED") return;
      queue.push(event);
      void flush();
    },
  };
});
