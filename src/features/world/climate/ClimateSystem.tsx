import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import { nightShare, setSkyWeather } from "@/three/lighting/lightingConfig";
import { createLampField } from "@/three/lighting/lampField";
import { climateUniforms } from "@/three/materials/climateMaterial";
import { isInside } from "@/features/company-interiors/systems/interiorState";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { cityLamps, lampsAmong } from "../config/lamps";
import { openLayout } from "../openworld/layout";
import { useCalendar } from "./calendarStore";
import { climate, climateOf, shareOf, stepClimate } from "./climateState";
import type { Calendar } from "./season";
import { lookOf } from "./seasonal/seasonLook";
import { reportInUse, useWeather } from "./weather/weatherStore";

function paintSeason(calendar: Calendar): void {
  const look = lookOf(calendar);
  climateUniforms.uLeafA.value.copy(look.leafA);
  climateUniforms.uLeafB.value.copy(look.leafB);
  climateUniforms.uLeafTurn.value = look.turn;
  climateUniforms.uLeafLoss.value = look.loss;
  climateUniforms.uGrassTint.value.copy(look.grass);
}

/** Hands the climate to the shared light of the city: there is only one sky. */
function paintWeather(calendar: Calendar): void {
  const { cloud, fog, rain, snowfall, snowCover, wetness, ice, slush, windX, windZ } = climate;
  climateUniforms.uSnow.value = snowCover;
  climateUniforms.uWet.value = wetness;
  climateUniforms.uIce.value = ice;
  climateUniforms.uSlush.value = slush;
  climateUniforms.uWind.value.set(windX, windZ);
  setSkyWeather({
    cloud, fog, precipitation: Math.max(rain, snowfall), snow: snowCover,
    winter: shareOf(calendar, "winter"), summer: shareOf(calendar, "summer"), autumn: shareOf(calendar, "autumn"),
  });
}

/** Speed of the weather while it changes to a chosen one, and back. */
const FAST = 20;

function lightLamps(share: number, fine: boolean): void {
  climateUniforms.uLamps.value = share;
  climateUniforms.uLampsOnPlayer.value = isInside() || useInteriorStore.getState().insideId ? 0 : share;
  climateUniforms.uFine.value = fine ? 1 : 0;
}

/** The lamps of the whole world, once per visit. The open world is laid out before the scene is drawn (World3D.tsx). */
function hangLamps(): () => void {
  const before = climateUniforms.uLampField.value;
  const { decor, furniture } = openLayout();
  const field = createLampField([...cityLamps(), ...lampsAmong([...decor.items, ...furniture])]);
  climateUniforms.uLampField.value = field;
  return () => {
    climateUniforms.uLampField.value = before;
    field.dispose();
  };
}

function setGlow(value: number): void {
  climateUniforms.uGlow.value = value;
}

function blow(seconds: number): void {
  climateUniforms.uWindTime.value += seconds;
}

/**
 * Carries the weather and the calendar into the scene. The two never touch each other: the date decides about leaves,
 * clothes and decorations, the measured weather about the sky, what falls and what lies on the ground.
 */
export function ClimateSystem({ still, fine }: { still: boolean; fine: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  const target = useRef(climateOf(null));
  const moving = useRef(true);
  const known = useRef(false);
  /** Weather that somebody chose to try comes and goes in fast motion: nobody waits minutes for snow. */
  const hurry = useRef(1);

  useLayoutEffect(hangLamps, []);

  useLayoutEffect(() => {
    const follow = (atOnce: boolean) => {
      const state = useWeather.getState();
      const report = reportInUse(state);
      target.current = climateOf(report);
      if (atOnce) Object.assign(climate, target.current);
      else if (report && !known.current) {
        // The first answer describes streets that are already wet or white: only the sky takes its time.
        climate.wetness = target.current.wetness;
        climate.snowCover = target.current.snowCover;
        climate.ice = target.current.ice;
        climate.slush = target.current.slush;
        climate.water = target.current.water;
      }
      known.current = report !== null;
      moving.current = true;
      invalidate();
    };
    follow(true);
    return useWeather.subscribe((state, before) => {
      if (state.scenario !== before.scenario) hurry.current = FAST;
      if (reportInUse(state) !== reportInUse(before)) follow(false);
    });
  }, [invalidate]);

  useEffect(() => {
    const follow = () => {
      paintSeason(useCalendar.getState());
      moving.current = true;
      invalidate();
    };
    follow();
    return useCalendar.subscribe(follow);
  }, [invalidate]);

  // Before the painters of the sky, so that a change is seen in the same frame.
  useFrame((_, delta) => {
    const calendar = useCalendar.getState();
    if (moving.current) {
      // The time a tab was hidden counts too: puddles have dried by then.
      moving.current = stepClimate(climate, target.current, delta * hurry.current);
      if (!moving.current && useWeather.getState().scenario === null) hurry.current = 1;
      paintWeather(calendar);
      if (moving.current) invalidate();
    }
    if (!still) blow(Math.min(delta, 0.1));
    lightLamps(nightShare(), fine);
    setGlow(calendar.newYear ? 0.5 + 1.5 * nightShare() : 0);
  }, -1);

  return null;
}
