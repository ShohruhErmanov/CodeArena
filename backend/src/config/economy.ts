/**
 * Every number of the city's economy: rewards, prices, jobs. Change them here; they are read when the server starts and
 * decided only by it. Cars are priced in prisma/seed-data/vehicles.ts and the starting balance is STARTING_BALANCE (config/env).
 * No imports, so that the web client's tests can compare the places below with the 3D city.
 */
export const DEFAULT_STARTING_BALANCE = 5000;

export const EDUCATION_REWARDS = {
  /** A completed practice challenge pays its XP reward times this. */
  coinsPerXp: 10,
  /** Extra share, per cent, for a challenge solved with the very first submission. */
  firstTryPercent: 20,
  /** Every challenge of a lesson completed. */
  lessonCompleted: 300,
  /** A verified skill level (assessment passed, and a mentor's review where the level needs one). */
  skillLevel: { BEGINNER: 500, INTERMEDIATE: 1000, ADVANCED: 2000, EXPERT: 4000 },
  /** A promotion pays this times the level of the new rank. */
  promotionPerRankLevel: 1500,
} as const;

// ── Shops and services ──────────────────────────────────────────────────────────────────────────

export interface Product {
  code: string;
  name: string;
  price: number;
  /** Walking and running become this much faster, per cent. */
  speedPercent: number;
  /** How long it works; null: bought once and kept. */
  minutes: number | null;
}

export const PRODUCTS: readonly Product[] = [
  { code: "coffee", name: "Coffee", price: 60, speedPercent: 15, minutes: 4 },
  { code: "energy-drink", name: "Energy drink", price: 140, speedPercent: 30, minutes: 5 },
  { code: "lunch", name: "Lunch", price: 220, speedPercent: 20, minutes: 15 },
  { code: "running-shoes", name: "Running shoes", price: 4500, speedPercent: 15, minutes: null },
];

/** Repainting the own car at the auto service. "factory" is the colour it was sold in. */
export const REPAINT = {
  price: 750,
  colors: ["factory", "white", "black", "silver", "red", "blue", "green", "yellow", "orange"],
  /** The car must stand within this many metres of the auto service. */
  radius: 45,
} as const;

// ── Places ──────────────────────────────────────────────────────────────────────────────────────

/** World metres. The client's registry has the same places (tests/economy-places.test.ts compares them). */
export const VENUES = {
  "city-cafe": { x: 110.5, z: 240.6 },
  "courier-depot": { x: 111.5, z: 212.9 },
  "taxi-office": { x: 403, z: 95.4 },
  "city-office": { x: 370.8, z: -9.6 },
  "auto-service": { x: 42.8, z: 203.1 },
} as const;
export type VenueId = keyof typeof VENUES;

export interface Stop {
  id: string;
  /** What the client calls it: a building or a quarter it already has a name for. */
  place: { kind: "location" | "area"; id: string };
  x: number;
  z: number;
}

/** Doors where parcels are delivered and passengers get in and out. All can be walked to, and driven to within 20 metres. */
export const STOPS: readonly Stop[] = [
  { id: "developer-tower", place: { kind: "location", id: "developer-tower" }, x: 0, z: 13 },
  { id: "learning-academy", place: { kind: "location", id: "learning-academy" }, x: -58, z: -44.5 },
  { id: "coding-arena", place: { kind: "location", id: "coding-arena" }, x: -60, z: 74.5 },
  { id: "company-hq", place: { kind: "location", id: "company-hq" }, x: 58, z: 67.5 },
  { id: "developer-marketplace", place: { kind: "location", id: "developer-marketplace" }, x: 0, z: 93.5 },
  { id: "expressjs-building", place: { kind: "location", id: "expressjs-building" }, x: -19, z: -49.8 },
  { id: "residential-west", place: { kind: "area", id: "residential" }, x: -325.3, z: -92.1 },
  { id: "residential-south", place: { kind: "area", id: "residential" }, x: -202.6, z: -44.6 },
  { id: "residential-north", place: { kind: "area", id: "residential" }, x: -239.2, z: -302.3 },
  { id: "residential-east", place: { kind: "area", id: "residential" }, x: -45.4, z: -203.5 },
  { id: "business-north", place: { kind: "area", id: "business" }, x: 402, z: -185.3 },
  { id: "business-south", place: { kind: "area", id: "business" }, x: 402.5, z: 291.9 },
  { id: "business-gate", place: { kind: "area", id: "business" }, x: 370.8, z: -9.6 },
  { id: "shopping-west", place: { kind: "area", id: "shopping" }, x: -111.8, z: 240.6 },
  { id: "shopping-north", place: { kind: "area", id: "shopping" }, x: -42.8, z: 203.8 },
  { id: "shopping-square", place: { kind: "area", id: "shopping" }, x: 42.8, z: 203.1 },
  { id: "shopping-street", place: { kind: "area", id: "shopping" }, x: 138.1, z: 240.6 },
  { id: "shopping-south", place: { kind: "area", id: "shopping" }, x: -11.7, z: 407.1 },
  { id: "shopping-east", place: { kind: "area", id: "shopping" }, x: 213.8, z: 416.1 },
  { id: "shopping-ring", place: { kind: "area", id: "shopping" }, x: 137.1, z: 323.9 },
  { id: "suburb-east", place: { kind: "area", id: "suburb" }, x: -131, z: 355.4 },
  { id: "suburb-pond", place: { kind: "area", id: "suburb" }, x: -254.4, z: 329.1 },
];

