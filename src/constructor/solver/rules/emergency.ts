// 1. A vehicle with a siren goes first: everyone else (vehicles and pedestrians) yields.
import { hasSiren, nameOf } from "../../model/scene.ts";
import { CITATIONS, TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";

export const emergency: Rule = {
  id: "emergency",
  priority: 1,
  citation: CITATIONS.emergency,
  applies: (_scene, a, b) => hasSiren(a) !== hasSiren(b),
  decide(_scene, a, b) {
    const [w, y] = hasSiren(a) ? [a, b] : [b, a];
    return { yields: y.id, to: w.id, reason: TEXTS.emergency(nameOf(y), nameOf(w)) };
  },
};
