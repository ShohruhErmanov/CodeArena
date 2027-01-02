import { api } from "@/lib/api/client";

/** Economy and jobs API. The server owns every balance, price, pay and answer; the client sends only wishes. */
export type CoinTransactionType = "INITIAL_BALANCE" | "SALARY" | "EDUCATION_REWARD" | "JOB_REWARD" | "PURCHASE" | "SERVICE_PAYMENT" | "OTHER_REWARD";
export type CoinSource = "REGISTRATION" | "PRACTICE_CHALLENGE" | "PRACTICE_FIRST_TRY" | "PRACTICE_LESSON" | "SKILL_LEVEL" | "PROMOTION" | "JOB" | "VEHICLE" | "PRODUCT" | "REPAINT" | "TUTORIAL" | "PAYROLL" | "HOME" | "FURNITURE" | "ITEM";
export type ProductCode = "coffee" | "energy-drink" | "lunch" | "running-shoes";
export type JobCode = "courier" | "express-courier" | "taxi-driver" | "shop-assistant" | "office-clerk";
export type VenueId = "city-cafe" | "courier-depot" | "taxi-office" | "city-office" | "auto-service";

export interface CoinTransaction {
  id: string;
  type: CoinTransactionType;
  /** Signed: payments are negative. */
  amount: number;
  balanceAfter: number;
  /** The server's English text; the interface words the rest by source and code. */
  description: string;
  source: CoinSource;
  code: string;
  createdAt: string;
}
/** Something bought that still works; `activeUntil` null: kept for good. */
export interface Effect {
  productCode: ProductCode;
  activeUntil: string | null;
  speedPercent: number;
}
export interface Wallet {
  balance: number;
  openingBalance: number;
  totalEarned: number;
  totalSpent: number;
  /** Newest first. */
  recent: CoinTransaction[];
  effects: Effect[];
  serverTime: string;
}
export interface Product {
  code: ProductCode;
  price: number;
  speedPercent: number;
  minutes: number | null;
}
export interface Catalog {
  products: Product[];
  repaint: { price: number; colors: string[]; radius: number };
}

export interface JobOffer {
  code: JobCode;
  venue: VenueId;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  kind: "ROUTE" | "DESK";
  by: "CAR" | "FOOT" | null;
  steps: number;
  pay: { from: number; to: number };
  /** Paid shifts left today. */
  left: number;
  availableAt: string | null;
}
export interface Stop {
  id: string;
  place: { kind: "location" | "area"; id: string };
  x: number;
  z: number;
}
export type Goods = "bread" | "coffee" | "cake" | "juice" | "sandwich" | "water" | "salad";
export type Task = { kind: "CHANGE"; items: { code: Goods; price: number; quantity: number }[]; paid: number } | { kind: "INVOICE"; lines: { quantity: number; price: number; total: number }[] };
export interface Shift {
  id: string;
  jobCode: JobCode;
  status: "ACTIVE" | "COMPLETED" | "FAILED" | "QUIT";
  step: number;
  steps: number;
  mistakes: number;
  maxMistakes: number | null;
  reward: number;
  paid: number | null;
  startedAt: string;
  expiresAt: string;
  stops: Stop[] | null;
  radius: number | null;
  by: "CAR" | "FOOT" | null;
  task: Task | null;
  readyAt: string | null;
  serverTime: string;
}
export interface JobsOverview {
  jobs: JobOffer[];
  shift: Shift | null;
  /** All side jobs share one limit a day. */
  today: { earned: number; limit: number };
  serverTime: string;
}

export const economyApi = {
  wallet: () => api.get<Wallet>("/economy/wallet"),
  catalog: () => api.get<Catalog>("/economy/catalog"),
  transactions: (direction: "IN" | "OUT", page: number) => api.page<CoinTransaction>(`/economy/transactions?direction=${direction}&page=${page}`),
  purchase: (productCode: ProductCode, requestId: string) => api.post<Wallet>("/economy/purchases", { productCode, requestId }),
};
export const jobsApi = {
  overview: () => api.get<JobsOverview>("/jobs"),
  start: (jobCode: JobCode) => api.post<Shift>("/jobs/shifts", { jobCode }),
  reach: (id: string, step: number, at: { x: number; z: number }) => api.post<Shift>(`/jobs/shifts/${id}/stops`, { step, ...at }),
  answer: (id: string, step: number, answer: number) => api.post<Shift>(`/jobs/shifts/${id}/answers`, { step, answer }),
  quit: (id: string) => api.post<Shift>(`/jobs/shifts/${id}/quit`),
};
