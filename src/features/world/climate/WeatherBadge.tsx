import { Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudOff, CloudRain, CloudSun, Moon, SlidersHorizontal, Snowflake, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";
import { useCalendar, useTashkentCalendar } from "./calendarStore";
import { SEASONS } from "./season";
import { openMeteo } from "./weather/openMeteo";
import { useLiveWeather } from "./weather/useLiveWeather";
import { SCENARIOS } from "./weather/scenarios";
import type { WeatherCondition } from "./weather/weather";
import { reportInUse, STALE, useWeather } from "./weather/weatherStore";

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

function Choice({ on, onPick, children }: { on: boolean; onPick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(event) => {
        onPick();
        // The next Space belongs to the player, not to this button.
        if (event.detail > 0) event.currentTarget.blur();
      }}
      className={cn("rounded-md border px-2 py-1 text-xs pointer-coarse:min-h-9", on ? "border-primary bg-primary/30" : "border-line-strong/70 bg-background/60 hover:border-accent/70")}
    >
      {children}
    </button>
  );
}

/** Other weather and seasons to try the city and its cars in. They are the player's own and always marked as a trial. */
function Trials() {
  const { t } = useI18n();
  const scenario = useWeather((s) => s.scenario);
  const { choose } = useWeather.getState();
  const chosen = useCalendar((s) => s.chosen);
  const { choose: chooseSeason } = useCalendar.getState();
  return (
    <div id="weather-trials" className="pointer-events-auto absolute top-full left-0 z-30 mt-1.5 w-72 max-w-[calc(100vw-1.5rem)] space-y-2 rounded-xl border border-line bg-surface/95 p-3 text-left shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md md:right-0 md:left-auto">
      <fieldset>
        <legend className="mb-1 text-xs text-muted">{t("world.weather.try.weather")}</legend>
        <div className="flex flex-wrap gap-1">
          <Choice on={scenario === null} onPick={() => choose(null)}>{t("world.weather.try.real")}</Choice>
          {SCENARIOS.map((s) => (
            <Choice key={s} on={scenario === s} onPick={() => choose(s)}>{t(`world.weather.try.scenario.${s}`)}</Choice>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1 text-xs text-muted">{t("world.weather.try.season")}</legend>
        <div className="flex flex-wrap gap-1">
          <Choice on={chosen === null} onPick={() => chooseSeason(null)}>{t("world.weather.try.today")}</Choice>
          {SEASONS.map((s) => (
            <Choice key={s} on={chosen === s} onPick={() => chooseSeason(s)}>{t(`world.weather.season.${s}`)}</Choice>
          ))}
        </div>
      </fieldset>
      <p className="text-xs text-muted">{t("world.weather.try.hint")}</p>
    </div>
  );
}

/** Tashkent's weather and season in one line. It also keeps both up to date, for the 3D city and the map alike. */
export function WeatherBadge() {
  useLiveWeather();
  useTashkentCalendar();
  const { t, number } = useI18n();
  const report = useWeather(reportInUse);
  const trying = useWeather((s) => s.scenario !== null);
  const trySeason = useCalendar((s) => s.chosen !== null);
  const [open, setOpen] = useState(false);
  const fetchedAt = useWeather((s) => s.fetchedAt);
  const tried = useWeather((s) => s.failures > 0);
  const season = useCalendar((s) => s.season);
  const stale = useStale(fetchedAt);

  const Icon = !report ? CloudOff : report.condition === "clear" && !report.isDay ? Moon : ICONS[report.condition];
  const time = report ? clock.format(report.observedAt) : "";
  return (
    <section
      aria-label={t("world.weather.label")}
      className="glass pointer-events-auto relative flex w-fit max-w-full flex-wrap items-center gap-x-1.5 rounded-full px-2.5 py-0.5 text-[0.6875rem]"
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-violet-200" />
      {report ? (
        <>
          <span className="font-semibold tabular-nums">{number(Math.round(report.temperature) + 0)}°C</span>
          <span>{t(`world.weather.condition.${report.condition}`)}</span>
        </>
      ) : (
        <span className="text-foreground/80">{t(tried ? "world.weather.unavailable" : "world.weather.loading")}</span>
      )}
      <span aria-hidden="true" className="text-foreground/60">·</span>
      <span>{t(`world.weather.season.${season}`)}</span>
      {(trying || trySeason) && <span className="rounded bg-primary/30 px-1 text-[0.625rem]">{t("world.weather.try.trial")}</span>}
      {report && !trying && (
        <a
          href={openMeteo.credit.url}
          target="_blank"
          rel="noopener noreferrer"
          title={t("world.weather.source", { name: openMeteo.credit.name, time })}
          className="text-[0.625rem] text-foreground/80 underline-offset-2 hover:text-foreground hover:underline"
        >
          {stale ? t("world.weather.asOf", { time }) : openMeteo.credit.name}
        </a>
      )}
      <button
        type="button"
        aria-label={t("world.weather.try.open")}
        aria-expanded={open}
        aria-controls="weather-trials"
        onClick={(event) => {
          setOpen(!open);
          if (event.detail > 0) event.currentTarget.blur();
        }}
        className="-my-0.5 -mr-1.5 flex size-6 items-center justify-center rounded-full text-foreground/80 hover:text-foreground pointer-coarse:size-9"
      >
        <SlidersHorizontal aria-hidden="true" className="size-3.5" />
      </button>
      {open && <Trials />}
    </section>
  );
}
