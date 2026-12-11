import { describe, expect, it } from "vitest";
import { almaty } from "../data/index.ts";
import type { Attempt, Hotspot } from "../types.ts";
import { filterByCause, formatSourceDate, markerRadius, rankHotspots, weakAreas } from "./hotspots.ts";

const { hotspots } = almaty;
const h = (id: string, accidents: number, deaths: number, injured = 0): Hotspot => ({
  ...hotspots[0],
  id,
  stats: { ...hotspots[0].stats, accidents, deaths, injured },
});

describe("filterByCause / rankHotspots", () => {
  it("filters by cause tag; 'all' keeps everything", () => {
    expect(filterByCause(hotspots, "all")).toHaveLength(hotspots.length);
    const ped = filterByCause(hotspots, "pedestrians");
    expect(ped.length).toBeGreaterThan(0);
    expect(ped.every((x) => x.causes.some((c) => c.tag === "pedestrians"))).toBe(true);
  });

  it("ranks by accidents or deaths, ties by accidents then injured", () => {
    const list = [h("a", 10, 1), h("b", 30, 1), h("c", 20, 5), h("d", 20, 5, 9)];
    expect(rankHotspots(list, "accidents").map((x) => x.id)).toEqual(["b", "d", "c", "a"]);
    expect(rankHotspots(list, "deaths").map((x) => x.id)).toEqual(["d", "c", "b", "a"]);
  });
});

describe("formatSourceDate", () => {
  it("keeps a year, turns an ISO date into dd.mm.yyyy", () => {
    expect(formatSourceDate("2026")).toBe("2026");
    expect(formatSourceDate("2026-08-25")).toBe("25.08.2026");
  });
});

describe("markerRadius", () => {
  it("largest gets max, area-proportional, never below min", () => {
    expect(markerRadius(100, 100)).toBe(22);
    expect(markerRadius(25, 100)).toBe(11);
    expect(markerRadius(1, 100)).toBe(9);
    expect(markerRadius(5, 0)).toBe(9);
  });
});

describe("weakAreas", () => {
  const at = (category: string, correct: boolean, ts: number, retry?: boolean): Attempt => ({
    stepId: `x${ts}`,
    moduleId: `almaty:${category}`,
    weight: 2,
    correct,
    ts,
    ...(retry ? { retry } : {}),
  });

  it("weakest tried categories first, then untried with null", () => {
    const attempts = [at("maneuvers", true, 1), at("maneuvers", false, 2), at("brtOneWay", false, 3), at("intersections", true, 4)];
    expect(weakAreas(attempts)).toEqual([
      { category: "brtOneWay", pct: 0 },
      { category: "maneuvers", pct: 50 },
      { category: "intersections", pct: 100 },
    ]);
    expect(weakAreas([at("scooters2026", false, 1)], 2)).toEqual([
      { category: "scooters2026", pct: 0 },
      { category: "maneuvers", pct: null },
    ]);
  });

  it("retries alone don't make a category tried; course attempts are ignored", () => {
    const attempts = [at("maneuvers", false, 1, true), { ...at("x", true, 2), moduleId: "m2" }];
    expect(weakAreas(attempts).every((w) => w.pct === null)).toBe(true);
  });
});
