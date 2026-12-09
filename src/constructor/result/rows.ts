// Result view model (pure): turns a SolveResult into what the «Порядок проезда» screen shows —
// one row per step with its explanation texts and citation chips, badges for the canvas, calm highlights,
// and a one-line description of the junction.
import type { L10n } from "../../types.ts";
import { hasLights, isVehicle, signClasses, type Approach, type ConstructorScene } from "../model/scene.ts";
import type { Citation, Reason, SolveResult } from "../solver/types.ts";

/** A citation chip: a rule point or a sign, linking into the reference book when it has an id there. */
export type Chip = { kind: "rule" | "sign"; text: string; to?: string; sample?: boolean };

export type RowParticipant = { id: string; name: L10n; isMe: boolean };

export type ResultRow = {
  /** "step" rows are numbered (1-based `step`); "waiting" = participants who stay on red. */
  kind: "step" | "waiting";
  step: number;
  participants: RowParticipant[];
  texts: L10n[];
  chips: Chip[];
};

function participantOf(scene: ConstructorScene, id: string): RowParticipant {
  const p = scene.participants.find((x) => x.id === id);
  const name: L10n = !p ? { ru: id, kz: id } : isVehicle(p) ? { ru: p.label, kz: p.label } : { ru: "Пешеход", kz: "Жаяу жүргінші" };
  return { id, name, isMe: !!p && isVehicle(p) && p.kind === "car" && !!p.isMe };
}

/**
 * Which reasons explain a participant's place: why it yields if it yields to anyone,
 * otherwise why it goes first, otherwise that it crosses nobody.
 */
export function explainingReasons(reasons: Reason[]): Reason[] {
  for (const role of ["waits", "yields", "goes", "free"] as const) {
    const found = reasons.filter((r) => r.role === role);
    if (found.length > 0) return found;
  }
  return [];
}

const signNumber = (refId: string) => refId.replace(/^sign-/, "");

/** Chips for a set of citations, in first-seen order, without duplicates. Signs first, as in the design. */
export function chipsOf(citations: Citation[]): Chip[] {
  const signs: Chip[] = [];
  const rules: Chip[] = [];
  const seen = new Set<string>();
  for (const c of citations) {
    if (c.signRefId && !seen.has(c.signRefId)) {
      seen.add(c.signRefId);
      signs.push({ kind: "sign", text: signNumber(c.signRefId), to: `/ref/signs/${c.signRefId}`, sample: c.sample });
    }
    const key = `rule:${c.rule}`;
    if (!seen.has(key)) {
      seen.add(key);
      rules.push({ kind: "rule", text: c.rule, to: c.refId ? `/ref/rules/${c.refId}` : undefined, sample: c.sample });
    }
  }
  return [...signs, ...rules];
}

function rowOf(scene: ConstructorScene, kind: ResultRow["kind"], step: number, ids: string[], reasonsOf: (id: string) => Reason[]): ResultRow {
  const shown = ids.flatMap((id) => explainingReasons(reasonsOf(id)));
  const texts: L10n[] = [];
  for (const r of shown) {
    if (!texts.some((t) => t.ru === r.text.ru)) texts.push(r.text);
  }
  return {
    kind,
    step,
    participants: ids.map((id) => participantOf(scene, id)),
    texts,
    chips: chipsOf(shown.flatMap((r) => (r.citation ? [r.citation] : []))),
  };
}

/** Rows of the order panel. Empty when the result isn't ok. */
export function resultRows(scene: ConstructorScene, result: SolveResult): ResultRow[] {
  if (!result.ok) return [];
  const rows = result.steps.map((s, i) => rowOf(scene, "step", i + 1, s.participants, (id) => s.reasons[id] ?? []));
  if (result.waiting.length > 0) {
    const byId = Object.fromEntries(result.waiting.map((w) => [w.id, w.reasons]));
    rows.push(rowOf(scene, "waiting", 0, result.waiting.map((w) => w.id), (id) => byId[id] ?? []));
  }
  return rows;
}

/** Order number per participant for the canvas badges (participants on red get none). */
export function badgesOf(result: SolveResult): Record<string, number> {
  if (!result.ok) return {};
  const badges: Record<string, number> = {};
  result.steps.forEach((s, i) => s.participants.forEach((id) => (badges[id] = i + 1)));
  return badges;
}

/**
 * Live re-solve: participants whose place in the order changed with the last edit, with the step they had before
 * (null = they had no step: new, or on red before). Empty unless both results are solved orders.
 */
export type OrderChanges = Record<string, number | null>;

export function orderChanges(before: SolveResult, after: SolveResult): OrderChanges {
  if (!before.ok || !after.ok) return {};
  const was = badgesOf(before);
  const now = badgesOf(after);
  const changes: OrderChanges = {};
  for (const [id, step] of Object.entries(now)) {
    if (was[id] !== step) changes[id] = was[id] ?? null;
  }
  return changes;
}

/** What to highlight calmly on the canvas when the scene can't be solved. */
export function highlightOf(result: SolveResult): string[] {
  if (result.ok) return [];
  if (result.kind === "deadlock") return result.cycle;
  if (result.kind === "unsupported") return result.highlight;
  return [...new Set(result.problems.flatMap((p) => p.highlight))];
}

/** Participant ids that take part in the solution (for the «N участника» counter). */
export function participantCount(result: SolveResult): number {
  if (!result.ok) return 0;
  return result.steps.reduce((n, s) => n + s.participants.length, 0) + result.waiting.length;
}

export type JunctionSummary = { kind: "lights" } | { kind: "main"; main: Approach[] } | { kind: "equal" };

/** «Регулируемый» / «Нерегулируемый · Главная дорога (В–З)» / «Равнозначный». */
export function junctionSummary(scene: ConstructorScene): JunctionSummary {
  if (hasLights(scene)) return { kind: "lights" };
  const c = signClasses(scene);
  if (c.kind === "ok" && c.main.length > 0 && c.secondary.length > 0) return { kind: "main", main: c.main };
  return { kind: "equal" };
}
