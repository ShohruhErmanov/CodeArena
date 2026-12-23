export const SEASONS = ["winter", "spring", "summer", "autumn"] as const;
export type Season = (typeof SEASONS)[number];

export interface Calendar {
  season: Season;
  /** The season before this one, still partly visible while `turn` is below 1. */
  previous: Season;
  /** How far nature has changed over: 0 on the first day of the season, 1 from two weeks later on. */
  turn: number;
  /** New Year decorations are up. */
  newYear: boolean;
}

/** Days a season takes to replace the one before. */
export const TURN_DAYS = 14;
const DAY = 86_400_000;

// Only the instant and this zone matter, never the reader's own clock settings.
const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", year: "numeric", month: "numeric", day: "numeric" });

/** Season and holiday from the date in Tashkent alone. The weather has no say in it. */
export function calendarAt(now: number): Calendar {
  const parts = date.formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  const [year, month, day] = [read("year"), read("month"), read("day")];
  // December opens the winter; every season lasts three months.
  const quarter = Math.floor((month % 12) / 3);
  const first = Date.UTC(month < 3 ? year - 1 : year, (quarter * 3 + 11) % 12, 1);
  const days = (Date.UTC(year, month - 1, day) - first) / DAY;
  return {
    season: SEASONS[quarter]!,
    previous: SEASONS[(quarter + 3) % 4]!,
    turn: Math.min(1, days / TURN_DAYS),
    newYear: (month === 12 && day >= 15) || (month === 1 && day <= 5),
  };
}

/** Milliseconds until the date in Tashkent changes (UTC+5 all year). */
export function untilTomorrow(now: number): number {
  return DAY - ((now + 5 * 3_600_000) % DAY);
}
