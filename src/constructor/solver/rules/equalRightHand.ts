// 4. Right-hand rule: between two vehicles of the same class on crossing roads (an equal junction, or two cars
// on the same road of a signed junction — e.g. both on a bending main road), yield to the one on your right.
// Not used with lights. Opposite approaches are left to leftTurnYield.
import { hasLights, isAdjacent, isVehicle, nameOf, rightOf } from "../../model/scene.ts";
import { CITATIONS, TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";
import { roadClass } from "./prioritySigns.ts";

export const equalRightHand: Rule = {
  id: "equal-right-hand",
  priority: 4,
  citation: CITATIONS.equalRightHand,
  applies(scene, a, b) {
    if (hasLights(scene) || !isVehicle(a) || !isVehicle(b)) return false;
    return isAdjacent(a.from, b.from) && roadClass(scene, a.from) === roadClass(scene, b.from);
  },
  decide(scene, a, b) {
    if (!isVehicle(a) || !isVehicle(b)) throw new Error("equalRightHand: vehicles only");
    const [y, w] = rightOf(a.from) === b.from ? [a, b] : [b, a];
    if (roadClass(scene, y.from) === "main") {
      return { yields: y.id, to: w.id, reason: TEXTS.mainRoadRightHand(nameOf(y), nameOf(w)), citation: CITATIONS.mainRoadRightHand };
    }
    return { yields: y.id, to: w.id, reason: TEXTS.equalRightHand(nameOf(y), nameOf(w)) };
  },
};
