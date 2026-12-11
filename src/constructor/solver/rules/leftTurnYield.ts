// 5. Turning left or making a U-turn: yield to oncoming vehicles going straight or right.
// Works on green lights and between two vehicles of the same class without lights.
import { hasLights, isVehicle, nameOf, opposite, type Participant } from "../../model/scene.ts";
import { CITATIONS, TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";

const turnsLeft = (p: Participant) => isVehicle(p) && (p.maneuver === "left" || p.maneuver === "uturn");
const goesOn = (p: Participant) => isVehicle(p) && (p.maneuver === "straight" || p.maneuver === "right");

export const leftTurnYield: Rule = {
  id: "left-turn-yield",
  priority: 5,
  citation: CITATIONS.leftTurnUnregulated,
  applies(_scene, a, b) {
    if (!isVehicle(a) || !isVehicle(b) || b.from !== opposite(a.from)) return false;
    return (turnsLeft(a) && goesOn(b)) || (goesOn(a) && turnsLeft(b));
  },
  decide(scene, a, b) {
    const [y, w] = turnsLeft(a) ? [a, b] : [b, a];
    const citation = hasLights(scene) ? CITATIONS.leftTurnLight : CITATIONS.leftTurnUnregulated;
    return { yields: y.id, to: w.id, reason: TEXTS.leftTurn(nameOf(y), nameOf(w)), citation };
  },
};
