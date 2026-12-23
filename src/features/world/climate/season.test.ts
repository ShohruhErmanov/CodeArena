import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCalendar } from "./calendarStore";
import { calendarAt, untilTomorrow, type Season } from "./season";
import { flowerPiece, lookOf, snowmanPiece, treePiece } from "./seasonal/seasonLook";

const at = (date: string, time = "12:00:00") => Date.parse(`${date}T${time}+05:00`);

describe("the calendar of Tashkent", () => {
  it.each<[string, Season]>([
    ["2026-12-01", "winter"], ["2027-02-28", "winter"], ["2028-02-29", "winter"], ["2026-03-01", "spring"], ["2026-05-31", "spring"],
    ["2026-06-01", "summer"], ["2026-08-31", "summer"], ["2026-09-01", "autumn"], ["2026-11-30", "autumn"],
  ])("%s is %s", (date, season) => {
    expect(calendarAt(at(date)).season).toBe(season);
  });

  it("follows the date in Tashkent, not the reader's or UTC's", () => {
    // 19:30 UTC on 30 November is already December in Tashkent.
    expect(calendarAt(Date.parse("2026-11-30T19:30:00Z")).season).toBe("winter");
    expect(calendarAt(Date.parse("2026-11-30T18:30:00Z")).season).toBe("autumn");
    for (const zone of ["America/Los_Angeles", "Asia/Tokyo"]) {
      vi.stubEnv("TZ", zone);
      expect(calendarAt(at("2026-03-01", "00:00:01")).season).toBe("spring");
    }
    vi.unstubAllEnvs();
  });

  it("turns nature over within two weeks, never backwards", () => {
    const turns = Array.from({ length: 20 }, (_, day) => calendarAt(at("2026-09-01") + day * 86_400_000));
    expect(turns[0]).toMatchObject({ season: "autumn", previous: "summer", turn: 0 });
    for (let i = 1; i < turns.length; i += 1) expect(turns[i]!.turn).toBeGreaterThanOrEqual(turns[i - 1]!.turn);
    expect(turns[14]!.turn).toBe(1);
    // January and February belong to the winter that began the year before.
    expect(calendarAt(at("2027-01-02")).turn).toBe(1);
  });

  it("puts the New Year up on 15 December and takes it down after 5 January", () => {
    const up = (date: string, time?: string) => calendarAt(at(date, time)).newYear;
    expect([up("2026-12-14", "23:59:59"), up("2026-12-15", "00:00:00"), up("2026-12-31"), up("2027-01-05", "23:59:59"), up("2027-01-06", "00:00:00")]).toEqual([false, true, true, true, false]);
  });

  it("wakes up at midnight in Tashkent", () => {
    expect(untilTomorrow(at("2026-12-14", "23:59:00"))).toBe(60_000);
  });
});

describe("the calendar store", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("tells its readers only when something has changed", () => {
    const { follow } = useCalendar.getState();
    follow(at("2026-12-14"));
    const heard = vi.fn();
    const stop = useCalendar.subscribe(heard);
    follow(at("2026-12-14", "18:00:00"));
    expect(heard).not.toHaveBeenCalled();
    follow(at("2026-12-15"));
    expect(heard).toHaveBeenCalledTimes(1);
    expect(useCalendar.getState().newYear).toBe(true);
    stop();
  });
});

describe("what grows in a season", () => {
  const spot = (chance: number) => ({ x: 0, y: 0, z: 0, yaw: 0, scale: 1, chance });
  const spots = Array.from({ length: 40 }, (_, i) => spot((i + 0.5) / 40));
  const trees = (date: string, snow = 0) => new Set(spots.map((s) => treePiece(calendarAt(at(date)), s, snow)));
  const flowers = (date: string) => spots.filter((s) => flowerPiece(calendarAt(at(date)), s) !== null).length;

  it("shows blossom in spring, green in summer, gold in autumn and bare trees in winter", () => {
    expect(trees("2026-04-10")).toEqual(new Set(["cherry", "birch"]));
    expect(trees("2026-07-10")).toEqual(new Set(["birch"]));
    expect(trees("2026-10-10")).toEqual(new Set(["birch-gold", "birch-amber"]));
    expect(trees("2027-01-20")).toEqual(new Set(["birch-bare"]));
  });

  it("whitens the trees only where snow really lies", () => {
    expect(trees("2027-01-20", 1)).toEqual(new Set(["birch-snow"]));
    expect(snowmanPiece(calendarAt(at("2027-01-20")), 0)).toBeNull();
    expect(snowmanPiece(calendarAt(at("2027-01-20")), 0.6)).toBe("snowman");
    // Late snow in spring does not build snowmen or empty the trees.
    expect(snowmanPiece(calendarAt(at("2026-04-10")), 0.6)).toBeNull();
    expect(trees("2026-04-10", 1)).toEqual(new Set(["cherry", "birch"]));
  });

  it("changes tree by tree in the first weeks", () => {
    expect(trees("2026-09-07")).toContain("birch");
    expect(trees("2026-09-07").size).toBeGreaterThan(1);
  });

  it("grows flowers in spring and summer only", () => {
    expect([flowers("2026-04-10"), flowers("2026-07-10"), flowers("2026-10-10"), flowers("2027-01-10")]).toEqual([40, 40, 0, 0]);
  });

  it("colours the city's own trees and lawns gradually", () => {
    const [summer, turning, autumn] = ["2026-08-20", "2026-09-08", "2026-10-10"].map((d) => lookOf(calendarAt(at(d))));
    expect(turning!.turn).toBeGreaterThan(summer!.turn);
    expect(turning!.turn).toBeLessThan(autumn!.turn);
    expect(autumn!.leafA.r).toBeGreaterThan(autumn!.leafA.g);
    expect(summer!.leafA.g).toBeGreaterThan(summer!.leafA.r);
  });
});
