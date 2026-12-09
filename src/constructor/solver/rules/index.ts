// Ordered rule registry. For a conflicting pair, the first rule (lowest priority) that applies decides.
// A new rule = a new file + one line here.
import type { Rule } from "../types.ts";
import { emergency } from "./emergency.ts";
import { trafficLight } from "./trafficLight.ts";
import { prioritySigns } from "./prioritySigns.ts";
import { equalRightHand } from "./equalRightHand.ts";
import { leftTurnYield } from "./leftTurnYield.ts";
import { pedestrians } from "./pedestrians.ts";

export const RULES: Rule[] = [emergency, trafficLight, prioritySigns, equalRightHand, leftTurnYield, pedestrians].sort(
  (a, b) => a.priority - b.priority,
);

export { emergency, trafficLight, prioritySigns, equalRightHand, leftTurnYield, pedestrians };
