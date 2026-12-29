import { create } from "zustand";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { jobsApi, type JobCode, type JobOffer, type JobsOverview, type Shift, type Stop } from "./api";
import { refreshWallet } from "./store";

interface JobsState {
  offers: JobOffer[] | null;
  today: JobsOverview["today"] | null;
  /** The running shift, or the last one until its result has been read. */
  shift: Shift | null;
  serverAhead: number;
  busy: boolean;
  problem: string | null;
  /** The last answer was wrong. */
  wrong: boolean;
  load: () => Promise<void>;
  forget: () => void;
  start: (job: JobCode) => Promise<void>;
  /** False: the server did not agree, or did not answer. */
  reach: (at: { x: number; z: number }) => Promise<boolean>;
  answer: (answer: number) => Promise<void>;
  quit: () => Promise<void>;
  /** The result has been read. */
  dismiss: () => void;
}

let account = 0;

export const stopOf = (shift: Shift | null): Stop | null => (shift?.status === "ACTIVE" ? (shift.stops?.[shift.step] ?? null) : null);

export const useJobsStore = create<JobsState>()((set, get) => {
  const accept = (shift: Shift) => {
    set({ shift, serverAhead: Date.parse(shift.serverTime) - Date.now(), problem: null });
    if (shift.status !== "ACTIVE") {
      refreshWallet();
      void get().load();
    }
  };
  const act = async (work: () => Promise<Shift>): Promise<boolean> => {
    if (get().busy) return false;
    set({ busy: true, problem: null });
    const asked = account;
    try {
      const shift = await work();
      if (asked !== account) return false;
      accept(shift);
      return true;
    } catch (error) {
      if (asked !== account) return false;
      // The server knows better, for example after a shift was started in another tab.
      if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500 && error.code !== "JOB_TOO_FAST") await get().load();
      set({ problem: describeApiError(error) });
      return false;
    } finally {
      set({ busy: false });
    }
  };
  return {
    offers: null,
    today: null,
    shift: null,
    serverAhead: 0,
    busy: false,
    problem: null,
    wrong: false,
    load: async () => {
      const asked = account;
      try {
        const { jobs, shift, today, serverTime } = await jobsApi.overview();
        if (asked !== account) return;
        const last = get().shift;
        // A finished shift stays until its result has been read.
        const keep = !shift && last && last.status !== "ACTIVE";
        set({ offers: jobs, today, shift: keep ? last : shift, serverAhead: Date.parse(serverTime) - Date.now(), problem: null });
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    forget: () => {
      account += 1;
      set({ offers: null, today: null, shift: null, problem: null, wrong: false });
    },
    start: async (job) => {
      set({ wrong: false });
      await act(() => jobsApi.start(job));
    },
    reach: async (at) => {
      const { shift } = get();
      return shift ? act(() => jobsApi.reach(shift.id, shift.step, at)) : false;
    },
    answer: async (answer) => {
      const { shift } = get();
      if (!shift) return;
      set({ wrong: false });
      if (await act(() => jobsApi.answer(shift.id, shift.step, answer))) set({ wrong: (get().shift?.mistakes ?? 0) > shift.mistakes });
    },
    quit: async () => {
      const { shift } = get();
      if (shift && (await act(() => jobsApi.quit(shift.id)))) get().dismiss();
    },
    dismiss: () => {
      if (get().shift?.status !== "ACTIVE") set({ shift: null, wrong: false, problem: null });
    },
  };
});
