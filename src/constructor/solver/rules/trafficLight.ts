// 2. Traffic lights. With lights, signs are ignored (the sign rules don't apply when the scene has lights).
// - Pre-pass `blocked`: a vehicle on red or yellow without a matching green arrow doesn't move; a pedestrian on
//   arm X waits while vehicles from X have green or yellow. A vehicle with a siren is never blocked.
// - Pair: a vehicle going on an arrow yields to a vehicle going on green.
// Green vs green (left turn vs oncoming) is left to leftTurnYield; pedestrians vs turning vehicles to pedestrians.
import { controlAt, hasLights, hasSiren, isVehicle, nameOf, type ConstructorScene, type Participant, type Vehicle } from "../../model/scene.ts";
import { CITATIONS, TEXTS, WAIT_TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";

export type Signal = "none" | "green" | "arrow" | "stop";

export function signalFor(scene: ConstructorScene, v: Vehicle): Signal {
  const c = controlAt(scene, v.from);
  if (c.kind !== "light") return "none";
  if (c.state === "green") return "green";
  if (c.arrow === "left" && (v.maneuver === "left" || v.maneuver === "uturn")) return "arrow";
  if (c.arrow === "right" && v.maneuver === "right") return "arrow";
  return "stop";
}

export const trafficLight: Rule = {
  id: "traffic-light",
  priority: 2,
  citation: CITATIONS.lightSignal,
  blocked(scene, p: Participant) {
    if (!hasLights(scene) || hasSiren(p)) return null;
    if (isVehicle(p)) return signalFor(scene, p) === "stop" ? WAIT_TEXTS.vehicleRed(nameOf(p)) : null;
    if (p.kind !== "pedestrian") return null; // bus / scooter never reach the solver (unsupported)
    const c = controlAt(scene, p.crosswalk);
    return c.kind === "light" && c.state !== "red" ? WAIT_TEXTS.pedestrianRed() : null;
  },
  applies(scene, a, b) {
    if (!hasLights(scene) || !isVehicle(a) || !isVehicle(b)) return false;
    const sa = signalFor(scene, a);
    const sb = signalFor(scene, b);
    return (sa === "arrow" && sb === "green") || (sa === "green" && sb === "arrow");
  },
  decide(scene, a, b) {
    const [y, w] = isVehicle(a) && signalFor(scene, a) === "arrow" ? [a, b] : [b, a];
    return { yields: y.id, to: w.id, reason: TEXTS.lightArrow(nameOf(y), nameOf(w)), citation: CITATIONS.lightArrow };
  },
};
