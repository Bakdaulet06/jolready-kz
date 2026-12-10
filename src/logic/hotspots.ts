// Almaty section home + hotspot map: filtering, ranking and marker sizes; weak areas from the readiness engine.
import type { AlmatyCategory, Attempt, CauseTag, Hotspot } from "../types.ts";
import { moduleScore } from "./readiness.ts";
import { ALMATY_CATEGORIES, categoryUnit } from "./trainer.ts";

/** Cause filter chips on the map, in the design's order. */
export const CAUSE_TAGS: CauseTag[] = ["maneuvers", "oncoming", "pedestrians", "scooters"];

export type CauseFilter = CauseTag | "all";
export type RankBy = "accidents" | "deaths";

export const filterByCause = (hotspots: Hotspot[], cause: CauseFilter) =>
  cause === "all" ? hotspots : hotspots.filter((h) => h.causes.some((c) => c.tag === cause));

/** Most dangerous first by the chosen number; ties → more accidents, then more injured, then name id. */
export const rankHotspots = (hotspots: Hotspot[], by: RankBy) =>
  [...hotspots].sort(
    (a, b) =>
      b.stats[by] - a.stats[by] ||
      b.stats.accidents - a.stats.accidents ||
      b.stats.injured - a.stats.injured ||
      a.id.localeCompare(b.id),
  );

/** Marker radius (px) by area: the biggest hotspot gets `max`, none smaller than `min`. */
export function markerRadius(value: number, largest: number, min = 9, max = 22): number {
  if (largest <= 0) return min;
  return Math.round(Math.max(min, max * Math.sqrt(Math.max(0, value) / largest)));
}

/** A source date as shown: "2026" stays, "2026-08-25" → "25.08.2026". */
export function formatSourceDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : date;
}

export type WeakArea = { category: AlmatyCategory; pct: number | null };

/**
 * «Ваши слабые места»: the `n` weakest categories with answers (lowest score first); when fewer have
 * answers, the untried ones fill in with pct = null. Training retries don't count (same engine as readiness).
 */
export function weakAreas(attempts: Attempt[], n = 3): WeakArea[] {
  const tried = ALMATY_CATEGORIES.filter((c) => attempts.some((a) => a.moduleId === categoryUnit(c) && !a.retry)).map((category) => ({
    category,
    pct: moduleScore(attempts, categoryUnit(category)),
  }));
  tried.sort((a, b) => a.pct - b.pct);
  const untried = ALMATY_CATEGORIES.filter((c) => !tried.some((x) => x.category === c)).map((category) => ({ category, pct: null }));
  return [...tried, ...untried].slice(0, n);
}
