// 6. Pedestrians on a crosswalk: a vehicle whose path crosses it yields — a turning vehicle onto the crossing
// it turns onto, any other vehicle at the crosswalk (unregulated crossing). Pedestrians stopped by the light
// are already taken out by trafficLight.blocked; sirens are decided earlier by emergency.
import { exitOf, isPedestrian, isVehicle, nameOf } from "../../model/scene.ts";
import { CITATIONS, TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";

export const pedestrians: Rule = {
  id: "pedestrians",
  priority: 6,
  citation: CITATIONS.pedestrianCrosswalk,
  applies: (_scene, a, b) => (isPedestrian(a) && isVehicle(b)) || (isVehicle(a) && isPedestrian(b)),
  decide(_scene, a, b) {
    const v = isVehicle(a) ? a : isVehicle(b) ? b : undefined;
    const p = isPedestrian(a) ? a : isPedestrian(b) ? b : undefined;
    if (!v || !p) throw new Error("pedestrians: one vehicle and one pedestrian");
    const turning = v.maneuver !== "straight" && v.from !== p.crosswalk && exitOf(v.from, v.maneuver) === p.crosswalk;
    return turning
      ? { yields: v.id, to: p.id, reason: TEXTS.pedestrianTurning(nameOf(v), nameOf(p)), citation: CITATIONS.pedestrianTurning }
      : { yields: v.id, to: p.id, reason: TEXTS.pedestrianCrosswalk(nameOf(v), nameOf(p)) };
  },
};
