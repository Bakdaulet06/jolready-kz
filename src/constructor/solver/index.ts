// Layer 2 — the solver. Pure: scene in, result out.
//   validate → light pre-pass (who doesn't move) → conflicting pairs → first applying rule decides each pair
//   → yield graph → steps (participants in one step move together) or a deadlock.
// A conflicting pair that no rule decides gives `unsupported`: the solver never guesses.
import { hasSiren, isUnsupported, nameOf, type ConstructorScene, type Participant } from "../model/scene.ts";
import { validate } from "../model/validate.ts";
import { FREE_TEXT, MESSAGES } from "./citations.ts";
import { conflicts } from "./conflicts.ts";
import { layer, type Edge } from "./graph.ts";
import { RULES } from "./rules/index.ts";
import type { Reason, SolveResult } from "./types.ts";

export type { Reason, SolveResult, SolveStep, Citation, Rule } from "./types.ts";

export function solve(scene: ConstructorScene): SolveResult {
  // Bus and scooter have no solver rule yet: never guess.
  const unsupported = scene.participants.filter(isUnsupported);
  if (unsupported.length > 0) {
    return { ok: false, kind: "unsupported", title: MESSAGES.unsupportedTitle, ...MESSAGES.busOrScooter, highlight: unsupported.map((p) => p.id) };
  }

  const problems = validate(scene);
  if (problems.length > 0) return { ok: false, kind: "invalid", problems };

  // 1. Who doesn't move at all (red light).
  const waiting: { id: string; reasons: Reason[] }[] = [];
  const active: Participant[] = [];
  for (const p of scene.participants) {
    const blocker = RULES.find((r) => r.blocked?.(scene, p));
    if (blocker) {
      waiting.push({ id: p.id, reasons: [{ ruleId: blocker.id, role: "waits", text: blocker.blocked!(scene, p)!, citation: blocker.citation }] });
    } else {
      active.push(p);
    }
  }

  // 2. Decide every conflicting pair.
  const reasons: Record<string, Reason[]> = Object.fromEntries(active.map((p) => [p.id, []]));
  const edges: Edge[] = [];
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i];
      const b = active[j];
      if (!conflicts(a, b)) continue;
      if (hasSiren(a) && hasSiren(b)) {
        return { ok: false, kind: "unsupported", title: MESSAGES.unsupportedTitle, ...MESSAGES.twoSirens(nameOf(a), nameOf(b)), highlight: [a.id, b.id] };
      }
      const rule = RULES.find((r) => r.applies(scene, a, b));
      if (!rule) {
        return { ok: false, kind: "unsupported", title: MESSAGES.unsupportedTitle, ...MESSAGES.noRule(nameOf(a), nameOf(b)), highlight: [a.id, b.id] };
      }
      const d = rule.decide(scene, a, b);
      const citation = d.citation ?? rule.citation;
      edges.push({ from: d.to, to: d.yields, ruleId: rule.id });
      reasons[d.yields].push({ ruleId: rule.id, role: "yields", text: d.reason.yielder, citation, other: d.to });
      reasons[d.to].push({ ruleId: rule.id, role: "goes", text: d.reason.winner, citation, other: d.yields });
    }
  }
  for (const p of active) {
    if (reasons[p.id].length === 0) reasons[p.id].push({ ruleId: "no-conflict", role: "free", text: FREE_TEXT(nameOf(p)) });
  }

  // 3. Order.
  const order = layer(
    active.map((p) => p.id),
    edges,
  );
  if (!order.ok) {
    const allRightHand = order.cycleEdges.every((e) => e?.ruleId === "equal-right-hand");
    const m = allRightHand ? MESSAGES.deadlockRightHand : MESSAGES.deadlock;
    return { ok: false, kind: "deadlock", cycle: order.cycle, ...m };
  }
  return {
    ok: true,
    steps: order.steps.map((ids) => ({ participants: ids, reasons: Object.fromEntries(ids.map((id) => [id, reasons[id]])) })),
    waiting,
  };
}
