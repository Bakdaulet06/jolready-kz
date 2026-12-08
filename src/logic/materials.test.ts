import { describe, expect, it } from "vitest";
import { lessonMaterials } from "./materials.ts";
import { course, reference, scenarioById } from "../data/index.ts";

describe("lessonMaterials", () => {
  const l22 = course.modules[1].lessons[1];
  const m = lessonMaterials(l22, reference, scenarioById);

  it("lists only ids that exist in the reference", () => {
    expect(m.signs.every((id) => reference.signs.some((s) => s.id === id))).toBe(true);
    expect(m.rules.every((id) => reference.rules.some((r) => r.id === id))).toBe(true);
    expect(m.fines.every((id) => reference.fines.some((f) => f.id === id))).toBe(true);
  });

  it("includes the signs matched in the lesson and their rules and fines", () => {
    const matched = l22.steps.flatMap((s) => (s.type === "signMatch" ? s.pairs.map((p) => p.signId) : []));
    expect(matched.length).toBeGreaterThan(0);
    matched.forEach((id) => expect(m.signs).toContain(id));
    for (const id of m.fines) expect(m.rules).toContain(reference.fines.find((f) => f.id === id)!.relatedRule);
  });

  it("includes the fine of the lesson's scenario", () => {
    const scen = l22.steps.find((s) => s.type === "scenario");
    const fine = scen?.type === "scenario" ? scenarioById(scen.scenarioId)?.fineId : undefined;
    if (fine) expect(m.fines).toContain(fine);
  });
});