// ── Jobs ────────────────────────────────────────────────────────────────────────────────────────

interface JobBase {
  code: string;
  name: string;
  venue: VenueId;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  /** Pause after a shift of this job, however it ended, seconds. */
  cooldownSeconds: number;
  /** Paid shifts of this job per day (UTC). */
  dailyLimit: number;
  /** A shift that takes longer has failed, seconds. */
  timeLimitSeconds: number;
}

/** Going from stop to stop. Pay grows with the way, measured in straight lines. */
export interface RouteJob extends JobBase {
  kind: "ROUTE";
  /** How long each leg of the way is, metres: one entry per stop. */
  legs: readonly (readonly [min: number, max: number])[];
  /** One counts as being at a stop within this many metres. */
  radius: number;
  /** The client asks the player to be in a car, or on foot, at the stops. */
  by: "CAR" | "FOOT";
  basePay: number;
  payPerMetre: number;
  /** With this the time limit follows the way instead: seconds per metre, on top of a minute. */
  secondsPerMetre?: number;
}

/** Tasks at a desk or a till. The server makes them up and knows the answers. */
export interface DeskJob extends JobBase {
  kind: "DESK";
  task: "CHANGE" | "INVOICE";
  tasks: number;
  pay: number;
  /** One more mistake than this and the shift is over without pay. */
  maxMistakes: number;
  /** Each mistake takes this share off the pay, per cent. */
  mistakePercent: number;
}
export type Job = RouteJob | DeskJob;

export const JOBS: readonly Job[] = [
  {
    kind: "ROUTE", code: "courier", name: "Courier", venue: "courier-depot", difficulty: "EASY", by: "FOOT",
    legs: [[25, 170], [40, 190], [40, 190]], radius: 7, basePay: 150, payPerMetre: 0.7,
    cooldownSeconds: 30, dailyLimit: 20, timeLimitSeconds: 15 * 60,
  },
  {
    kind: "ROUTE", code: "express-courier", name: "Express courier", venue: "courier-depot", difficulty: "HARD", by: "FOOT",
    legs: [[90, 260], [90, 260], [90, 260], [90, 260]], radius: 7, basePay: 300, payPerMetre: 1.1,
    cooldownSeconds: 60, dailyLimit: 15, timeLimitSeconds: 15 * 60, secondsPerMetre: 0.35,
  },
  {
    kind: "ROUTE", code: "taxi-driver", name: "Taxi driver", venue: "taxi-office", difficulty: "MEDIUM", by: "CAR",
    legs: [[80, 330], [300, 750]], radius: 24, basePay: 200, payPerMetre: 0.7,
    cooldownSeconds: 30, dailyLimit: 20, timeLimitSeconds: 15 * 60,
  },
  {
    kind: "DESK", code: "shop-assistant", name: "Shop assistant", venue: "city-cafe", difficulty: "EASY", task: "CHANGE",
    tasks: 5, pay: 280, maxMistakes: 2, mistakePercent: 15,
    cooldownSeconds: 90, dailyLimit: 12, timeLimitSeconds: 10 * 60,
  },
  {
    kind: "DESK", code: "office-clerk", name: "Office clerk", venue: "city-office", difficulty: "MEDIUM", task: "INVOICE",
    tasks: 5, pay: 420, maxMistakes: 2, mistakePercent: 15,
    cooldownSeconds: 90, dailyLimit: 12, timeLimitSeconds: 12 * 60,
  },
];

// ── Salaries ────────────────────────────────────────────────────────────────────────────────────

/**
 * What a sprint of three tickets pays, and each accepted ticket on top (docs/career-simulator/ECONOMY_DESIGN.md). A company may
 * move the base by up to `bandPercent`; its vacancies show the band, and the contract holds what was agreed.
 */
export const SPRINT_PAY = {
  bandPercent: 15,
  INTERNSHIP: { base: 5000, ticket: 400 },
  JUNIOR: { base: 10_000, ticket: 700 },
  JUNIOR_PLUS: { base: 14_000, ticket: 1000 },
  MIDDLE: { base: 22_000, ticket: 1500 },
} as const;

/** How a closed sprint is paid (modules/payroll). */
export const PAYROLL = {
  /** On top of the base when every planned ticket was accepted, each after no more than so many rounds of changes. */
  performancePercent: 10,
  roundsOfChanges: 1,
  /** Between two paydays of one player. A sprint closed sooner is paid when this time is over. */
  hoursBetween: 20,
} as const;

/** All jobs above together pay no more than this on one day (UTC), so that a career is the better way to live. */
export const SIDE_JOBS_PER_DAY = 8000;

/** Nothing in the city is faster, metres per second (the cars settle near 22). A stop reached sooner is not believed. */
export const TOP_SPEED = 25;
/** Nobody reads and answers a task in less, seconds. */
export const TASK_SECONDS = 2;
