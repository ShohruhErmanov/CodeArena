import { useEffect } from "react";
import { create } from "zustand";
import { useCareerStore } from "@/features/career/store";
import { refreshWallet } from "@/features/economy/store";
import { NO_HOMES, useOwnedHomes } from "@/features/interiors/ownedHomes";
import { useSessionStore } from "@/features/session/sessionStore";
import { describeApiError } from "@/lib/api/client";
import { housingApi, type Housing } from "./api";

interface HousingState {
  housing: Housing | null;
  problem: string | null;
  busy: boolean;
  load: () => Promise<void>;
  /** Homes belong to the account: forget them when it changes. */
  forget: () => void;
  /** Buys, moves or places something; the answer is whether it worked. */
  change: (request: () => Promise<Housing>) => Promise<boolean>;
}

/** Answers for an account that has signed out since are dropped. */
let account = 0;

export const useHousingStore = create<HousingState>()((set, get) => {
  const accept = (housing: Housing) => {
    set({ housing, problem: null });
    useOwnedHomes.setState({
      owned: housing.homes.filter((h) => h.owned).map((h) => h.code),
      current: housing.homes.find((h) => h.current)?.code ?? NO_HOMES.current,
      items: housing.furniture.filter((f) => f.inUse).map(({ code, slot }) => ({ code, slot })),
    });
  };
  return {
    housing: null,
    problem: null,
    busy: false,
    load: async () => {
      const asked = account;
      try {
        const housing = await housingApi.view();
        if (asked === account && !get().busy) accept(housing);
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    forget: () => {
      account += 1;
      set({ housing: null, problem: null });
      useOwnedHomes.setState(NO_HOMES);
    },
    change: async (request) => {
      if (get().busy) return false;
      const asked = account;
      set({ busy: true, problem: null });
      try {
        const housing = await request();
        if (asked !== account) return false;
        accept(housing);
        // The wallet has paid, and the profile names the home.
        refreshWallet();
        void useCareerStore.getState().load();
        return true;
      } catch (error) {
        if (asked === account) {
          // Another tab may have bought it, or the answer to a purchase was lost: look again, and keep the reason on the screen.
          await housingApi.view().then((housing) => asked === account && accept(housing), () => undefined);
          refreshWallet();
          if (asked === account) set({ problem: describeApiError(error) });
        }
        return false;
      } finally {
        set({ busy: false });
      }
    },
  };
});

/** Homes follow the account; coming back to the page brings what another tab or device did. */
export function useAccountHousing(): void {
  const userId = useSessionStore((s) => (s.status === "authenticated" ? (s.user?.id ?? null) : null));
  useEffect(() => {
    if (!userId) return;
    const load = () => void useHousingStore.getState().load();
    load();
    const onShow = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      useHousingStore.getState().forget();
    };
  }, [userId]);
}
