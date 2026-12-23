import { Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudOff, CloudRain, CloudSun, Moon, Snowflake, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { useCalendar, useTashkentCalendar } from "./calendarStore";
import { openMeteo } from "./weather/openMeteo";
import { useLiveWeather } from "./weather/useLiveWeather";
import type { WeatherCondition } from "./weather/weather";
import { STALE, useWeather } from "./weather/weatherStore";

const ICONS: Record<WeatherCondition, LucideIcon> = {
  clear: Sun, partlyCloudy: CloudSun, cloudy: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, sleet: CloudHail, snow: Snowflake, thunderstorm: CloudLightning,
};

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" });
const MINUTE = 60_000;

/** True once the last answer is too old to pass for the weather of this moment. */
function useStale(fetchedAt: number): boolean {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), MINUTE);
    return () => window.clearInterval(timer);
  }, []);
  return now - fetchedAt > STALE;
}

/** Tashkent's weather and season in one line. It also keeps both up to date, for the 3D city and the map alike. */
export function WeatherBadge() {
  useLiveWeather();
  useTashkentCalendar();
  const { t, number } = useI18n();
  const report = useWeather((s) => s.report);
  const fetchedAt = useWeather((s) => s.fetchedAt);
  const tried = useWeather((s) => s.failures > 0);
  const season = useCalendar((s) => s.season);
  const stale = useStale(fetchedAt);

  const Icon = !report ? CloudOff : report.condition === "clear" && !report.isDay ? Moon : ICONS[report.condition];
  const time = report ? clock.format(report.observedAt) : "";
  return (
    <section
      aria-label={t("world.weather.label")}
      className="pointer-events-auto flex w-fit max-w-full flex-wrap items-center gap-x-2 self-end rounded-lg border border-line bg-surface px-3 py-1.5 text-xs shadow-[0_12px_30px_-14px_rgb(2_6_18/0.9)] backdrop-blur-md"
    >
      <Icon aria-hidden="true" className="size-4 shrink-0 text-accent" />
      {report ? (
        <>
          <span className="font-semibold tabular-nums">{number(Math.round(report.temperature) + 0)}°C</span>
          <span>{t(`world.weather.condition.${report.condition}`)}</span>
        </>
      ) : (
        <span className="text-muted">{t(tried ? "world.weather.unavailable" : "world.weather.loading")}</span>
      )}
      <span aria-hidden="true" className="text-muted">·</span>
      <span>{t(`world.weather.season.${season}`)}</span>
      {report && (
        <a
          href={openMeteo.credit.url}
          target="_blank"
          rel="noopener noreferrer"
          title={t("world.weather.source", { name: openMeteo.credit.name, time })}
          className="text-[0.6875rem] text-muted underline-offset-2 hover:text-foreground hover:underline"
        >
          {stale ? t("world.weather.asOf", { time }) : openMeteo.credit.name}
        </a>
      )}
    </section>
  );
}
