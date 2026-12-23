const HOUR = 3_600_000;
const SUNRISE = 6 * HOUR;
const SUNSET = 18 * HOUR;
/** From sunrise to sunset and back: Uzbekistan has no daylight saving time, so both last twelve hours. */
export const PERIOD = SUNSET - SUNRISE;

// The reader's own time zone never matters, only the instant and this zone.
const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric" });

export interface Period {
  mode: "day" | "night";
  /** The instant (epoch ms) of the sunrise or sunset that began it. */
  start: number;
}

/** Day from 06:00 to 17:59 and night from 18:00 to 05:59, Tashkent time. */
export function tashkentPeriod(now: number): Period {
  const parts = clock.formatToParts(now);
  const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  const time = read("hour") * HOUR + read("minute") * 60_000 + read("second") * 1000;
  const day = time >= SUNRISE && time < SUNSET;
  const elapsed = (time - (day ? SUNRISE : SUNSET) + 24 * HOUR) % (24 * HOUR);
  return { mode: day ? "day" : "night", start: Math.floor(now / 1000) * 1000 - elapsed };
}
