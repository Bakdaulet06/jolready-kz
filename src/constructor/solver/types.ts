import type { L10n } from "../../types.ts";
import type { ConstructorScene, Participant } from "../model/scene.ts";
import type { ProblemCode } from "../model/validate.ts";

/** Where a decision comes from. `rule` is the display text; `refId` / `signRefId` link into the reference book. */
export type Citation = { rule: string; refId?: string; signRefId?: string; sample?: boolean };

export type ReasonRole = "yields" | "goes" | "waits" | "free";

export type Reason = {
  ruleId: string;
  role: ReasonRole;
  text: L10n;
  citation?: Citation;
  /** The other participant of the pair (for "yields" / "goes"). */
  other?: string;
};

export type Decision = {
  yields: string;
  to: string;
  reason: { yielder: L10n; winner: L10n };
  /** A more precise citation than the rule's default (e.g. which sign, lights vs no lights). */
  citation?: Citation;
};

export interface Rule {
  id: string;
  /** Lower = asked first. */
  priority: number;
  /** Does this rule decide between a and b? Only asked for pairs whose paths conflict. */
  applies(scene: ConstructorScene, a: Participant, b: Participant): boolean;
  decide(scene: ConstructorScene, a: Participant, b: Participant): Decision;
  citation: Citation;
  /** Optional pre-pass: a participant that doesn't move at all in this phase (e.g. red light). Returns why. */
  blocked?(scene: ConstructorScene, p: Participant): L10n | null;
}

export type SolveStep = { participants: string[]; reasons: Record<string, Reason[]> };

export type SolveResult =
  | { ok: true; steps: SolveStep[]; waiting: { id: string; reasons: Reason[] }[] }
  | { ok: false; kind: "deadlock"; cycle: string[]; title: L10n; message: L10n; hint: L10n }
  | { ok: false; kind: "invalid"; problems: { code: ProblemCode; message: L10n; hint: L10n; highlight: string[] }[] }
  | { ok: false; kind: "unsupported"; title: L10n; message: L10n; hint: L10n; highlight: string[] };
