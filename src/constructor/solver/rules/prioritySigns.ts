// 3. Priority signs: a vehicle on the secondary road yields to one on the main road, wherever it goes.
// Main / secondary comes from signClasses() (handles a bending main road, plate 7.13). Ignored with lights.
// Two vehicles of the same class are left to equalRightHand / leftTurnYield.
import { controlAt, hasLights, isVehicle, nameOf, signClasses, type Approach, type ConstructorScene } from "../../model/scene.ts";
import { CITATIONS, SIGN_REF, TEXTS } from "../citations.ts";
import type { Rule } from "../types.ts";

/** "main" / "secondary" for an approach, or null when the junction has no signs (or lights). */
export function roadClass(scene: ConstructorScene, a: Approach): "main" | "secondary" | null {
  if (hasLights(scene)) return null;
  const classes = signClasses(scene);
  if (classes.kind !== "ok") return null;
  return classes.main.includes(a) ? "main" : "secondary";
}

export const prioritySigns: Rule = {
  id: "priority-signs",
  priority: 3,
  citation: CITATIONS.prioritySigns,
  applies(scene, a, b) {
    if (!isVehicle(a) || !isVehicle(b)) return false;
    const ca = roadClass(scene, a.from);
    const cb = roadClass(scene, b.from);
    return ca !== null && cb !== null && ca !== cb;
  },
  decide(scene, a, b) {
    if (!isVehicle(a) || !isVehicle(b)) throw new Error("prioritySigns: vehicles only");
    const [y, w] = roadClass(scene, a.from) === "secondary" ? [a, b] : [b, a];
    const c = controlAt(scene, y.from);
    const signRefId = c.kind === "sign" ? SIGN_REF[c.sign] : SIGN_REF.main;
    return { yields: y.id, to: w.id, reason: TEXTS.prioritySigns(nameOf(y), nameOf(w)), citation: { ...CITATIONS.prioritySigns, signRefId } };
  },
};
