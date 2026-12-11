// «Где самокату можно ехать?» (design tpl-almaty-scooters-task): pick the allowed zones, then check.
import type { ScooterZoneId, ScooterZoneTask } from "../types.ts";
import { categoryUnit } from "./trainer.ts";

/** Street cross-section from the buildings to the road centre (the drawing order). */
export const ZONE_ORDER: ScooterZoneId[] = ["sidewalk", "bikePath", "bikeLane", "roadRightEdge"];

/** The task's zones in drawing order. */
export const orderedZones = (task: ScooterZoneTask) =>
  [...task.zones].sort((a, b) => ZONE_ORDER.indexOf(a.id) - ZONE_ORDER.indexOf(b.id));

export type ZoneCheck = { id: ScooterZoneId; allowed: boolean; picked: boolean };

/** Right only when exactly the allowed zones are picked. */
export function checkZones(task: ScooterZoneTask, picked: ScooterZoneId[]): { correct: boolean; zones: ZoneCheck[] } {
  const zones = orderedZones(task).map((z) => ({ id: z.id, allowed: z.allowed, picked: picked.includes(z.id) }));
  return { correct: zones.every((z) => z.allowed === z.picked), zones };
}

/** Toggles a zone in the picked list (kept in drawing order). */
export const toggleZone = (picked: ScooterZoneId[], id: ScooterZoneId) =>
  (picked.includes(id) ? picked.filter((z) => z !== id) : [...picked, id]).sort((a, b) => ZONE_ORDER.indexOf(a) - ZONE_ORDER.indexOf(b));

/** Answers count toward the scooter category of the readiness engine (weight 1, like a lesson task). */
export const SCOOTER_UNIT = categoryUnit("scooters2026");
