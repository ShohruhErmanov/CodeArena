import { create } from "zustand";
import { inputStore, setInputEnabled } from "@/features/character/input/inputStore";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { economyApi, type Catalog, type CoinTransaction, type ProductCode, type Wallet } from "./api";
import { setEffects } from "./effects";

export type WalletTab = "overview" | "income" | "purchases" | "places";
/** One message for everything that arrived together. */
export interface CoinNews {
  serial: number;
  amount: number;
  transactions: CoinTransaction[];
}

interface EconomyState {
  wallet: Wallet | null;
  catalog: Catalog | null;
  /** Milliseconds the server's clock is ahead of this one. */
  serverAhead: number;
  problem: string | null;
  busy: boolean;
  news: CoinNews | null;
  view: WalletTab | null;
  open: (tab?: WalletTab) => void;
  close: () => void;
  /** Reads the wallet from the server; what is new in it is told to the player. */
  refresh: () => Promise<void>;
  loadCatalog: () => Promise<void>;
  /** The wallet belongs to the account: forget it when the account changes. */
  forget: () => void;
  buy: (product: ProductCode) => Promise<boolean>;
}

/** Answers for an account that has signed out since are dropped. */
let account = 0;
/** Whether opening the window paused the player: only then does closing it resume. */
let paused = false;
/** A purchase whose answer never came: trying again repeats it, so that it cannot be charged twice. */
let unanswered: { product: ProductCode; requestId: string } | null = null;
/** A wallet opened less than this long ago is welcomed. */
const NEW_WALLET_MS = 60_000;

/** crypto.randomUUID exists only on secure origins; a phone in the local network has none. */
function newRequestId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

const newest = (wallet: Wallet | null) => Number(wallet?.recent[0]?.id ?? 0);

export const useEconomyStore = create<EconomyState>()((set, get) => {
  /** Ledger ids only grow, so an answer that knows less than the last one is late and is dropped. */
  const accept = (wallet: Wallet) => {
    const last = get().wallet;
    if (newest(wallet) < newest(last)) return;
    const serverAhead = Date.parse(wallet.serverTime) - Date.now();
    setEffects(wallet.effects, serverAhead);
    const fresh = last
      ? wallet.recent.filter((t) => Number(t.id) > newest(last))
      : wallet.recent.filter((t) => t.type === "INITIAL_BALANCE" && wallet.recent.length === 1 && Date.parse(wallet.serverTime) - Date.parse(t.createdAt) < NEW_WALLET_MS);
    const amount = fresh.reduce((sum, t) => sum + t.amount, 0);
    set({ wallet, serverAhead, problem: null, ...(fresh.length > 0 && { news: { serial: (get().news?.serial ?? 0) + 1, amount, transactions: fresh } }) });
  };
  return {
    wallet: null,
    catalog: null,
    serverAhead: 0,
    problem: null,
    busy: false,
    news: null,
    view: null,
    open: (tab = "overview") => {
      if (!get().view && inputStore.getState().enabled) {
        paused = true;
        setInputEnabled(false);
      }
      set({ view: tab });
      void get().refresh();
    },
    close: () => {
      set({ view: null });
      if (paused) setInputEnabled(true);
      paused = false;
    },
    refresh: async () => {
      const asked = account;
      try {
        const wallet = await economyApi.wallet();
        if (asked === account) accept(wallet);
      } catch (error) {
        if (asked === account) set({ problem: describeApiError(error) });
      }
    },
    loadCatalog: async () => {
      if (get().catalog) return;
      try {
        set({ catalog: await economyApi.catalog() });
      } catch (error) {
        set({ problem: describeApiError(error) });
      }
    },
    forget: () => {
      account += 1;
      unanswered = null;
      setEffects([], 0);
      set({ wallet: null, news: null, problem: null });
    },
    buy: async (product) => {
      if (get().busy) return false;
      set({ busy: true, problem: null });
      const asked = account;
      const requestId = unanswered?.product === product ? unanswered.requestId : newRequestId();
      unanswered = { product, requestId };
      try {
        const wallet = await economyApi.purchase(product, requestId);
        if (asked !== account) return false;
        unanswered = null;
        accept(wallet);
        return true;
      } catch (error) {
        if (asked !== account) return false;
        // A clear "no" ends this purchase; silence or a server error leaves it open.
        if (error instanceof ApiRequestError && error.status >= 400 && error.status < 500) {
          unanswered = null;
          await get().refresh();
        }
        set({ problem: describeApiError(error) });
        return false;
      } finally {
        set({ busy: false });
      }
    },
  };
});

/** After anything the server may have paid for or charged. Signed out there is nothing to read. */
export function refreshWallet(): void {
  if (useEconomyStore.getState().wallet) void useEconomyStore.getState().refresh();
}
