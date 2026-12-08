// "Материалы" tab of the step outline: the reference items a lesson links to, found through the data's ids.
import type { Lesson, Reference, Scenario } from "../types.ts";

export type LessonMaterials = { signs: string[]; rules: string[]; fines: string[] };

/**
 * Signs (sign matching, signs whose "Потренироваться" points into the lesson), fines (fineId on steps and
 * on the lesson's scenarios) and rules (linked from those signs and fines, or practising in the lesson).
 * Unknown ids are dropped; order follows the reference files.
 */
export function lessonMaterials(lesson: Lesson, ref: Reference, scenarioById: (id: string) => Scenario | undefined): LessonMaterials {
  const stepIds = new Set(lesson.steps.flatMap((s) => (s.type === "finalRound" ? [s.id, ...s.questions.map((q) => q.id)] : [s.id])));
  const signIds = new Set<string>();
  const fineIds = new Set<string>();
  const ruleIds = new Set<string>();

  const quick = lesson.steps.flatMap((s) => (s.type === "finalRound" ? s.questions : [s]));
  for (const s of quick) {
    if (s.type === "signMatch") s.pairs.forEach((p) => signIds.add(p.signId));
    if ((s.type === "mcq" || s.type === "spotViolator") && s.fineId) fineIds.add(s.fineId);
    if (s.type === "scenario") {
      const fine = scenarioById(s.scenarioId)?.fineId;
      if (fine) fineIds.add(fine);
    }
  }
  for (const sign of ref.signs) if (sign.practice && stepIds.has(sign.practice)) signIds.add(sign.id);
  for (const rule of ref.rules) if (rule.practice && stepIds.has(rule.practice)) ruleIds.add(rule.id);

  const signs = ref.signs.filter((s) => signIds.has(s.id));
  signs.forEach((s) => {
    if (s.relatedRule) ruleIds.add(s.relatedRule);
    if (s.fineId) fineIds.add(s.fineId);
  });
  const fines = ref.fines.filter((f) => fineIds.has(f.id));
  fines.forEach((f) => ruleIds.add(f.relatedRule));

  return {
    signs: signs.map((s) => s.id),
    rules: ref.rules.filter((r) => ruleIds.has(r.id)).map((r) => r.id),
    fines: fines.map((f) => f.id),
  };
}
